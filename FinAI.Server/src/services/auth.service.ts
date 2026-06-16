import { FlareService } from "@flare-ts/core";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { SignJWT, jwtVerify } from "jose";
import { randomBytes } from "node:crypto";
import { PrismaService } from "../db/prisma.service.js";

const JWT_SECRET = new TextEncoder().encode(
  process.env["JWT_SECRET"] ?? "dev-secret-change-in-production-32chars",
);
const ACCESS_TTL = "15m";
const REFRESH_DAYS = 30;

export type AuthPayload = { id: string; email: string };

export class AuthService extends FlareService {
  public static override deps = [PrismaService];

  readonly #db: PrismaClient = this.inject(PrismaService).client;

  async register(email: string, password: string, name?: string) {
    const existing = await this.#db.user.findUnique({ where: { email } });
    if (existing) throw new Error("EMAIL_TAKEN");

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await this.#db.user.create({
      data: { email, passwordHash, name },
      select: { id: true, email: true, name: true, createdAt: true },
    });
    return user;
  }

  async validateCredentials(email: string, password: string) {
    const user = await this.#db.user.findUnique({ where: { email } });
    if (!user) return null;
    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) return null;
    return { id: user.id, email: user.email, name: user.name };
  }

  async signAccessToken(payload: AuthPayload): Promise<string> {
    return new SignJWT(payload)
      .setProtectedHeader({ alg: "HS256" })
      .setIssuedAt()
      .setExpirationTime(ACCESS_TTL)
      .sign(JWT_SECRET);
  }

  async verifyAccessToken(token: string): Promise<AuthPayload | null> {
    try {
      const { payload } = await jwtVerify(token, JWT_SECRET);
      return payload as unknown as AuthPayload;
    } catch {
      return null;
    }
  }

  async createRefreshToken(userId: string): Promise<string> {
    const token = randomBytes(48).toString("hex");
    const expiresAt = new Date(Date.now() + REFRESH_DAYS * 86_400_000);
    await this.#db.refreshToken.create({ data: { userId, token, expiresAt } });
    return token;
  }

  async rotateRefreshToken(
    oldToken: string,
  ): Promise<{ userId: string; token: string } | null> {
    const record = await this.#db.refreshToken.findUnique({
      where: { token: oldToken },
      include: { user: { select: { id: true } } },
    });
    if (!record || record.expiresAt < new Date()) return null;

    await this.#db.refreshToken.delete({ where: { id: record.id } });
    const newToken = await this.createRefreshToken(record.userId);
    return { userId: record.userId, token: newToken };
  }

  async revokeRefreshToken(token: string): Promise<void> {
    await this.#db.refreshToken
      .delete({ where: { token } })
      .catch(() => undefined);
  }

  async getUserById(id: string) {
    return this.#db.user.findUnique({
      where: { id },
      select: { id: true, email: true, name: true, createdAt: true },
    });
  }
}
