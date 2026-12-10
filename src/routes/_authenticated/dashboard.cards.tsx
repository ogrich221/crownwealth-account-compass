import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Check } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/bank/StatusBadge";
import { tierOf } from "@/components/home/Cards";
import { BankCard } from "@/components/site/BankCard";
import { RouteError, RouteNotFound, RoutePending } from "@/components/site/RouteStates";
import { supabase } from "@/integrations/supabase/client";
import { accountQuery, cardRequestsQuery, currentUserId, errorText, profileQuery, shortDate } from "@/lib/bank";
import { siteQuery } from "@/lib/site.functions";

export const Route = createFileRoute("/_authenticated/dashboard/cards")({
  staticData: { sitemap: false },
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(siteQuery),
      context.queryClient.ensureQueryData(cardRequestsQuery),
      context.queryClient.ensureQueryData(accountQuery),
    ]),
  component: CardsPage,
  pendingComponent: RoutePending,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

function CardsPage() {
  const { data: site } = useSuspenseQuery(siteQuery);
  const { data: requests } = useSuspenseQuery(cardRequestsQuery);
  const { data: profile } = useSuspenseQuery(profileQuery);
  const { data: account } = useSuspenseQuery(accountQuery);
  const queryClient = useQueryClient();
  const holder = (profile?.full_name ?? "Card holder").toUpperCase();
  const last4 = account?.account_number.slice(-4) ?? "0000";

  const request = useMutation({
    mutationFn: async (design: string) => {
      const { error } = await supabase.from("card_requests").insert({ user_id: await currentUserId(), design });
      if (error) throw error;
    },
    onSuccess: async () => {
      toast.success("Card request sent for review.");
      await queryClient.invalidateQueries({ queryKey: ["card-requests"] });
    },
    onError: (e) => toast.error(errorText(e)),
  });

  return (
    <>
      <section className="rounded-3xl border border-border bg-card p-6 shadow-soft">
        <h1 className="text-2xl font-extrabold">Card Management</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Choose a design and request it. Cards shown are design previews; a working card needs a licensed card issuer.
        </p>
        <div className="mt-6 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
          {site.cards.map((c) => {
            const open = requests.some((r) => r.design === c.name && r.status !== "rejected");
            return (
              <article key={c.id} className="flex flex-col rounded-2xl border border-border p-3">
                <BankCard design={c.style} tier={tierOf(c.name)} holder={holder} last4={last4} />
                <h2 className="mt-3 px-1 text-sm font-bold">{c.name}</h2>
                <ul className="mt-2 flex-1 space-y-1.5 px-1">
                  {c.features.map((f) => (
                    <li key={f} className="flex items-start gap-1.5 text-xs text-muted-foreground">
                      <Check className="mt-0.5 size-3.5 shrink-0 text-success" aria-hidden="true" />{f}
                    </li>
                  ))}
                </ul>
                <Button disabled={open || request.isPending} onClick={() => request.mutate(c.name)} className="mt-4 rounded-full bg-brand">
                  {open ? "Requested" : "Request card"}
                </Button>
              </article>
            );
          })}
        </div>
      </section>
      <section className="rounded-3xl border border-border bg-card p-6 shadow-soft">
        <h2 className="text-lg font-bold">My card requests</h2>
        {requests.length === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">You haven't requested a card yet.</p>
        ) : (
          <ul className="mt-3 divide-y divide-border">
            {requests.map((r) => (
              <li key={r.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">{r.design}</p>
                  <p className="text-xs text-muted-foreground">Requested {shortDate(r.created_at)}</p>
                </div>
                <StatusBadge status={r.status} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
