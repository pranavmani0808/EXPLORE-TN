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
