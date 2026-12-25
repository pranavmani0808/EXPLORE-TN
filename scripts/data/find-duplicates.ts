/** Prints places that look like the same place listed twice: under 150 m apart, or the same name under 3 km, with similar names. */
import { currentSlug } from "@/lib/place-redirects";
import { loadRows, metres } from "./load-places";

const COMMON = new Set(
  "the of and in at a sri shri arulmigu temple kovil koil church lake falls waterfall waterfalls beach hill hills park garden museum fort palace view point viewpoint sanctuary dam swamy".split(
    " ",
  ),
);
const words = (s: string) =>
  s
    .toLowerCase()
    .replace(/\bst\.? /g, "saint ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .split(" ");
const telling = (s: string) => {
  const all = words(s.replace(/\(.*?\)/g, " "));
  const own = all.filter((w) => !COMMON.has(w));
  return own.length ? own : all;
};

const rows = await loadRows();
// The guide, code and database entries of one slug are one page already.
const bySlug = new Map<string, (typeof rows)[number]>();
for (const r of rows) {
  const slug = currentSlug(r.slug);
  if (!bySlug.has(slug)) bySlug.set(slug, { ...r, slug });
}
const list = [...bySlug.values()].filter((r) => r.lat && r.lng);
const found: string[] = [];
list.forEach((a, i) => {
  for (const b of list.slice(i + 1)) {
    const m = metres(a, b);
    if (m > 3000) continue;
    const [x, y] = [telling(a.name), telling(b.name)];
    const [short, long] = x.length <= y.length ? [x, y] : [y, x];
    const shared = short.filter((w) => long.includes(w)).length;
    const contained = shared === short.length;
    if (m < 150 ? shared === 0 : !contained || (short.length < 2 && a.category !== b.category))
      continue;
    found.push(
      `${String(Math.round(m)).padStart(5)} m | ${contained ? "same name" : "similar  "} | ${a.slug} (${a.from}, ${a.category}) "${a.name}" | ${b.slug} (${b.from}, ${b.category}) "${b.name}"`,
    );
  }
});
console.log(found.sort().join("\n"));
console.log(`${found.length} pairs`);
