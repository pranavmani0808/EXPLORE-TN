import { haversineKm } from "./geo-radius";

// Values allowed by the category CHECK on every places_<district> table, in display order.
export const PLACE_GROUPS: [category: string, label: string][] = [
  ["falls", "Waterfalls"],
  ["viewpoint", "Viewpoints"],
  ["hill", "Hills & peaks"],
  ["lake", "Lakes & dams"],
  ["wildlife", "Wildlife & forests"],
  ["park", "Parks & gardens"],
  ["beach", "Beaches"],
  ["adventure", "Adventure"],
  ["cave", "Caves"],
  ["temple", "Temples"],
  ["church", "Churches"],
  ["mosque", "Mosques"],
  ["fort", "Forts"],
  ["heritage", "Heritage"],
  ["museum", "Museums"],
  ["market", "Markets & food"],
  ["other", "More places"],
];

export interface CataloguePlace {
  name: string;
  address: string;
  latitude: number;
  longitude: number;
  /** Raw category column. */
  dbCategory?: string | undefined;
  /** District slug of the table the row came from. */
  district?: string;
  /** Slug of the page the card opens. */
  pageSlug?: string;
}

export type Centre = { lat: number; lng: number };

const norm = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, " ")
    .replace(/^the /, "")
    .trim();

/** Catalogue places sorted by distance from a point; a repeated name or page keeps the nearest row. */
export function byDistance<T extends CataloguePlace>(
  places: T[],
  centre: Centre,
): (T & { distanceKm: number })[] {
  const seen = new Set<string>();
  return places
    .filter((p) => p.latitude && p.longitude)
    .map((p) => ({
      ...p,
      distanceKm: Math.round(haversineKm(centre.lat, centre.lng, p.latitude, p.longitude)),
    }))
    .sort((a, b) => a.distanceKm - b.distanceKm)
    .filter((p) => {
      const keys = [norm(p.name), `page:${p.pageSlug ?? norm(p.name)}`];
      if (keys.some((k) => seen.has(k))) return false;
      keys.forEach((k) => seen.add(k));
      return true;
    });
}

/**
 * Near places first, but a missing photo counts as 60 km further away and a thin description as
 * 30 km, so the first cards are ones a visitor can judge.
 */
export function byQuality<T extends CataloguePlace & { image?: string; description?: string }>(
  places: T[],
  centre: Centre,
) {
  const rank = (p: T & { distanceKm: number }) =>
    p.distanceKm + (p.image ? 0 : 60) + ((p.description?.length ?? 0) >= 60 ? 0 : 30);
  return byDistance(places, centre).sort((a, b) => rank(a) - rank(b));
}

/**
 * Places for a typed destination: within 25 km of its centre, in the district of that name,
 * or with the destination in their name or address (address matches stop at 60 km).
 */
export function placesForDestination<T extends CataloguePlace>(
  places: T[],
  names: string[],
  centre: Centre | null,
) {
  const wanted = names.map(norm).filter((n) => n.length > 2);
  const hit = (text: string) => wanted.some((n) => ` ${norm(text)} `.includes(` ${n} `));
  const matches = (p: T) => hit(p.name) || wanted.includes(norm(p.district ?? ""));
  if (!centre) {
    const found = places.filter((p) => matches(p) || hit(p.address));
    const first = found[0];
    return first ? byDistance(found, { lat: first.latitude, lng: first.longitude }) : [];
  }
  return byDistance(places, centre).filter(
    (p) => p.distanceKm <= 25 || matches(p) || (p.distanceKm <= 60 && hit(p.address)),
  );
}

export function groupByCategory<T extends CataloguePlace>(
  places: T[],
): { key: string; label: string; places: T[] }[] {
  const known = new Set(PLACE_GROUPS.map(([k]) => k));
  const keyOf = (p: T) => (known.has(p.dbCategory ?? "") ? p.dbCategory! : "other");
  return PLACE_GROUPS.map(([key, label]) => ({
    key,
    label,
    places: places.filter((p) => keyOf(p) === key),
  })).filter((g) => g.places.length);
}
