import { queryOptions } from "@tanstack/react-query";
import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { notFound } from "@tanstack/react-router";
import { z } from "zod";
import { findDailyArticleById } from "./daily-news";
import { loadSiteData, publicClient } from "./site.server";

export const getSiteData = createServerFn({ method: "GET" }).handler(async () => {
  const authorization = getRequest().headers.get("authorization");
  const token = authorization?.startsWith("Bearer ") ? authorization.slice(7) : undefined;
  return loadSiteData(token?.split(".").length === 3 ? token : undefined);
});

export const getArticle = createServerFn({ method: "GET" })
  .inputValidator((d) => z.object({ id: z.uuid() }).parse(d))
  .handler(async ({ data }) => {
    const daily = findDailyArticleById(data.id);
    if (daily) return daily;
    const { data: row } = await publicClient()
      .from("articles")
      .select("id, title, category, excerpt, body, image_url, created_at")
      .eq("id", data.id)
      .eq("published", true)
      .maybeSingle();
    return row;
  });

export const siteQuery = queryOptions({
  queryKey: ["site"],
  queryFn: () => getSiteData(),
  staleTime: 60_000,
  refetchOnMount: "always",
});

export const articleQuery = (id: string) =>
  queryOptions({
    queryKey: ["article", id],
    queryFn: async () => {
      const row = await getArticle({ data: { id } });
      if (!row) throw notFound();
      return row;
    },
  });

export type SiteData = Awaited<ReturnType<typeof loadSiteData>>;
