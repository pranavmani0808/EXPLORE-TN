/** Sourced text of a place: the overview, then its history when the source has one. */
export interface PlaceText {
  en: string[];
  ta: string[];
  source: string;
}

const files = import.meta.glob<{ default: Record<string, PlaceText> }>("./data/place-texts/*.json");

/** The text of one place. The files are split by first letter, so a page loads a small one. */
export async function placeText(slug: string): Promise<PlaceText | undefined> {
  return (await files[`./data/place-texts/${slug[0]}.json`]?.())?.default[slug];
}
