import { Link } from "@tanstack/react-router";
import { Facebook, Instagram, Linkedin, Twitter, Youtube } from "lucide-react";
import { useT } from "@/hooks/use-prefs";
import { msg } from "@/lib/i18n";
import { Logo } from "./Logo";

const COLUMNS: { title: string; links: { label: string; hash?: string }[] }[] = [
  {
    title: msg("Personal Banking"),
    links: [
      { label: msg("Checking Accounts"), hash: "checking" },
      { label: msg("Savings Accounts"), hash: "features" },
      { label: msg("Debit Cards"), hash: "cards" },
      { label: msg("Payments"), hash: "bills" },
      { label: msg("Account Benefits"), hash: "pricing" },
    ],
  },
  {
    title: msg("Investing"),
    links: [
      { label: msg("Cryptocurrency") },
      { label: msg("Stocks") },
      { label: msg("Gold") },
      { label: msg("Forex") },
      { label: msg("Market Information") },
    ],
  },
  {
    title: msg("Payments"),
    links: [
      { label: msg("Money Transfers"), hash: "features" },
      { label: msg("International Payments"), hash: "features" },
      { label: msg("Bill Payments"), hash: "bills" },
      { label: msg("Transaction History"), hash: "checking" },
    ],
  },
  {
    title: msg("Business"),
    links: [
      { label: msg("Business Banking"), hash: "pricing" },
      { label: msg("Business Accounts"), hash: "pricing" },
      { label: msg("Business Payments"), hash: "bills" },
    ],
  },
  {
    title: msg("Company"),
    links: [
      { label: msg("About Crownwealth Bank"), hash: "top" },
      { label: msg("Careers"), hash: "top" },
      { label: msg("News"), hash: "news" },
      { label: msg("Contact"), hash: "faq" },
      { label: msg("Support"), hash: "faq" },
    ],
  },
];

const SOCIAL = [
  { label: "X", Icon: Twitter },
  { label: "Facebook", Icon: Facebook },
  { label: "Instagram", Icon: Instagram },
  { label: "LinkedIn", Icon: Linkedin },
  { label: "YouTube", Icon: Youtube },
];

const LEGAL = [
  { label: msg("Privacy Policy"), hash: "privacy" },
  { label: msg("Terms and Conditions"), hash: "terms" },
  { label: msg("Cookie Policy"), hash: "cookies" },
  { label: msg("Legal Disclosures"), hash: "disclosures" },
];

const FOOTER_LINK = "text-sm text-navy-foreground/65 transition-colors hover:text-navy-foreground";

export function SiteFooter() {
  const t = useT();
  return (
    <footer className="bg-navy text-navy-foreground">
      <div className="mx-auto max-w-6xl px-4 py-14">
        <div className="grid gap-10 lg:grid-cols-[1.3fr_3fr]">
          <div>
            <Logo inverted />
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-navy-foreground/70">
              {t("Premium international digital banking. Banking that moves as fast as you do.")}
            </p>
            <ul className="mt-5 flex gap-2" aria-label={t("Social media (profiles coming soon)")}>
              {SOCIAL.map(({ label, Icon }) => (
                <li
                  key={label}
                  title={t("{name} — profile coming soon", { name: label })}
                  className="grid size-9 place-items-center rounded-full bg-navy-soft text-navy-foreground/80"
                >
                  <Icon className="size-4" aria-hidden="true" />
                  <span className="sr-only">{label}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 lg:grid-cols-5">
            {COLUMNS.map((col) => (
              <div key={col.title}>
                <h3 className="hyphens-auto break-words text-xs font-bold uppercase tracking-[0.14em] text-navy-foreground">
                  {t(col.title)}
                </h3>
                <ul className="mt-4 space-y-2.5">
                  {col.links.map((l) => (
                    <li key={l.label}>
                      {l.hash ? (
                        <Link to="/" hash={l.hash} className={FOOTER_LINK}>
                          {t(l.label)}
                        </Link>
                      ) : (
                        <Link to="/dashboard/invest" className={FOOTER_LINK}>
                          {t(l.label)}
                        </Link>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
        <div className="mt-12 border-t border-navy-foreground/10 pt-6">
          <p className="text-xs leading-relaxed text-navy-foreground/60">
            {t("Crownwealth Bank is not yet a licensed bank. Accounts and balances on this website are for demonstration and no real money is held or moved.")}
          </p>
          <div className="mt-4 flex flex-col gap-3 text-xs text-navy-foreground/60 sm:flex-row sm:items-center sm:justify-between">
            <p>{t("© 2026 Crownwealth Bank. All rights reserved.")}</p>
            <ul className="flex flex-wrap gap-x-5 gap-y-2">
              {LEGAL.map((l) => (
                <li key={l.hash}>
                  <Link to="/legal" hash={l.hash} className="hover:text-navy-foreground">
                    {t(l.label)}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </footer>
  );
}
