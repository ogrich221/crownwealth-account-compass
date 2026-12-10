import { QueryClient } from "@tanstack/react-query";
import { createRouter, rootRouteId } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";

import { routeTree } from "@/routeTree.gen";

const EXPECTED_ROUTES = [
  "/",
  "/auth",
  "/open-account",
  "/admin-signup",
  "/reset-password",
  "/legal",
  "/dashboard",
  "/dashboard/transactions",
  "/dashboard/savings",
  "/dashboard/invest",
  "/dashboard/cards",
  "/dashboard/settings",
  "/dashboard/support",
  "/admin",
  "/admin/customers",
  "/admin/accounts",
  "/admin/transactions",
  "/admin/requests",
  "/admin/content",
  "/admin/system",
];

// Match routes without running loaders or rendering: loaders may need a server or
// network the test run lacks, and jsdom never loads the stylesheets React waits on.
describe("App routing", () => {
  it("matches every public, customer dashboard, and admin route without falling back to not found", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    for (const path of EXPECTED_ROUTES) {
      const matches = router.matchRoutes(path);
      expect(matches.at(-1)?.routeId, `Expected route match for ${path}`).not.toBe(rootRouteId);
    }
  });
});
