import { CANONICAL_PLACES, GEOGRAPHIC_AREAS } from "@/lib/data/canonical-places";
import type { InterestKey } from "@/lib/interests";
import { foldName, loadTnPlaces, suggestPlaces } from "@/lib/tn-places";

export type MapSpot = { name: string; lat: number; lng: number; sublabel?: string };

export type MapPlace = MapSpot & { slug: string; interest: InterestKey | undefined };

const INTEREST_OF: Record<string, InterestKey> = {
  temples: "temples",
  heritage: "heritage",
  museums: "heritage",
  hills: "hills",
  mountains: "hills",
  trekking: "hills",
  waterfalls: "falls",
  beaches: "beaches",
  coastal: "beaches",
  wildlife: "nature",
  nature: "nature",
  rivers: "nature",
  dams: "nature",
  food: "food",
  "food-spots": "food",
  shopping: "food",
  "thrift-streets": "food",
};

/** Every place with its own page, for the pins on the Map page. */
export const MAP_PLACES: MapPlace[] = CANONICAL_PLACES.filter(
  (p) => p.placeType !== "city" && p.latitude && p.longitude,
).map((p) => ({
  slug: p.slug,
  name: p.canonicalName || p.name,
  lat: p.latitude,
  lng: p.longitude,
  sublabel: p.district,
  interest: INTEREST_OF[p.primaryCategory],
}));

/** The spot a link names, by place id, page address or name. Undefined when nothing has that exact name. */
export async function findMapSpot(text: string): Promise<MapSpot | undefined> {
  const wanted = foldName(text);
  if (!wanted) return undefined;
  const names = [wanted, foldName(text.replace(/\(.*?\)/g, ""))].filter(Boolean);
  const same = (values: (string | undefined)[]) =>
    values.some((v) => v && names.includes(foldName(v)));

  // Areas first: the page address "ooty" belongs to Doddabetta Peak, but a link to Ooty means the town.
  const area = Object.values(GEOGRAPHIC_AREAS).find((a) =>
    same([a.id, a.slug, a.name, a.canonicalName]),
  );
  if (area) return { name: area.name, lat: area.latitude, lng: area.longitude };

  const place = CANONICAL_PLACES.find((p) =>
    same([p.id, p.slug, p.name, p.canonicalName, ...(p.aliases ?? [])]),
  );
  if (place)
    return {
      name: place.canonicalName || place.name,
      lat: place.latitude,
      lng: place.longitude,
      sublabel: place.district,
    };

  const listed = suggestPlaces(text, [], await loadTnPlaces(), 5).find((s) => same([s.name]));
  return listed && { name: listed.name, lat: listed.lat, lng: listed.lng, sublabel: listed.sublabel };
}
