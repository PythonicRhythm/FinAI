import { FlareService } from "@flare-ts/core";
import { PrismaClient } from "@prisma/client";
import { PrismaService } from "../db/prisma.service.js";

const INVESTMENT_TYPES = new Set([
  "TRADITIONAL_401K",
  "ROTH_401K",
  "TRADITIONAL_IRA",
  "ROTH_IRA",
  "BROKERAGE",
  "HSA",
]);

export class AnalyticsService extends FlareService {
  public static override deps = [PrismaService];

  readonly #db: PrismaClient = this.inject(PrismaService).client;

  async getAccountAnalytics(accountId: string, userId: string) {
    const account = await this.#db.account.findFirst({
      where: { id: accountId, userId },
      include: {
        snapshots: { orderBy: { date: "asc" } },
        transactions: { orderBy: { date: "asc" } },
      },
    });
    if (!account) return null;

    const snapshots = account.snapshots;
    const latest = snapshots.at(-1);
    const earliest = snapshots.at(0);
    const currentBalance = latest?.balance ?? 0;

    const totalContributions = account.transactions
      .filter((t) => t.amount > 0)
      .reduce((sum, t) => sum + t.amount, 0);

    const totalWithdrawals = account.transactions
      .filter((t) => t.amount < 0)
      .reduce((sum, t) => sum + Math.abs(t.amount), 0);

    let rateOfReturn: number | null = null;
    if (INVESTMENT_TYPES.has(account.type) && earliest && latest && snapshots.length >= 2) {
      const startBalance = earliest.balance;
      const endBalance = latest.balance;
      const net = totalContributions - totalWithdrawals;
      const denominator = startBalance + net;
      if (denominator !== 0) {
        rateOfReturn = ((endBalance - startBalance - net) / denominator) * 100;
      }
    }

    let interestEarned: number | null = null;
    if (account.type === "SAVINGS" || account.type === "MONEY_MARKET") {
      if (account.interestRate != null && earliest && latest) {
        const days =
          (latest.date.getTime() - earliest.date.getTime()) / 86_400_000;
        interestEarned = currentBalance * (account.interestRate / 100) * (days / 365);
      }
    }

    return {
      accountId,
      type: account.type,
      currentBalance,
      totalContributions,
      totalWithdrawals,
      netContributions: totalContributions - totalWithdrawals,
      rateOfReturn,
      interestRate: account.interestRate,
      interestEarned,
      snapshotCount: snapshots.length,
      oldestSnapshot: earliest?.date ?? null,
      latestSnapshot: latest?.date ?? null,
    };
  }

  async getNetWorthTimeline(userId: string) {
    const accounts = await this.#db.account.findMany({
      where: { userId },
      include: { snapshots: { orderBy: { date: "asc" } } },
    });

    const dateMap = new Map<string, number>();
    for (const account of accounts) {
      for (const snapshot of account.snapshots) {
        const key = snapshot.date.toISOString().slice(0, 10);
        dateMap.set(key, (dateMap.get(key) ?? 0) + snapshot.balance);
      }
    }

    return Array.from(dateMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, total]) => ({ date, total }));
  }
}
