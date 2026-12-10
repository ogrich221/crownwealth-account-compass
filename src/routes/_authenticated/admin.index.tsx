import { useState } from "react";
import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronRight, FileText, LifeBuoy, ListOrdered, Search, ShieldCheck, Users, Wallet, type LucideIcon } from "lucide-react";
import { StatusBadge } from "@/components/bank/StatusBadge";
import { Input } from "@/components/ui/input";
import { RouteError, RouteNotFound, RoutePending } from "@/components/site/RouteStates";
import { adminAuditQuery, adminCustomersQuery, adminTransactionsQuery, dateTime } from "@/lib/admin";
import { formatMoney } from "@/lib/money";

export const Route = createFileRoute("/_authenticated/admin/")({
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(adminCustomersQuery),
      context.queryClient.ensureQueryData(adminTransactionsQuery),
      context.queryClient.ensureQueryData(adminAuditQuery),
    ]),
  component: AdminHome,
  pendingComponent: RoutePending,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

const SHORTCUTS: { to: string; label: string; hint: string; Icon: LucideIcon }[] = [
  { to: "/admin/customers", label: "Users", hint: "Approve, suspend and edit", Icon: Users },
  { to: "/admin/accounts", label: "Accounts", hint: "Balances, types and freezes", Icon: Wallet },
  { to: "/admin/transactions", label: "Transactions", hint: "Review, approve and flag", Icon: ListOrdered },
  { to: "/admin/requests", label: "Support & cards", hint: "Answer requests", Icon: LifeBuoy },
  { to: "/admin/content", label: "Website", hint: "Edit homepage content", Icon: FileText },
  { to: "/admin/system", label: "Roles & audit", hint: "Security and history", Icon: ShieldCheck },
];

const USERS_SHOWN = 8;

function AdminHome() {
  const { data: customers } = useSuspenseQuery(adminCustomersQuery);
  const { data: txs } = useSuspenseQuery(adminTransactionsQuery);
  const { data: audit } = useSuspenseQuery(adminAuditQuery);
  const [search, setSearch] = useState("");
  const names = new Map(customers.map((c) => [c.id, c.full_name ?? c.email ?? "Unknown"]));
  const count = (s: string) => customers.filter((c) => c.status === s).length;
  const sum = (kind: string) => txs.filter((t) => t.kind === kind && t.status === "completed").reduce((a, t) => a + t.amount_cents, 0);
  const tiles: { label: string; value: number; status?: string }[] = [
    { label: "All users", value: customers.length },
    { label: "Active accounts", value: count("active"), status: "active" },
    { label: "Pending applications", value: count("pending"), status: "pending" },
    { label: "Suspended accounts", value: count("suspended"), status: "suspended" },
  ];
  const overview = [
    { label: "Awaiting review", value: String(txs.filter((t) => t.status === "pending").length) },
    { label: "Flagged", value: String(txs.filter((t) => t.status === "flagged").length) },
    { label: "Deposits completed", value: formatMoney(sum("deposit")) },
    { label: "Withdrawals completed", value: formatMoney(sum("withdrawal")) },
    { label: "Transfers completed", value: formatMoney(sum("transfer_out")) },
  ];
  const q = search.trim().toLowerCase();
  const matches = customers.filter(
    (c) => q === "" || `${c.full_name ?? ""} ${c.email ?? ""} ${c.phone ?? ""} ${c.country ?? ""}`.toLowerCase().includes(q),
  );
  return (
    <>
      <h1 className="text-2xl font-extrabold">Administrator dashboard</h1>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {tiles.map((t) => (
          <Link
            key={t.label}
            to="/admin/customers"
            search={t.status ? { status: t.status } : {}}
            className="min-w-0 rounded-3xl border border-border bg-card p-5 shadow-soft transition-colors hover:border-primary"
          >
            <p className="break-words text-xs font-semibold uppercase tracking-widest text-muted-foreground">{t.label}</p>
            <p className="mt-2 font-display text-3xl font-extrabold">{t.value}</p>
          </Link>
        ))}
      </div>

      <nav aria-label="Sections" className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        {SHORTCUTS.map(({ to, label, hint, Icon }) => (
          <Link
            key={to}
            to={to}
            className="grid min-w-0 grid-cols-[auto_minmax(0,1fr)] items-center gap-3 rounded-2xl border border-border bg-card p-4 shadow-soft transition-colors hover:border-primary"
          >
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-accent text-primary">
              <Icon className="size-5" aria-hidden="true" />
            </span>
            <span className="min-w-0">
              <span className="block truncate text-sm font-bold">{label}</span>
              <span className="block truncate text-xs text-muted-foreground">{hint}</span>
            </span>
          </Link>
        ))}
      </nav>

      <section className="rounded-3xl border border-border bg-card p-6 shadow-soft">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
          <h2 className="text-lg font-bold">Find a user</h2>
          <Link to="/admin/customers" className="text-sm font-semibold text-primary hover:underline">View all {customers.length}</Link>
        </div>
        <div className="relative mt-3">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <Input aria-label="Find a user" placeholder="Search by name, email, phone or country" className="pl-9" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        {matches.length === 0 ? (
          <p className="mt-4 text-sm text-muted-foreground">{customers.length === 0 ? "No users have signed up yet." : "No users match."}</p>
        ) : (
          <ul className="mt-2 divide-y divide-border">
            {matches.slice(0, USERS_SHOWN).map((c) => (
              <li key={c.id}>
                <Link
                  to="/admin/customers"
                  search={{ q: c.email ?? c.full_name ?? undefined }}
                  className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-3 rounded-xl px-2 py-3 hover:bg-secondary"
                >
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-bold">{c.full_name ?? "No name yet"}</span>
                    <span className="block truncate text-xs text-muted-foreground">{c.email}</span>
                  </span>
                  <StatusBadge status={c.status} admin />
                  <ChevronRight className="size-4 text-muted-foreground rtl:rotate-180" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        )}
        {matches.length > USERS_SHOWN ? (
          <p className="mt-3 text-xs text-muted-foreground">Showing {USERS_SHOWN} of {matches.length}. Type to narrow the list.</p>
        ) : null}
      </section>

      <div className="grid gap-5 lg:grid-cols-[1fr_1.4fr]">
        <section className="rounded-3xl border border-border bg-card p-6 shadow-soft">
          <h2 className="text-lg font-bold">Transaction overview</h2>
          <p className="text-xs text-muted-foreground">Most recent {txs.length} transactions</p>
          <dl className="mt-4 divide-y divide-border">
            {overview.map((o) => (
              <div key={o.label} className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 py-2.5 text-sm">
                <dt className="text-muted-foreground">{o.label}</dt>
                <dd className="font-bold">{o.value}</dd>
              </div>
            ))}
          </dl>
        </section>
        <section className="rounded-3xl border border-border bg-card p-6 shadow-soft">
          <h2 className="text-lg font-bold">Recent activities</h2>
          {audit.length === 0 ? (
            <p className="mt-3 text-sm text-muted-foreground">No administrator activity recorded yet.</p>
          ) : (
            <ul className="mt-3 divide-y divide-border">
              {audit.slice(0, 8).map((a) => (
                <li key={a.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 py-2.5 text-sm">
                  <span className="min-w-0 truncate">
                    <strong>{names.get(a.actor_id) ?? "Administrator"}</strong> {a.action}d {a.entity.replaceAll("_", " ")}
                  </span>
                  <span className="text-xs text-muted-foreground">{dateTime(a.created_at)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
