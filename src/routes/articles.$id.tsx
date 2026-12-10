import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { RouteError, RouteNotFound } from "@/components/site/RouteStates";
import { HistoryNav } from "@/components/site/HistoryNav";
import { SiteFooter } from "@/components/site/SiteFooter";
import { SiteHeader } from "@/components/site/SiteHeader";
import { articleQuery } from "@/lib/site.functions";

export const Route = createFileRoute("/articles/$id")({
  staticData: { sitemap: true },
  loader: ({ context, params }) => context.queryClient.ensureQueryData(articleQuery(params.id)),
  head: ({ loaderData }) => ({
    meta: loaderData
      ? [
          { title: `${loaderData.title} — Crownwealth Bank` },
          { name: "description", content: loaderData.excerpt },
          { property: "og:title", content: loaderData.title },
          { property: "og:description", content: loaderData.excerpt },
          { property: "og:type", content: "article" },
          { name: "twitter:card", content: "summary" },
        ]
      : [{ title: "Article — Crownwealth Bank" }, { name: "robots", content: "noindex" }],
  }),
  component: ArticlePage,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

function ArticlePage() {
  const { id } = Route.useParams();
  const { data: article } = useSuspenseQuery(articleQuery(id));
  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <main className="mx-auto max-w-2xl px-4 py-14">
        <HistoryNav className="mb-6" />
        <Link to="/" hash="news" className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline">
          <ArrowLeft className="size-4" aria-hidden="true" /> All articles
        </Link>
        <p className="mt-8 text-xs font-semibold uppercase tracking-widest text-muted-foreground">{article.category}</p>
        <h1 className="mt-2 text-3xl font-extrabold sm:text-4xl">{article.title}</h1>
        <p className="mt-3 text-lg text-muted-foreground">{article.excerpt}</p>
        {article.image_url ? (
          <img src={article.image_url} alt="" className="mt-8 aspect-[16/9] w-full rounded-2xl object-cover" />
        ) : null}
        <div className="mt-8 whitespace-pre-wrap text-base leading-relaxed text-foreground">{article.body}</div>
      </main>
      <SiteFooter />
    </div>
  );
}
