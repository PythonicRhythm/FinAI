import { MiddlewareBase } from "@flare-ts/core";
import { CurrentUser } from "../state.js";
import { AuthService } from "../services/auth.service.js";

export class AuthMiddleware extends MiddlewareBase {
  public static override deps = [AuthService];
  public static override state = [];
  public static override provides = [CurrentUser];

  readonly #auth = this.inject(AuthService);

  async before() {
    const header = this.ctx.req.headers.get("authorization");
    if (!header?.startsWith("Bearer ")) {
      return this.unauthorized({ error: "Missing or malformed Authorization header" });
    }
    const user = await this.#auth.verifyAccessToken(header.slice(7));
    if (!user) {
      return this.unauthorized({ error: "Invalid or expired token" });
    }
    this.ctx.state.set(CurrentUser, { id: user.id, email: user.email });
  }
}
