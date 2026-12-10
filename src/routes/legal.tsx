import { createFileRoute } from "@tanstack/react-router";
import { HistoryNav } from "@/components/site/HistoryNav";
import { SiteFooter } from "@/components/site/SiteFooter";
import { SiteHeader } from "@/components/site/SiteHeader";

export const Route = createFileRoute("/legal")({
  staticData: { sitemap: true },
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
    body: "Crownwealth Bank provides digital checking, savings, and card management services subject to applicable terms, eligibility requirements, and transaction limits. Market prices shown are indicative information from third-party sources and are not binding quotes.",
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
        <HistoryNav className="mb-8" />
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
