import { ControllerBase, flareContract } from "@flare-ts/core";
import { Delete, Get, Post, Put } from "@flare-ts/core/decorators";
import { array, model, optional, str } from "@flare-ts/lib/schema";
import { BudgetService } from "../services/budget.service.js";
import { CurrentUser } from "../state.js";
import { serialize } from "../utils.js";

class CategoryLimitItem extends model({ categoryId: str, limitAmount: str }) {}

class CreateBudgetBody extends model({
  name:        str,
  startDate:   str,
  endDate:     str,
  isRecurring: optional(str),
  categories:  array(CategoryLimitItem),
}) {}

class UpdateBudgetBody extends model({
  name:        optional(str),
  startDate:   optional(str),
  endDate:     optional(str),
  isRecurring: optional(str),
  categories:  optional(array(CategoryLimitItem)),
}) {}

const BudgetContract = flareContract({
  createBudget: { body: CreateBudgetBody },
  getById:      { route: { id: str } },
  summary:      { route: { id: str } },
  updateBudget: { route: { id: str }, body: UpdateBudgetBody },
  deleteBudget: { route: { id: str } },
});

export class BudgetController extends ControllerBase {
  public static override deps = [BudgetService];
  public static override state = [CurrentUser];
  public static override contract = BudgetContract;

  readonly #budgets = this.inject(BudgetService);

  @Get("")
  async list() {
    const user = this.ctx.state.get(CurrentUser)!;
    return this.ok(serialize(await this.#budgets.list(user.id)));
  }

  @Post("")
  async createBudget() {
    const user = this.ctx.state.get(CurrentUser)!;
    const { body } = this.ctx.extract(BudgetContract.createBudget);
    const budget = await this.#budgets.create(user.id, {
      name:        body.name,
      startDate:   new Date(body.startDate),
      endDate:     new Date(body.endDate),
      isRecurring: body.isRecurring === "true",
      categories:  body.categories.map((c) => ({
        categoryId:  c.categoryId,
        limitAmount: parseFloat(c.limitAmount),
      })),
    });
    return this.created(serialize(budget));
  }

  @Get("/:id")
  async getById() {
    const user = this.ctx.state.get(CurrentUser)!;
    const { route } = this.ctx.extract(BudgetContract.getById);
    const budget = await this.#budgets.findOne(route.id, user.id);
    if (!budget) return this.notFound({ error: "Budget not found" });
    return this.ok(serialize(budget));
  }

  @Get("/:id/summary")
  async summary() {
    const user = this.ctx.state.get(CurrentUser)!;
    const { route } = this.ctx.extract(BudgetContract.summary);
    const result = await this.#budgets.getSummary(route.id, user.id);
    if (!result) return this.notFound({ error: "Budget not found" });
    return this.ok(serialize(result));
  }

  @Put("/:id")
  async updateBudget() {
    const user = this.ctx.state.get(CurrentUser)!;
    const { route, body } = this.ctx.extract(BudgetContract.updateBudget);
    const updated = await this.#budgets.update(route.id, user.id, {
      name:        body.name      ?? undefined,
      startDate:   body.startDate ? new Date(body.startDate) : undefined,
      endDate:     body.endDate   ? new Date(body.endDate)   : undefined,
      isRecurring: body.isRecurring != null ? body.isRecurring === "true" : undefined,
      categories:  body.categories?.map((c) => ({
        categoryId:  c.categoryId,
        limitAmount: parseFloat(c.limitAmount),
      })),
    });
    if (!updated) return this.notFound({ error: "Budget not found" });
    return this.ok(serialize(updated));
  }

  @Delete("/:id")
  async deleteBudget() {
    const user = this.ctx.state.get(CurrentUser)!;
    const { route } = this.ctx.extract(BudgetContract.deleteBudget);
    const deleted = await this.#budgets.remove(route.id, user.id);
    if (!deleted) return this.notFound({ error: "Budget not found" });
    return this.noContent();
  }
}
