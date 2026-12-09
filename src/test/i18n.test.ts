import { describe, expect, it } from "vitest";
import { LANGUAGES, MESSAGE_PATTERN, parsePrefs, translate } from "@/lib/i18n";
import { UI_STRINGS } from "@/lib/i18n-strings";

const sources = import.meta.glob<string>(["../components/**/*.tsx", "../routes/**/*.tsx"], {
  query: "?raw",
  import: "default",
  eager: true,
});

describe("languages", () => {
  it("offers 15 languages", () => {
    expect(LANGUAGES).toHaveLength(15);
    expect(new Set(LANGUAGES.map((l) => l.code)).size).toBe(15);
  });

  it("falls back to English and light mode for an unknown choice", () => {
    expect(parsePrefs({ lang: "xx", theme: "neon" })).toEqual({ lang: "en", theme: "light" });
    expect(parsePrefs({ lang: "ar", theme: "dark" })).toEqual({ lang: "ar", theme: "dark" });
  });

  it("shows the English text when a translation is missing", () => {
    expect(translate({ Login: "Connexion" }, "Login")).toBe("Connexion");
    expect(translate({}, "Pay {name}", { name: "Water" })).toBe("Pay Water");
  });

  it("lists every website text for translation (run: bun scripts/i18n-extract.ts)", () => {
    const missing: string[] = [];
    for (const code of Object.values(sources)) {
      for (const m of code.matchAll(new RegExp(MESSAGE_PATTERN, "g"))) {
        const text: unknown = JSON.parse(`"${m[1] ?? ""}"`);
        if (typeof text === "string" && !UI_STRINGS.includes(text)) missing.push(text);
      }
    }
    expect(missing).toEqual([]);
  });
});
