import { FlareService } from "@flare-ts/core";
import { PrismaClient } from "@prisma/client";
import Papa from "papaparse";
import { PrismaService } from "../db/prisma.service.js";

export class TransactionService extends FlareService {
  public static override deps = [PrismaService];

  readonly #db: PrismaClient = this.inject(PrismaService).client;

  list(
    userId: string,
    filters: {
      accountId?: string;
      categoryId?: string;
      from?: Date;
      to?: Date;
    } = {},
  ) {
    return this.#db.transaction.findMany({
      where: {
        account: { userId },
        ...(filters.accountId ? { accountId: filters.accountId } : {}),
        ...(filters.categoryId ? { categoryId: filters.categoryId } : {}),
        ...(filters.from || filters.to
          ? {
              date: {
                ...(filters.from ? { gte: filters.from } : {}),
                ...(filters.to ? { lte: filters.to } : {}),
              },
            }
          : {}),
      },
      include: { category: true },
      orderBy: { date: "desc" },
    });
  }

  findOne(id: string, userId: string) {
    return this.#db.transaction.findFirst({
      where: { id, account: { userId } },
      include: { category: true },
    });
  }

  create(
    userId: string,
    data: {
      accountId: string;
      date: Date;
      amount: number;
      description: string;
      merchant?: string;
      categoryId?: string;
    },
  ) {
    return this.#db.transaction.create({
      data: { isManual: true, ...data },
      include: { category: true },
    });
  }

  update(
    id: string,
    userId: string,
    data: {
      date?: Date;
      amount?: number;
      description?: string;
      merchant?: string;
      categoryId?: string | null;
    },
  ) {
    return this.#db.transaction.updateMany({
      where: { id, account: { userId } },
      data,
    });
  }

  async remove(id: string, userId: string): Promise<boolean> {
    const result = await this.#db.transaction.deleteMany({
      where: { id, account: { userId } },
    });
    return result.count > 0;
  }

  async importCsv(
    accountId: string,
    userId: string,
    csvText: string,
  ): Promise<number> {
    const account = await this.#db.account.findFirst({
      where: { id: accountId, userId },
    });
    if (!account) throw new Error("ACCOUNT_NOT_FOUND");

    const parsed = Papa.parse<Record<string, string>>(csvText, {
      header: true,
      skipEmptyLines: true,
    });

    const rows = parsed.data.map((row) => ({
      accountId,
      date: new Date(row["date"] ?? row["Date"] ?? ""),
      amount: parseFloat(row["amount"] ?? row["Amount"] ?? "0"),
      description: row["description"] ?? row["Description"] ?? row["memo"] ?? row["Memo"] ?? "",
      merchant: row["merchant"] ?? row["Merchant"] ?? row["payee"] ?? row["Payee"] ?? undefined,
      isManual: false,
    }));

    const valid = rows.filter((r) => !isNaN(r.date.getTime()) && !isNaN(r.amount));
    if (valid.length === 0) return 0;

    await this.#db.transaction.createMany({ data: valid, skipDuplicates: true });
    return valid.length;
  }
}
