import { createFileRoute } from "@tanstack/react-router";
import { SiteFooter } from "@/components/site/SiteFooter";
import { SiteHeader } from "@/components/site/SiteHeader";

export const Route = createFileRoute("/legal")({
  head: () => ({
    meta: [
      { title: "Legal information — Crownwealth Bank" },
      { name: "description", content: "Privacy, terms, cookies and legal disclosures for Crownwealth Bank." },
      { property: "og:title", content: "Legal information — Crownwealth Bank" },
      { property: "og:description", content: "Privacy, terms, cookies and legal disclosures for Crownwealth Bank." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: LegalPage,
});

const PENDING = "This document is being prepared by Crownwealth Bank and will be published here before the bank accepts real customers.";

const SECTIONS = [
  {
    id: "disclosures",
    title: "Legal Disclosures",
    body: "Crownwealth Bank is not yet a licensed bank. This website is a demonstration of the planned service. Accounts and balances shown are for demonstration only, no real money is held or moved, and nothing here is an offer of banking, payment, investment or trading services. Market prices are indicative information from third-party sources and are not quotes.",
  },
  { id: "privacy", title: "Privacy Policy", body: PENDING },
  { id: "terms", title: "Terms and Conditions", body: PENDING },
  { id: "cookies", title: "Cookie Policy", body: PENDING },
];

function LegalPage() {
  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <main className="mx-auto max-w-2xl px-4 py-14">
        <h1 className="text-3xl font-extrabold sm:text-4xl">Legal information</h1>
        {SECTIONS.map((s) => (
          <section key={s.id} id={s.id} className="mt-10">
            <h2 className="text-xl font-bold">{s.title}</h2>
            <p className="mt-2 text-base leading-relaxed text-muted-foreground">{s.body}</p>
          </section>
        ))}
      </main>
      <SiteFooter />
    </div>
  );
}
