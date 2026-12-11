import { describe, expect, it } from "vitest";
import { findDailyArticleById, getDailyNewsArticles } from "@/lib/daily-news";

describe("daily Money Tips and Product News", () => {
  it("rotates articles and updates dates across consecutive days", () => {
    const day1 = getDailyNewsArticles(new Date("2026-12-10T12:00:00Z"), 6);
    const day2 = getDailyNewsArticles(new Date("2026-12-11T12:00:00Z"), 6);

    expect(day1).toHaveLength(6);
    expect(day2).toHaveLength(6);
    expect(day1[0]?.id).not.toBe(day2[0]?.id);
    expect(day1[0]?.created_at.startsWith("2026-12-10")).toBe(true);
    expect(day2[0]?.created_at.startsWith("2026-12-11")).toBe(true);
  });

  it("is deterministic within the same UTC day and resolves full article bodies by UUID", () => {
    const morning = getDailyNewsArticles(new Date("2026-12-10T01:00:00Z"), 6);
    const evening = getDailyNewsArticles(new Date("2026-12-10T23:30:00Z"), 6);

    expect(morning.map((a) => a.id)).toEqual(evening.map((a) => a.id));

    const first = morning[0];
    expect(first).toBeDefined();
    if (!first) return;
    const resolved = findDailyArticleById(first.id, new Date("2026-12-10T12:00:00Z"));
    expect(resolved?.title).toBe(first.title);
    expect(resolved?.body.length).toBeGreaterThan(20);
  });
});
