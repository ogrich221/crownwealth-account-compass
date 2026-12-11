import { useState } from "react";
import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import {
  ArrowDownToLine, ArrowUpFromLine, CreditCard, Receipt, Send, TrendingDown, TrendingUp, type LucideIcon,
} from "lucide-react";
import { toast } from "sonner";
import { StatusBadge } from "@/components/bank/StatusBadge";
import { TransactionDialog, type TxKind } from "@/components/bank/TransactionDialog";
import { TxList } from "@/components/bank/TxList";
import { RouteError, RouteNotFound, RoutePending } from "@/components/site/RouteStates";
import { accountQuery, profileQuery, transactionsQuery } from "@/lib/bank";
import { availableCents, formatMoney, isMoneyIn } from "@/lib/money";

export const Route = createFileRoute("/_authenticated/dashboard/")({
  staticData: { sitemap: false },
  loader: ({ context }) =>
    Promise.all([context.queryClient.ensureQueryData(accountQuery), context.queryClient.ensureQueryData(transactionsQuery)]),
  component: Overview,
  pendingComponent: RoutePending,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

function monthly(txs: { kind: string; status: string; amount_cents: number; created_at: string }[]) {
  const now = new Date();
  const months = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - (5 - i), 1);
    return { key: `${d.getFullYear()}-${d.getMonth()}`, month: d.toLocaleDateString("en-US", { month: "short" }), Income: 0, Spending: 0 };
  });
  for (const t of txs) {
    if (t.status !== "completed") continue;
    const d = new Date(t.created_at);
    const slot = months.find((m) => m.key === `${d.getFullYear()}-${d.getMonth()}`);
    if (!slot) continue;
    if (isMoneyIn(t.kind)) slot.Income += t.amount_cents / 100;
    else slot.Spending += t.amount_cents / 100;
  }
  return months;
}

function Overview() {
  const { data: profile } = useSuspenseQuery(profileQuery);
  const { data: account } = useSuspenseQuery(accountQuery);
  const { data: txs } = useSuspenseQuery(transactionsQuery);
  const [dialog, setDialog] = useState<TxKind | null>(null);

  if (!account) {
    return <p className="rounded-3xl border border-border bg-card p-8 text-center text-sm text-muted-foreground shadow-soft">Your account is being set up.</p>;
  }

  const suspended = profile?.status === "suspended";
  const chart = monthly(txs);
  const thisMonth = chart.at(-1);
  const firstName = profile?.full_name?.split(" ")[0] ?? "there";
  const actions: { label: string; Icon: LucideIcon; kind?: TxKind; to?: "/dashboard/invest" | "/dashboard/cards"; bills?: boolean }[] = [
    { label: "Deposit", Icon: ArrowDownToLine, kind: "deposit" },
    { label: "Withdraw", Icon: ArrowUpFromLine, kind: "withdrawal" },
    { label: "Transfer", Icon: Send, kind: "transfer" },
    { label: "Pay Bills", Icon: Receipt, bills: true },
    { label: "Buy", Icon: TrendingUp, to: "/dashboard/invest" },
    { label: "Sell", Icon: TrendingDown, to: "/dashboard/invest" },
    { label: "Cards", Icon: CreditCard, to: "/dashboard/cards" },
  ];
  const tile = "flex flex-col items-center gap-2 rounded-2xl border border-border bg-card px-2 py-4 text-xs font-semibold text-foreground shadow-soft transition-all hover:-translate-y-0.5 hover:border-primary";
  const tileIcon = "grid size-10 place-items-center rounded-xl bg-accent text-accent-foreground";

  return (
    <>
      <h1 className="text-2xl font-extrabold">Welcome back, {firstName}</h1>

      <section aria-label="My account" className="rounded-3xl bg-brand p-6 text-primary-foreground shadow-elegant sm:p-8">
        <div className="grid gap-6 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
          <div className="min-w-0">
            <p className="text-xs uppercase tracking-widest opacity-80">Total account balance</p>
            <p className="mt-1 font-display text-4xl font-extrabold sm:text-5xl">{formatMoney(account.balance_cents)}</p>
            <p className="mt-2 text-sm opacity-90">
              Available balance: <strong>{formatMoney(availableCents(account.balance_cents, txs))}</strong>
            </p>
          </div>
          <dl className="grid grid-cols-2 gap-x-6 gap-y-1 text-sm sm:text-right">
            <dt className="opacity-75 sm:col-span-2">Account number</dt>
            <dd className="col-span-2 font-mono text-base font-semibold tracking-wider">{account.account_number}</dd>
            <dt className="mt-2 opacity-75 sm:col-span-2">Account type</dt>
            <dd className="col-span-2 flex items-center gap-2 font-semibold sm:justify-end">
              {account.account_type}
              {account.status !== "active" ? <StatusBadge status={account.status} /> : null}
            </dd>
          </dl>
        </div>
      </section>

      <section aria-label="Quick actions" className="grid grid-cols-4 gap-3 sm:grid-cols-7">
        {actions.map(({ label, Icon, kind, to, bills }) =>
          to ? (
            <Link key={label} to={to} className={tile}>
              <span className={tileIcon}><Icon className="size-5" aria-hidden="true" /></span>
              {label}
            </Link>
          ) : (
            <button
              key={label}
              type="button"
              className={tile}
              onClick={() => {
                if (kind && suspended) toast.error("Your account is suspended, so you cannot send or receive money.");
                else if (kind) setDialog(kind);
                else if (bills) toast.info("Bill payments open once a licensed payment provider is connected.");
              }}
            >
              <span className={tileIcon}><Icon className="size-5" aria-hidden="true" /></span>
              {label}
            </button>
          ),
        )}
      </section>

      <div className="grid gap-5 xl:grid-cols-2">
        <section className="rounded-3xl border border-border bg-card p-6 shadow-soft">
          <h2 className="text-lg font-bold">Monthly financial overview</h2>
          <p className="text-sm text-muted-foreground">
            This month: {formatMoney(Math.round((thisMonth?.Income ?? 0) * 100))} in,{" "}
            {formatMoney(Math.round((thisMonth?.Spending ?? 0) * 100))} out
          </p>
          <div className="mt-4 h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chart} margin={{ top: 4, right: 4, bottom: 0, left: -12 }}>
                <CartesianGrid vertical={false} stroke="var(--border)" />
                <XAxis dataKey="month" tickLine={false} axisLine={false} fontSize={12} />
                <YAxis tickLine={false} axisLine={false} fontSize={12} />
                <Tooltip
                  formatter={(v) => `$${Number(v).toLocaleString("en-US", { minimumFractionDigits: 2 })}`}
                  contentStyle={{ borderRadius: 12, border: "1px solid var(--border)", fontSize: 12 }}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="Income" fill="var(--chart-3)" radius={[6, 6, 0, 0]} />
                <Bar dataKey="Spending" fill="var(--chart-1)" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="rounded-3xl border border-border bg-card p-6 shadow-soft">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold">Recent transactions</h2>
            <Link to="/dashboard/transactions" className="text-sm font-semibold text-primary hover:underline">View all</Link>
          </div>
          <div className="mt-2">
            <TxList txs={txs.slice(0, 6)} empty="No transactions yet. Your activity will appear here." />
          </div>
        </section>
      </div>

      <TransactionDialog kind={dialog} onClose={() => setDialog(null)} />
    </>
  );
}
