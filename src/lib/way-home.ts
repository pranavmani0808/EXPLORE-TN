import { haversine, type DriveStop } from "./live-navigation";

/** This close to a town's centre counts as being in it. */
const TOWN_KM = 5;

type Point = { lat: number; lng: number };
const km = (a: Point, b: Point) => haversine([a.lat, a.lng], [b.lat, b.lng]) / 1000;

export const isHome = (at: Point, home: Point) => km(at, home) <= TOWN_KM;

/** Where the drive home begins: the last stop of the trip that is not home itself (a round trip ends there). */
export function leaveFrom<T extends DriveStop>(trip: T[], home: Point | null): T | null {
  return [...trip].reverse().find((s) => !home || !isHome(s, home)) ?? null;
}

/** Places worth a stop on the way: not ones the trip already covered, nor ones in the town it ended in or at home. */
export function newOnTheWay<T extends { latitude: number; longitude: number }>(
  places: T[],
  trip: Point[],
  from: Point,
  home: Point,
): T[] {
  return places.filter((p) => {
    const at = { lat: p.latitude, lng: p.longitude };
    return km(at, from) > TOWN_KM && !isHome(at, home) && !trip.some((s) => km(s, at) < 0.6);
  });
}
