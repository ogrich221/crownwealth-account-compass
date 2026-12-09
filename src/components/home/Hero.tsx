import { Link } from "@tanstack/react-router";
import {
  ArrowDownLeft, ArrowRight, ArrowUpRight, Home, Lock, Receipt, Send, ShieldCheck, Smartphone, UserCheck, Wallet,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { BankCard } from "@/components/site/BankCard";
import { useT } from "@/hooks/use-prefs";
import { msg } from "@/lib/i18n";
import type { SiteData } from "@/lib/site.functions";

const TRUST = [
  { Icon: Lock, label: msg("PIN on every money move") },
  { Icon: ShieldCheck, label: msg("Large transfers reviewed") },
  { Icon: UserCheck, label: msg("Identity checked before approval") },
];

function DashboardPreview() {
  const t = useT();
  const rows = [
    { Icon: ArrowDownLeft, name: t("Salary"), amount: "+$4,200.00", tone: "text-success" },
    { Icon: Receipt, name: t("Electricity"), amount: "-$86.40", tone: "text-foreground" },
    { Icon: Send, name: t("Transfer to savings"), amount: "-$300.00", tone: "text-foreground" },
  ];
  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-soft" aria-hidden="true">
      <div className="flex items-center gap-1.5 border-b border-border bg-secondary px-3 py-2">
        <span className="size-2 rounded-full bg-destructive/60" />
        <span className="size-2 rounded-full bg-warning" />
        <span className="size-2 rounded-full bg-success" />
        <span className="ml-2 truncate rounded-md bg-background px-2 py-0.5 text-[10px] text-muted-foreground">
          crownwealth — dashboard preview
        </span>
      </div>
      <div className="grid grid-cols-[3.25rem_minmax(0,1fr)] sm:grid-cols-[8.5rem_minmax(0,1fr)]">
        <div className="bg-navy p-2.5 text-navy-foreground sm:p-3">
          {[Home, Wallet, Send, Receipt].map((Icon, i) => (
            <div
              key={i}
              className={`mb-1 flex items-center gap-2 rounded-lg px-2 py-1.5 text-[11px] ${i === 0 ? "bg-navy-soft" : "opacity-70"}`}
            >
              <Icon className="size-3.5 shrink-0" />
              <span className="hidden sm:inline">{[t("Home"), t("Accounts"), t("Send"), t("Bills")][i]}</span>
            </div>
          ))}
        </div>
        <div className="min-w-0 p-3 sm:p-4">
          <div className="rounded-xl bg-brand p-4 text-primary-foreground">
            <p className="text-[10px] uppercase tracking-widest opacity-80">{t("Total balance")}</p>
            <p className="mt-1 font-display text-2xl font-extrabold">$24,860.50</p>
            <p className="mt-1 inline-flex items-center gap-1 text-[11px] opacity-90">
              <ArrowUpRight className="size-3" /> $1,240.00 {t("this month")}
            </p>
          </div>
          <ul className="mt-3 space-y-2">
            {rows.map(({ Icon, name, amount, tone }) => (
              <li key={name} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 text-xs">
                <span className="grid size-7 place-items-center rounded-lg bg-accent text-accent-foreground">
                  <Icon className="size-3.5" />
                </span>
                <span className="truncate text-foreground">{name}</span>
                <span className={`font-semibold ${tone}`}>{amount}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

export function Hero({ text }: { text: SiteData["text"] }) {
  const t = useT();
  const source = text["hero_headline"] ?? "Banking That Moves As Fast As You Do.";
  const headline = t(source);
  const description = t(text["hero_description"] ?? "");
  // Colour the middle of the default headline the way the brand does; custom headlines render plain.
  const match = /^(Banking That )(Moves As Fast)( As You Do\.)$/.exec(headline);

  return (
    <section id="top" className="relative overflow-hidden bg-soft">
      <div className="pointer-events-none absolute -right-32 -top-32 size-[28rem] rounded-full bg-primary-glow/10 blur-3xl" />
      <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 pb-16 pt-12 lg:grid-cols-[1.05fr_1fr] lg:pb-24 lg:pt-20">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full border border-border bg-background px-3 py-1 text-xs font-medium text-muted-foreground shadow-soft">
            <span className="size-1.5 rounded-full bg-primary" /> {t("Premium International Digital Banking")}
          </span>
          <h1 className="mt-5 text-4xl font-extrabold leading-[1.08] text-foreground sm:text-5xl lg:text-6xl">
            {match ? (
              <>
                {match[1]}
                <span className="text-brand">{match[2]}</span>
                {match[3]}
              </>
            ) : (
              headline
            )}
          </h1>
          <p className="mt-5 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
            {description}
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Button asChild size="lg" className="h-12 rounded-full bg-brand px-7 text-base shadow-elegant">
              <Link to="/open-account">
                {t("Open Free Account")} <ArrowRight />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="h-12 rounded-full px-7 text-base">
              <Link to="/" hash="app">
                <Smartphone /> {t("Get the App")}
              </Link>
            </Button>
          </div>
          <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-3">
            {TRUST.map(({ Icon, label }) => (
              <li key={label} className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                <Icon className="size-4 text-primary" aria-hidden="true" />
                {t(label)}
              </li>
            ))}
          </ul>
        </div>
        <div className="relative mx-auto mb-10 w-full max-w-md lg:max-w-none">
          <p className="mb-2 text-right text-[11px] text-muted-foreground">{t("Illustration with sample figures")}</p>
          <DashboardPreview />
          <div className="float-slow absolute -bottom-10 -right-2 w-48 [--tilt:-6deg] sm:-right-6 sm:w-60">
            <BankCard design="classic" tier="Classic" />
          </div>
        </div>
      </div>
    </section>
  );
}
