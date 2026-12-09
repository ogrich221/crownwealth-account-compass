/** Languages offered in the selector. English is the source text; the rest are translated from it. */
export const LANGUAGES = [
  { code: "en", name: "English", english: "English", rtl: false },
  { code: "es", name: "Español", english: "Spanish", rtl: false },
  { code: "fr", name: "Français", english: "French", rtl: false },
  { code: "de", name: "Deutsch", english: "German", rtl: false },
  { code: "pt", name: "Português", english: "Portuguese", rtl: false },
  { code: "it", name: "Italiano", english: "Italian", rtl: false },
  { code: "nl", name: "Nederlands", english: "Dutch", rtl: false },
  { code: "ru", name: "Русский", english: "Russian", rtl: false },
  { code: "tr", name: "Türkçe", english: "Turkish", rtl: false },
  { code: "ar", name: "العربية", english: "Arabic", rtl: true },
  { code: "hi", name: "हिन्दी", english: "Hindi", rtl: false },
  { code: "zh", name: "中文", english: "Chinese (Simplified)", rtl: false },
  { code: "ja", name: "日本語", english: "Japanese", rtl: false },
  { code: "ko", name: "한국어", english: "Korean", rtl: false },
  { code: "sw", name: "Kiswahili", english: "Swahili", rtl: false },
] as const;

export type Lang = (typeof LANGUAGES)[number]["code"];
export type Theme = "light" | "dark";
export interface Prefs {
  lang: Lang;
  theme: Theme;
}
export type Dictionary = Record<string, string>;

export const DEFAULT_PREFS: Prefs = { lang: "en", theme: "light" };

export function languageFor(code: unknown) {
  return LANGUAGES.find((l) => l.code === code) ?? LANGUAGES[0];
}

/** Reads preferences from an untrusted value (cookies, loader data); anything unknown falls back to English and light. */
export function parsePrefs(value: unknown): Prefs {
  if (typeof value !== "object" || value === null) return DEFAULT_PREFS;
  const lang = "lang" in value ? value.lang : undefined;
  const theme = "theme" in value ? value.theme : undefined;
  return { lang: languageFor(lang).code, theme: theme === "dark" ? "dark" : "light" };
}

/** Marks English text defined outside a component so it is picked up for translation; render it with t(). */
export const msg = (text: string) => text;

/** Matches the English text inside t("...") and msg("...") calls. Used to list what needs translating. */
export const MESSAGE_PATTERN = String.raw`\b(?:t|msg)\(\s*"((?:[^"\\]|\\.)+)"`;

export function interpolate(text: string, vars?: Record<string, string | number>): string {
  if (!vars) return text;
  return text.replace(/\{(\w+)\}/g, (whole, key: string) => {
    const value = vars[key];
    return value === undefined ? whole : String(value);
  });
}

export function translate(dict: Dictionary | undefined, text: string, vars?: Record<string, string | number>): string {
  return interpolate(dict?.[text] || text, vars);
}
