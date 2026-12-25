/** Prints places whose pin is outside their stored district, with how far outside it is. */
import { AROUND_DISTRICT } from "@/lib/data/around-districts";
import outlines from "@/lib/data/district-outlines.json";
import { districtAt } from "@/lib/district-at";
import { loadSpots } from "./load-places";

const all = outlines as unknown as Record<string, [number, number][][]>;
/** Kilometres from a point to a district's boundary. */
function toBorder(lat: number, lng: number, slug: string) {
  const kx = 111.32 * Math.cos((lat * Math.PI) / 180);
  let best = Infinity;
  for (const ring of all[slug] ?? [])
    for (let i = 1; i < ring.length; i++) {
      const [ax, ay] = [(ring[i - 1]![1] - lng) * kx, (ring[i - 1]![0] - lat) * 110.57];
      const [bx, by] = [(ring[i]![1] - lng) * kx, (ring[i]![0] - lat) * 110.57];
      const len = (bx - ax) ** 2 + (by - ay) ** 2 || 1;
      const k = Math.min(1, Math.max(0, -(ax * (bx - ax) + ay * (by - ay)) / len));
      best = Math.min(best, Math.hypot(ax + k * (bx - ax), ay + k * (by - ay)));
    }
  return best;
}
const rows = (await loadSpots())
  .filter((s) => (s.state ?? "Tamil Nadu") === "Tamil Nadu")
  .map((s) => ({ ...s, stored: AROUND_DISTRICT[s.id] ?? s.district! }))
  .map((s) => ({ ...s, at: districtAt(s.latitude, s.longitude, all) }))
  .filter((s) => s.at !== s.stored)
  .map((s) => ({ ...s, km: toBorder(s.latitude, s.longitude, s.stored) }))
  .sort((a, b) => b.km - a.km);
console.log(
  "| Place | Stored district | Pin is in | Km outside | Pin |\n| --- | --- | --- | --- | --- |",
);
for (const s of rows)
  console.log(
    `| ${s.name} (${s.id}) | ${s.stored} | ${s.at ?? "the sea or the coast line"} | ${s.km.toFixed(1)} | ${s.latitude}, ${s.longitude} |`,
  );
console.log(`\n${rows.length} places`);
