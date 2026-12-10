import { useState } from "react";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Search, Trash2, UserPlus } from "lucide-react";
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
import { adminCustomersQuery, adminPlansQuery } from "@/lib/admin";
import { createUserSchema } from "@/lib/admin-actions";
import { adminCreateUser, adminDeleteUser } from "@/lib/admin-actions.functions";
import { errorText, shortDate } from "@/lib/bank";

export const Route = createFileRoute("/_authenticated/admin/customers")({
  validateSearch: z.object({ q: z.string().optional(), status: z.string().optional() }),
  loader: ({ context }) =>
    Promise.all([context.queryClient.ensureQueryData(adminCustomersQuery), context.queryClient.ensureQueryData(adminPlansQuery)]),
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

function CreateUserForm({ plans, onDone }: { plans: string[]; onDone: () => void }) {
  const queryClient = useQueryClient();
  const [form, setForm] = useState({
    full_name: "",
    email: "",
    password: "",
    phone: "",
    country: "",
    address: "",
    status: "active" as "active" | "pending",
    account_type: plans[0] ?? "Everyday Account",
  });

  const create = useMutation({
    mutationFn: async () => {
      const parsed = createUserSchema.safeParse(form);
      if (!parsed.success) throw new Error(parsed.error.issues[0]?.message ?? "Invalid user details");
      return adminCreateUser({ data: parsed.data });
    },
    onSuccess: async (res) => {
      toast.success(res.accountNumber ? `User created with account ${res.accountNumber}.` : "User created.");
      await queryClient.invalidateQueries({ queryKey: ["admin"] });
      onDone();
    },
    onError: (e) => toast.error(errorText(e)),
  });

  return (
    <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); create.mutate(); }}>
      <div className="space-y-1.5">
        <Label htmlFor="create-full-name">Full legal name</Label>
        <Input id="create-full-name" required value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="create-email">Email address</Label>
        <Input id="create-email" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="create-password">Temporary password</Label>
        <Input id="create-password" type="password" required minLength={8} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="create-phone">Phone</Label>
          <Input id="create-phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="create-country">Country</Label>
          <Input id="create-country" value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} />
        </div>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="create-address">Address</Label>
        <Input id="create-address" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label>Initial status</Label>
          <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v === "pending" ? "pending" : "active" })}>
            <SelectTrigger aria-label="Initial status"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="active">Active (creates account)</SelectItem>
              <SelectItem value="pending">Pending review</SelectItem>
            </SelectContent>
          </Select>
        </div>
        {form.status === "active" ? (
          <div className="space-y-1.5">
            <Label>Account type</Label>
            <Select value={form.account_type} onValueChange={(v) => setForm({ ...form, account_type: v })}>
              <SelectTrigger aria-label="Account type"><SelectValue /></SelectTrigger>
              <SelectContent>
                {[...new Set([form.account_type, ...plans])].map((p) => (
                  <SelectItem key={p} value={p}>{p}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        ) : null}
      </div>
      <Button type="submit" disabled={create.isPending} className="h-10 w-full rounded-full bg-brand">
        {create.isPending ? "Creating…" : "Create user"}
      </Button>
    </form>
  );
}

function CustomersPage() {
  const { data: customers } = useSuspenseQuery(adminCustomersQuery);
  const { data: plans } = useSuspenseQuery(adminPlansQuery);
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
  const [creating, setCreating] = useState(false);
  const [deleting, setDeleting] = useState<Profile | null>(null);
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

  const removeCustomer = useMutation({
    mutationFn: async (userId: string) => adminDeleteUser({ data: { userId } }),
    onSuccess: async () => {
      toast.success("User deleted.");
      setDeleting(null);
      await queryClient.invalidateQueries({ queryKey: ["admin"] });
    },
    onError: (e) => toast.error(errorText(e)),
  });

  return (
    <section className="rounded-3xl border border-border bg-card p-6 shadow-soft">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold">All users</h1>
          <p className="mt-1 text-sm text-muted-foreground">{shown.length} of {customers.length} shown</p>
        </div>
        <Button className="rounded-full bg-brand" onClick={() => setCreating(true)}>
          <UserPlus className="size-4" aria-hidden="true" /> Create user
        </Button>
      </div>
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
                <Button size="sm" variant="ghost" className="rounded-full text-destructive hover:text-destructive" onClick={() => setDeleting(c)}>
                  <Trash2 className="size-4" aria-hidden="true" /> Delete
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}
      <Dialog open={creating} onOpenChange={setCreating}>
        <DialogContent className="rounded-3xl sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Create user</DialogTitle>
            <DialogDescription>Create a verified customer profile and optionally open an active account.</DialogDescription>
          </DialogHeader>
          {creating ? <CreateUserForm plans={plans} onDone={() => setCreating(false)} /> : null}
        </DialogContent>
      </Dialog>
      <Dialog open={editing !== null} onOpenChange={(v) => !v && setEditing(null)}>
        <DialogContent className="rounded-3xl sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Customer profile</DialogTitle>
            <DialogDescription>{editing?.email}</DialogDescription>
          </DialogHeader>
          {editing ? <EditForm key={editing.id} customer={editing} onDone={() => setEditing(null)} /> : null}
        </DialogContent>
      </Dialog>
      <Dialog open={deleting !== null} onOpenChange={(v) => !v && setDeleting(null)}>
        <DialogContent className="rounded-3xl sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Delete user</DialogTitle>
            <DialogDescription>
              Permanently delete {deleting?.full_name || deleting?.email}? This removes their login, profile, accounts, and transaction history.
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" className="rounded-full" onClick={() => setDeleting(null)}>Cancel</Button>
            <Button
              variant="destructive"
              className="rounded-full"
              disabled={removeCustomer.isPending}
              onClick={() => deleting && removeCustomer.mutate(deleting.id)}
            >
              {removeCustomer.isPending ? "Deleting…" : "Delete user"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </section>
  );
}
