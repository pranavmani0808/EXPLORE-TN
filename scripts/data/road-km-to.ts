import { haversine } from "@/lib/live-navigation";

type LatLng = [number, number];

const pause = (ms: number) => new Promise((done) => setTimeout(done, ms));
let last = 0;

/**
 * Road km between two points, from OSRM's /route, one pair at a time and one request a second as the public
 * server asks. Its /table is not used: with many points in one request it can move the start more than 100 km
 * away without an error, which gave places a distance shorter than the straight line. Undefined when there is
 * no road, when either end was moved more than 5 km, or when the road is shorter than the straight line.
 */
export async function roadKmTo(from: LatLng, to: LatLng): Promise<number | undefined> {
  const url = `https://router.project-osrm.org/route/v1/driving/${from[1]},${from[0]};${to[1]},${to[0]}?overview=false`;
  for (let attempt = 1; ; attempt++) {
    await pause(Math.max(0, last + 1000 - Date.now()));
    last = Date.now();
    const res = await fetch(url, { signal: AbortSignal.timeout(30_000) }).catch(() => undefined);
    // 400 is the service's own "no road" answer; anything else is worth another try.
    if (res?.ok || res?.status === 400) {
      const json = await res.json();
      if (json.code !== "Ok") return undefined;
      const ends = json.waypoints.map((w: { location: LatLng }): LatLng => [
        w.location[1],
        w.location[0],
      ]);
      if (haversine(ends[0], from) > 5000 || haversine(ends[1], to) > 5000) return undefined;
      const metres = json.routes[0].distance;
      // The ends may move a little, so the road can be slightly shorter for places next door.
      return metres >= haversine(ends[0], ends[1]) * 0.99 ? Math.round(metres / 1000) : undefined;
    }
    if (attempt === 5) throw new Error(`OSRM answered ${res?.status ?? "nothing"}`);
    await pause(attempt * 5000);
  }
}
