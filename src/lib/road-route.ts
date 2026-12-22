import { haversine } from "./live-navigation";

type LatLng = [number, number];

export interface RoadLeg {
  km: number;
  minutes: number;
  coords: LatLng[];
}

/** Every distance "from Chennai" is measured from Chennai Central. */
export const CHENNAI: LatLng = [13.0827, 80.2757];

/**
 * One road leg from OSRM, the routing service the map page uses. Undefined when it fails, or when the road it
 * found starts or ends more than 5 km from the points (the public server sometimes snaps far away).
 */
export async function fetchRoadLeg(from: LatLng, to: LatLng): Promise<RoadLeg | undefined> {
  try {
    const res = await fetch(
      `https://router.project-osrm.org/route/v1/driving/${from[1]},${from[0]};${to[1]},${to[0]}?overview=full&geometries=geojson`,
      { signal: AbortSignal.timeout(10_000) },
    );
    if (!res.ok) return undefined;
    const json = await res.json();
    const route = json.routes?.[0];
    const ends = (json.waypoints ?? []).map((w: { location: LatLng }): LatLng => [
      w.location[1],
      w.location[0],
    ]);
    if (!route?.geometry?.coordinates?.length || ends.length !== 2) return undefined;
    if (haversine(ends[0], from) > 5000 || haversine(ends[1], to) > 5000) return undefined;
    return {
      km: route.distance / 1000,
      minutes: route.duration / 60,
      coords: route.geometry.coordinates.map(([lng, lat]: LatLng): LatLng => [lat, lng]),
    };
  } catch {
    return undefined;
  }
}
