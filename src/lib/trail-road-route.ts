import { fetchRoadLeg } from "./road-route";

type LatLng = [number, number];

/**
 * The road line through the stops in order. A leg the routing service cannot answer is drawn straight, and
 * then `km` is undefined: a total with a guessed leg in it is not a real distance.
 */
export async function fetchTrailRoadRoute(
  stops: LatLng[],
): Promise<{ coords: LatLng[]; km: number | undefined }> {
  if (stops.length < 2) return { coords: stops, km: undefined };
  const legs = await Promise.all(stops.slice(1).map((to, i) => fetchRoadLeg(stops[i]!, to)));
  return {
    coords: legs.flatMap((leg, i) => [stops[i]!, ...(leg?.coords ?? []), stops[i + 1]!]),
    km: legs.every(Boolean) ? Math.round(legs.reduce((sum, l) => sum + l!.km, 0)) : undefined,
  };
}
