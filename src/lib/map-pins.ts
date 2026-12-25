import { FAMOUS_PLACES } from "@/lib/data/famous-places";
import { hasRealPhoto } from "@/lib/place-photos";

export type PinIcon =
  | "temple"
  | "church"
  | "mosque"
  | "heritage"
  | "hills"
  | "falls"
  | "beaches"
  | "nature"
  | "food"
  | "other";

export const pinIconUrl = (icon: PinIcon) => `/map-icons/${icon}.webp`;

const BY_CATEGORY: Record<string, PinIcon> = {
  temple: "temple",
  church: "church",
  mosque: "mosque",
  heritage: "heritage",
  fort: "heritage",
  museum: "heritage",
  cave: "heritage",
  hill: "hills",
  viewpoint: "hills",
  falls: "falls",
  beach: "beaches",
  wildlife: "nature",
  lake: "nature",
  park: "nature",
  market: "food",
};

export type PinPlace = {
  id: string;
  name: string;
  dbCategory?: string | undefined;
  image?: string | undefined;
  state?: string | undefined;
};

export function pinIcon(place: PinPlace): PinIcon {
  const famous = FAMOUS_PLACES[place.id];
  if (famous) return famous;
  const icon = BY_CATEGORY[place.dbCategory ?? ""] ?? "other";
  // The database files churches under heritage and mosques under temple.
  if (icon === "temple" || icon === "heritage" || icon === "other") {
    if (/\b(mosque|masjid|dargah)\b/i.test(place.name)) return "mosque";
    if (place.dbCategory !== "fort" && place.dbCategory !== "museum")
      if (/\b(church|basilica|cathedral|our lady|st\.?|saint)\b/i.test(place.name)) return "church";
  }
  return icon;
}

/** Up to this zoom the map shows all of Tamil Nadu. */
export const STATE_ZOOM = 7;

/** From this zoom every place has its own icon, even two at the same spot. */
export const SPLIT_ZOOM = 16;

export const pinSize = (zoom: number) =>
  zoom <= 6 ? 28 : zoom <= 7 ? 36 : zoom <= 9 ? 40 : zoom <= 11 ? 46 : 52;

/** Most important first: hand-picked, then places with their own photo. */
export function rankPlaces<T extends PinPlace>(places: T[]): T[] {
  const rank = (p: T) => (FAMOUS_PLACES[p.id] ? 0 : hasRealPhoto(p.image) ? 1 : 2);
  const order = Object.keys(FAMOUS_PLACES);
  return [...places].sort(
    (a, b) => rank(a) - rank(b) || (rank(a) ? 0 : order.indexOf(a.id) - order.indexOf(b.id)),
  );
}

/** What the map shows at a zoom: one famous place per district from afar, then more and more. */
export function pinsAt<T extends PinPlace>(
  ranked: T[],
  zoom: number,
  at: (place: T) => { x: number; y: number },
  everyKind: boolean,
): PinGroup<T>[] {
  if (zoom >= SPLIT_ZOOM) return ranked.map((place) => ({ place, hidden: [] }));
  const size = pinSize(zoom);
  if (zoom > STATE_ZOOM) return groupPins(ranked, at, size * 1.2);
  const inState = ranked.filter((p) => p.state === "Tamil Nadu");
  if (!everyKind) return groupPins(inState, at, size * 1.2);
  // Famous places may touch a little; a count would only distract here.
  return groupPins(
    inState.filter((p) => FAMOUS_PLACES[p.id]),
    at,
    size * 0.5,
  ).map(({ place }) => ({ place, hidden: [] }));
}

export interface PinGroup<T> {
  place: T;
  /** Places too close to `place` to have their own icon at this zoom. */
  hidden: T[];
}

/**
 * Keeps places at least `gap` pixels apart, earlier ones first. The rest join the nearest kept one.
 * shortcut: compares every pair, fine for a few thousand places; use a grid beyond that.
 */
export function groupPins<T>(
  places: T[],
  at: (place: T) => { x: number; y: number },
  gap: number,
): PinGroup<T>[] {
  const kept: (PinGroup<T> & { x: number; y: number })[] = [];
  for (const place of places) {
    const { x, y } = at(place);
    let nearest: (typeof kept)[number] | undefined;
    let best = gap;
    for (const k of kept) {
      const d = Math.hypot(k.x - x, k.y - y);
      if (d < best) {
        best = d;
        nearest = k;
      }
    }
    if (nearest) nearest.hidden.push(place);
    else kept.push({ place, hidden: [], x, y });
  }
  return kept;
}
