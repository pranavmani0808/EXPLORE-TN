import {
  createContext,
  useCallback,
  useContext,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { format } from "date-fns";
import { ta } from "date-fns/locale/ta";
import { loadTamil, taText } from "@/lib/ta-dict";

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
  const toggleLang = async () => {
    const next = lang === "en" ? "ta" : "en";
    if (next === "ta") await loadTamil().catch(() => {});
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
    <T extends string | null | undefined>(
      en: T,
      vars?: Record<string, string | number | null | undefined>,
    ): T extends string ? string : T => {
      const text = (typeof en === "string" && lang === "ta" && taText(en)) || en;
      // Names put into a sentence are translated too.
      const word = (v: unknown) => (typeof v === "string" && lang === "ta" && taText(v)) || v;
      return (
        vars && text
          ? text.replace(/\{(\w+)\}/g, (m, k: string) => String(word(vars[k]) ?? m))
          : text
      ) as T extends string ? string : T;
    },
    [lang],
  );
}

/** Writes a date with a date-fns pattern, with Tamil day and month names in Tamil mode. */
export function useDayText() {
  const { lang } = useLang();
  return (date: Date, pattern: string) =>
    lang === "ta" ? format(date, pattern, { locale: ta }) : format(date, pattern);
}
