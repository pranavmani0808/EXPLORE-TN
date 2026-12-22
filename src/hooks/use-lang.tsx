import { createContext, useCallback, useContext, useSyncExternalStore, type ReactNode } from "react";
import { TA } from "@/lib/i18n-ta";

export type Lang = "en" | "ta";

const KEY = "etn-lang";
const CHANGED = "etn-lang-changed";

export const langFromCookie = (cookie: string | null | undefined): Lang =>
  /(?:^|;\s*)etn-lang=ta(?:;|$)/.test(cookie ?? "") ? "ta" : "en";

function subscribe(onChange: () => void) {
  window.addEventListener(CHANGED, onChange);
  return () => window.removeEventListener(CHANGED, onChange);
}

/** The language the server rendered with, so the first browser render matches it. */
const ServerLang = createContext<Lang>("en");

export function LangProvider({ lang, children }: { lang: Lang; children: ReactNode }) {
  return <ServerLang.Provider value={lang}>{children}</ServerLang.Provider>;
}

/** The menu language, kept in a cookie so the server renders the same language after a reload. */
export function useLang() {
  const serverLang = useContext(ServerLang);
  const lang = useSyncExternalStore(
    subscribe,
    () => langFromCookie(document.cookie),
    () => serverLang,
  );
  const toggleLang = () => {
    const next = lang === "en" ? "ta" : "en";
    document.cookie = `${KEY}=${next}; path=/; max-age=31536000; samesite=lax`;
    document.documentElement.lang = next;
    window.dispatchEvent(new Event(CHANGED));
  };
  return { lang, toggleLang };
}

/**
 * Translates UI text. The English text is the key; text without a Tamil entry stays English.
 * `{name}` parts are filled from `vars`.
 */
export function useT() {
  const { lang } = useLang();
  return useCallback(
    (en: string, vars?: Record<string, string | number>) => {
      const text = (lang === "ta" && TA[en]) || en;
      return vars ? text.replace(/\{(\w+)\}/g, (m, k: string) => String(vars[k] ?? m)) : text;
    },
    [lang],
  );
}
