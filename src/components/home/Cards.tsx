import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BankCard } from "@/components/site/BankCard";
import { SectionHeading } from "@/components/site/Section";
import { useT } from "@/hooks/use-prefs";
import type { SiteData } from "@/lib/site.functions";
import { cn } from "@/lib/utils";

export function tierOf(name: string): string {
  return name.replace("Crownwealth ", "").replace(" Card", "");
}

export function Cards({ cards }: { cards: SiteData["cards"] }) {
  const t = useT();
  const [selectedId, setSelectedId] = useState(cards[0]?.id ?? "");
  const selected = cards.find((c) => c.id === selectedId) ?? cards[0];

  return (
    <section id="cards" className="bg-background py-20">
      <div className="mx-auto max-w-6xl px-4">
        <SectionHeading
          eyebrow={t("Cards")}
          title={t("Pick a Card That Fits Your Style.")}
          description={t("Virtual or physical, in four distinctive designs. Tap a card to see what it offers.")}
        />
        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4" role="radiogroup" aria-label={t("Card design")}>
          {cards.map((c, i) => {
            const active = c.id === selected?.id;
            return (
              <button
                key={c.id}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setSelectedId(c.id)}
                className={cn(
                  "reveal rounded-3xl border p-3 text-left transition-all duration-300 hover:-translate-y-1.5 focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring",
                  active ? "border-primary bg-accent shadow-elegant" : "border-border bg-card shadow-soft",
                )}
              >
                <BankCard design={c.style} tier={tierOf(c.name)} last4={["4821", "7710", "3095", "6402"][i % 4] ?? "4821"} />
                <span className="mt-3 block px-1 text-sm font-bold text-foreground">{t(c.name)}</span>
                <span className="block px-1 pb-1 text-xs text-muted-foreground">{t(c.tagline)}</span>
              </button>
            );
          })}
        </div>
        {selected ? (
          <div className="mt-8 grid items-center gap-6 rounded-3xl border border-border bg-card p-6 shadow-soft sm:grid-cols-[minmax(0,1fr)_auto] sm:p-8">
            <div className="min-w-0">
              <h3 className="text-lg font-bold">{t(selected.name)}</h3>
              <ul className="mt-3 grid gap-2 sm:grid-cols-3">
                {selected.features.map((f) => (
                  <li key={f} className="flex items-start gap-2 text-sm text-muted-foreground">
                    <Check className="mt-0.5 size-4 shrink-0 text-success" aria-hidden="true" />
                    {t(f)}
                  </li>
                ))}
              </ul>
            </div>
            <Button asChild className="h-11 rounded-full bg-brand px-6 shadow-elegant">
              <Link to="/dashboard/cards">{t("Request this card")}</Link>
            </Button>
          </div>
        ) : null}
      </div>
    </section>
  );
}
