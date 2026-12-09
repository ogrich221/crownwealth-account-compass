import { Link } from "@tanstack/react-router";
import { Facebook, Instagram, Linkedin, Twitter, Youtube } from "lucide-react";
import { Logo } from "./Logo";

const COLUMNS: { title: string; links: { label: string; hash: string }[] }[] = [
  {
    title: "Personal Banking",
    links: [
      { label: "Checking Accounts", hash: "checking" },
      { label: "Savings Accounts", hash: "features" },
      { label: "Debit Cards", hash: "cards" },
      { label: "Payments", hash: "bills" },
      { label: "Account Benefits", hash: "pricing" },
    ],
  },
  {
    title: "Investing",
    links: [
      { label: "Cryptocurrency", hash: "invest" },
      { label: "Stocks", hash: "invest" },
      { label: "Gold", hash: "invest" },
      { label: "Forex", hash: "invest" },
      { label: "Market Information", hash: "invest" },
    ],
  },
  {
    title: "Payments",
    links: [
      { label: "Money Transfers", hash: "features" },
      { label: "International Payments", hash: "features" },
      { label: "Bill Payments", hash: "bills" },
      { label: "Transaction History", hash: "checking" },
    ],
  },
  {
    title: "Business",
    links: [
      { label: "Business Banking", hash: "pricing" },
      { label: "Business Accounts", hash: "pricing" },
      { label: "Business Payments", hash: "bills" },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "About Crownwealth Bank", hash: "top" },
      { label: "Careers", hash: "top" },
      { label: "News", hash: "news" },
      { label: "Contact", hash: "faq" },
      { label: "Support", hash: "faq" },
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
  { label: "Privacy Policy", hash: "privacy" },
  { label: "Terms and Conditions", hash: "terms" },
  { label: "Cookie Policy", hash: "cookies" },
  { label: "Legal Disclosures", hash: "disclosures" },
];

export function SiteFooter() {
  return (
    <footer className="bg-navy text-navy-foreground">
      <div className="mx-auto max-w-6xl px-4 py-14">
        <div className="grid gap-10 lg:grid-cols-[1.3fr_3fr]">
          <div>
            <Logo inverted />
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-navy-foreground/70">
              Premium international digital banking. Banking that moves as fast as you do.
            </p>
            <ul className="mt-5 flex gap-2" aria-label="Social media (profiles coming soon)">
              {SOCIAL.map(({ label, Icon }) => (
                <li
                  key={label}
                  title={`${label} — profile coming soon`}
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
                <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-navy-foreground">
                  {col.title}
                </h3>
                <ul className="mt-4 space-y-2.5">
                  {col.links.map((l) => (
                    <li key={l.label}>
                      <Link
                        to="/"
                        hash={l.hash}
                        className="text-sm text-navy-foreground/65 transition-colors hover:text-navy-foreground"
                      >
                        {l.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
        <div className="mt-12 border-t border-navy-foreground/10 pt-6">
          <p className="text-xs leading-relaxed text-navy-foreground/60">
            Crownwealth Bank is not yet a licensed bank. Accounts and balances on this website are
            for demonstration and no real money is held or moved.
          </p>
          <div className="mt-4 flex flex-col gap-3 text-xs text-navy-foreground/60 sm:flex-row sm:items-center sm:justify-between">
            <p>© 2026 Crownwealth Bank. All rights reserved.</p>
            <ul className="flex flex-wrap gap-x-5 gap-y-2">
              {LEGAL.map((l) => (
                <li key={l.hash}>
                  <Link to="/legal" hash={l.hash} className="hover:text-navy-foreground">
                    {l.label}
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
