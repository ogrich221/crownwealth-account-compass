import { QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { ScreenPending } from "@/components/site/RouteStates";
import { routeTree } from "./routeTree.gen";

export const getRouter = () => {
  // One client per request: a module-level QueryClient leaks cached data between SSR requests.
  const queryClient = new QueryClient();

  const router = createRouter({
    routeTree,
    context: { queryClient },
    scrollRestoration: true,
    // Lets Query own freshness; set caching defaults on the QueryClient, not the router.
    defaultPreloadStaleTime: 0,
    // Any page that takes a moment to load shows the bank logo instead of a blank screen.
    defaultPendingComponent: ScreenPending,
    defaultPendingMs: 200,
    defaultPendingMinMs: 400,
  });

  return router;
};
