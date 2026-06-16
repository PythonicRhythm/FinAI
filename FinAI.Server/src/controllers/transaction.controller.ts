import { ControllerBase, flareContract } from "@flare-ts/core";
import { Delete, Get, Post, Put } from "@flare-ts/core/decorators";
import { model, optional, str } from "@flare-ts/lib/schema";
import { TransactionService } from "../services/transaction.service.js";
import { CurrentUser } from "../state.js";
import { serialize } from "../utils.js";

class CreateTxnBody extends model({
  accountId:   str,
  date:        str,
  amount:      str,
  description: str,
  merchant:    optional(str),
  categoryId:  optional(str),
}) {}

class UpdateTxnBody extends model({
  date:        optional(str),
  amount:      optional(str),
  description: optional(str),
  merchant:    optional(str),
  categoryId:  optional(str),
}) {}

const TransactionContract = flareContract({
  createTxn: { body: CreateTxnBody },
  getById:   { route: { id: str } },
  updateTxn: { route: { id: str }, body: UpdateTxnBody },
  deleteTxn: { route: { id: str } },
});

export class TransactionController extends ControllerBase {
  public static override deps = [TransactionService];
  public static override state = [CurrentUser];
  public static override contract = TransactionContract;

  readonly #txns = this.inject(TransactionService);

  @Get("")
  async list() {
    const user = this.ctx.state.get(CurrentUser)!;
    const p = this.ctx.req.rawQueryParams;
    const txns = await this.#txns.list(user.id, {
      accountId:  p["accountId"],
      categoryId: p["categoryId"],
      from: p["from"] ? new Date(p["from"]) : undefined,
      to:   p["to"]   ? new Date(p["to"])   : undefined,
    });
    return this.ok(serialize(txns));
  }

  @Post("")
  async createTxn() {
    const user = this.ctx.state.get(CurrentUser)!;
    const { body } = this.ctx.extract(TransactionContract.createTxn);
    const txn = await this.#txns.create(user.id, {
      accountId:   body.accountId,
      date:        new Date(body.date),
      amount:      parseFloat(body.amount),
      description: body.description,
      merchant:    body.merchant ?? undefined,
      categoryId:  body.categoryId ?? undefined,
    });
    return this.created(serialize(txn));
  }

  @Get("/:id")
  async getById() {
    const user = this.ctx.state.get(CurrentUser)!;
    const { route } = this.ctx.extract(TransactionContract.getById);
    const txn = await this.#txns.findOne(route.id, user.id);
    if (!txn) return this.notFound({ error: "Transaction not found" });
    return this.ok(serialize(txn));
  }

  @Put("/:id")
  async updateTxn() {
    const user = this.ctx.state.get(CurrentUser)!;
    const { route, body } = this.ctx.extract(TransactionContract.updateTxn);
    await this.#txns.update(route.id, user.id, {
      date:        body.date   ? new Date(body.date)        : undefined,
      amount:      body.amount ? parseFloat(body.amount)    : undefined,
      description: body.description ?? undefined,
      merchant:    body.merchant    ?? undefined,
      categoryId:  body.categoryId === "" ? null : (body.categoryId ?? undefined),
    });
    const updated = await this.#txns.findOne(route.id, user.id);
    if (!updated) return this.notFound({ error: "Transaction not found" });
    return this.ok(serialize(updated));
  }

  @Delete("/:id")
  async deleteTxn() {
    const user = this.ctx.state.get(CurrentUser)!;
    const { route } = this.ctx.extract(TransactionContract.deleteTxn);
    const deleted = await this.#txns.remove(route.id, user.id);
    if (!deleted) return this.notFound({ error: "Transaction not found" });
    return this.noContent();
  }

  @Post("/import-csv")
  async importCsv() {
    const user = this.ctx.state.get(CurrentUser)!;
    const accountId = this.ctx.req.rawQueryParams["accountId"];
    if (!accountId) return this.badRequest({ error: "accountId query param required" });
    const csvText = await this.ctx.req.text();
    let count: number;
    try {
      count = await this.#txns.importCsv(accountId, user.id, csvText);
    } catch (err) {
      if (err instanceof Error && err.message === "ACCOUNT_NOT_FOUND") {
        return this.notFound({ error: "Account not found" });
      }
      throw err;
    }
    return this.ok({ imported: count });
  }
}
