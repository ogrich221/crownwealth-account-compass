import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Megaphone } from "lucide-react";
import { Assistant } from "@/components/home/Assistant";
import { Bills } from "@/components/home/Bills";
import { Cards } from "@/components/home/Cards";
import { Hero } from "@/components/home/Hero";
import { AppInstall, Checking, CtaBand, Faq, Features, News, Pricing, Stats, Steps } from "@/components/home/Sections";
import { RouteError, RouteNotFound } from "@/components/site/RouteStates";
import { SiteFooter } from "@/components/site/SiteFooter";
import { SiteHeader } from "@/components/site/SiteHeader";
import { useT } from "@/hooks/use-prefs";
import { siteQuery } from "@/lib/site.functions";

const DESCRIPTION =
  "Smart, secure, and beautifully simple banking designed around your everyday life. Open a Crownwealth Bank account in four steps.";

export const Route = createFileRoute("/")({
  staticData: { sitemap: true },
  loader: ({ context }) => context.queryClient.ensureQueryData(siteQuery),
  head: () => ({
    meta: [
      { title: "Crownwealth Bank — Banking That Moves As Fast As You Do" },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: "Crownwealth Bank — Banking That Moves As Fast As You Do" },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

function Index() {
  const { data: site } = useSuspenseQuery(siteQuery);
  const t = useT();
  const banner = site.text["promo_banner"];
  return (
    <div className="min-h-screen bg-background">
      {banner ? (
        <p className="flex items-center justify-center gap-2 bg-navy px-4 py-2 text-center text-xs font-medium text-navy-foreground">
          <Megaphone className="size-3.5 shrink-0" aria-hidden="true" />
          {t(banner)}
        </p>
      ) : null}
      <SiteHeader />
      <main>
        <Hero text={site.text} />
        <Stats stats={site.stats} />
        <Checking />
        <Features features={site.features} />
        <Steps />
        <Cards cards={site.cards} />
        <Bills bills={site.bills} />
        <Assistant />
        <Pricing plans={site.plans} />
        <AppInstall />
        <News articles={site.articles} />
        <Faq faqs={site.faqs} />
        <CtaBand />
      </main>
      <SiteFooter />
    </div>
  );
}
