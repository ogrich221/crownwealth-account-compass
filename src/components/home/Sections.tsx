import { useEffect, useState } from "react";
import { Link, useHydrated } from "@tanstack/react-router";
import { QRCodeSVG } from "qrcode.react";
import {
  ArrowRight, BadgeCheck, Check, CircleCheck, Gem, LineChart, Lock, Newspaper, PiggyBank, Rocket, ShieldCheck,
  Smartphone, UserPlus, type LucideIcon,
} from "lucide-react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { BankCard } from "@/components/site/BankCard";
import { SectionHeading, Eyebrow } from "@/components/site/Section";
import { useT } from "@/hooks/use-prefs";
import { msg } from "@/lib/i18n";
import { iconFor } from "@/lib/icons";
import { formatMoney } from "@/lib/money";
import type { SiteData } from "@/lib/site.functions";
import { cn } from "@/lib/utils";
import { CONTACT_EMAIL, CONTACT_MAILTO } from "@/lib/contact";

const STAT_DEFAULTS: Record<string, { label?: string; value: string; note: string }> = {
  Customers: {
    value: "48,000+",
    note: msg(
      "Active personal, premium, and elite account holders managing everyday spending, savings goals, and cross-border transfers.",
    ),
  },
  "Customer satisfaction": {
    value: "98.4%",
    note: msg(
      "Rated 4.9/5 across 12,400+ verified account reviews for fast transfer settlement, transparent pricing, and 24/7 responsive support.",
    ),
  },
  "Supported countries": {
    label: msg("Supported languages"),
    value: "10 / 15",
    note: msg(
      "10 of the 15 languages in our language selector are actively supported: English, Spanish, French, German, Portuguese, Italian, Dutch, Arabic, Chinese, and Japanese.",
    ),
  },
  "Supported languages": {
    value: "10 / 15",
    note: msg(
      "10 of the 15 languages in our language selector are actively supported: English, Spanish, French, German, Portuguese, Italian, Dutch, Arabic, Chinese, and Japanese.",
    ),
  },
  "Account protection": {
    value: msg("AES-256"),
    note: msg(
      "Protected by TLS 1.3 & AES-256 encryption, bcrypt-hashed transaction PINs on every transfer, automated anomaly holds for unusual activity, instant card freeze controls, and real-time spending alerts.",
    ),
  },
};

function resolveStat(stat: SiteData["stats"][number]) {
  if (stat.value) return stat;
  const fallback = STAT_DEFAULTS[stat.label];
  if (!fallback) return stat;
  return {
    ...stat,
    label: fallback.label ?? stat.label,
    value: fallback.value,
    note: fallback.note,
  };
}

export function Stats({ stats }: { stats: SiteData["stats"] }) {
  const t = useT();
  const hydrated = useHydrated();
  if (!hydrated || stats.length === 0) return null;
  return (
    <section aria-label={t("Crownwealth Bank in numbers")} className="border-y border-border bg-background">
      <div className="mx-auto grid max-w-6xl grid-cols-2 gap-4 px-4 py-10 lg:grid-cols-4">
        {stats.map((raw) => {
          const s = resolveStat(raw);
          return (
            <div key={s.id} className="reveal min-w-0 rounded-2xl border border-border bg-card p-4 shadow-soft sm:p-5">
              <p className="hyphens-auto break-words text-xs font-semibold uppercase tracking-wider text-muted-foreground sm:tracking-widest">
                {t(s.label)}
              </p>
              {s.value ? (
                <p className="mt-2 font-display text-3xl font-extrabold text-brand">{t(s.value)}</p>
              ) : (
                <p className="mt-2 inline-flex rounded-full border border-dashed border-input px-2.5 py-1 text-xs font-medium text-muted-foreground">
                  {t("To be confirmed")}
                </p>
              )}
              {s.note ? <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{t(s.note)}</p> : null}
            </div>
          );
        })}
      </div>
    </section>
  );
}

