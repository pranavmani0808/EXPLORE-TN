// Self-check: npx esbuild src/lib/tn-places.check.ts --bundle --platform=node --format=esm | node --input-type=module
import assert from "node:assert";
import { readFileSync } from "node:fs";
import { suggestPlaces, type TnPlaceList } from "./tn-places";

const list: TnPlaceList = JSON.parse(readFileSync("public/data/tn-places.json", "utf8"));
const first = (q: string) => {
  const s = suggestPlaces(q, [], list)[0];
  return s && `${s.name}, ${s.sublabel}`;
};

assert.equal(first("karur"), "Karur, City · Karur district");
assert.match(first("velachery"), /^Velachery, Suburb · Chennai/);
assert.match(first("t nagar"), /^Thiyagaraya Nagar, Suburb · Chennai/);
assert.match(first("Tuticorin"), /^Thoothukudi/);
assert.match(first("ooty"), /^Udhagamandalam/);
assert.match(first("thiruvaroor"), /^Thiruvarur|^Tiruvarur/);
assert.match(first("கோயம்புத்தூர்"), /^Coimbatore/);
assert.match(first("coimbatoer"), /^Coimbatore/); // two letters swapped
assert.match(first("kumbakonm"), /^Kumbakonam/);
assert.equal(first("qxjkvb"), undefined);
assert.equal(first(" - "), undefined);

// The site's own entry is kept once, and one that matches only by district goes last.
const own = [
  { id: "poi", name: "Some Temple", sublabel: "", lat: 10.96, lng: 78.08 },
  { id: "area", name: "Karur", sublabel: "", lat: 10.96, lng: 78.08 },
];
const ids = suggestPlaces("karur", own, list, 500).map((s) => s.id);
assert.equal(ids[0], "area");
assert.equal(ids.at(-1), "poi");
assert.deepEqual(
  suggestPlaces("karur", own, null).map((s) => s.id),
  ["area", "poi"],
);

const t = performance.now();
for (const q of ["ma", "mad", "tiru", "pudur", "xyzab"]) suggestPlaces(q, own, list);
console.log(`tn-places ok, ${((performance.now() - t) / 5).toFixed(0)} ms a search`);
