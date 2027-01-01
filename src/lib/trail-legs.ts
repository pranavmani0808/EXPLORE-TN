import legs from "./data/trail-legs.json";
import { fetchRoadLeg } from "./road-route";

type Point = { slug?: string | undefined; lat: number; lng: number };
/** OSRM assumes free roads, so its times get a quarter more, as in the trip planner. */
const TRAFFIC = 1.25;

export type TrailLeg = { km: number; minutes: number };

/** Road km and driving minutes between two stops: measured ones we hold, else asked from the routing service. */
export async function trailLeg(from: Point, to: Point): Promise<TrailLeg | undefined> {
  const stored = (legs as Record<string, number[]>)[
    `${from.slug ?? "chennai"}>${to.slug ?? "chennai"}`
  ];
  if (stored) return { km: stored[0]!, minutes: Math.round(stored[1]! * TRAFFIC) };
  const leg = await fetchRoadLeg([from.lat, from.lng], [to.lat, to.lng]);
  return leg && { km: Math.round(leg.km), minutes: Math.round(leg.minutes * TRAFFIC) };
}
