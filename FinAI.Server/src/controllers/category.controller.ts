import { ControllerBase, flareContract } from "@flare-ts/core";
import { Delete, Get, Post, Put } from "@flare-ts/core/decorators";
import { model, optional, str } from "@flare-ts/lib/schema";
import { CategoryService } from "../services/category.service.js";
import { CurrentUser } from "../state.js";
import { serialize } from "../utils.js";

class CreateCategoryBody extends model({ name: str, color: optional(str) }) {}
class UpdateCategoryBody extends model({ name: optional(str), color: optional(str) }) {}

const CategoryContract = flareContract({
  createCategory: { body: CreateCategoryBody },
  updateCategory: { route: { id: str }, body: UpdateCategoryBody },
  deleteCategory: { route: { id: str } },
});

export class CategoryController extends ControllerBase {
  public static override deps = [CategoryService];
  public static override state = [CurrentUser];
  public static override contract = CategoryContract;

  readonly #categories = this.inject(CategoryService);

  @Get("")
  async list() {
    const user = this.ctx.state.get(CurrentUser)!;
    return this.ok(serialize(await this.#categories.list(user.id)));
  }

  @Post("")
  async createCategory() {
    const user = this.ctx.state.get(CurrentUser)!;
    const { body } = this.ctx.extract(CategoryContract.createCategory);
    const category = await this.#categories.create(user.id, {
      name: body.name,
      color: body.color ?? undefined,
    });
    return this.created(serialize(category));
  }

  @Put("/:id")
  async updateCategory() {
    const user = this.ctx.state.get(CurrentUser)!;
    const { route, body } = this.ctx.extract(CategoryContract.updateCategory);
    await this.#categories.update(route.id, user.id, {
      name: body.name ?? undefined,
      color: body.color ?? undefined,
    });
    const updated = await this.#categories.findOne(route.id, user.id);
    if (!updated) return this.notFound({ error: "Category not found" });
    return this.ok(serialize(updated));
  }

  @Delete("/:id")
  async deleteCategory() {
    const user = this.ctx.state.get(CurrentUser)!;
    const { route } = this.ctx.extract(CategoryContract.deleteCategory);
    const deleted = await this.#categories.remove(route.id, user.id);
    if (!deleted) return this.notFound({ error: "Category not found" });
    return this.noContent();
  }
}
