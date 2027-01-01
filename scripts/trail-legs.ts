// Measures the road legs of the temple trails, in the order the site shows them, and writes
// src/lib/data/trail-legs.json as { "from>to": [km, minutes] }. Run again when a trail or a pin changes:
//   npx tsx scripts/trail-legs.ts https://explore-tn-ochre.vercel.app
import { writeFileSync } from "node:fs";
import { getPlace } from "../src/data/places";
import { getPlaceGuide } from "../src/lib/data/place-guides";
import { TEMPLE_TRAILS } from "../src/lib/data/road-trails";
import { orderStopsByRoad } from "../src/lib/order-stops";
import { CHENNAI, fetchRoadLeg } from "../src/lib/road-route";

const site = process.argv[2] ?? "https://explore-tn-ochre.vercel.app";
const rows: { id: string; latitude: number; longitude: number }[] = await (
  await fetch(`${site}/api/v1/catalogue`)
).json();
const out: Record<string, [number, number]> = {};
for (const trail of TEMPLE_TRAILS) {
  const stops = trail.stops.map(({ slug }) => {
    // The same pin as findPlace in src/lib/place-page.ts.
    const guide = getPlaceGuide(slug);
    const at = getPlace(slug) ?? (guide ? undefined : rows.find((r) => r.id === slug));
    const [lat, lng] = at ? [at.latitude, at.longitude] : [guide?.lat, guide?.lng];
    if (!lat || !lng) throw new Error(`No pin for ${slug}`);
    return { slug, lat, lng };
  });
  const home = { slug: "chennai", lat: CHENNAI[0], lng: CHENNAI[1] };
  const loop = [home, ...orderStopsByRoad(stops, home), home];
  for (const [i, to] of loop.slice(1).entries()) {
    const from = loop[i]!;
    const leg = await fetchRoadLeg([from.lat, from.lng], [to.lat, to.lng]);
    if (!leg) throw new Error(`No road from ${from.slug} to ${to.slug}`);
    out[`${from.slug}>${to.slug}`] = [Math.round(leg.km), Math.round(leg.minutes)];
    await new Promise((r) => setTimeout(r, 1100));
  }
}
writeFileSync("src/lib/data/trail-legs.json", `${JSON.stringify(out, null, 1)}\n`);
console.log(Object.keys(out).length, "legs");
