/**
 * Measures the road distance from Chennai Central to every place, 90 at a time, with the public OSRM service,
 * and writes src/lib/data/road-km.json: slug -> [km, latitude, longitude]. Places already measured are kept.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { haversine } from "@/lib/live-navigation";
import { currentSlug } from "@/lib/place-redirects";
import { CHENNAI } from "@/lib/road-route";
import { loadRows } from "./load-places";

const FILE = "src/lib/data/road-km.json";
const known: Record<string, [number, number, number]> = JSON.parse(readFileSync(FILE, "utf8"));
// The page of a place uses the pin in the code first, then the guide's, then the database's.
const rank = { database: 0, guide: 1, code: 2 };
const places = new Map(
  (await loadRows())
    .sort((a, b) => rank[a.from] - rank[b.from])
    .map((r) => [currentSlug(r.slug), r]),
);
const todo = [...places].filter(
  ([slug, p]) => p.lat && !(known[slug]?.[1] === p.lat && known[slug]?.[2] === p.lng),
);
const failed: string[] = [];
for (let i = 0; i < todo.length; i += 90) {
  const group = todo.slice(i, i + 90);
  const points = [[CHENNAI[0], CHENNAI[1]], ...group.map(([, p]) => [p.lat, p.lng])];
  const res = await fetch(
    `https://router.project-osrm.org/table/v1/driving/${points.map(([a, b]) => `${b},${a}`).join(";")}?sources=0&annotations=distance`,
  );
  if (!res.ok) throw new Error(`OSRM answered ${res.status}`);
  const json = await res.json();
  group.forEach(([slug, p], n) => {
    const metres = json.distances[0][n + 1];
    const [lng, lat] = json.destinations[n + 1].location;
    // The service snaps to the nearest road; a road more than 5 km off is not the way to this place.
    if (metres == null || haversine([lat, lng], [p.lat, p.lng]) > 5000) failed.push(slug);
    else known[slug] = [Math.round(metres / 1000), p.lat, p.lng];
  });
  await new Promise((done) => setTimeout(done, 1500));
}
const lines = Object.keys(known)
  .filter((slug) => places.has(slug))
  .sort()
  .map((slug) => `${JSON.stringify(slug)}:${JSON.stringify(known[slug])}`);
writeFileSync(FILE, `{\n${lines.join(",\n")}\n}\n`);
console.log(`${lines.length} measured, no road found for ${failed.length}: ${failed.join(", ")}`);
