import { useLang } from "@/hooks/use-lang";

/** Tamil for sourced content. The key is the English text. The big lists stay out of pages that don't need them. */
export type TaTexts = Record<string, string>;

/** Swaps every text in `value` that has a Tamil version. Slugs, links and numbers are left alone. */
export function localize<T>(value: T, ta: TaTexts): T {
  if (typeof value === "string") return (ta[value] ?? value) as T;
  if (Array.isArray(value)) return value.map((v) => localize(v, ta)) as T;
  if (value && typeof value === "object")
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, localize(v, ta)])) as T;
  return value;
}

/** The part of a Tamil list that `value` uses, so a page only sends its own texts. */
export function taFor(value: unknown, dict: TaTexts, out: TaTexts = {}): TaTexts {
  if (typeof value === "string") {
    if (Object.hasOwn(dict, value)) out[value] = dict[value]!;
  } else if (value && typeof value === "object")
    for (const v of Object.values(value)) taFor(v, dict, out);
  return out;
}

/** Turns content into the language of the menu. */
export function useContent(ta: TaTexts) {
  const { lang } = useLang();
  return <T,>(value: T): T => (lang === "ta" ? localize(value, ta) : value);
}
