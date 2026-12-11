import { GatewayError, streamResponse } from "@lovable.dev/ai-gateway";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { languageFor, type Dictionary, type Lang } from "./i18n";
import type { SiteData } from "./site.functions";

const CHUNK = 30;
const MAX_SOURCE_LENGTH = 2000;

/** Every admin-editable text the homepage shows, so it can be translated alongside the fixed wording. */
export function contentStrings(site: SiteData): string[] {
  return [
    ...Object.values(site.text),
    ...site.stats.flatMap((s) => [s.label, s.note]),
    ...site.plans.flatMap((p) => [p.name, p.transfer_fee, p.card_fee, p.limits, p.eligibility, ...p.benefits]),
    ...site.cards.flatMap((c) => [c.name, c.tagline, ...c.features]),
    ...site.features.flatMap((f) => [f.title, f.description]),
    ...site.faqs.flatMap((f) => [f.question, f.answer]),
    ...site.bills.flatMap((b) => [b.name, b.field_label]),
    ...site.articles.flatMap((a) => [a.title, a.category, a.excerpt]),
  ];
}

async function translateChunk(language: string, texts: string[]): Promise<string[] | null> {
  try {
    const stream = await streamResponse({
      model: "openai/gpt-6-astra",
      instructions: `You translate the website of Crownwealth Bank from English into ${language}.
The user message is a JSON array of English texts. Return the translations in the same order, one per text.
Rules: keep the names "Crownwealth" and "Crownwealth Bank" unchanged. Keep placeholders in curly braces such as {name} exactly as written. Keep numbers, amounts, currency symbols and punctuation style. Use natural, professional banking wording. Do not add or drop meaning, and do not add notes.`,
      input: [{ role: "user", content: JSON.stringify(texts) }],
      text: {
        format: {
          type: "json_schema",
          name: "translations",
          strict: true,
          schema: {
            type: "object",
            properties: { translations: { type: "array", items: { type: "string" } } },
            required: ["translations"],
            additionalProperties: false,
          },
        },
      },
    });
    let raw = "";
    for await (const event of stream) {
      if (event.type === "response.output_text.delta") raw += event.delta;
    }
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null || !("translations" in parsed)) return null;
    const list = parsed.translations;
    if (!Array.isArray(list) || list.length !== texts.length) return null;
    return list.map((item, i) => (typeof item === "string" && item.trim() ? item : (texts[i] ?? "")));
  } catch (error) {
    if (error instanceof GatewayError) console.error("translate", language, error.code, error.httpStatus);
    else console.error("translate", language, error instanceof Error ? error.message : "unknown error");
    return null;
  }
}

function wantedTexts(needed: string[]): string[] {
  return [...new Set(needed.map((s) => s.trim()).filter((s) => s.length > 0 && s.length <= MAX_SOURCE_LENGTH))];
}

async function storedTranslations(lang: Lang): Promise<Map<string, string> | null> {
  const { data, error } = await supabaseAdmin.from("translations").select("source, text").eq("lang", lang).limit(5000);
  if (error) {
    console.error("translations", error.message);
    return null;
  }
  return new Map(data.map((row) => [row.source, row.text]));
}

/**
 * Returns the saved translations for the given English texts. It never calls the paid translation
 * service, so any visitor may trigger it; a text with no saved translation is shown in English.
 */
export async function readDictionary(lang: Lang, needed: string[]): Promise<Dictionary> {
  if (lang === "en") return {};
  const known = await storedTranslations(lang);
  if (!known) return {};
  const dict: Dictionary = {};
  for (const source of wantedTexts(needed)) {
    const text = known.get(source);
    if (text) dict[source] = text;
  }
  return dict;
}

/**
 * Translates the texts that have no saved translation yet, once, and saves them for every later
 * visitor. This is the only path to the paid translation service: callers must require sign-in.
 * Returns how many translations were added.
 */
export async function fillTranslations(lang: Lang, needed: string[]): Promise<number> {
  if (lang === "en") return 0;
  const known = await storedTranslations(lang);
  if (!known) return 0;
  const missing = wantedTexts(needed).filter((s) => !known.has(s));
  if (missing.length === 0) return 0;

  const chunks: string[][] = [];
  for (let i = 0; i < missing.length; i += CHUNK) chunks.push(missing.slice(i, i + CHUNK));
  const language = languageFor(lang).english;
  const results = await Promise.all(chunks.map((chunk) => translateChunk(language, chunk)));
  const rows: { lang: string; source: string; text: string }[] = [];
  results.forEach((translated, c) => {
    if (!translated) return;
    (chunks[c] ?? []).forEach((source, i) => {
      const text = translated[i];
      if (text) rows.push({ lang, source, text });
    });
  });
  if (rows.length === 0) return 0;
  const saved = await supabaseAdmin.from("translations").upsert(rows, { onConflict: "lang,source_hash", ignoreDuplicates: true });
  if (saved.error) {
    console.error("translations save", saved.error.message);
    return 0;
  }
  return rows.length;
}
