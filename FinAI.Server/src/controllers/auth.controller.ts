import { ControllerBase, flareContract } from "@flare-ts/core";
import { Get, Post } from "@flare-ts/core/decorators";
import { model, optional, str } from "@flare-ts/lib/schema";
import { AuthService } from "../services/auth.service.js";
import { serialize } from "../utils.js";

class RegisterBody extends model({ email: str, password: str, name: optional(str) }) {}
class LoginBody extends model({ email: str, password: str }) {}
class RefreshBody extends model({ refreshToken: str }) {}
class LogoutBody extends model({ refreshToken: str }) {}

const AuthContract = flareContract({
  register: { body: RegisterBody },
  login:    { body: LoginBody },
  refresh:  { body: RefreshBody },
  logout:   { body: LogoutBody },
  me:       {},
});

export class AuthController extends ControllerBase {
  public static override deps = [AuthService];
  public static override state = [];
  public static override contract = AuthContract;

  readonly #auth = this.inject(AuthService);

  @Post("/register")
  async register() {
    const { body } = this.ctx.extract(AuthContract.register);
    let user;
    try {
      user = await this.#auth.register(body.email, body.password, body.name ?? undefined);
    } catch (err) {
      if (err instanceof Error && err.message === "EMAIL_TAKEN") {
        return this.badRequest({ error: "Email already in use" });
      }
      throw err;
    }
    const token = await this.#auth.signAccessToken({ id: user.id, email: user.email });
    const refreshToken = await this.#auth.createRefreshToken(user.id);
    return this.created(serialize({ token, refreshToken, user }));
  }

  @Post("/login")
  async login() {
    const { body } = this.ctx.extract(AuthContract.login);
    const user = await this.#auth.validateCredentials(body.email, body.password);
    if (!user) return this.unauthorized({ error: "Invalid email or password" });
    const token = await this.#auth.signAccessToken({ id: user.id, email: user.email });
    const refreshToken = await this.#auth.createRefreshToken(user.id);
    return this.ok(serialize({ token, refreshToken, user }));
  }

  @Post("/refresh")
  async refresh() {
    const { body } = this.ctx.extract(AuthContract.refresh);
    const result = await this.#auth.rotateRefreshToken(body.refreshToken);
    if (!result) return this.unauthorized({ error: "Invalid or expired refresh token" });
    const user = await this.#auth.getUserById(result.userId);
    if (!user) return this.unauthorized({ error: "User not found" });
    const token = await this.#auth.signAccessToken({ id: user.id, email: user.email });
    return this.ok(serialize({ token, refreshToken: result.token, user }));
  }

  @Post("/logout")
  async logout() {
    const { body } = this.ctx.extract(AuthContract.logout);
    await this.#auth.revokeRefreshToken(body.refreshToken);
    return this.noContent();
  }

  @Get("/me")
  async me() {
    const header = this.ctx.req.headers.get("authorization");
    if (!header?.startsWith("Bearer ")) return this.unauthorized({ error: "Not authenticated" });
    const payload = await this.#auth.verifyAccessToken(header.slice(7));
    if (!payload) return this.unauthorized({ error: "Invalid token" });
    const user = await this.#auth.getUserById(payload.id);
    if (!user) return this.notFound({ error: "User not found" });
    return this.ok(serialize(user));
  }
}
