import { ControllerBase, flareContract } from "@flare-ts/core";
import { Get } from "@flare-ts/core/decorators";
import { str } from "@flare-ts/lib/schema";
import { AnalyticsService } from "../services/analytics.service.js";
import { CurrentUser } from "../state.js";
import { serialize } from "../utils.js";

const AnalyticsContract = flareContract({
  accountAnalytics: { route: { id: str } },
});

export class AnalyticsController extends ControllerBase {
  public static override deps = [AnalyticsService];
  public static override state = [CurrentUser];
  public static override contract = AnalyticsContract;

  readonly #analytics = this.inject(AnalyticsService);

  @Get("/accounts/:id")
  async accountAnalytics() {
    const user = this.ctx.state.get(CurrentUser)!;
    const { route } = this.ctx.extract(AnalyticsContract.accountAnalytics);
    const result = await this.#analytics.getAccountAnalytics(route.id, user.id);
    if (!result) return this.notFound({ error: "Account not found" });
    return this.ok(serialize(result));
  }

  @Get("/net-worth")
  async netWorth() {
    const user = this.ctx.state.get(CurrentUser)!;
    const timeline = await this.#analytics.getNetWorthTimeline(user.id);
    return this.ok(serialize(timeline));
  }
}
