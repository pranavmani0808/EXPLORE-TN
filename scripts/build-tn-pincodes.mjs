// Rebuilds public/data/tn-pincodes.json: node scripts/build-tn-pincodes.mjs [saved.csv]
// Source: All India Pincode Directory, Department of Posts, data.gov.in, Government Open Data License - India.
// Many positions in that file are wrong: Rameswaram is 60 km off, and seven Chennai pincodes share one point in
// T Nagar. So a position counts only when it lies in or by the pincode's own district and is not a repeated filler,
// and towns in tn-places.json with the same name as a post office count double.
import { readFileSync, writeFileSync } from "node:fs";
import { foldName } from "../src/lib/tn-places.ts";

const PAGE = "/resource/all-india-pincode-directory-till-last-month";

async function download() {
  const site = "https://www.data.gov.in/backend/dmspublic/v1/resources";
  const info = await fetch(`${site}?filters%5Btitle%5D=pincode&format=json&limit=50`);
  const row = (await info.json()).data.rows.find((r) => r.node_alias[0] === PAGE);
  // The site's own download link, narrowed to Tamil Nadu.
  const res = await fetch(`${row.datafile_url[0]}&filters%5Bstatename%5D=TAMIL%20NADU`);
  if (!res.ok) throw new Error(`data.gov.in answered ${res.status}`);
  return res.text();
}

const csv = process.argv[2] ? readFileSync(process.argv[2], "utf8") : await download();
const [head, ...lines] = csv
  .trim()
  .split(/\r?\n/)
  .map((l) => [...l.matchAll(/(?:^|,)(?:"((?:[^"]|"")*)"|([^,]*))/g)].map((m) => m[1] ?? m[2]));
const offices = lines.map((l) => Object.fromEntries(head.map((h, i) => [h, l[i]?.trim() ?? ""])));

const towns = JSON.parse(
  readFileSync(new URL("../public/data/tn-places.json", import.meta.url), "utf8"),
);
// District names India Post spells in its own way.
const SPELLING = {
  TUTICORIN: "Thoothukudi",
  VILLUPURAM: "Viluppuram",
  SIVAGANGA: "Sivagangai",
  "THE NILGIRIS": "Nilgiris",
  Tirupathur: "Tirupattur",
};
const districtOf = (name) => {
  const wanted = foldName(SPELLING[name] ?? name);
  const i = towns.districts.findIndex((d) => foldName(d) === wanted);
  if (i < 0) throw new Error(`Unknown district ${name}`);
  return i;
};

const km = (a, b) =>
  Math.hypot((a[0] - b[0]) * 111, (a[1] - b[1]) * 111 * Math.cos((a[0] * Math.PI) / 180));

const byName = new Map();
const inDistrict = towns.districts.map(() => []);
for (const [name, lat, lng, , district, others = []] of towns.places) {
  if (district < 0) continue;
  inDistrict[district].push([lat, lng]);
  for (const n of new Set([name, ...others].map(foldName))) {
    const key = `${district} ${n}`;
    byName.set(key, [...(byName.get(key) ?? []), [lat, lng]]);
  }
}

const cleanName = (s) =>
  s
    .replace(/\s*\([^)]*\)\s*$/, "") // "Adyar S.O (Chennai)"
    .replace(/\s+S\.?O\.?\s+\w[\w ]*$/, "") // "Kovalam SO Kanchipuram"
    .replace(/\s*\b(ND\s*T?S|NDT?S|[BSHG])\.?\s*O\.?\s*$/i, "")
    .replace(/\s+MDO$|\s*\([^)]*\)\s*$/, "") // "Nungambakkam MDO", "Mangalam (SA)"
    .replace(/\s+/g, " ")
    .trim();

const pins = new Map();
for (const o of offices) {
  if (o.statename !== "TAMIL NADU" || !/^6\d{5}$/.test(o.pincode)) continue;
  pins.set(o.pincode, [...(pins.get(o.pincode) ?? []), o]);
}

const pinsAt = new Map();
for (const o of offices) {
  const at = `${o.latitude},${o.longitude}`;
  pinsAt.set(at, (pinsAt.get(at) ?? new Set()).add(o.pincode));
}

const rank = (o) => ({ HO: 0, PO: 2, BO: 4 })[o.officetype] + (o.delivery === "Delivery" ? 0 : 1);
const out = {};
const left = [];
for (const [pin, list] of [...pins].sort()) {
  const counts = new Map();
  for (const o of list) counts.set(o.district, (counts.get(o.district) ?? 0) + 1);
  const main = [...list].sort((a, b) => rank(a) - rank(b))[0];
  const points = [];
  for (const o of list) {
    const district = districtOf(o.district);
    const p = [Number(o.latitude), Number(o.longitude)];
    const filler = pinsAt.get(`${o.latitude},${o.longitude}`).size > 2;
    if (p[0] && p[1] && !filler && inDistrict[district].some((t) => km(t, p) < 10)) points.push(p);
    // Several villages can share one name; they only help when they are really one spot.
    const named = byName.get(`${district} ${foldName(cleanName(o.officename))}`) ?? [];
    if (named.length && named.every((t) => km(t, named[0]) < 5)) {
      points.push(named[0], named[0]);
      if (o === main) points.push(named[0]);
    }
  }
  // The point nearest to all the others, so one bad position cannot pull it away.
  const cost = (p) => points.reduce((n, q) => n + Math.min(km(p, q), 30), 0);
  const best = points.toSorted((a, b) => cost(a) - cost(b))[0];
  const near = best ? points.filter((p) => km(p, best) < 12).length : 0;
  // Left out rather than shown in the wrong place.
  if (!best || (points.length > 1 && near < 2)) {
    left.push(pin);
    continue;
  }
  out[pin] = [
    cleanName(main.officename),
    towns.districts[districtOf(main.district)],
    Math.round(best[0] * 1e4) / 1e4,
    Math.round(best[1] * 1e4) / 1e4,
  ];
}
// Pincodes with the same first four digits are neighbours. One far from all of them has a wrong position.
const strays = Object.keys(out).filter((pin) => {
  const others = Object.keys(out).filter((p) => p !== pin && p.startsWith(pin.slice(0, 4)));
  return others.length && others.every((p) => km(out[p].slice(2), out[pin].slice(2)) > 30);
});
for (const pin of strays) {
  delete out[pin];
  left.push(pin);
}
// A short download means the server cut the answer off; keep the old file then.
if (Object.keys(out).length < 1900)
  throw new Error(`Incomplete: ${Object.keys(out).length} pincodes`);
writeFileSync(
  new URL("../public/data/tn-pincodes.json", import.meta.url),
  `{\n${Object.entries(out)
    .map(([k, v]) => `${JSON.stringify(k)}:${JSON.stringify(v)}`)
    .join(",\n")}\n}\n`,
);
console.log(
  `${Object.keys(out).length} pincodes; left out for want of a sure position: ${left.join(" ") || "none"}`,
);
