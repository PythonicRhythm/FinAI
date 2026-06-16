import { FlareService } from "@flare-ts/core";

export class PlaidService extends FlareService {
  public static override deps = [];

  createLinkToken(_userId: string) {
    return { status: "not_configured", message: "Add PLAID_CLIENT_ID and PLAID_SECRET to enable bank sync" };
  }

  exchangeToken(_publicToken: string, _userId: string) {
    return { status: "not_configured" };
  }

  syncTransactions(_accountId: string, _userId: string) {
    return { status: "not_configured", synced: 0 };
  }
}
