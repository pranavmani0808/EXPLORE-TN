/**
 * Lists the place rows that need a person to look at them, as CSV.
 * Read only. Run: npx tsx scripts/audit-places.ts > reports/places-audit.csv
 */
import { readFileSync } from "node:fs";

const env = Object.fromEntries(
  readFileSync(new URL("../.env", import.meta.url), "utf8")
    .split("\n")
    .flatMap((line) => {
      const m = /^(\w+)=(.*)$/.exec(line.trim());
      return m ? [[m[1], m[2]!.replace(/^["']|["']$/g, "")]] : [];
    }),
);
const url = env["VITE_SUPABASE_URL"];
const key = env["VITE_SUPABASE_PUBLISHABLE_KEY"] || env["VITE_SUPABASE_ANON_KEY"];
if (!url || !key) throw new Error("Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env");

const service = readFileSync(
  new URL("../src/lib/supabase-places-service.ts", import.meta.url),
  "utf8",
);
const tables = [
  ...new Set([...service.matchAll(/return "(places_\w+)"/g)].map((m) => m[1]!)),
  "places_around",
];

type Row = {
  table: string;
  slug: string;
  name: string;
  description: string | null;
  latitude: number | null;
  longitude: number | null;
  image_url: string | null;
};
const rows: Row[] = [];
for (const table of tables) {
  const res = await fetch(
    `${url}/rest/v1/${table}?select=slug,name,description,latitude,longitude,image_url&limit=1000`,
    { headers: { apikey: key, Authorization: `Bearer ${key}` } },
  );
  if (!res.ok) throw new Error(`${table}: ${res.status} ${await res.text()}`);
  for (const row of (await res.json()) as Omit<Row, "table">[]) rows.push({ table, ...row });
}

// Districts, their other spellings, and towns whose name must not be a place's slug.
const TOWNS =
  "ooty kodaikanal yercaud valparai coonoor kotagiri rameswaram kanyakumari kumbakonam chidambaram mahabalipuram velankanni palani courtallam hosur karaikudi pollachi mettupalayam trichy tuticorin tanjore pondicherry munnar nilgiris the-nilgiris".split(
    " ",
  );
const cityNames = new Set([
  ...tables.map((t) => t.replace("places_", "")).filter((t) => t !== "around"),
  ...TOWNS,
]);

const groupBy = (keyOf: (r: Row) => string) => {
  const groups = new Map<string, Row[]>();
  for (const r of rows) groups.set(keyOf(r), [...(groups.get(keyOf(r)) ?? []), r]);
  return groups;
};
const at = (r: Row) => `${r.latitude},${r.longitude}`;
const byPoint = groupBy(at);
const bySlug = groupBy((r) => r.slug);
const STOCK = /unsplash\.com|picsum\.photos|pexels\.com|loremflickr/;

const cell = (v: unknown) => {
  const s = String(v ?? "");
  // A leading = + - @ would run as a formula in a spreadsheet.
  const safe = /^[=+@]|^-(?!\d)/.test(s) ? `'${s}` : s;
  return /[",\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
};
const print = (...cells: unknown[]) => console.log(cells.map(cell).join(","));
const totals: Record<string, number> = {};

print("issue", "table", "slug", "name", "latitude", "longitude", "detail");
for (const r of rows) {
  const report = (issue: string, detail = "") => {
    totals[issue] = (totals[issue] ?? 0) + 1;
    print(issue, r.table, r.slug, r.name, r.latitude, r.longitude, detail);
  };
  const others = (group: Row[] | undefined) =>
    (group ?? []).filter((o) => o !== r).map((o) => `${o.name} (${o.table})`);
  const text = r.description?.trim() ?? "";
  if (!r.latitude || !r.longitude) report("missing_coordinates");
  else if (others(byPoint.get(at(r))).length)
    report("duplicate_coordinates", others(byPoint.get(at(r))).join("; "));
  if (others(bySlug.get(r.slug)).length)
    report("duplicate_slug", others(bySlug.get(r.slug)).join("; "));
  if (cityNames.has(r.slug)) report("slug_is_a_town_or_district");
  if (!r.image_url) report("missing_image");
  else if (STOCK.test(r.image_url)) report("stock_image", r.image_url);
  if (!text) report("missing_description");
  else if (text.length < 60) report("short_description", `${text.length} characters: ${text}`);
}
console.error(`${rows.length} places in ${tables.length} tables`, totals);
