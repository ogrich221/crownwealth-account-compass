import { createContext, useCallback, useContext, useEffect, useMemo, type ReactNode } from "react";
import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { DEFAULT_PREFS, languageFor, translate, type Dictionary, type Lang, type Prefs, type Theme } from "@/lib/i18n";
import { useSessionUser } from "@/hooks/use-session";
import { dictionaryQuery, prefsQuery, refreshTranslations, setPrefs } from "@/lib/i18n.functions";

type Translate = (text: string, vars?: Record<string, string | number>) => string;

interface PrefsValue {
  lang: Lang;
  theme: Theme;
  /** True while a newly chosen language is still loading. */
  switching: boolean;
  t: Translate;
  setLang: (lang: Lang) => void;
  setTheme: (theme: Theme) => void;
}

const FALLBACK: PrefsValue = {
  ...DEFAULT_PREFS,
  switching: false,
  t: (text, vars) => translate(undefined, text, vars),
  setLang: () => undefined,
  setTheme: () => undefined,
};

const PrefsContext = createContext<PrefsValue>(FALLBACK);

export function PrefsProvider({
  children,
  initial,
}: {
  children: ReactNode;
  /** What the page was first rendered with, so the first client render matches it exactly. */
  initial?: { prefs: Prefs; dict: Dictionary } | undefined;
}) {
  const queryClient = useQueryClient();
  const save = useServerFn(setPrefs);
  const prefs = useQuery({ ...prefsQuery, ...(initial ? { initialData: initial.prefs } : {}) }).data ?? DEFAULT_PREFS;
  const dictionary = useQuery({
    ...dictionaryQuery(prefs.lang),
    ...(initial && initial.prefs.lang === prefs.lang ? { initialData: initial.dict } : {}),
    placeholderData: keepPreviousData,
  });
  const dict = dictionary.data;

  // New wording is translated only for signed-in users, because each translation is a paid call.
  const refresh = useServerFn(refreshTranslations);
  const userId = useSessionUser()?.id;
  useQuery({
    queryKey: ["translations-refresh", prefs.lang, userId],
    queryFn: async () => {
      const result = await refresh({ data: { lang: prefs.lang } });
      if (result.added > 0) await queryClient.invalidateQueries({ queryKey: ["dictionary", prefs.lang] });
      return result;
    },
    enabled: userId !== undefined && prefs.lang !== "en",
    staleTime: Infinity,
    retry: false,
  });

  useEffect(() => {
    const root = document.documentElement;
    root.lang = prefs.lang;
    root.dir = languageFor(prefs.lang).rtl ? "rtl" : "ltr";
    root.classList.toggle("dark", prefs.theme === "dark");
  }, [prefs.lang, prefs.theme]);

  const update = useCallback(
    (patch: Partial<Prefs>) => {
      const current = queryClient.getQueryData(prefsQuery.queryKey) ?? DEFAULT_PREFS;
      const next = { ...current, ...patch };
      queryClient.setQueryData(prefsQuery.queryKey, next);
      // The page already shows the choice; a failed save only means it is not remembered next visit.
      save({ data: next }).catch((error: unknown) => console.error("save preferences", error));
    },
    [queryClient, save],
  );

  const value = useMemo<PrefsValue>(
    () => ({
      lang: prefs.lang,
      theme: prefs.theme,
      switching: dictionary.isPlaceholderData,
      t: (text, vars) => translate(dict, text, vars),
      setLang: (lang) => update({ lang }),
      setTheme: (theme) => update({ theme }),
    }),
    [prefs.lang, prefs.theme, dict, dictionary.isPlaceholderData, update],
  );

  return <PrefsContext.Provider value={value}>{children}</PrefsContext.Provider>;
}

export function usePrefs() {
  return useContext(PrefsContext);
}

/** Translates English website text into the visitor's chosen language. */
export function useT() {
  return useContext(PrefsContext).t;
}
