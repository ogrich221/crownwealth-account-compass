import { useState } from "react";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { showError } from "@/lib/notify";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { RouteError, RouteNotFound, RoutePending } from "@/components/site/RouteStates";
import { supabase } from "@/integrations/supabase/client";
import { adminAuditQuery, adminCustomersQuery, adminRolesQuery, dateTime } from "@/lib/admin";


export const Route = createFileRoute("/_authenticated/admin/system")({
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(adminRolesQuery),
      context.queryClient.ensureQueryData(adminAuditQuery),
      context.queryClient.ensureQueryData(adminCustomersQuery),
    ]),
  component: SystemPage,
  pendingComponent: RoutePending,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

function SystemPage() {
  const { data: roles } = useSuspenseQuery(adminRolesQuery);
  const { data: audit } = useSuspenseQuery(adminAuditQuery);
  const { data: people } = useSuspenseQuery(adminCustomersQuery);
  const { user } = Route.useRouteContext();
  const queryClient = useQueryClient();
  const [email, setEmail] = useState("");
  const byId = new Map(people.map((p) => [p.id, p]));
  const done = async () => { await queryClient.invalidateQueries({ queryKey: ["admin"] }); };

  const grant = useMutation({
    mutationFn: async () => {
      const target = people.find((p) => p.email?.toLowerCase() === email.trim().toLowerCase());
      if (!target) throw new Error("No one has signed up with that email yet.");
      const { error } = await supabase.from("user_roles").insert({ user_id: target.id, role: "admin" });
      if (error) throw error;
    },
    onSuccess: async () => { toast.success("Administrator added."); setEmail(""); await done(); },
    onError: showError,
  });
  const revoke = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("user_roles").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: async () => { toast.success("Administrator removed."); await done(); },
    onError: showError,
  });

  return (
    <>
      <section className="rounded-3xl border border-border bg-card p-6 shadow-soft">
        <h1 className="text-2xl font-extrabold">Administrator roles</h1>
        <form className="mt-4 grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto]" onSubmit={(e) => { e.preventDefault(); grant.mutate(); }}>
          <Input type="email" aria-label="Email of the person to make an administrator" placeholder="Email of an existing user" value={email} onChange={(e) => setEmail(e.target.value)} />
          <Button type="submit" disabled={grant.isPending} className="rounded-full bg-brand">Make administrator</Button>
        </form>
        <ul className="mt-4 divide-y divide-border">
          {roles.map((r) => {
            const p = byId.get(r.user_id);
            return (
              <li key={r.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold">{p?.full_name ?? "Administrator"}</p>
                  <p className="truncate text-xs text-muted-foreground">{p?.email}</p>
                </div>
                {r.user_id === user.id ? (
                  <span className="text-xs text-muted-foreground">You</span>
                ) : (
                  <Button size="sm" variant="outline" className="rounded-full" disabled={revoke.isPending} onClick={() => revoke.mutate(r.id)}>Remove</Button>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      <section className="rounded-3xl border border-border bg-card p-6 shadow-soft">
        <h2 className="text-xl font-extrabold">Security settings</h2>
        <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm text-muted-foreground">
          <li>Transaction PINs are stored scrambled and lock for 15 minutes after 5 wrong attempts.</li>
          <li>Transfers of $1,000 or more are held for an administrator's review.</li>
          <li>Per-transaction limits are set per account type under Website → Pricing.</li>
          <li>Password and sign-in method rules are managed in the project's user settings.</li>
        </ul>
      </section>

      <section className="rounded-3xl border border-border bg-card p-6 shadow-soft">
        <h2 className="text-xl font-extrabold">System audit log</h2>
        <p className="text-xs text-muted-foreground">Every change made by an administrator, newest first.</p>
        {audit.length === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">Nothing recorded yet.</p>
        ) : (
          <ul className="mt-3 divide-y divide-border">
            {audit.map((a) => (
              <li key={a.id} className="py-3">
                <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 text-sm">
                  <span className="min-w-0 truncate">
                    <strong>{byId.get(a.actor_id)?.full_name ?? byId.get(a.actor_id)?.email ?? "Administrator"}</strong>{" "}
                    {a.action}d {a.entity.replaceAll("_", " ")}
                  </span>
                  <span className="text-xs text-muted-foreground">{dateTime(a.created_at)}</span>
                </div>
                <p className="mt-1 break-all font-mono text-[11px] text-muted-foreground">{JSON.stringify(a.details).slice(0, 300)}</p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
