import { useState } from "react";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Plus, Trash2 } from "lucide-react";
import { showError } from "@/lib/notify";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { RouteError, RouteNotFound, RoutePending } from "@/components/site/RouteStates";
import { supabase } from "@/integrations/supabase/client";
import { currentUserId, goalsQuery } from "@/lib/bank";
import { formatMoney, parseAmountToCents } from "@/lib/money";

export const Route = createFileRoute("/_authenticated/dashboard/savings")({
  staticData: { sitemap: false },
  loader: ({ context }) => context.queryClient.ensureQueryData(goalsQuery),
  component: SavingsPage,
  pendingComponent: RoutePending,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

function SavingsPage() {
  const { data: goals } = useSuspenseQuery(goalsQuery);
  const queryClient = useQueryClient();
  const [name, setName] = useState("");
  const [target, setTarget] = useState("");
  const [topUps, setTopUps] = useState<Record<string, string>>({});
  const done = () => queryClient.invalidateQueries({ queryKey: ["goals"] });

  const add = useMutation({
    mutationFn: async () => {
      const cents = parseAmountToCents(target);
      if (name.trim().length < 2) throw new Error("Give your goal a name.");
      if (cents === null) throw new Error("Enter a valid target amount.");
      const { error } = await supabase.from("savings_goals").insert({ user_id: await currentUserId(), name: name.trim(), target_cents: cents });
      if (error) throw error;
    },
    onSuccess: async () => { setName(""); setTarget(""); await done(); },
    onError: showError,
  });
  const record = useMutation({
    mutationFn: async (goal: { id: string; saved_cents: number }) => {
      const cents = parseAmountToCents(topUps[goal.id] ?? "");
      if (cents === null) throw new Error("Enter a valid amount.");
      const { error } = await supabase.from("savings_goals").update({ saved_cents: goal.saved_cents + cents }).eq("id", goal.id);
      if (error) throw error;
      return goal.id;
    },
    onSuccess: async (id) => { setTopUps((t) => ({ ...t, [id]: "" })); await done(); },
    onError: showError,
  });
  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("savings_goals").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: done,
    onError: showError,
  });

  return (
    <>
      <section className="rounded-3xl border border-border bg-card p-6 shadow-soft">
        <h1 className="text-2xl font-extrabold">Savings Goals</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Track what you're saving toward. Goals are a planner: recording progress does not move money out of your balance.
        </p>
        <form className="mt-5 grid gap-3 sm:grid-cols-[minmax(0,1fr)_10rem_auto] sm:items-end" onSubmit={(e) => { e.preventDefault(); add.mutate(); }}>
          <div className="space-y-1.5">
            <Label htmlFor="goal-name">Goal name</Label>
            <Input id="goal-name" maxLength={60} placeholder="Emergency fund" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="goal-target">Target (USD)</Label>
            <Input id="goal-target" inputMode="decimal" placeholder="5,000" value={target} onChange={(e) => setTarget(e.target.value)} />
          </div>
          <Button type="submit" disabled={add.isPending} className="h-9 rounded-full bg-brand"><Plus /> Add goal</Button>
        </form>
      </section>

      {goals.length === 0 ? (
        <p className="rounded-3xl border border-dashed border-input p-8 text-center text-sm text-muted-foreground">No goals yet. Add your first one above.</p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {goals.map((g) => {
            const pct = Math.min(100, Math.round((g.saved_cents / g.target_cents) * 100));
            return (
              <article key={g.id} className="rounded-3xl border border-border bg-card p-6 shadow-soft">
                <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
                  <h2 className="truncate text-lg font-bold">{g.name}</h2>
                  <Button variant="ghost" size="icon" aria-label={`Delete ${g.name}`} onClick={() => remove.mutate(g.id)}><Trash2 /></Button>
                </div>
                <p className="mt-1 text-sm text-muted-foreground">
                  <strong className="text-foreground">{formatMoney(g.saved_cents)}</strong> of {formatMoney(g.target_cents)} · {pct}%
                </p>
                <Progress value={pct} className="mt-3" aria-label={`${g.name} progress`} />
                <form className="mt-4 grid grid-cols-[minmax(0,1fr)_auto] gap-2" onSubmit={(e) => { e.preventDefault(); record.mutate(g); }}>
                  <Input aria-label={`Amount saved toward ${g.name}`} inputMode="decimal" placeholder="Amount saved" value={topUps[g.id] ?? ""} onChange={(e) => setTopUps((t) => ({ ...t, [g.id]: e.target.value }))} />
                  <Button type="submit" variant="outline" className="rounded-full">Record</Button>
                </form>
              </article>
            );
          })}
        </div>
      )}
    </>
  );
}
