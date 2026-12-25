import { worthSeeing } from "./day-plan";
import { haversine, type NavRoute } from "./live-navigation";

/** Places within `maxKm` of the road line, in the order you pass them. `alongKm` counts from the start. */
export function placesAlongRoute<T extends { latitude: number; longitude: number }>(
  route: Pick<NavRoute, "coords" | "cum">,
  places: T[],
  maxKm = 10,
): (T & { alongKm: number; offKm: number })[] {
  // One point a kilometre is close enough for a 10 km corridor and keeps long routes quick.
  const line: { at: [number, number]; along: number }[] = [];
  route.coords.forEach((at, i) => {
    const along = route.cum[i]!;
    if (!line.length || along - line.at(-1)!.along >= 1000 || i === route.coords.length - 1) {
      line.push({ at, along });
    }
  });
  const reach = maxKm / 100; // degrees, a little wider than maxKm at these latitudes
  return places
    .flatMap((p) => {
      let off = Infinity;
      let along = 0;
      for (const s of line) {
        if (Math.abs(s.at[0] - p.latitude) > reach || Math.abs(s.at[1] - p.longitude) > reach)
          continue;
        const m = haversine(s.at, [p.latitude, p.longitude]);
        if (m < off) {
          off = m;
          along = s.along;
        }
      }
      return off <= maxKm * 1000 ? [{ ...p, alongKm: along / 1000, offKm: off / 1000 }] : [];
    })
    .sort((a, b) => a.alongKm - b.alongKm);
}

/** On the road, for a driver: a short turn off it. */
const ON_ROAD_KM = 5;
const SIDE_TRIP_KM = 50;
/** Places this close to the start or the end belong to that town, not to the drive. */
const TOWN_KM = 15;
const STRETCH_KM = 50;
const PER_STRETCH = 3;

type Stop = {
  id?: string;
  latitude: number;
  longitude: number;
  name: string;
  image?: string;
  description?: string;
  dbCategory?: string | undefined;
};

/**
 * The few places worth stopping for on a drive, in driving order: at most three in every 50 km, right on the
 * road where there are any. A stretch with fewer than two of those also gets side trips up to 50 km away.
 */
export function stopsOnTheWay<T extends Stop>(
  route: { coords: NavRoute["coords"]; cum: NavRoute["cum"] },
  places: T[],
): (T & { alongKm: number; offKm: number; sideTrip: boolean })[] {
  const ends = [route.coords[0]!, route.coords.at(-1)!];
  const total = route.cum.at(-1)! / 1000;
  const stretches: (T & { alongKm: number; offKm: number })[][] = [];
  for (const p of placesAlongRoute(route, places, SIDE_TRIP_KM)) {
    if (p.alongKm < TOWN_KM || total - p.alongKm < TOWN_KM) continue;
    if (ends.some((e) => haversine(e, [p.latitude, p.longitude]) < TOWN_KM * 1000)) continue;
    // Rows for a whole town are not a stop.
    if (/ (city|town|corporation|municipality)$/i.test(p.name)) continue;
    (stretches[Math.floor(p.alongKm / STRETCH_KM)] ??= []).push(p);
  }
  // Every kind gets a turn: one that is already in the list counts for less.
  const used: Record<string, number> = {};
  const score = (p: (typeof stretches)[number][number]) =>
    (p.image ? 4 : 0) +
    worthSeeing(p) / 2 -
    2 * (used[p.dbCategory ?? ""] ?? 0) -
    p.offKm / 10;
  return stretches.flatMap((stretch) => {
    const onRoad = stretch.filter((p) => p.offKm <= ON_ROAD_KM);
    const picked: typeof stretch = [];
    const take = (pool: typeof stretch) => {
      const left = [...pool];
      while (left.length && picked.length < PER_STRETCH) {
        const best = left.reduce((a, b) => (score(b) > score(a) ? b : a));
        left.splice(left.indexOf(best), 1);
        picked.push(best);
        used[best.dbCategory ?? ""] = (used[best.dbCategory ?? ""] ?? 0) + 1;
      }
    };
    take(onRoad);
    if (onRoad.length < 2) take(stretch.filter((p) => p.offKm > ON_ROAD_KM));
    return picked
      .sort((a, b) => a.alongKm - b.alongKm)
      .map((p) => ({ ...p, sideTrip: p.offKm > ON_ROAD_KM }));
  });
}
