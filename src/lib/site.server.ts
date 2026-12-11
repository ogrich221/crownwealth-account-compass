import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { getDailyNewsArticles } from "./daily-news";

/** Publishable-key client for public, read-only website content. Call inside a handler only. */
export function publicClient(accessToken?: string) {
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"] ?? "";
  const url = process.env["SUPABASE_URL"] ?? "";
  return createClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      ...(accessToken ? { headers: { Authorization: `Bearer ${accessToken}` } } : {}),
      fetch: (input, init) => {
        const h = new Headers(init?.headers);
        if (key.startsWith("sb_") && h.get("Authorization") === `Bearer ${key}`) {
          h.delete("Authorization");
        }
        h.set("apikey", key);
        return fetch(input, { ...init, headers: h });
      },
    },
  });
}

export async function loadSiteData(accessToken?: string) {
  const db = publicClient(accessToken);
  const [content, stats, plans, cards, features, faqs, bills, articles] = await Promise.all([
    db.from("site_content").select("key, value"),
    accessToken
      ? db.from("site_stats").select("id, label, value, note").order("sort")
      : Promise.resolve({ data: [], error: null }),
    db
      .from("pricing_plans")
      .select("id, name, monthly_fee_cents, transfer_fee, card_fee, benefits, limits, eligibility, highlighted")
      .order("sort"),
    db.from("card_designs").select("id, name, style, tagline, features").eq("enabled", true).order("sort"),
    db.from("features").select("id, title, description, icon").order("sort"),
    db.from("faqs").select("id, question, answer").order("sort"),
    db.from("bill_categories").select("id, name, icon, field_label").eq("enabled", true).order("sort"),
    db
      .from("articles")
      .select("id, title, category, excerpt, image_url, created_at")
      .eq("published", true)
      .order("created_at", { ascending: false })
      .limit(6),
  ]);
  const failed = [content, stats, plans, cards, features, faqs, bills, articles].find((r) => r.error);
  if (failed?.error) console.error("site data", failed.error.message);
  const text: Record<string, string> = {};
  for (const row of content.data ?? []) text[row.key] = row.value;
  const dailyArticles = getDailyNewsArticles(new Date(), 6);
  const dbArticles = articles.data ?? [];
  const mergedArticles = dailyArticles.map((d) => {
    const match = dbArticles.find((a) => a.title === d.title);
    return match ? { ...match, created_at: d.created_at } : d;
  });

  return {
    text,
    stats: stats.data ?? [],
    plans: plans.data ?? [],
    cards: cards.data ?? [],
    features: features.data ?? [],
    faqs: faqs.data ?? [],
    bills: bills.data ?? [],
    articles: mergedArticles.map(({ id, title, category, excerpt, image_url, created_at }) => ({
      id,
      title,
      category,
      excerpt,
      image_url,
      created_at,
    })),
  };
}
