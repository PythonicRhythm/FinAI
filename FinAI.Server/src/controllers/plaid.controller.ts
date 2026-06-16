import { ControllerBase, flareContract } from "@flare-ts/core";
import { Post } from "@flare-ts/core/decorators";
import { model, str } from "@flare-ts/lib/schema";
import { PlaidService } from "../services/plaid.service.js";
import { CurrentUser } from "../state.js";

class ExchangeBody extends model({ publicToken: str }) {}

const PlaidContract = flareContract({
  createLinkToken: {},
  exchange:        { body: ExchangeBody },
  sync:            { route: { id: str } },
});

export class PlaidController extends ControllerBase {
  public static override deps = [PlaidService];
  public static override state = [CurrentUser];
  public static override contract = PlaidContract;

  readonly #plaid = this.inject(PlaidService);

  @Post("/link-token")
  createLinkToken() {
    const user = this.ctx.state.get(CurrentUser)!;
    return this.ok(this.#plaid.createLinkToken(user.id));
  }

  @Post("/exchange")
  async exchange() {
    const user = this.ctx.state.get(CurrentUser)!;
    const { body } = this.ctx.extract(PlaidContract.exchange);
    return this.ok(this.#plaid.exchangeToken(body.publicToken, user.id));
  }

  @Post("/sync/:id")
  sync() {
    const user = this.ctx.state.get(CurrentUser)!;
    const { route } = this.ctx.extract(PlaidContract.sync);
    return this.ok(this.#plaid.syncTransactions(route.id, user.id));
  }
}
