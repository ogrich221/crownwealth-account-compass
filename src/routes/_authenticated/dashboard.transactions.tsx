import { useState } from "react";
import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { kindLabel, TxList } from "@/components/bank/TxList";
import { RouteError, RouteNotFound, RoutePending } from "@/components/site/RouteStates";
import { transactionsQuery } from "@/lib/bank";

export const Route = createFileRoute("/_authenticated/dashboard/transactions")({
  staticData: { sitemap: false },
  loader: ({ context }) => context.queryClient.ensureQueryData(transactionsQuery),
  component: TransactionsPage,
  pendingComponent: RoutePending,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

function TransactionsPage() {
  const { data: txs } = useSuspenseQuery(transactionsQuery);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const q = search.trim().toLowerCase();
  const shown = txs.filter(
    (t) =>
      (status === "all" || t.status === status) &&
      (q === "" || `${t.description} ${kindLabel(t.kind)} ${t.counterparty ?? ""}`.toLowerCase().includes(q)),
  );
  return (
    <section className="rounded-3xl border border-border bg-card p-6 shadow-soft">
      <h1 className="text-2xl font-extrabold">Transaction History</h1>
      <div className="mt-4 grid gap-3 sm:grid-cols-[minmax(0,1fr)_12rem]">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <Input aria-label="Search transactions" placeholder="Search transactions" className="pl-9" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger aria-label="Filter by status"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            <SelectItem value="completed">Completed</SelectItem>
            <SelectItem value="pending">Pending</SelectItem>
            <SelectItem value="flagged">Under review</SelectItem>
            <SelectItem value="rejected">Rejected</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="mt-3">
        <TxList txs={shown} empty={txs.length === 0 ? "No transactions yet." : "No transactions match your search."} />
      </div>
    </section>
  );
}
