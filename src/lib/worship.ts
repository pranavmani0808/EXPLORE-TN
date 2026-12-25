/** The three kinds of place of worship. The database files churches under heritage and mosques under temple. */
export const WORSHIP = [
  { key: "temples", kind: "temple", en: "Temples", ta: "கோயில்கள்" },
  { key: "churches", kind: "church", en: "Churches", ta: "தேவாலயங்கள்" },
  { key: "mosques", kind: "mosque", en: "Mosques", ta: "பள்ளிவாசல்கள்" },
] as const;

export type WorshipKey = (typeof WORSHIP)[number]["key"];
export type WorshipKind = (typeof WORSHIP)[number]["kind"];

export const WORSHIP_LABEL = { en: "Places of worship", ta: "வழிபாட்டுத் தலங்கள்" };

export const findWorship = (key?: string) => WORSHIP.find((w) => w.key === key);

const CHURCH = /\b(church|cathedral|basilica|arappally)\b/i;
const CHURCH_TEXT =
  /^(an? |the )?(ancient |armenian |csi |roman |\d\w+-century )*(catholic )?(co-)?(church|cathedral|basilica)\b/i;
const MOSQUE = /\b(mosque|masjid|dargah|durgah|periya palli)\b/i;
const MOSQUE_TEXT = /^(an? |the |most famous )?(mosque|dargah)\b/i;

/** Files that already say what they are: a fort or a beach named after a church stays a fort or a beach. */
const MAY_BE_WORSHIP = new Set(["temple", "heritage", "other", "park"]);

/** temple, church or mosque, or undefined when the place is not one of worship. */
export function worshipKind(row: {
  name: string;
  category?: string | null | undefined;
  sub_category?: string | null | undefined;
  description?: string | null | undefined;
}): WorshipKind | undefined {
  if (row.category === "church" || row.category === "mosque") return row.category;
  const stored = findWorship(row.sub_category ?? "")?.kind;
  if (stored && stored !== "temple" && row.category === "temple") return stored;
  if (!MAY_BE_WORSHIP.has(row.category ?? "other")) return undefined;
  const text = row.description ?? "";
  if (MOSQUE.test(row.name) || MOSQUE_TEXT.test(text)) return "mosque";
  if (CHURCH.test(row.name) || CHURCH_TEXT.test(text)) return "church";
  return row.category === "temple" ? "temple" : undefined;
}

export const isWorshipKind = (kind?: string | null): kind is WorshipKind =>
  WORSHIP.some((w) => w.kind === kind);
