import type { RoadTrail } from "./data/trails";
import { orderStopsByRoad } from "./order-stops";
import { CHENNAI } from "./road-route";

/** A road trail's stops with their details, in driving order from Chennai and back. */
export async function loadTrailStops(trail: RoadTrail) {
  const { findPlace, photoOf } = await import("./place-page");
  const { getPlaceGuide } = await import("./data/place-guides");
  const found = await Promise.all(
    trail.stops.map(async ({ slug, label }) => {
      // A stop only the database knows is left out while the database is down.
      const p = await findPlace(slug).catch(() => undefined);
      if (!p) return undefined;
      const { name, nameTa, district, state, latitude, longitude, tagline, kind } = p;
      const image = (await photoOf(p, getPlaceGuide(slug)))?.url ?? "";
      return { slug, label, category: kind, name, nameTa, district, state, latitude, longitude, tagline, image };
    }),
  );
  const stops = found.filter((s) => !!s).map((s) => ({ ...s, lat: s.latitude, lng: s.longitude }));
  return orderStopsByRoad(stops, { lat: CHENNAI[0], lng: CHENNAI[1] });
}
