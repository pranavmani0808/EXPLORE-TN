import { CANONICAL_PLACES } from "./data/canonical-places";
import { DISTRICT_DETAILS } from "./data/districts";
import type { Centre } from "./destination-places";
import { findNearbyTown } from "./nearby-towns";
import { englishNames } from "./ta-dict";
import { resolveDestination } from "./planner-engine/destination-resolver";

export type Destination = {
  name: string;
  centre: Centre | null;
  /** Set when the name is a Tamil Nadu district or its main town. */
  district?: string;
};

export const titleCase = (s: string) => s.replace(/(^|\s)\p{L}/gu, (c) => c.toUpperCase());

/** A district, town, state or landmark with exactly this name. */
export function findExactDestination(q: string): Destination | null {
  const typed = q.toLowerCase();
  const n = typed === "kanyakumari" ? "kanniyakumari" : typed;
  // Districts first: some attractions carry a town's name as their slug or alias (Suruli Waterfalls is "theni").
  const district = DISTRICT_DETAILS.find((d) =>
    [d.name, d.slug, d.hq].some((a) => a.toLowerCase() === n),
  );
  if (district)
    return {
      // "The Nilgiris District (Ooty)" reads badly in a sentence.
      name: district.name.includes("(") ? titleCase(q) : district.name,
      centre: { lat: district.coords[0], lng: district.coords[1] },
      district: district.slug,
    };
  const town = findNearbyTown(q);
  if (town) return town;
  const place = CANONICAL_PLACES.find(
    (p) => p.name.toLowerCase() === n || p.canonicalName.toLowerCase() === n,
  );
  return place
    ? { name: titleCase(q), centre: { lat: place.latitude, lng: place.longitude } }
    : null;
}

/** Name and centre for what the user typed; centre is null for a place we have no coordinates for. */
export function findDestination(typed: string): Destination {
  const names = [...englishNames(typed.trim()), typed];
  for (const name of names) {
    const exact = findExactDestination(name);
    if (exact) return exact;
  }
  const q = names[0]!;
  // Typos and Tamil names. The resolver returns Kodaikanal's coordinates for a name it knows but cannot locate.
  const d = resolveDestination(q).destination;
  if (!d) return { name: titleCase(q), centre: null };
  const unlocated =
    d.latitude === 10.2381 && d.longitude === 77.4892 && d.canonicalName !== "Kodaikanal";
  return {
    name: d.canonicalName,
    centre: unlocated ? null : { lat: d.latitude, lng: d.longitude },
  };
}