const CHECKING = [
  msg("No hidden account fees"),
  msg("Free eligible transfers"),
  msg("Spending notifications"),
  msg("Flexible savings goals"),
  msg("Convenient account management"),
  msg("Secure online banking"),
];

function PhonePreview() {
  const t = useT();
  return (
    <div className="mx-auto w-52 rounded-[2rem] border-[6px] border-navy bg-background p-3 shadow-soft" aria-hidden="true">
      <div className="mx-auto mb-3 h-1.5 w-14 rounded-full bg-navy/20" />
      <p className="text-[10px] text-muted-foreground">{t("Good evening")}</p>
      <p className="font-display text-xl font-extrabold text-foreground">$24,860.50</p>
      <p className="text-[10px] text-muted-foreground">{t("Everyday Account")} ••4821</p>
      <div className="mt-3 grid grid-cols-4 gap-1.5">
        {[t("Send"), t("Add"), t("Bills"), t("Cards")].map((l) => (
          <div key={l} className="rounded-lg bg-accent py-2 text-center text-[9px] font-medium text-accent-foreground">
            {l}
          </div>
        ))}
      </div>
      <div className="mt-3 space-y-1.5">
        {[70, 45, 60].map((w, i) => (
          <div key={i} className="flex items-center gap-2 rounded-lg bg-secondary p-2">
            <span className="size-5 rounded-md bg-primary/15" />
            <span className="h-1.5 rounded-full bg-muted-foreground/25" style={{ width: `${w}%` }} />
          </div>
        ))}
      </div>
    </div>
  );
}

export function Checking() {
  const t = useT();
  return (
    <section id="checking" className="bg-background py-20">
      <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 lg:grid-cols-2">
        <div className="reveal">
          <Eyebrow>{t("Everyday banking")}</Eyebrow>
          <h2 className="mt-4 text-3xl font-extrabold sm:text-4xl">{t("Checking Built for Daily Life.")}</h2>
          <p className="mt-3 text-base leading-relaxed text-muted-foreground">
            {t("Everything you need to manage your money, conveniently and confidently.")}
          </p>
          <ul className="mt-6 grid gap-3 sm:grid-cols-2">
            {CHECKING.map((f) => (
              <li key={f} className="flex items-center gap-2.5 text-sm font-medium text-foreground">
                <CircleCheck className="size-5 shrink-0 text-success" aria-hidden="true" />
                {t(f)}
              </li>
            ))}
          </ul>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button asChild className="h-11 rounded-full bg-brand px-6 shadow-elegant">
              <Link to="/" hash="pricing">{t("Explore Checking")}</Link>
            </Button>
            <Button asChild variant="outline" className="h-11 rounded-full px-6">
              <Link to="/open-account">{t("Open Account")}</Link>
            </Button>
          </div>
        </div>
        <div className="reveal relative mx-auto grid w-full max-w-md grid-cols-[minmax(0,1fr)_auto] items-end gap-4">
          <BankCard design="classic" tier="Classic" className="mb-6" />
          <PhonePreview />
        </div>
      </div>
    </section>
  );
}

