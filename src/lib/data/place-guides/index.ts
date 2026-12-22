import { haversine } from "@/lib/live-navigation";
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

export interface RelatedGuide {
  slug: string;
  name: string;
  where: string;
  photo: string | undefined;
  km: number;
}

/** The closest guides of the same group: hill stations together, temples and historical places together. */
export function getRelatedGuides(guide: PlaceGuide, count = 3): RelatedGuide[] {
  const isHill = guide.kind === "hill";
  return PLACE_GUIDES.filter((g) => g.slug !== guide.slug && (g.kind === "hill") === isHill)
    .map((g) => ({
      slug: g.slug,
      name: g.name,
      where: g.where,
      photo: g.photo,
      km: Math.round(haversine([guide.lat, guide.lng], [g.lat, g.lng]) / 1000),
    }))
    .sort((a, b) => a.km - b.km)
    .slice(0, count);
}
