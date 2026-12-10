import { createFileRoute } from "@tanstack/react-router";
import { getRouterInstance } from "@tanstack/react-start";
import {
  isSitemapRouteIncluded,
  sitemapPathForLocation,
  sitemapStaticPaths,
  sitemapXML,
  type SitemapEntry,
} from "@/lib/sitemap";

const BASE_URL = "https://crownwealthbank.online";
const ARTICLE_ROUTE_ID = "/articles/$id";
const PAGE_SIZE = 1000;

export const Route = createFileRoute("/sitemap.xml")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      GET: async () => {
        const router = await getRouterInstance();
        const entries: SitemapEntry[] = sitemapStaticPaths(router).map((path) => ({ path }));

        // Published articles, read as a visitor would: every batch must succeed.
        if (isSitemapRouteIncluded(router.routesById[ARTICLE_ROUTE_ID])) {
          const { publicClient } = await import("@/lib/site.server");
          const db = publicClient();
          for (let offset = 0; ; ) {
            const { data, error } = await db
              .from("articles")
              .select("id")
              .eq("published", true)
              .order("id")
              .range(offset, offset + PAGE_SIZE - 1);
            if (error) throw new Error(`Sitemap article query failed: ${error.message}`);
            if (data.length === 0) break;
            for (const row of data) {
              const location = router.buildLocation({
                to: "/articles/$id",
                params: { id: row.id },
                search: () => ({}),
                hash: "",
              });
              const path = sitemapPathForLocation(router, location, ARTICLE_ROUTE_ID);
              if (path) entries.push({ path });
            }
            offset += data.length;
          }
        }

        if (entries.length === 0) {
          return new Response(
            'No pages are included in this sitemap. Check route decisions and ancestor exclusions. Setting "exclude-subtree" on the root excludes the entire site.',
            { status: 404, headers: { "Cache-Control": "no-store" } },
          );
        }
        return new Response(sitemapXML(BASE_URL, entries), {
          headers: { "Content-Type": "application/xml", "Cache-Control": "public, max-age=3600" },
        });
      },
    },
  },
});
