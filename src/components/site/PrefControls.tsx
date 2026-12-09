import { Check, Globe, LoaderCircle, Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { usePrefs } from "@/hooks/use-prefs";
import { LANGUAGES, languageFor } from "@/lib/i18n";

export function LanguageSelector() {
  const { lang, setLang, switching, t } = usePrefs();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className="h-9 shrink-0 gap-1.5 rounded-full px-2.5 text-xs font-semibold uppercase"
          aria-label={t("Language: {name}", { name: languageFor(lang).name })}
        >
          {switching ? <LoaderCircle className="animate-spin" aria-hidden="true" /> : <Globe aria-hidden="true" />}
          {lang}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="max-h-[70vh] w-48 overflow-y-auto rounded-2xl">
        <DropdownMenuLabel>{t("Choose a language")}</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {LANGUAGES.map((l) => (
          <DropdownMenuItem key={l.code} lang={l.code} onSelect={() => setLang(l.code)} className="justify-between">
            {l.name}
            {l.code === lang ? <Check className="size-4 text-primary" aria-hidden="true" /> : null}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function ThemeToggle() {
  const { theme, setTheme, t } = usePrefs();
  const dark = theme === "dark";
  return (
    <Button
      variant="outline"
      size="icon"
      className="size-9 shrink-0 rounded-full"
      aria-pressed={dark}
      aria-label={dark ? t("Switch to light mode") : t("Switch to dark mode")}
      title={dark ? t("Switch to light mode") : t("Switch to dark mode")}
      onClick={() => setTheme(dark ? "light" : "dark")}
    >
      {dark ? <Sun aria-hidden="true" /> : <Moon aria-hidden="true" />}
    </Button>
  );
}
