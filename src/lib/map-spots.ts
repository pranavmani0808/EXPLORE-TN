import { CANONICAL_PLACES, GEOGRAPHIC_AREAS } from "@/lib/data/canonical-places";
import { foldName, loadTnPlaces, suggestPlaces } from "@/lib/tn-places";

export type MapSpot = { name: string; lat: number; lng: number; sublabel?: string };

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
  return (
    listed && { name: listed.name, lat: listed.lat, lng: listed.lng, sublabel: listed.sublabel }
  );
}
