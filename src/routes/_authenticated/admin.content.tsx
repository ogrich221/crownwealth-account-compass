import { createFileRoute } from "@tanstack/react-router";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ContentEditor, type ContentDef } from "@/components/admin/ContentEditor";
import { ICON_NAMES } from "@/lib/icons";

export const Route = createFileRoute("/_authenticated/admin/content")({
  component: ContentPage,
});

const SORT = { key: "sort", label: "Position (lower shows first)", type: "number" } as const;

const DEFS: ContentDef[] = [
  {
    table: "site_content", title: "Homepage text", singular: "text", titleKey: "key", subtitleKey: "value",
    description: "hero_headline and hero_description fill the top of the homepage. promo_banner shows a promotional banner above the menu; leave it empty to hide it.",
    fields: [{ key: "key", label: "Name", type: "text" }, { key: "value", label: "Text", type: "textarea" }],
  },
  {
    table: "site_stats", title: "Statistics", singular: "statistic", titleKey: "label", subtitleKey: "value",
    description: "Only enter verified figures. A statistic with no value shows as “To be confirmed” on the homepage.",
    fields: [
      { key: "label", label: "Label", type: "text" },
      { key: "value", label: "Verified figure", type: "text", hint: "Leave empty until the figure is verified." },
      { key: "note", label: "Note shown while empty", type: "text" },
      SORT,
    ],
  },
  {
    table: "features", title: "Features", singular: "feature", titleKey: "title", subtitleKey: "description",
    description: "The banking features shown on the homepage.",
    fields: [
      { key: "title", label: "Title", type: "text" },
      { key: "description", label: "Description", type: "textarea" },
      { key: "icon", label: "Icon", type: "select", options: ICON_NAMES },
      SORT,
    ],
  },
  {
    table: "pricing_plans", title: "Pricing", singular: "account type", titleKey: "name", subtitleKey: "limits",
    description: "Account types, fees and limits. These are shown to customers before they sign up, and the per-transaction limit is enforced on every transaction.",
    fields: [
      { key: "name", label: "Account name", type: "text" },
      { key: "monthly_fee_cents", label: "Monthly maintenance fee (USD)", type: "money" },
      { key: "transfer_fee", label: "Transfer fees", type: "text" },
      { key: "card_fee", label: "Card fees", type: "text" },
      { key: "benefits", label: "Benefits (one per line)", type: "lines" },
      { key: "limits", label: "Account limits (shown to customers)", type: "text" },
      { key: "per_transaction_limit_cents", label: "Per-transaction limit enforced (USD)", type: "money" },
      { key: "eligibility", label: "Eligibility requirements", type: "text" },
      { key: "highlighted", label: "Highlight as most popular", type: "bool" },
      SORT,
    ],
  },
  {
    table: "articles", title: "Articles", singular: "article", titleKey: "title", subtitleKey: "category",
    description: "Financial news and education articles.",
    fields: [
      { key: "title", label: "Title", type: "text" },
      { key: "category", label: "Category", type: "text" },
      { key: "excerpt", label: "Short description", type: "textarea" },
      { key: "body", label: "Article text", type: "textarea" },
      { key: "image_url", label: "Image web address (optional)", type: "text" },
      { key: "published", label: "Published", type: "bool" },
    ],
  },
  {
    table: "faqs", title: "FAQs", singular: "question", titleKey: "question", subtitleKey: "answer",
    description: "Frequently asked questions. The assistant also answers from these.",
    fields: [{ key: "question", label: "Question", type: "text" }, { key: "answer", label: "Answer", type: "textarea" }, SORT],
  },
  {
    table: "bill_categories", title: "Bill categories", singular: "bill category", titleKey: "name", subtitleKey: "field_label",
    description: "Categories in the bill payment centre.",
    fields: [
      { key: "name", label: "Name", type: "text" },
      { key: "icon", label: "Icon", type: "select", options: ICON_NAMES },
      { key: "field_label", label: "What the customer enters", type: "text" },
      { key: "enabled", label: "Shown on the website", type: "bool" },
      SORT,
    ],
  },
  {
    table: "card_designs", title: "Card designs", singular: "card design", titleKey: "name", subtitleKey: "tagline",
    description: "Virtual and physical card designs customers can request.",
    fields: [
      { key: "name", label: "Card name", type: "text" },
      { key: "style", label: "Design", type: "select", options: ["classic", "premium", "black", "elite"] },
      { key: "tagline", label: "Tagline", type: "text" },
      { key: "features", label: "Features (one per line)", type: "lines" },
      { key: "enabled", label: "Available to request", type: "bool" },
      SORT,
    ],
  },
];

function ContentPage() {
  return (
    <section className="rounded-3xl border border-border bg-card p-6 shadow-soft">
      <h1 className="text-2xl font-extrabold">Website management</h1>
      <Tabs defaultValue="site_content" className="mt-4">
        <div className="overflow-x-auto">
          <TabsList className="h-auto rounded-full">
            {DEFS.map((d) => <TabsTrigger key={d.table} value={d.table} className="rounded-full">{d.title}</TabsTrigger>)}
          </TabsList>
        </div>
        {DEFS.map((d) => (
          <TabsContent key={d.table} value={d.table} className="pt-4"><ContentEditor def={d} /></TabsContent>
        ))}
      </Tabs>
    </section>
  );
}
