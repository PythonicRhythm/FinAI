import { FlareService } from "@flare-ts/core";
import { PrismaClient } from "@prisma/client";
import { PrismaService } from "../db/prisma.service.js";

export class AccountService extends FlareService {
  public static override deps = [PrismaService];

  readonly #db: PrismaClient = this.inject(PrismaService).client;

  list(userId: string) {
    return this.#db.account.findMany({
      where: { userId },
      include: { snapshots: { orderBy: { date: "desc" }, take: 1 } },
      orderBy: { createdAt: "asc" },
    });
  }

  findOne(id: string, userId: string) {
    return this.#db.account.findFirst({ where: { id, userId } });
  }

  create(
    userId: string,
    data: {
      name: string;
      type: string;
      institutionName?: string;
      accountNumber?: string;
      interestRate?: number;
    },
  ) {
    return this.#db.account.create({ data: { userId, ...data } });
  }

  update(
    id: string,
    userId: string,
    data: Partial<{
      name: string;
      type: string;
      institutionName: string;
      accountNumber: string;
      interestRate: number;
    }>,
  ) {
    return this.#db.account.updateMany({ where: { id, userId }, data });
  }

  async remove(id: string, userId: string): Promise<boolean> {
    const result = await this.#db.account.deleteMany({ where: { id, userId } });
    return result.count > 0;
  }

  listSnapshots(accountId: string, userId: string) {
    return this.#db.accountSnapshot.findMany({
      where: { accountId, account: { userId } },
      orderBy: { date: "asc" },
    });
  }

  addSnapshot(
    accountId: string,
    userId: string,
    data: { date: Date; balance: number; notes?: string },
  ) {
    return this.#db.accountSnapshot.create({
      data: { accountId, ...data },
    });
  }
}
