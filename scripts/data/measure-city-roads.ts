/** Measures the road from each city guide's centre to the places within 100 km. Writes city-road-km.json. */
import { writeFileSync } from "node:fs";
import { CITY_GUIDES } from "@/lib/data/city-guides";
import { haversineKm } from "@/lib/geo-radius";
import { withPages } from "@/lib/town-places";
import { loadSpots } from "./load-places";

const spots = withPages((await loadSpots()).filter((s) => s.latitude));
const out: Record<string, Record<string, number>> = {};
for (const city of CITY_GUIDES) {
  const near = spots.filter((s) => {
    const km = haversineKm(city.lat, city.lng, s.latitude, s.longitude);
    return km > city.radiusKm && km <= 100;
  });
  const found: [string, number][] = [];
  for (let i = 0; i < near.length; i += 90) {
    const group = near.slice(i, i + 90);
    const points = [
      `${city.lng},${city.lat}`,
      ...group.map((s) => `${s.longitude},${s.latitude}`),
    ].join(";");
    const res = await fetch(
      `https://router.project-osrm.org/table/v1/driving/${points}?sources=0&annotations=distance`,
    );
    if (!res.ok) throw new Error(`OSRM answered ${res.status}`);
    const json = await res.json();
    group.forEach((s, n) => {
      const metres = json.distances[0][n + 1];
      if (metres) found.push([s.pageSlug, Math.round(metres / 1000)]);
    });
    await new Promise((done) => setTimeout(done, 1200));
  }
  out[city.slug] = Object.fromEntries(found.sort(([a], [b]) => a.localeCompare(b)));
  console.log(city.slug, found.length);
}
writeFileSync("src/lib/data/city-road-km.json", `${JSON.stringify(out, null, 1)}\n`);
