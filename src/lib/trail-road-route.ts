// Road geometry through stops in order, fetched one leg at a time.
// The OSRM demo server sometimes snaps the first stop of a multi-waypoint request
// far away (Thiruttani -> Puducherry), so each leg is routed alone and any leg
// that fails or snaps >5 km off falls back to a straight segment. The line always
// starts and ends exactly on the stops.
type LatLng = [number, number];

function km([a, b]: LatLng, [c, d]: LatLng) {
  const r = Math.PI / 180;
  const x = (d - b) * r * Math.cos(((a + c) / 2) * r);
  const y = (c - a) * r;
  return Math.sqrt(x * x + y * y) * 6371;
}

async function fetchLeg(from: LatLng, to: LatLng): Promise<LatLng[]> {
  try {
    const url = `https://router.project-osrm.org/route/v1/driving/${from[1]},${from[0]};${to[1]},${to[0]}?overview=full&geometries=geojson`;
    const res = await fetch(url);
    if (res.ok) {
      const json = await res.json();
      const wps = json.waypoints ?? [];
      const coords: Array<[number, number]> | undefined = json.routes?.[0]?.geometry?.coordinates;
      const snappedOk =
        wps.length === 2 &&
        km([wps[0].location[1], wps[0].location[0]], from) < 5 &&
        km([wps[1].location[1], wps[1].location[0]], to) < 5;
      if (coords?.length && snappedOk) return [from, ...coords.map(([lng, lat]) => [lat, lng] as LatLng), to];
    }
  } catch {
    // network error: straight segment below
  }
  return [from, to];
}

export async function fetchTrailRoadRoute(stops: LatLng[]): Promise<LatLng[]> {
  if (stops.length < 2) return stops;
  const legs = await Promise.all(stops.slice(0, -1).map((s, i) => fetchLeg(s, stops[i + 1])));
  return legs.flat();
}
