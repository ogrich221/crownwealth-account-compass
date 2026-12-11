import { useState } from "react";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Pencil, Search } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { StatusBadge } from "@/components/bank/StatusBadge";
import { kindLabel } from "@/components/bank/TxList";
import { wireDetailsOf } from "@/lib/wire";
import { RouteError, RouteNotFound, RoutePending } from "@/components/site/RouteStates";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { adminTransactionsQuery, dateTime } from "@/lib/admin";
import { normalizeIsoDateTime, toDateTimeLocalValue } from "@/lib/admin-actions";
import { adminUpdateTransaction } from "@/lib/admin-actions.functions";
import { errorText } from "@/lib/bank";
import { formatMoney } from "@/lib/money";

export const Route = createFileRoute("/_authenticated/admin/transactions")({
  staticData: { sitemap: false },
  loader: ({ context }) => context.queryClient.ensureQueryData(adminTransactionsQuery),
  component: AdminTransactionsPage,
  pendingComponent: RoutePending,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

type TxRow = Tables<"transactions"> & {
  profiles: { full_name: string | null; email: string | null } | null;
};

function EditTransactionForm({ tx, onDone }: { tx: TxRow; onDone: () => void }) {
  const queryClient = useQueryClient();
  const [description, setDescription] = useState(tx.description ?? "");
  const [dateTimeValue, setDateTimeValue] = useState(() => toDateTimeLocalValue(tx.created_at));

  const save = useMutation({
    mutationFn: async () => {
      const trimmed = description.trim();
      if (!trimmed) throw new Error("Enter a transaction narration");
      const createdAt = normalizeIsoDateTime(dateTimeValue);
      return adminUpdateTransaction({
        data: { id: tx.id, description: trimmed, createdAt },
      });
    },
    onSuccess: async () => {
      toast.success("Transaction details updated.");
      await queryClient.invalidateQueries({ queryKey: ["admin"] });
      onDone();
    },
    onError: (e) => toast.error(errorText(e)),
  });

  return (
    <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); save.mutate(); }}>
      <div className="space-y-1.5">
        <Label htmlFor="tx-narration">Narration</Label>
        <Input
          id="tx-narration"
          maxLength={200}
          required
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="tx-datetime">Date &amp; time</Label>
        <Input
          id="tx-datetime"
          type="datetime-local"
          required
          value={dateTimeValue}
          onChange={(e) => setDateTimeValue(e.target.value)}
        />
      </div>
      <Button type="submit" disabled={save.isPending} className="h-10 w-full rounded-full bg-brand">
        {save.isPending ? "Saving…" : "Save changes"}
      </Button>
    </form>
  );
}

function AdminTransactionsPage() {
  const { data: txs } = useSuspenseQuery(adminTransactionsQuery);
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("review");
  const [kind, setKind] = useState("all");
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [editing, setEditing] = useState<TxRow | null>(null);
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
    <section className="admin-glass rounded-3xl p-6">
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
            <SelectItem value="wire_out">International wires</SelectItem>
          </SelectContent>
        </Select>
      </div>
      {shown.length === 0 ? (
        <p className="mt-6 rounded-2xl border border-dashed border-input p-8 text-center text-sm text-muted-foreground">Nothing here.</p>
      ) : (
        <ul className="mt-4 divide-y divide-border">
          {shown.map((t) => {
            const open = t.status === "pending" || t.status === "flagged";
            const wire = wireDetailsOf(t.wire_details);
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
                    {wire ? (
                      <p className="mt-1 break-words text-xs text-muted-foreground">
                        Wire to {wire.recipient_name} · {wire.account} · {wire.bank_name} ({wire.swift}) · Bank address: {wire.bank_address} · {wire.country}
                      </p>
                    ) : null}
                  </div>
                  <div className="flex flex-col items-end gap-1.5">
                    <p className="text-base font-extrabold">{formatMoney(t.amount_cents)}</p>
                    <Button size="sm" variant="ghost" className="h-7 rounded-full px-2.5 text-xs" onClick={() => setEditing(t)}>
                      <Pencil className="size-3" aria-hidden="true" /> Edit
                    </Button>
                  </div>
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
      <Dialog open={editing !== null} onOpenChange={(v) => !v && setEditing(null)}>
        <DialogContent className="admin-glass-dialog rounded-3xl sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Edit transaction</DialogTitle>
            <DialogDescription>
              {editing ? `${kindLabel(editing.kind)} · ${formatMoney(editing.amount_cents)} · ${editing.profiles?.full_name ?? "Customer"}` : ""}
            </DialogDescription>
          </DialogHeader>
          {editing ? <EditTransactionForm key={editing.id} tx={editing} onDone={() => setEditing(null)} /> : null}
        </DialogContent>
      </Dialog>
    </section>
  );
}
