import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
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

function AdminHome() {
  const { data: customers } = useSuspenseQuery(adminCustomersQuery);
  const { data: txs } = useSuspenseQuery(adminTransactionsQuery);
  const { data: audit } = useSuspenseQuery(adminAuditQuery);
  const names = new Map(customers.map((c) => [c.id, c.full_name ?? c.email ?? "Unknown"]));
  const count = (s: string) => customers.filter((c) => c.status === s).length;
  const sum = (kind: string) => txs.filter((t) => t.kind === kind && t.status === "completed").reduce((a, t) => a + t.amount_cents, 0);
  const tiles = [
    { label: "Total registered customers", value: String(customers.length) },
    { label: "Active accounts", value: String(count("active")) },
    { label: "Pending applications", value: String(count("pending")) },
    { label: "Suspended accounts", value: String(count("suspended")) },
  ];
  const overview = [
    { label: "Awaiting review", value: String(txs.filter((t) => t.status === "pending").length) },
    { label: "Flagged", value: String(txs.filter((t) => t.status === "flagged").length) },
    { label: "Deposits completed", value: formatMoney(sum("deposit")) },
    { label: "Withdrawals completed", value: formatMoney(sum("withdrawal")) },
    { label: "Transfers completed", value: formatMoney(sum("transfer_out")) },
  ];
  return (
    <>
      <h1 className="text-2xl font-extrabold">Main dashboard</h1>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {tiles.map((t) => (
          <div key={t.label} className="rounded-3xl border border-border bg-card p-5 shadow-soft">
            <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">{t.label}</p>
            <p className="mt-2 font-display text-3xl font-extrabold">{t.value}</p>
          </div>
        ))}
      </div>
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
