import { FlareService } from "@flare-ts/core";
import { PrismaClient } from "@prisma/client";
import { PrismaService } from "../db/prisma.service.js";

export class CategoryService extends FlareService {
  public static override deps = [PrismaService];

  readonly #db: PrismaClient = this.inject(PrismaService).client;

  list(userId: string) {
    return this.#db.category.findMany({ where: { userId }, orderBy: { name: "asc" } });
  }

  findOne(id: string, userId: string) {
    return this.#db.category.findFirst({ where: { id, userId } });
  }

  create(userId: string, data: { name: string; color?: string }) {
    return this.#db.category.create({ data: { userId, ...data } });
  }

  update(id: string, userId: string, data: { name?: string; color?: string }) {
    return this.#db.category.updateMany({ where: { id, userId }, data });
  }

  async remove(id: string, userId: string): Promise<boolean> {
    const result = await this.#db.category.deleteMany({ where: { id, userId } });
    return result.count > 0;
  }
}
