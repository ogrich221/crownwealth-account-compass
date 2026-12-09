import { useState } from "react";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Search } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { StatusBadge } from "@/components/bank/StatusBadge";
import { RouteError, RouteNotFound, RoutePending } from "@/components/site/RouteStates";
import { supabase } from "@/integrations/supabase/client";
import { adminAccountsQuery, adminPlansQuery } from "@/lib/admin";
import { errorText } from "@/lib/bank";
import { formatMoney } from "@/lib/money";

export const Route = createFileRoute("/_authenticated/admin/accounts")({
  loader: ({ context }) =>
    Promise.all([context.queryClient.ensureQueryData(adminAccountsQuery), context.queryClient.ensureQueryData(adminPlansQuery)]),
  component: AccountsPage,
  pendingComponent: RoutePending,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

function AccountsPage() {
  const { data: accounts } = useSuspenseQuery(adminAccountsQuery);
  const { data: plans } = useSuspenseQuery(adminPlansQuery);
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const q = search.trim().toLowerCase();
  const shown = accounts.filter((a) => q === "" || `${a.account_number} ${a.profiles?.full_name ?? ""} ${a.profiles?.email ?? ""}`.toLowerCase().includes(q));

  const update = useMutation({
    mutationFn: async (v: { id: string; status?: string; account_type?: string }) => {
      const { id, ...patch } = v;
      const { error } = await supabase.from("accounts").update(patch).eq("id", id);
      if (error) throw error;
    },
    onSuccess: async () => {
      toast.success("Account updated.");
      await queryClient.invalidateQueries({ queryKey: ["admin"] });
    },
    onError: (e) => toast.error(errorText(e)),
  });

  return (
    <section className="rounded-3xl border border-border bg-card p-6 shadow-soft">
      <h1 className="text-2xl font-extrabold">Account management</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Change an account's type or freeze it. Balances only change through reviewed transactions. Account types and their limits are edited under Website → Pricing.
      </p>
      <div className="relative mt-4">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
        <Input aria-label="Search accounts" placeholder="Search by account number, name or email" className="pl-9" value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>
      {shown.length === 0 ? (
        <p className="mt-6 rounded-2xl border border-dashed border-input p-8 text-center text-sm text-muted-foreground">No accounts yet. An account is created when an application is approved.</p>
      ) : (
        <ul className="mt-4 divide-y divide-border">
          {shown.map((a) => (
            <li key={a.id} className="grid gap-3 py-4 md:grid-cols-[minmax(0,1fr)_auto] md:items-center">
              <div className="min-w-0">
                <p className="flex flex-wrap items-center gap-2 text-sm font-bold">
                  <span className="font-mono">{a.account_number}</span>
                  <StatusBadge status={a.status} admin />
                </p>
                <p className="truncate text-xs text-muted-foreground">
                  {a.profiles?.full_name ?? "Unknown"} · {a.profiles?.email} · balance {formatMoney(a.balance_cents)}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Select value={a.account_type} onValueChange={(v) => update.mutate({ id: a.id, account_type: v })}>
                  <SelectTrigger aria-label="Account type" className="h-8 w-44"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {[...new Set([...plans, a.account_type])].map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}
                  </SelectContent>
                </Select>
                <Button size="sm" variant="outline" className="rounded-full" disabled={update.isPending}
                  onClick={() => update.mutate({ id: a.id, status: a.status === "active" ? "frozen" : "active" })}>
                  {a.status === "active" ? "Freeze" : "Unfreeze"}
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
