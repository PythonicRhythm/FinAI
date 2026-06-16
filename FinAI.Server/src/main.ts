import { FlareHost, FlareResponse } from "@flare-ts/core";
import { node } from "@flare-ts/core/node";

import { PrismaService } from "./db/prisma.service.js";

import { AuthService } from "./services/auth.service.js";
import { AccountService } from "./services/account.service.js";
import { CategoryService } from "./services/category.service.js";
import { TransactionService } from "./services/transaction.service.js";
import { BudgetService } from "./services/budget.service.js";
import { AnalyticsService } from "./services/analytics.service.js";
import { PlaidService } from "./services/plaid.service.js";

import { AuthMiddleware } from "./middleware/auth.middleware.js";

import { AuthController } from "./controllers/auth.controller.js";
import { AccountController } from "./controllers/account.controller.js";
import { CategoryController } from "./controllers/category.controller.js";
import { TransactionController } from "./controllers/transaction.controller.js";
import { BudgetController } from "./controllers/budget.controller.js";
import { AnalyticsController } from "./controllers/analytics.controller.js";
import { PlaidController } from "./controllers/plaid.controller.js";

const host = new FlareHost(node);

// Singletons (shared across requests)
host.singleton(PrismaService);
host.singleton(AuthService);
host.singleton(PlaidService);

// Scoped (new instance per request)
host.scoped(AccountService);
host.scoped(CategoryService);
host.scoped(TransactionService);
host.scoped(BudgetService);
host.scoped(AnalyticsService);

// CORS for Angular dev server
host.http.cors({
  origins: ["http://localhost:4200"],
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  headers: ["Content-Type", "Authorization"],
  credentials: true,
});

// Health check (public)
host.http.get("/ping", () => new FlareResponse(200, { ok: true }));

// Global error handler for debugging
host.http.error((err: unknown) => {
  const msg = err instanceof Error ? err.message : String(err);
  const stack = err instanceof Error ? err.stack : undefined;
  console.error("[flare error]", msg, stack);
  return new FlareResponse(500, { error: msg });
});

// Public auth routes (no JWT middleware)
host.http.controller("/api/auth", AuthController);

// Protected routes (require JWT)
host.http.group("/api", (g) => {
  g.use(AuthMiddleware);
  g.controller("/accounts", AccountController);
  g.controller("/categories", CategoryController);
  g.controller("/transactions", TransactionController);
  g.controller("/budgets", BudgetController);
  g.controller("/analytics", AnalyticsController);
  g.controller("/plaid", PlaidController);
  return g.register();
});

const app = host.build();
app.run();
