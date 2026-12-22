import { haversine } from "@/lib/live-navigation";
import { HERITAGE_GUIDES } from "./heritage";
import { HILL_GUIDES } from "./hills";
import { TEMPLE_GUIDES } from "./temples";
import { PHOTOS } from "./photos";
import type { GuideRow, PlaceGuide } from "./types";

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

export interface DistrictGuide {
  slug: string;
  name: string;
  kind: PlaceGuide["kind"];
  summary: string;
  photo: string | undefined;
  /** Hill stations only. */
  bestTime?: string;
  gettingThere?: GuideRow[];
  food?: { name: string; text: string }[];
}

// Towns whose guide names the town but not its district.
const TOWN_DISTRICT: Record<string, string> = {
  kumbakonam: "thanjavur",
  kadappakkam: "chengalpattu",
};
const SPELLING: Record<string, string> = {
  villupuram: "viluppuram",
  kanchipuram: "kancheepuram",
  thiruvarur: "tiruvarur",
};

/** Guides of places in a district, hill stations first. */
export function getDistrictGuides(districtSlug: string): DistrictGuide[] {
  const inDistrict = (where: string) => {
    const last = where
      .split(",")
      .at(-1)!
      .toLowerCase()
      .replace(/ district$/, "")
      .replace(/^\s*near /, "")
      .trim();
    const town = Object.keys(TOWN_DISTRICT).find((t) => where.toLowerCase().includes(t));
    const slug = town ? TOWN_DISTRICT[town]! : (SPELLING[last] ?? last.replace(/\s+/g, "-"));
    return slug === districtSlug;
  };
  return PLACE_GUIDES.filter((g) => inDistrict(g.where))
    .sort((a, b) => Number(b.kind === "hill") - Number(a.kind === "hill"))
    .map((g) => ({
      slug: g.slug,
      name: g.name,
      kind: g.kind,
      summary: g.summary,
      photo: g.photo && PHOTOS[g.photo]?.url,
      ...(g.kind === "hill" && {
        bestTime: g.bestTime.summary,
        gettingThere: g.gettingThere,
        food: (g.spots.food ?? []).map((f) => ({ name: f.name, text: f.text })),
      }),
    }));
}
