import { useState } from "react";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Search } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { StatusBadge } from "@/components/bank/StatusBadge";
import { kindLabel } from "@/components/bank/TxList";
import { RouteError, RouteNotFound, RoutePending } from "@/components/site/RouteStates";
import { supabase } from "@/integrations/supabase/client";
import { adminTransactionsQuery, dateTime } from "@/lib/admin";
import { errorText } from "@/lib/bank";
import { formatMoney } from "@/lib/money";

export const Route = createFileRoute("/_authenticated/admin/transactions")({
  loader: ({ context }) => context.queryClient.ensureQueryData(adminTransactionsQuery),
  component: AdminTransactionsPage,
  pendingComponent: RoutePending,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

function AdminTransactionsPage() {
  const { data: txs } = useSuspenseQuery(adminTransactionsQuery);
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("review");
  const [kind, setKind] = useState("all");
  const [notes, setNotes] = useState<Record<string, string>>({});
  const q = search.trim().toLowerCase();
  const shown = txs.filter(
    (t) =>
      (status === "all" || (status === "review" ? t.status === "pending" || t.status === "flagged" : t.status === status)) &&
      (kind === "all" || t.kind === kind) &&
      (q === "" || `${t.profiles?.full_name ?? ""} ${t.profiles?.email ?? ""} ${t.description} ${t.counterparty ?? ""}`.toLowerCase().includes(q)),
  );

  const review = useMutation({
    mutationFn: async (v: { id: string; action: "approve" | "reject" | "flag" }) => {
      const note = notes[v.id]?.trim();
      const { error } = await supabase.rpc("admin_review_transaction", { _id: v.id, _action: v.action, ...(note ? { _note: note } : {}) });
      if (error) throw error;
    },
    onSuccess: async () => {
      toast.success("Transaction updated.");
      await queryClient.invalidateQueries({ queryKey: ["admin"] });
    },
    onError: (e) => toast.error(errorText(e)),
  });

  return (
    <section className="rounded-3xl border border-border bg-card p-6 shadow-soft">
      <h1 className="text-2xl font-extrabold">Transaction management</h1>
      <div className="mt-4 grid gap-3 md:grid-cols-[minmax(0,1fr)_12rem_12rem]">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <Input aria-label="Search transactions" placeholder="Search by customer, description or account" className="pl-9" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger aria-label="Filter by status"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="review">Needs review</SelectItem>
            <SelectItem value="flagged">Flagged</SelectItem>
            <SelectItem value="pending">Pending</SelectItem>
            <SelectItem value="completed">Completed</SelectItem>
            <SelectItem value="rejected">Rejected</SelectItem>
            <SelectItem value="all">All statuses</SelectItem>
          </SelectContent>
        </Select>
        <Select value={kind} onValueChange={setKind}>
          <SelectTrigger aria-label="Filter by type"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All types</SelectItem>
            <SelectItem value="deposit">Deposits</SelectItem>
            <SelectItem value="withdrawal">Withdrawals</SelectItem>
            <SelectItem value="transfer_out">Transfers sent</SelectItem>
            <SelectItem value="transfer_in">Transfers received</SelectItem>
          </SelectContent>
        </Select>
      </div>
      {shown.length === 0 ? (
        <p className="mt-6 rounded-2xl border border-dashed border-input p-8 text-center text-sm text-muted-foreground">Nothing here.</p>
      ) : (
        <ul className="mt-4 divide-y divide-border">
          {shown.map((t) => {
            const open = t.status === "pending" || t.status === "flagged";
            return (
              <li key={t.id} className="py-4">
                <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
                  <div className="min-w-0">
                    <p className="flex flex-wrap items-center gap-2 text-sm font-bold">
                      {kindLabel(t.kind)} <StatusBadge status={t.status} admin />
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {t.profiles?.full_name ?? "Unknown"} · {t.profiles?.email} · {dateTime(t.created_at)}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {t.description || "No description"}{t.counterparty ? ` · to/from ${t.counterparty}` : ""}{t.admin_note ? ` · note: ${t.admin_note}` : ""}
                    </p>
                  </div>
                  <p className="text-base font-extrabold">{formatMoney(t.amount_cents)}</p>
                </div>
                {open ? (
                  <div className="mt-3 grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto]">
                    <Input aria-label="Review note" placeholder="Note (optional)" maxLength={200} value={notes[t.id] ?? ""} onChange={(e) => setNotes((n) => ({ ...n, [t.id]: e.target.value }))} />
                    <div className="flex gap-2">
                      <Button size="sm" className="rounded-full" disabled={review.isPending} onClick={() => review.mutate({ id: t.id, action: "approve" })}>Approve</Button>
                      <Button size="sm" variant="outline" className="rounded-full" disabled={review.isPending} onClick={() => review.mutate({ id: t.id, action: "reject" })}>Reject</Button>
                      {t.status === "pending" ? (
                        <Button size="sm" variant="ghost" className="rounded-full" disabled={review.isPending} onClick={() => review.mutate({ id: t.id, action: "flag" })}>Flag</Button>
                      ) : null}
                    </div>
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
