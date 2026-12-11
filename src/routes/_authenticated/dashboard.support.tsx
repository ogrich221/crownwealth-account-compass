import { useState } from "react";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { StatusBadge } from "@/components/bank/StatusBadge";
import { RouteError, RouteNotFound, RoutePending } from "@/components/site/RouteStates";
import { supabase } from "@/integrations/supabase/client";
import { currentUserId, errorText, shortDate, supportQuery } from "@/lib/bank";
import { CONTACT_EMAIL, CONTACT_MAILTO } from "@/lib/contact";

export const Route = createFileRoute("/_authenticated/dashboard/support")({
  staticData: { sitemap: false },
  loader: ({ context }) => context.queryClient.ensureQueryData(supportQuery),
  component: SupportPage,
  pendingComponent: RoutePending,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

function SupportPage() {
  const { data: requests } = useSuspenseQuery(supportQuery);
  const queryClient = useQueryClient();
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");

  const send = useMutation({
    mutationFn: async () => {
      if (subject.trim().length < 3) throw new Error("Add a short subject.");
      if (message.trim().length < 10) throw new Error("Tell us a little more so we can help.");
      const { error } = await supabase.from("support_requests").insert({
        user_id: await currentUserId(), subject: subject.trim().slice(0, 120), message: message.trim().slice(0, 2000),
      });
      if (error) throw error;
    },
    onSuccess: async () => {
      toast.success("Your request was sent.");
      setSubject(""); setMessage("");
      await queryClient.invalidateQueries({ queryKey: ["support"] });
    },
    onError: (e) => toast.error(errorText(e)),
  });

  return (
    <>
      <section className="rounded-3xl border border-border bg-card p-6 shadow-soft">
        <h1 className="text-2xl font-extrabold">Customer Support</h1>
        <p className="mt-1 text-sm text-muted-foreground">Send us a request and our team will reply here. Never include your PIN or password.</p>
        <a href={CONTACT_MAILTO} className="mt-3 inline-block break-all text-sm font-semibold text-primary hover:underline">
          {CONTACT_EMAIL}
        </a>
        <form className="mt-5 space-y-4" onSubmit={(e) => { e.preventDefault(); send.mutate(); }}>
          <div className="space-y-1.5">
            <Label htmlFor="subject">Subject</Label>
            <Input id="subject" maxLength={120} value={subject} onChange={(e) => setSubject(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="message">How can we help?</Label>
            <Textarea id="message" rows={4} maxLength={2000} value={message} onChange={(e) => setMessage(e.target.value)} />
          </div>
          <Button type="submit" disabled={send.isPending} className="h-10 rounded-full bg-brand px-7">Send request</Button>
        </form>
      </section>
      <section className="rounded-3xl border border-border bg-card p-6 shadow-soft">
        <h2 className="text-lg font-bold">My requests</h2>
        {requests.length === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">No requests yet.</p>
        ) : (
          <ul className="mt-3 space-y-3">
            {requests.map((r) => (
              <li key={r.id} className="rounded-2xl border border-border p-4">
                <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
                  <p className="truncate text-sm font-bold">{r.subject}</p>
                  <StatusBadge status={r.status} />
                </div>
                <p className="mt-1 text-xs text-muted-foreground">{shortDate(r.created_at)}</p>
                <p className="mt-2 whitespace-pre-wrap text-sm text-foreground">{r.message}</p>
                {r.reply ? (
                  <p className="mt-3 whitespace-pre-wrap rounded-xl bg-accent p-3 text-sm text-accent-foreground">
                    <strong>Crownwealth support:</strong> {r.reply}
                  </p>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
