import { useState } from "react";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { showError } from "@/lib/notify";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { StatusBadge } from "@/components/bank/StatusBadge";
import { RouteError, RouteNotFound, RoutePending } from "@/components/site/RouteStates";
import { supabase } from "@/integrations/supabase/client";
import { adminCardRequestsQuery, adminSupportQuery, dateTime } from "@/lib/admin";


export const Route = createFileRoute("/_authenticated/admin/requests")({
  loader: ({ context }) =>
    Promise.all([context.queryClient.ensureQueryData(adminSupportQuery), context.queryClient.ensureQueryData(adminCardRequestsQuery)]),
  component: RequestsPage,
  pendingComponent: RoutePending,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

function RequestsPage() {
  const { data: support } = useSuspenseQuery(adminSupportQuery);
  const { data: cards } = useSuspenseQuery(adminCardRequestsQuery);
  const queryClient = useQueryClient();
  const [replies, setReplies] = useState<Record<string, string>>({});
  const done = async () => {
    toast.success("Saved.");
    await queryClient.invalidateQueries({ queryKey: ["admin"] });
  };

  const answer = useMutation({
    mutationFn: async (v: { id: string; close?: boolean }) => {
      const reply = replies[v.id]?.trim();
      if (!v.close && !reply) throw new Error("Write a reply first.");
      const { error } = await supabase
        .from("support_requests")
        .update(v.close ? { status: "closed" } : { status: "answered", reply: reply ?? "" })
        .eq("id", v.id);
      if (error) throw error;
    },
    onSuccess: done,
    onError: showError,
  });
  const decide = useMutation({
    mutationFn: async (v: { id: string; status: "approved" | "rejected" }) => {
      const { error } = await supabase.from("card_requests").update({ status: v.status }).eq("id", v.id);
      if (error) throw error;
    },
    onSuccess: done,
    onError: showError,
  });

  return (
    <>
      <section className="rounded-3xl border border-border bg-card p-6 shadow-soft">
        <h1 className="text-2xl font-extrabold">Customer support requests</h1>
        {support.length === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">No support requests yet.</p>
        ) : (
          <ul className="mt-4 space-y-3">
            {support.map((r) => (
              <li key={r.id} className="rounded-2xl border border-border p-4">
                <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
                  <p className="truncate text-sm font-bold">{r.subject}</p>
                  <StatusBadge status={r.status} admin />
                </div>
                <p className="truncate text-xs text-muted-foreground">{r.profiles?.full_name ?? "Unknown"} · {r.profiles?.email} · {dateTime(r.created_at)}</p>
                <p className="mt-2 whitespace-pre-wrap text-sm">{r.message}</p>
                {r.reply ? <p className="mt-3 whitespace-pre-wrap rounded-xl bg-accent p-3 text-sm text-accent-foreground"><strong>Reply:</strong> {r.reply}</p> : null}
                {r.status !== "closed" ? (
                  <div className="mt-3 space-y-2">
                    <Textarea aria-label={`Reply to ${r.subject}`} rows={2} maxLength={2000} placeholder="Write a reply…" value={replies[r.id] ?? ""} onChange={(e) => setReplies((s) => ({ ...s, [r.id]: e.target.value }))} />
                    <div className="flex gap-2">
                      <Button size="sm" className="rounded-full" disabled={answer.isPending} onClick={() => answer.mutate({ id: r.id })}>Send reply</Button>
                      <Button size="sm" variant="outline" className="rounded-full" disabled={answer.isPending} onClick={() => answer.mutate({ id: r.id, close: true })}>Close</Button>
                    </div>
                  </div>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </section>
      <section className="rounded-3xl border border-border bg-card p-6 shadow-soft">
        <h2 className="text-xl font-extrabold">Card requests</h2>
        {cards.length === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">No card requests yet.</p>
        ) : (
          <ul className="mt-3 divide-y divide-border">
            {cards.map((c) => (
              <li key={c.id} className="grid gap-3 py-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
                <div className="min-w-0">
                  <p className="flex flex-wrap items-center gap-2 text-sm font-bold">{c.design} <StatusBadge status={c.status} admin /></p>
                  <p className="truncate text-xs text-muted-foreground">{c.profiles?.full_name ?? "Unknown"} · {c.profiles?.email} · {dateTime(c.created_at)}</p>
                </div>
                {c.status === "pending" ? (
                  <div className="flex gap-2">
                    <Button size="sm" className="rounded-full" disabled={decide.isPending} onClick={() => decide.mutate({ id: c.id, status: "approved" })}>Approve</Button>
                    <Button size="sm" variant="outline" className="rounded-full" disabled={decide.isPending} onClick={() => decide.mutate({ id: c.id, status: "rejected" })}>Reject</Button>
                  </div>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
