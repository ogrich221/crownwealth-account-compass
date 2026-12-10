import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { ScreenPending } from "@/components/site/RouteStates";
import { supabase } from "@/integrations/supabase/client";

// The session lives in the browser, so this subtree renders client-side only.
export const Route = createFileRoute("/_authenticated")({
  staticData: { sitemap: "exclude-subtree" },
  ssr: false,
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) throw redirect({ to: "/auth" });
    return { user: data.user };
  },
  component: AuthenticatedLayout,
  pendingComponent: ScreenPending,
});

function AuthenticatedLayout() {
  return <Outlet />;
}
