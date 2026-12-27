import type { DistrictSpot } from "@/lib/data/districts";
import { haversine } from "@/lib/live-navigation";

const PLACEHOLDER = "photo-coming-soon";

/** Stock photo sites: their pictures are never of the place itself. */
const STOCK = /unsplash\.com|picsum\.photos|pexels\.com|loremflickr/;

/** True when the image is an ExploreTN bespoke AI illustration rather than a real photograph. */
export function isAiIllustration(image?: string | null): image is string {
  return (
    !!image &&
    (/\/storage\/v1\/object\/public\/place-illustrations\//i.test(image) ||
      /^\/illustrations\/places\//i.test(image))
  );
}

/** False for missing values, the placeholder card and stock pictures. */
export function isUsablePhoto(image?: string | null): image is string {
  return !!image && !image.includes(PLACEHOLDER) && !STOCK.test(image);
}

/** True when the image is a hosted photo of the place, not a stock picture, AI illustration, or missing value. */
export function hasRealPhoto(image?: string | null): image is string {
  return isUsablePhoto(image) && /^(https?:)?\/\//.test(image) && !isAiIllustration(image);
}

/** Wikimedia photos in the catalogue are of the place itself, unless their note says otherwise. */
function isPlacePhoto(image: string) {
  return image.includes("wikimedia.org") && !photoShows(image);
}

/**
 * Many catalogue photos point at thumb.wikimedia.org, but Wikimedia serves its
 * /wikipedia/commons/thumb/... files from upload.wikimedia.org.
 */
export function photoUrl(image: string) {
  return image.replace(/^https?:\/\/thumb\.wikimedia\.org\//, "https://upload.wikimedia.org/");
}

/**
 * What the picture shows when it is not the place itself but its area or dish, stored in the address as "#shows=...".
 * The note travels with the photo, so every page can say so. Undefined for a photo of the place.
 */
export function photoShows(image?: string | null): string | undefined {
  const note = image?.split("#shows=")[1];
  if (!note) return undefined;
  try {
    return decodeURIComponent(note);
  } catch {
    return undefined;
  }
}

const norm = (s: string) =>
  s
    .toLowerCase()
    .replace(/\(.*?\)/g, " ")
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

export type PhotoIndex = {
  byName: Map<string, string>;
  located: { lat: number; lng: number; image: string }[];
};

/** Index the Supabase catalogue so a place can find its photo by name or by where it is. */
export function buildPhotoIndex(spots: DistrictSpot[] | undefined): PhotoIndex {
  const byName = new Map<string, string>();
  const located: PhotoIndex["located"] = [];
  for (const s of spots ?? []) {
    if (!hasRealPhoto(s.image)) continue;
    const key = norm(s.name);
    // A photo of the place itself wins over a stock photo with the same name.
    if (key && (!byName.has(key) || isPlacePhoto(s.image))) byName.set(key, photoUrl(s.image));
    if (isPlacePhoto(s.image) && s.latitude && s.longitude) {
      located.push({ lat: s.latitude, lng: s.longitude, image: photoUrl(s.image) });
    }
  }
  return { byName, located };
}

/**
 * The best photo for a place: its own photo when it has one, otherwise the catalogue photo with
 * the same name, otherwise the photo of a catalogue place within 150 m. Undefined when none fits.
 */
export function photoFor(
  index: PhotoIndex,
  place: { name: string; lat: number; lng: number; image?: string | null; altNames?: string[] },
): string | undefined {
  if (hasRealPhoto(place.image)) return photoUrl(place.image);
  // "Tada Falls (Ubbalamadugu Falls)" can also be found as "Ubbalamadugu Falls".
  const inBrackets = [...place.name.matchAll(/\(([^)]+)\)/g)].map((m) => m[1]);
  for (const n of [place.name, ...inBrackets, ...(place.altNames ?? [])]) {
    const hit = n && index.byName.get(norm(n));
    if (hit) return hit;
  }
  let best: { d: number; image: string } | undefined;
  for (const s of index.located) {
    const d = haversine([place.lat, place.lng], [s.lat, s.lng]);
    if (d <= 150 && (!best || d < best.d)) best = { d, image: s.image };
  }
  return best?.image;
}

export type CataloguePlace = {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  primaryCategory: string;
  distanceKm: number;
  photo: string;
};

/** Catalogue places with their own photo within radiusKm of a point, nearest first. */
export function photoPlacesNear(
  spots: DistrictSpot[] | undefined,
  lat: number,
  lng: number,
  radiusKm: number,
): CataloguePlace[] {
  const out: CataloguePlace[] = [];
  for (const s of spots ?? []) {
    if (!hasRealPhoto(s.image) || !isPlacePhoto(s.image) || !s.latitude || !s.longitude) continue;
    const km = haversine([lat, lng], [s.latitude, s.longitude]) / 1000;
    if (km < 0.5 || km > radiusKm) continue;
    out.push({
      id: `db-${s.id}`,
      name: s.name,
      latitude: s.latitude,
      longitude: s.longitude,
      primaryCategory: (s.dbCategory || s.category || "attraction").toString(),
      distanceKm: Math.round(km * 10) / 10,
      photo: photoUrl(s.image),
    });
  }
  return out.sort((a, b) => a.distanceKm - b.distanceKm);
}

/** Same place under two names: the same name, or pins within 150 m of each other. */
export function samePlace(
  a: { name: string; latitude: number; longitude: number },
  b: { name: string; latitude: number; longitude: number },
) {
  return (
    norm(a.name) === norm(b.name) ||
    haversine([a.latitude, a.longitude], [b.latitude, b.longitude]) < 150
  );
}
