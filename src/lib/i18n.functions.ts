import { queryOptions } from "@tanstack/react-query";
import { createServerFn } from "@tanstack/react-start";
import { getCookie, setCookie } from "@tanstack/react-start/server";
import { z } from "zod";
import { LANGUAGES, parsePrefs, type Dictionary, type Lang } from "./i18n";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { contentStrings, fillTranslations, readDictionary } from "./i18n.server";
import { UI_STRINGS } from "./i18n-strings";
import { loadSiteData } from "./site.server";

const langSchema = z.enum(LANGUAGES.map((l) => l.code));
const YEAR = 60 * 60 * 24 * 365;

export const getPrefs = createServerFn({ method: "GET" }).handler(async () =>
  parsePrefs({ lang: getCookie("cw_lang"), theme: getCookie("cw_theme") }),
);

export const setPrefs = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ lang: langSchema, theme: z.enum(["light", "dark"]) }).parse(d))
  .handler(async ({ data }) => {
    // SameSite=None so the choice also sticks inside the embedded preview.
    for (const [name, value] of [["cw_lang", data.lang], ["cw_theme", data.theme]] satisfies [string, string][]) {
      setCookie(name, value, { httpOnly: true, secure: true, sameSite: "none", maxAge: YEAR, path: "/" });
    }
    return { ok: true };
  });

// Open to every visitor, so it only reads saved translations and never calls the paid translation service.
export const getDictionary = createServerFn({ method: "GET" })
  .inputValidator((d) => z.object({ lang: langSchema }).parse(d))
  .handler(async ({ data }): Promise<Dictionary> => {
    if (data.lang === "en") return {};
    try {
      const site = await loadSiteData();
      return await readDictionary(data.lang, [...UI_STRINGS, ...contentStrings(site)]);
    } catch (error) {
      console.error("dictionary", error instanceof Error ? error.message : "unknown error");
      return {};
    }
  });

// Signed-in users only: this is the one call that can reach the paid translation service.
export const refreshTranslations = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ lang: langSchema }).parse(d))
  .handler(async ({ data }): Promise<{ added: number }> => {
    if (data.lang === "en") return { added: 0 };
    try {
      const site = await loadSiteData();
      return { added: await fillTranslations(data.lang, [...UI_STRINGS, ...contentStrings(site)]) };
    } catch (error) {
      console.error("refresh translations", error instanceof Error ? error.message : "unknown error");
      return { added: 0 };
    }
  });

export const prefsQuery = queryOptions({
  queryKey: ["prefs"],
  queryFn: () => getPrefs(),
  staleTime: Infinity,
});

export const dictionaryQuery = (lang: Lang) =>
  queryOptions({
    queryKey: ["dictionary", lang],
    queryFn: (): Promise<Dictionary> => (lang === "en" ? Promise.resolve({}) : getDictionary({ data: { lang } })),
    staleTime: 5 * 60_000,
  });
