// Fuel stations, restrooms and EV chargers along the road ahead, for the /drive page.
// Data comes from OpenStreetMap through the public Overpass API (free, no key). We ask only for a
// corridor around the next stretch of the route, then place every result on the route so the list
// can say "in 12 km".

import { haversine, snapToRoute, type NavRoute } from "@/lib/live-navigation";

export type AmenityKind = "fuel" | "restroom" | "ev";

export type RouteAmenity = {
  id: string;
  kind: AmenityKind;
  name: string;
  brand?: string | undefined;
  lat: number;
  lng: number;
  /** Metres from the route start to the point of the route nearest this place. */
  along: number;
  /** Metres from that point of the road to the place. */
  offRoad: number;
  /** A fuel station that says it has toilets. */
  hasToilets?: boolean | undefined;
  open24?: boolean | undefined;
};

const ENDPOINTS = [
  "https://overpass-api.de/api/interpreter",
  "https://overpass.private.coffee/api/interpreter",
];

/** How far either side of the road to look, in metres. */
export const CORRIDOR_METRES = 1500;

/** Points of the route between `from` and `to` metres, about every `every` metres. */
function corridorPoints(
  route: NavRoute,
  from: number,
  to: number,
  every = 1500,
): [number, number][] {
  const pts: [number, number][] = [];
  let next = from;
  for (let i = 0; i < route.coords.length; i++) {
    const d = route.cum[i] ?? 0;
    const pt = route.coords[i];
    if (!pt || d < from) continue;
    if (d > to) break;
    if (d >= next) {
      pts.push(pt);
      next = d + every;
    }
  }
  const lastIdx = route.cum.findIndex((d) => d > to);
  const last = route.coords[lastIdx === -1 ? route.coords.length - 1 : lastIdx];
  const lastPt = pts[pts.length - 1];
  if (last && (!lastPt || haversine(lastPt, last) > 200)) pts.push(last);
  return pts;
}

type OverpassElement = {
  type: string;
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
};

function kindOf(tags: Record<string, string>): AmenityKind | null {
  if (tags["amenity"] === "fuel") return "fuel";
  if (tags["amenity"] === "toilets") return "restroom";
  if (tags["amenity"] === "charging_station") return "ev";
  return null;
}

function labelFor(kind: AmenityKind, tags: Record<string, string>): string {
  const name = tags["name:en"] || tags["name"] || tags["brand"] || tags["operator"];
  if (name) return name;
  return kind === "fuel" ? "Fuel station" : kind === "ev" ? "EV charging" : "Public restroom";
}

/**
 * Fuel, restrooms and EV chargers within CORRIDOR_METRES of the route between `from` and `to`
 * metres along it, nearest first.
 */
export async function fetchRouteAmenities(
  route: NavRoute,
  from: number,
  to: number,
  signal?: AbortSignal,
): Promise<RouteAmenity[]> {
  const pts = corridorPoints(route, Math.max(0, from), Math.min(route.totalDistance, to));
  if (pts.length < 2) return [];
  const line = pts.map(([lat, lng]) => `${lat.toFixed(5)},${lng.toFixed(5)}`).join(",");
  const around = `(around:${CORRIDOR_METRES},${line})`;
  const q = `[out:json][timeout:25];(
nwr${around}["amenity"="fuel"];
nwr${around}["amenity"="toilets"];
nwr${around}["amenity"="charging_station"];
);out center tags 400;`;

  let json: { elements?: OverpassElement[] } | null = null;
  let lastErr: unknown = null;
  for (const url of ENDPOINTS) {
    try {
      const res = await fetch(url, {
        method: "POST",
        body: new URLSearchParams({ data: q }),
        ...(signal ? { signal } : {}),
      });
      if (!res.ok) throw new Error(`Overpass ${res.status}`);
      json = await res.json();
      break;
    } catch (e) {
      if ((e as Error)?.name === "AbortError") throw e;
      lastErr = e;
    }
  }
  if (!json) throw lastErr ?? new Error("No answer from OpenStreetMap");

  const out: RouteAmenity[] = [];
  for (const el of json.elements ?? []) {
    const tags = el.tags ?? {};
    const kind = kindOf(tags);
    const lat = el.lat ?? el.center?.lat;
    const lng = el.lon ?? el.center?.lon;
    if (!kind || lat == null || lng == null) continue;
    if (tags["access"] === "private" || tags["access"] === "no") continue;
    const s = snapToRoute(route, [lat, lng], 0);
    if (s.offRoute > CORRIDOR_METRES * 1.2) continue;
    out.push({
      id: `${el.type}/${el.id}`,
      kind,
      name: labelFor(kind, tags),
      brand: tags["brand"] && tags["brand"] !== tags["name"] ? tags["brand"] : undefined,
      lat,
      lng,
      along: s.along,
      offRoad: s.offRoute,
      hasToilets:
        kind === "fuel" && (tags["toilets"] === "yes" || tags["toilets:access"] === "customers"),
      open24: tags["opening_hours"] === "24/7",
    });
  }
  return out.sort((a, b) => a.along - b.along);
}

/** Does this place count for the chosen filter? Fuel stations with toilets count as restrooms. */
export function matchesKind(a: RouteAmenity, kind: AmenityKind): boolean {
  return a.kind === kind || (kind === "restroom" && !!a.hasToilets);
}
