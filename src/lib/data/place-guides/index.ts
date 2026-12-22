import { HERITAGE_GUIDES } from "./heritage";
import { HILL_GUIDES } from "./hills";
import { TEMPLE_GUIDES } from "./temples";
import type { PlaceGuide } from "./types";

export const PLACE_GUIDES: PlaceGuide[] = [...TEMPLE_GUIDES, ...HERITAGE_GUIDES, ...HILL_GUIDES];

/** The detailed guide for a place slug, or undefined when the place has none. */
export function getPlaceGuide(slug: string): PlaceGuide | undefined {
  const q = slug.toLowerCase().trim();
  return PLACE_GUIDES.find((g) => g.slug === q || g.aliases?.includes(q));
}
