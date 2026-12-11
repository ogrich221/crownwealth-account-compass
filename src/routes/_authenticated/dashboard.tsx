import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, Outlet, redirect, useRouterState } from "@tanstack/react-router";
import {
  CreditCard, Home, LifeBuoy, ListOrdered, LogOut, PiggyBank, Settings, type LucideIcon,
} from "lucide-react";
import { ApprovalPendingCard } from "@/components/bank/ApprovalPendingCard";
import { Button } from "@/components/ui/button";
import { HistoryNav } from "@/components/site/HistoryNav";
import { ProfilePicture } from "@/components/bank/ProfilePicture";
import { Logo } from "@/components/site/Logo";
import { RouteError, RouteNotFound, RoutePending } from "@/components/site/RouteStates";
import { useSignOut } from "@/hooks/use-session";
import { isAdminQuery, profileQuery } from "@/lib/bank";

export const Route = createFileRoute("/_authenticated/dashboard")({
  staticData: { sitemap: false },
  // The administrator has no customer side: their home is the administrator dashboard.
  beforeLoad: async ({ context }) => {
    if (await context.queryClient.ensureQueryData(isAdminQuery)) throw redirect({ to: "/admin" });
  },
  loader: ({ context }) => context.queryClient.ensureQueryData(profileQuery),
  head: () => ({ meta: [{ title: "My dashboard — Crownwealth Bank" }, { name: "robots", content: "noindex" }] }),
  component: DashboardLayout,
  pendingComponent: RoutePending,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

const NAV: { to: string; label: string; short: string; Icon: LucideIcon }[] = [
  { to: "/dashboard", label: "Overview", short: "Home", Icon: Home },
  { to: "/dashboard/transactions", label: "Transaction History", short: "Activity", Icon: ListOrdered },
  { to: "/dashboard/savings", label: "Savings Goals", short: "Goals", Icon: PiggyBank },
  { to: "/dashboard/cards", label: "Card Management", short: "Cards", Icon: CreditCard },
  { to: "/dashboard/settings", label: "Profile & Security", short: "Settings", Icon: Settings },
  { to: "/dashboard/support", label: "Customer Support", short: "Support", Icon: LifeBuoy },
];

const STATUS_COPY: Record<string, { title: string; text: string }> = {
  incomplete: { title: "Finish opening your account", text: "A few steps are left before our team can review your application." },
  pending: { title: "Application under review", text: "Our team is reviewing your application. Your dashboard unlocks as soon as it is approved." },
  rejected: { title: "Application not approved", text: "We weren't able to approve your application. Send us a support request if you'd like to know more." },
  suspended: { title: "Account suspended", text: "You can still view your banking details, but you cannot send or receive money. Please send us a support request." },
};

const OPEN_WHEN_BLOCKED = ["/dashboard/support", "/dashboard/settings"];

function DashboardLayout() {
  const queryClient = useQueryClient();
  const { data: profile, isFetching } = useSuspenseQuery(profileQuery);
  const signOut = useSignOut();
  const status = profile?.status ?? "incomplete";
  const waitingApproval = status === "pending" || status === "incomplete";
  const blocked = STATUS_COPY[status];
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  // A rejected customer sees no banking records; a suspended one can view them but not move money.
  const hidden = status === "rejected" && !OPEN_WHEN_BLOCKED.some((path) => pathname.startsWith(path));

  if (waitingApproval) {
    return (
      <div className="min-h-screen bg-secondary/60 px-4 py-6">
        <div className="mx-auto max-w-4xl">
          <HistoryNav />
          <ApprovalPendingCard
            status={status}
            fullName={profile?.full_name}
            email={profile?.email}
            checking={isFetching}
            onCheckStatus={() => {
              void queryClient.invalidateQueries({ queryKey: ["profile"] });
            }}
            onSignOut={signOut}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-secondary/60 pb-20 lg:pb-0">
      <header className="sticky top-0 z-30 border-b border-border bg-background/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4">
          <Link to="/" aria-label="Crownwealth Bank home"><Logo /></Link>
          <div className="flex items-center gap-2">
            <Link to="/dashboard/settings" aria-label="Profile settings" className="rounded-full">
              <ProfilePicture path={profile?.avatar_path} name={profile?.full_name} className="size-9" />
            </Link>
            <Button variant="ghost" size="sm" className="rounded-full" onClick={signOut}>
              <LogOut /> <span className="hidden sm:inline">Sign out</span>
            </Button>
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-6 lg:grid-cols-[15rem_minmax(0,1fr)]">
        <aside className="hidden lg:block">
          <nav aria-label="Dashboard" className="sticky top-24 space-y-1 rounded-3xl border border-border bg-card p-3 shadow-soft">
            {NAV.map(({ to, label, Icon }) => (
              <Link
                key={to}
                to={to}
                activeOptions={{ exact: true }}
                className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground data-[status=active]:bg-brand data-[status=active]:text-primary-foreground"
              >
                <Icon className="size-4 shrink-0" aria-hidden="true" />
                {label}
              </Link>
            ))}
          </nav>
        </aside>
        <main className="min-w-0 space-y-5">
          <HistoryNav />
          {blocked ? (
            <p role="alert" className="rounded-2xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
              <strong>{blocked.title}.</strong> {blocked.text}
            </p>
          ) : null}
          {hidden ? (
            <p className="rounded-3xl border border-border bg-card p-8 text-center text-sm text-muted-foreground shadow-soft">
              Your banking details are not available right now.{" "}
              <Link to="/dashboard/support" className="font-semibold text-primary underline">Contact support</Link>
            </p>
          ) : (
            <Outlet />
          )}
        </main>
      </div>

      <nav aria-label="Dashboard" className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-background/95 backdrop-blur-md lg:hidden">
        <ul className="mx-auto grid max-w-lg grid-cols-6">
          {NAV.map(({ to, short, Icon }) => (
            <li key={to}>
              <Link
                to={to}
                activeOptions={{ exact: true }}
                className="flex flex-col items-center gap-1 py-2.5 text-[10px] font-medium text-muted-foreground data-[status=active]:text-primary"
              >
                <Icon className="size-5" aria-hidden="true" />
                {short}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
