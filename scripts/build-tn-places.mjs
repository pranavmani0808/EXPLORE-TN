// Rebuilds public/data/tn-places.json from OpenStreetMap: node scripts/build-tn-places.mjs
// The public server is often busy; run it again if it fails.
import { writeFileSync } from "node:fs";

async function overpass(query) {
  const res = await fetch("https://overpass-api.de/api/interpreter", {
    method: "POST",
    headers: { "User-Agent": "places-list-build" },
    body: new URLSearchParams({
      data: `[out:json][timeout:170];area["ISO3166-2"="IN-TN"]->.a;${query}`,
    }),
  });
  if (!res.ok) throw new Error(`OpenStreetMap server answered ${res.status}`);
  return (await res.json()).elements;
}

const KINDS = [
  "city",
  "town",
  "suburb",
  "neighbourhood",
  "quarter",
  "village",
  "locality",
  "hamlet",
];
const places = await overpass(`node["place"~"^(${KINDS.join("|")})$"]["name"](area.a);out;`);
const borders = await overpass(
  `relation["boundary"="administrative"]["admin_level"="5"](area.a);out geom;`,
);

const districts = borders
  .map((r) => ({
    name: (r.tags["name:en"] ?? r.tags.name).replace(/ district$/i, ""),
    box: r.bounds,
    ways: r.members.filter((m) => m.type === "way" && m.geometry).map((m) => m.geometry),
  }))
  .sort((a, b) => a.name.localeCompare(b.name));

/** Counts border crossings to the east of the point; works without joining the ways into rings. */
const inside = (d, lat, lon) => {
  if (lat < d.box.minlat || lat > d.box.maxlat || lon < d.box.minlon || lon > d.box.maxlon)
    return false;
  let odd = false;
  for (const way of d.ways)
    for (let i = 1; i < way.length; i++) {
      const [a, b] = [way[i - 1], way[i]];
      if (a.lat > lat !== b.lat > lat) {
        if (lon < a.lon + ((lat - a.lat) / (b.lat - a.lat)) * (b.lon - a.lon)) odd = !odd;
      }
    }
  return odd;
};

// "Nallūr" is typed "Nallur".
const plain = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").normalize("NFC").trim();
const round = (n) => Math.round(n * 1e4) / 1e4;

// Everyday names OpenStreetMap does not have.
const EXTRA_NAMES = { "Thiyagaraya Nagar": ["T Nagar"] };

const rows = [];
for (const { lat, lon, tags } of places) {
  const main = plain(/[a-z]/i.test(tags.name) ? tags.name : (tags["name:en"] ?? tags.name));
  const others = Object.entries(tags)
    .filter(([key]) =>
      /^(name|name:en|name:ta|(alt|old|official)_name(_?\d)?(:en|:ta)?)$/.test(key),
    )
    .flatMap(([, value]) => value.split(";").map(plain))
    .filter((n) => n && n.toLowerCase() !== main.toLowerCase());
  others.push(...(EXTRA_NAMES[main] ?? []));
  const district = districts.findIndex((d) => inside(d, lat, lon));
  const row = [main, round(lat), round(lon), KINDS.indexOf(tags.place), district];
  if (others.length) row.push([...new Set(others)]);
  rows.push(row);
}
// A short download means the server cut the answer off; keep the old file then.
if (rows.length < 20_000 || districts.length !== 38)
  throw new Error(`Incomplete: ${rows.length} places, ${districts.length} districts`);
rows.sort((a, b) => a[3] - b[3] || a[0].localeCompare(b[0]));
writeFileSync(
  new URL("../public/data/tn-places.json", import.meta.url),
  `{"kinds":${JSON.stringify(KINDS)},"districts":${JSON.stringify(districts.map((d) => d.name))},"places":[\n${rows.map((r) => JSON.stringify(r)).join(",\n")}\n]}\n`,
);
console.log(`${rows.length} places, ${rows.filter((r) => r[4] < 0).length} without a district`);
