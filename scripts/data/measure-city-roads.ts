/** Measures the road from each city guide's centre to the places within 100 km. Writes city-road-km.json. */
import { writeFileSync } from "node:fs";
import { CITY_GUIDES } from "@/lib/data/city-guides";
import { haversineKm } from "@/lib/geo-radius";
import { withPages } from "@/lib/town-places";
import { loadSpots } from "./load-places";
import { roadKmTo } from "./road-km-to";

const spots = withPages((await loadSpots()).filter((s) => s.latitude));
const out: Record<string, Record<string, number>> = {};
for (const city of CITY_GUIDES) {
  const near = spots.filter((s) => {
    const km = haversineKm(city.lat, city.lng, s.latitude, s.longitude);
    return km > city.radiusKm && km <= 100;
  });
  const found: [string, number][] = [];
  for (const s of near) {
    const km = await roadKmTo([city.lat, city.lng], [s.latitude, s.longitude]);
    if (km) found.push([s.pageSlug, km]);
  }
  out[city.slug] = Object.fromEntries(found.sort(([a], [b]) => a.localeCompare(b)));
  console.log(city.slug, found.length);
}
writeFileSync("src/lib/data/city-road-km.json", `${JSON.stringify(out, null, 1)}\n`);