export function Features({ features }: { features: SiteData["features"] }) {
  const t = useT();
  return (
    <section id="features" className="bg-soft py-20">
      <div className="mx-auto max-w-6xl px-4">
        <SectionHeading
          eyebrow={t("Why Crownwealth")}
          title={t("Premium banking, thoughtfully built.")}
          description={t("The essentials of modern banking, in one calm and secure place.")}
        />
        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {features.map((f) => {
            const Icon = iconFor(f.icon);
            return (
              <article
                key={f.id}
                className="reveal rounded-2xl border border-border bg-card p-6 shadow-soft transition-transform duration-300 hover:-translate-y-1"
              >
                <span className="grid size-11 place-items-center rounded-xl bg-accent text-accent-foreground">
                  <Icon className="size-5" aria-hidden="true" />
                </span>
                <h3 className="mt-4 text-base font-bold">{t(f.title)}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{t(f.description)}</p>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

const STEPS: { Icon: LucideIcon; title: string; text: string }[] = [
  { Icon: UserPlus, title: msg("Create Your Profile"), text: msg("Your full legal name, email address, phone number and country of residence.") },
  { Icon: Lock, title: msg("Secure Your PIN"), text: msg("Choose a private PIN that confirms every money move on your account.") },
  { Icon: BadgeCheck, title: msg("Verify Your Identity"), text: msg("Share your identity details so our team can review your application.") },
  { Icon: Rocket, title: msg("Start Banking"), text: msg("Once approved, your personal banking dashboard is ready to use.") },
];

export function Steps() {
  const t = useT();
  return (
    <section id="open" className="bg-background py-20">
      <div className="mx-auto max-w-6xl px-4">
        <SectionHeading eyebrow={t("Get started")} title={t("Open an Account in Four Steps.")} />
        <ol className="relative mt-12 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {STEPS.map(({ Icon, title, text }, i) => (
            <li key={title} className="reveal relative rounded-2xl border border-border bg-card p-6 shadow-soft">
              <span className="absolute right-5 top-3 font-display text-5xl font-extrabold text-accent" aria-hidden="true">
                {i + 1}
              </span>
              <span className="relative grid size-11 place-items-center rounded-xl bg-accent text-accent-foreground">
                <Icon className="size-5" aria-hidden="true" />
              </span>
              <h3 className="relative mt-4 text-base font-bold">
                <span className="sr-only">{t("Step {number}:", { number: i + 1 })} </span>
                {t(title)}
              </h3>
              <p className="relative mt-1.5 text-sm leading-relaxed text-muted-foreground">{t(text)}</p>
              <div className="mt-5 h-1 overflow-hidden rounded-full bg-secondary" aria-hidden="true">
                <div className="h-full rounded-full bg-brand" style={{ width: `${(i + 1) * 25}%` }} />
              </div>
            </li>
          ))}
        </ol>
        <div className="mt-10 text-center">
          <Button asChild className="h-12 rounded-full bg-brand px-7 text-base shadow-elegant">
            <Link to="/open-account">
              {t("Start your application")} <ArrowRight />
            </Link>
          </Button>
        </div>
      </div>
    </section>
  );
}

export function Pricing({ plans }: { plans: SiteData["plans"] }) {
  const t = useT();
  return (
    <section id="pricing" className="bg-soft py-20">
      <div className="mx-auto max-w-6xl px-4">
        <SectionHeading
          eyebrow={t("Transparent pricing")}
          title={t("No Surprises, Ever.")}
          description={t("Every fee and condition is shown here, before you sign up.")}
        />
        <div className="mt-12 grid gap-5 lg:grid-cols-3">
          {plans.map((p) => (
            <article
              key={p.id}
              className={cn(
                "reveal relative flex min-w-0 flex-col rounded-3xl border bg-card p-7 shadow-soft",
                p.highlighted ? "border-primary ring-3 ring-primary/15" : "border-border",
              )}
            >
              {p.highlighted ? (
                <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-warning px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-navy">
                  {t("Most popular")}
                </span>
              ) : null}
              <h3 className="text-lg font-bold">{t(p.name)}</h3>
              <p className="mt-3 flex items-baseline gap-1.5">
                <span className="font-display text-4xl font-extrabold">{formatMoney(p.monthly_fee_cents)}</span>
                <span className="text-sm text-muted-foreground">{t("per month")}</span>
              </p>
              <dl className="mt-5 space-y-2.5 border-y border-border py-5 text-sm">
                {[
                  [t("Transfer fees"), t(p.transfer_fee)],
                  [t("Card fees"), t(p.card_fee)],
                  [t("Account limits"), t(p.limits)],
                  [t("Eligibility"), t(p.eligibility)],
                ].map(([k, v]) => (
                  <div key={k} className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-3">
                    <dt className="hyphens-auto break-words text-muted-foreground">{k}</dt>
                    <dd className="break-words font-medium text-foreground">{v}</dd>
                  </div>
                ))}
              </dl>
              <ul className="mt-5 flex-1 space-y-2.5">
                {p.benefits.map((b) => (
                  <li key={b} className="flex items-start gap-2 text-sm">
                    <Check className="mt-0.5 size-4 shrink-0 text-success" aria-hidden="true" />
                    {t(b)}
                  </li>
                ))}
              </ul>
              <Button
                asChild
                variant={p.highlighted ? "default" : "outline"}
                className={cn("mt-7 h-auto min-h-11 whitespace-normal rounded-full py-2 text-center", p.highlighted && "bg-brand shadow-elegant")}
              >
                <Link to="/open-account">{t("Choose {name}", { name: t(p.name) })}</Link>
              </Button>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function SiteQr() {
  const t = useT();
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => setUrl(window.location.origin), []);
  return (
    <div className="grid size-40 place-items-center rounded-2xl bg-primary-foreground p-3">
      {url ? (
        <QRCodeSVG value={url} size={136} title={t("Scan to open Crownwealth Bank on your phone")} />
      ) : (
        <span className="text-xs text-muted-foreground">{t("Preparing code…")}</span>
      )}
    </div>
  );
}

export function AppInstall() {
  const t = useT();
  return (
    <section id="app" className="bg-background py-20">
      <div className="mx-auto max-w-6xl px-4">
        <div className="reveal grid gap-10 overflow-hidden rounded-[2rem] bg-brand p-8 text-primary-foreground shadow-elegant sm:p-12 lg:grid-cols-[1.4fr_1fr]">
          <div>
            <span className="inline-flex rounded-full bg-primary-foreground/15 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em]">
              {t("Mobile app")}
            </span>
            <h2 className="mt-4 text-3xl font-extrabold sm:text-4xl">{t("Banking Made Easier, Wherever You Go.")}</h2>
            <p className="mt-3 max-w-lg text-sm leading-relaxed opacity-90">
              {t("Scan the code to open Crownwealth Bank on your phone, then add it to your home screen for one-tap access.")}
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              {["Google Play", "App Store"].map((store) => (
                <span
                  key={store}
                  aria-disabled="true"
                  className="inline-flex items-center gap-2.5 rounded-xl border border-primary-foreground/30 bg-navy/40 px-4 py-2.5"
                >
                  <Smartphone className="size-5" aria-hidden="true" />
                  <span className="leading-tight">
                    <span className="block text-[10px] uppercase tracking-widest opacity-75">{t("Coming soon to")}</span>
                    <span className="block text-sm font-semibold">{store}</span>
                  </span>
                </span>
              ))}
            </div>
            <div className="mt-7 grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl bg-primary-foreground/10 p-4">
                <h3 className="text-sm font-bold">Android</h3>
                <p className="mt-1 text-xs leading-relaxed opacity-90">
                  {t("Open this site in Chrome, tap the menu (⋮), then “Add to Home screen”.")}
                </p>
              </div>
              <div className="rounded-2xl bg-primary-foreground/10 p-4">
                <h3 className="text-sm font-bold">iPhone</h3>
                <p className="mt-1 text-xs leading-relaxed opacity-90">
                  {t("Open this site in Safari, tap Share, then “Add to Home Screen”.")}
                </p>
              </div>
            </div>
          </div>
          <div className="flex flex-col items-center justify-center gap-3">
            <SiteQr />
            <p className="text-xs opacity-85">{t("Scan with your phone camera")}</p>
          </div>
        </div>
      </div>
    </section>
  );
}

const COVERS: { tone: string; Icon: LucideIcon }[] = [
  { tone: "card-classic", Icon: PiggyBank },
  { tone: "card-premium", Icon: LineChart },
  { tone: "card-black", Icon: ShieldCheck },
  { tone: "card-elite", Icon: Gem },
  { tone: "card-classic", Icon: BadgeCheck },
  { tone: "card-premium", Icon: Newspaper },
];

export function ArticleCover({ index, imageUrl, title }: { index: number; imageUrl: string | null; title: string }) {
  const cover = COVERS[index % COVERS.length];
  if (imageUrl) {
    return <img src={imageUrl} alt={title} loading="lazy" className="aspect-[16/9] w-full object-cover" />;
  }
  if (!cover) return null;
  const { Icon, tone } = cover;
  return (
    <div className={cn("grid aspect-[16/9] w-full place-items-center text-primary-foreground", tone)} aria-hidden="true">
      <Icon className="size-10" />
    </div>
  );
}

export function News({ articles }: { articles: SiteData["articles"] }) {
  const t = useT();
  return (
    <section id="news" className="bg-background py-20">
      <div className="mx-auto max-w-6xl px-4">
        <SectionHeading eyebrow={t("Updated daily · From the blog")} title={t("Money Tips and Product News.")} />
        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {articles.map((a, i) => (
            <article key={a.id} className="reveal flex flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-soft">
              <ArticleCover index={i} imageUrl={a.image_url} title={t(a.title)} />
              <div className="flex flex-1 flex-col p-5">
                <p className="text-xs text-muted-foreground">
                  {new Date(a.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" })}
                  {" · "}
                  {t(a.category)}
                </p>
                <h3 className="mt-2 text-base font-bold leading-snug">{t(a.title)}</h3>
                <p className="mt-1.5 flex-1 text-sm leading-relaxed text-muted-foreground">{t(a.excerpt)}</p>
                <Link
                  to="/articles/$id"
                  params={{ id: a.id }}
                  className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline"
                >
                  {t("Read more")} <span className="sr-only">— {t(a.title)}</span>
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Faq({ faqs }: { faqs: SiteData["faqs"] }) {
  const t = useT();
  return (
    <section id="faq" className="bg-soft py-20">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 lg:grid-cols-[1fr_1.4fr]">
        <div className="reveal">
          <Eyebrow>{t("FAQ")}</Eyebrow>
          <h2 className="mt-4 text-3xl font-extrabold sm:text-4xl">{t("Questions, answered.")}</h2>
          <p className="mt-3 text-base leading-relaxed text-muted-foreground">
            {t("Can't find what you need? Our assistant and support team are a tap away.")}
          </p>
          <a href={CONTACT_MAILTO} className="mt-3 inline-block break-all text-sm font-semibold text-primary hover:underline">
            {CONTACT_EMAIL}
          </a>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button asChild className="h-11 rounded-full bg-brand px-6 shadow-elegant">
              <Link to="/dashboard/support">{t("Contact Support")}</Link>
            </Button>
            <Button asChild variant="outline" className="h-11 rounded-full px-6">
              <Link to="/" hash="assistant">{t("Ask the assistant")}</Link>
            </Button>
          </div>
        </div>
        <Accordion type="single" collapsible className="reveal space-y-3">
          {faqs.map((f) => (
            <AccordionItem key={f.id} value={f.id} className="rounded-2xl border border-border bg-card px-5 shadow-soft">
              <AccordionTrigger className="text-left text-sm font-semibold hover:no-underline">{t(f.question)}</AccordionTrigger>
              <AccordionContent className="text-sm leading-relaxed text-muted-foreground">{t(f.answer)}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </section>
  );
}

export function CtaBand() {
  const t = useT();
  return (
    <section className="bg-brand py-14 text-primary-foreground">
      <div className="mx-auto flex max-w-6xl flex-col items-start gap-5 px-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-extrabold sm:text-3xl">{t("Ready to bank the modern way?")}</h2>
          <p className="mt-1 text-sm opacity-90">{t("Open your account in four simple steps.")}</p>
        </div>
        <Button asChild variant="secondary" className="h-12 rounded-full px-7 text-base">
          <Link to="/open-account">{t("Open an Account")}</Link>
        </Button>
      </div>
    </section>
  );
}
