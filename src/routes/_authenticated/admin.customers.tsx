import { useState } from "react";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Search } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { StatusBadge } from "@/components/bank/StatusBadge";
import { RouteError, RouteNotFound, RoutePending } from "@/components/site/RouteStates";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { adminCustomersQuery } from "@/lib/admin";
import { errorText, shortDate } from "@/lib/bank";

export const Route = createFileRoute("/_authenticated/admin/customers")({
  validateSearch: z.object({ q: z.string().optional(), status: z.string().optional() }),
  loader: ({ context }) => context.queryClient.ensureQueryData(adminCustomersQuery),
  component: CustomersPage,
  pendingComponent: RoutePending,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

type Profile = Tables<"profiles">;

function actionsFor(status: string): { label: string; status: string; primary?: boolean }[] {
  if (status === "pending") return [{ label: "Approve", status: "active", primary: true }, { label: "Reject", status: "rejected" }];
  if (status === "active") return [{ label: "Suspend", status: "suspended" }];
  if (status === "suspended") return [{ label: "Reactivate", status: "active", primary: true }];
  if (status === "rejected") return [{ label: "Reopen review", status: "pending" }];
  return [];
}

function EditForm({ customer, onDone }: { customer: Profile; onDone: () => void }) {
  const queryClient = useQueryClient();
  const [form, setForm] = useState({ full_name: customer.full_name ?? "", phone: customer.phone ?? "", country: customer.country ?? "", address: customer.address ?? "" });
  const save = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("profiles").update(form).eq("id", customer.id);
      if (error) throw error;
    },
    onSuccess: async () => {
      toast.success("Customer profile saved.");
      await queryClient.invalidateQueries({ queryKey: ["admin"] });
      onDone();
    },
    onError: (e) => toast.error(errorText(e)),
  });
  return (
    <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); save.mutate(); }}>
      {([["full_name", "Full legal name"], ["phone", "Phone number"], ["country", "Country"], ["address", "Address"]] as const).map(([key, label]) => (
        <div key={key} className="space-y-1.5">
          <Label htmlFor={`edit-${key}`}>{label}</Label>
          <Input id={`edit-${key}`} value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} />
        </div>
      ))}
      <dl className="grid grid-cols-2 gap-2 rounded-2xl bg-secondary p-3 text-xs">
        <dt className="text-muted-foreground">Date of birth</dt><dd>{customer.date_of_birth ?? "—"}</dd>
        <dt className="text-muted-foreground">ID document</dt><dd>{customer.id_type ?? "—"}</dd>
        <dt className="text-muted-foreground">PIN set</dt><dd>{customer.has_pin ? "Yes" : "No"}</dd>
      </dl>
      <Button type="submit" disabled={save.isPending} className="h-10 w-full rounded-full bg-brand">Save changes</Button>
    </form>
  );
}

function CustomersPage() {
  const { data: customers } = useSuspenseQuery(adminCustomersQuery);
  const queryClient = useQueryClient();
  const params = Route.useSearch();
  const navigate = Route.useNavigate();
  const search = params.q ?? "";
  const status = params.status ?? "all";
  const setSearch = (q: string) =>
    void navigate({ to: ".", search: (prev) => ({ ...prev, q: q === "" ? undefined : q }), replace: true });
  const setStatus = (s: string) =>
    void navigate({ to: ".", search: (prev) => ({ ...prev, status: s === "all" ? undefined : s }), replace: true });
  const [editing, setEditing] = useState<Profile | null>(null);
  const q = search.trim().toLowerCase();
  const shown = customers.filter(
    (c) => (status === "all" || c.status === status) && (q === "" || `${c.full_name ?? ""} ${c.email ?? ""} ${c.phone ?? ""} ${c.country ?? ""}`.toLowerCase().includes(q)),
  );

  const setCustomerStatus = useMutation({
    mutationFn: async (v: { id: string; status: string }) => {
      const { error } = await supabase.rpc("admin_set_customer_status", { _user_id: v.id, _status: v.status });
      if (error) throw error;
    },
    onSuccess: async () => {
      toast.success("Customer updated.");
      await queryClient.invalidateQueries({ queryKey: ["admin"] });
    },
    onError: (e) => toast.error(errorText(e)),
  });

  return (
    <section className="rounded-3xl border border-border bg-card p-6 shadow-soft">
      <h1 className="text-2xl font-extrabold">All users</h1>
      <p className="mt-1 text-sm text-muted-foreground">{shown.length} of {customers.length} shown</p>
      <div className="mt-4 grid gap-3 sm:grid-cols-[minmax(0,1fr)_13rem]">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <Input aria-label="Search users" placeholder="Search by name, email, phone or country" className="pl-9" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger aria-label="Filter by status"><SelectValue /></SelectTrigger>
          <SelectContent>
            {["all", "pending", "active", "incomplete", "suspended", "rejected"].map((s) => (
              <SelectItem key={s} value={s} className="capitalize">{s === "all" ? "All statuses" : s}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      {shown.length === 0 ? (
        <p className="mt-6 rounded-2xl border border-dashed border-input p-8 text-center text-sm text-muted-foreground">No users match.</p>
      ) : (
        <ul className="mt-4 divide-y divide-border">
          {shown.map((c) => (
            <li key={c.id} className="grid gap-3 py-4 md:grid-cols-[minmax(0,1fr)_auto] md:items-center">
              <div className="min-w-0">
                <p className="flex flex-wrap items-center gap-2 text-sm font-bold">
                  <span className="truncate">{c.full_name ?? "No name yet"}</span>
                  <StatusBadge status={c.status} admin />
                </p>
                <p className="truncate text-xs text-muted-foreground">
                  {c.email} · {c.phone ?? "no phone"} · {c.country ?? "no country"} · joined {shortDate(c.created_at)}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {actionsFor(c.status).map((a) => (
                  <Button
                    key={a.label}
                    size="sm"
                    variant={a.primary ? "default" : "outline"}
                    className="rounded-full"
                    disabled={setCustomerStatus.isPending}
                    onClick={() => setCustomerStatus.mutate({ id: c.id, status: a.status })}
                  >
                    {a.label}
                  </Button>
                ))}
                <Button size="sm" variant="ghost" className="rounded-full" onClick={() => setEditing(c)}>View / edit</Button>
              </div>
            </li>
          ))}
        </ul>
      )}
      <Dialog open={editing !== null} onOpenChange={(v) => !v && setEditing(null)}>
        <DialogContent className="rounded-3xl sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Customer profile</DialogTitle>
            <DialogDescription>{editing?.email}</DialogDescription>
          </DialogHeader>
          {editing ? <EditForm key={editing.id} customer={editing} onDone={() => setEditing(null)} /> : null}
        </DialogContent>
      </Dialog>
    </section>
  );
}
