/**
 * Measures the road distance from Chennai Central to every place with the public OSRM service, one a second,
 * and writes src/lib/data/road-km.json: slug -> [km, latitude, longitude]. Places already measured are kept;
 * set ALL=1 to measure every place again (about half an hour).
 */
import { readFileSync, writeFileSync } from "node:fs";
import { currentSlug } from "@/lib/place-redirects";
import { CHENNAI } from "@/lib/road-route";
import { loadRows } from "./load-places";
import { roadKmTo } from "./road-km-to";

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
  ([slug, p]) =>
    p.lat && (process.env["ALL"] || !(known[slug]?.[1] === p.lat && known[slug]?.[2] === p.lng)),
);
const failed: string[] = [];
for (const [slug, p] of todo) {
  const km = await roadKmTo(CHENNAI, [p.lat, p.lng]);
  if (km) known[slug] = [km, p.lat, p.lng];
  else {
    delete known[slug];
    failed.push(slug);
  }
}
const lines = Object.keys(known)
  .filter((slug) => places.has(slug))
  .sort()
  .map((slug) => `${JSON.stringify(slug)}:${JSON.stringify(known[slug])}`);
writeFileSync(FILE, `{\n${lines.join(",\n")}\n}\n`);
console.log(`${lines.length} measured, no road found for ${failed.length}: ${failed.join(", ")}`);
