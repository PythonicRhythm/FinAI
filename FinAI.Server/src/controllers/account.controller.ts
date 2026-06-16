import { ControllerBase, flareContract } from "@flare-ts/core";
import { Delete, Get, Post, Put } from "@flare-ts/core/decorators";
import { model, optional, str } from "@flare-ts/lib/schema";
import { AccountService } from "../services/account.service.js";
import { CurrentUser } from "../state.js";
import { serialize } from "../utils.js";

class CreateAccount extends model({
  name: str,
  type: str,
  institutionName: optional(str),
  accountNumber: optional(str),
  interestRate: optional(str),
}) {}

class UpdateAccount extends model({
  name: optional(str),
  type: optional(str),
  institutionName: optional(str),
  accountNumber: optional(str),
  interestRate: optional(str),
}) {}

class SnapshotBody extends model({
  date: str,
  balance: str,
  notes: optional(str),
}) {}

const AccountContract = flareContract({
  create:        { body: CreateAccount },
  getOne:        { route: { id: str } },
  update:        { route: { id: str }, body: UpdateAccount },
  remove:        { route: { id: str } },
  listSnapshots: { route: { id: str } },
  addSnapshot:   { route: { id: str }, body: SnapshotBody },
});

export class AccountController extends ControllerBase {
  public static override deps = [AccountService];
  public static override state = [CurrentUser];
  public static override contract = AccountContract;

  readonly #accounts = this.inject(AccountService);

  @Get("")
  async list() {
    const user = this.ctx.state.get(CurrentUser)!;
    return this.ok(serialize(await this.#accounts.list(user.id)));
  }

  @Post("")
  async create() {
    const user = this.ctx.state.get(CurrentUser)!;
    const { body } = this.ctx.extract(AccountContract.create);
    const account = await this.#accounts.create(user.id, {
      name: body.name,
      type: body.type,
      institutionName: body.institutionName ?? undefined,
      accountNumber: body.accountNumber ?? undefined,
      interestRate: body.interestRate != null ? parseFloat(body.interestRate) : undefined,
    });
    return this.created(serialize(account));
  }

  @Get("/:id")
  async getOne() {
    const user = this.ctx.state.get(CurrentUser)!;
    const { route } = this.ctx.extract(AccountContract.getOne);
    const account = await this.#accounts.findOne(route.id, user.id);
    if (!account) return this.notFound({ error: "Account not found" });
    return this.ok(serialize(account));
  }

  @Put("/:id")
  async update() {
    const user = this.ctx.state.get(CurrentUser)!;
    const { route, body } = this.ctx.extract(AccountContract.update);
    const patch: Record<string, unknown> = {};
    if (body.name != null)            patch["name"] = body.name;
    if (body.type != null)            patch["type"] = body.type;
    if (body.institutionName != null) patch["institutionName"] = body.institutionName;
    if (body.accountNumber != null)   patch["accountNumber"] = body.accountNumber;
    if (body.interestRate != null)    patch["interestRate"] = parseFloat(body.interestRate);
    await this.#accounts.update(route.id, user.id, patch as never);
    const updated = await this.#accounts.findOne(route.id, user.id);
    if (!updated) return this.notFound({ error: "Account not found" });
    return this.ok(serialize(updated));
  }

  @Delete("/:id")
  async remove() {
    const user = this.ctx.state.get(CurrentUser)!;
    const { route } = this.ctx.extract(AccountContract.remove);
    const deleted = await this.#accounts.remove(route.id, user.id);
    if (!deleted) return this.notFound({ error: "Account not found" });
    return this.noContent();
  }

  @Get("/:id/snapshots")
  async listSnapshots() {
    const user = this.ctx.state.get(CurrentUser)!;
    const { route } = this.ctx.extract(AccountContract.listSnapshots);
    const snapshots = await this.#accounts.listSnapshots(route.id, user.id);
    return this.ok(serialize(snapshots));
  }

  @Post("/:id/snapshots")
  async addSnapshot() {
    const user = this.ctx.state.get(CurrentUser)!;
    const { route, body } = this.ctx.extract(AccountContract.addSnapshot);
    const account = await this.#accounts.findOne(route.id, user.id);
    if (!account) return this.notFound({ error: "Account not found" });
    const snapshot = await this.#accounts.addSnapshot(route.id, user.id, {
      date: new Date(body.date),
      balance: parseFloat(body.balance),
      notes: body.notes ?? undefined,
    });
    return this.created(serialize(snapshot));
  }
}
