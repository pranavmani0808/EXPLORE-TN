import { worthSeeing } from "@/lib/day-plan";
import { DISTRICT_DETAILS } from "@/lib/data/districts";
import { normalizeDistrictSlug, loadCatalogue } from "@/lib/supabase-places-service";
import { hasRealPhoto } from "@/lib/place-photos";
import { withPages } from "@/lib/town-places";
import { AREA_ROWS } from "@/lib/data/category-fixes";

/** What a place card needs, and nothing more: these lists travel with the page. */
export interface Tile {
  slug: string;
  name: string;
  nameTa?: string | undefined;
  image: string;
  kind: string;
  /** District slug, or empty outside Tamil Nadu. */
  district: string;
  /** Only for places outside Tamil Nadu. */
  state?: string | undefined;
  lat: number;
  lng: number;
}

const DISTRICT_BY_SLUG = new Map(
  DISTRICT_DETAILS.map((d) => [normalizeDistrictSlug(d.slug), d.slug]),
);

/** "villupuram", "Thiruvarur" and "chennai & chengalpattu" to the slug of the district page. */
export const districtSlugOf = (district = ""): string => {
  const d = district.toLowerCase().replace(/^thiru/, "tiru");
  return DISTRICT_BY_SLUG.get(normalizeDistrictSlug(d)) ?? d;
};

/** Every place with a page, once each, those with a photo first and then the best known. Whole towns and districts are left out. */
export async function loadTiles(): Promise<Tile[]> {
  const bySlug = new Map<string, Tile & { worth: number }>();
  for (const s of withPages(await loadCatalogue())) {
    if (bySlug.has(s.pageSlug) || AREA_ROWS.has(s.pageSlug) || !s.latitude) continue;
    bySlug.set(s.pageSlug, {
      slug: s.pageSlug,
      name: s.name,
      nameTa: s.nameTa,
      image: hasRealPhoto(s.image) ? s.image : "",
      kind: s.dbCategory ?? "other",
      ...(!s.state || s.state === "Tamil Nadu"
        ? { district: districtSlugOf(s.district) }
        : { district: "", state: s.state }),
      lat: s.latitude,
      lng: s.longitude,
      worth: worthSeeing(s),
    });
  }
  return [...bySlug.values()]
    .sort((a, b) => Number(!!b.image) - Number(!!a.image) || b.worth - a.worth)
    .map(({ worth: _, ...tile }) => tile);
}
