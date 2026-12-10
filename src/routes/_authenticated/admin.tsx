import { createFileRoute, Link, Outlet, redirect } from "@tanstack/react-router";
import {
  LayoutDashboard, LifeBuoy, ListOrdered, LogOut, ShieldCheck, Users, Wallet, type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { HistoryNav } from "@/components/site/HistoryNav";
import { Logo } from "@/components/site/Logo";
import { RouteError, RouteNotFound, RoutePending } from "@/components/site/RouteStates";
import { useSignOut } from "@/hooks/use-session";
import { supabase } from "@/integrations/supabase/client";

// The page gate only hides the screens: every table and action behind them re-checks the
// administrator role in the database.
export const Route = createFileRoute("/_authenticated/admin")({
  staticData: { sitemap: false },
  beforeLoad: async ({ context }) => {
    const { data, error } = await supabase.rpc("has_role", { _user_id: context.user.id, _role: "admin" });
    if (error || data !== true) throw redirect({ to: "/dashboard" });
  },
  head: () => ({ meta: [{ title: "Administration — Crownwealth Bank" }, { name: "robots", content: "noindex" }] }),
  component: AdminLayout,
  pendingComponent: RoutePending,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

const NAV: { to: string; label: string; Icon: LucideIcon }[] = [
  { to: "/admin", label: "Dashboard", Icon: LayoutDashboard },
  { to: "/admin/customers", label: "Users", Icon: Users },
  { to: "/admin/accounts", label: "Accounts", Icon: Wallet },
  { to: "/admin/transactions", label: "Transactions", Icon: ListOrdered },
  { to: "/admin/requests", label: "Support & cards", Icon: LifeBuoy },
  { to: "/admin/system", label: "Roles & audit", Icon: ShieldCheck },
];

function AdminLayout() {
  const signOut = useSignOut();
  return (
    <div className="min-h-screen bg-admin-canvas">
      <header className="sticky top-0 z-30 admin-glass-header text-navy-foreground">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4">
          <div className="flex min-w-0 items-center gap-3">
            <Link to="/admin" aria-label="Administrator dashboard"><Logo inverted /></Link>
            <span className="hidden rounded-full border border-navy-foreground/15 bg-navy-foreground/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-widest sm:inline">Administration</span>
          </div>
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="sm" className="rounded-full text-navy-foreground hover:bg-navy-foreground/12 hover:text-navy-foreground" onClick={signOut}>
              <LogOut /> <span className="hidden sm:inline">Sign out</span>
            </Button>
          </div>
        </div>
        <nav aria-label="Administration" className="mx-auto max-w-7xl overflow-x-auto px-4">
          <ul className="flex gap-1 pb-2">
            {NAV.map((n) => (
              <li key={n.to}>
                <Link
                  to={n.to}
                  activeOptions={{ exact: true }}
                  className="flex items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-1.5 text-sm font-medium text-navy-foreground/75 transition-colors hover:bg-navy-foreground/10 hover:text-navy-foreground data-[status=active]:bg-navy-foreground data-[status=active]:text-navy data-[status=active]:shadow-sm"
                >
                  <n.Icon className="size-4 shrink-0" aria-hidden="true" />
                  {n.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </header>
      <main className="mx-auto max-w-7xl space-y-5 px-4 py-6">
        <HistoryNav />
        <Outlet />
      </main>
    </div>
  );
}
