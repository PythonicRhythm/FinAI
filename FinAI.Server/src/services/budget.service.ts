import { FlareService } from "@flare-ts/core";
import { PrismaClient } from "@prisma/client";
import { PrismaService } from "../db/prisma.service.js";

export class BudgetService extends FlareService {
  public static override deps = [PrismaService];

  readonly #db: PrismaClient = this.inject(PrismaService).client;

  list(userId: string) {
    return this.#db.budget.findMany({
      where: { userId },
      include: { budgetCategories: { include: { category: true } } },
      orderBy: { startDate: "desc" },
    });
  }

  findOne(id: string, userId: string) {
    return this.#db.budget.findFirst({
      where: { id, userId },
      include: { budgetCategories: { include: { category: true } } },
    });
  }

  create(
    userId: string,
    data: {
      name: string;
      startDate: Date;
      endDate: Date;
      isRecurring?: boolean;
      categories: { categoryId: string; limitAmount: number }[];
    },
  ) {
    return this.#db.budget.create({
      data: {
        userId,
        name: data.name,
        startDate: data.startDate,
        endDate: data.endDate,
        isRecurring: data.isRecurring ?? false,
        budgetCategories: { create: data.categories },
      },
      include: { budgetCategories: { include: { category: true } } },
    });
  }

  async update(
    id: string,
    userId: string,
    data: {
      name?: string;
      startDate?: Date;
      endDate?: Date;
      isRecurring?: boolean;
      categories?: { categoryId: string; limitAmount: number }[];
    },
  ) {
    const { categories, ...fields } = data;
    await this.#db.budget.updateMany({ where: { id, userId }, data: fields });
    if (categories) {
      await this.#db.budgetCategory.deleteMany({ where: { budgetId: id } });
      await this.#db.budgetCategory.createMany({
        data: categories.map((c) => ({ budgetId: id, ...c })),
      });
    }
    return this.findOne(id, userId);
  }

  async remove(id: string, userId: string): Promise<boolean> {
    const result = await this.#db.budget.deleteMany({ where: { id, userId } });
    return result.count > 0;
  }

  async getSummary(id: string, userId: string) {
    const budget = await this.findOne(id, userId);
    if (!budget) return null;

    const actuals = await this.#db.transaction.groupBy({
      by: ["categoryId"],
      where: {
        account: { userId },
        date: { gte: budget.startDate, lte: budget.endDate },
        categoryId: { not: null },
      },
      _sum: { amount: true },
    });

    const actualMap = new Map(
      actuals.map((a) => [a.categoryId, a._sum.amount ?? 0]),
    );

    return {
      budget,
      categories: budget.budgetCategories.map((bc) => ({
        category: bc.category,
        limit: bc.limitAmount,
        actual: Math.abs(actualMap.get(bc.categoryId) ?? 0),
      })),
    };
  }
}
