// Self-check: npx tsx src/lib/trip-town.check.ts
import assert from "node:assert";
import { readFileSync } from "node:fs";
import { DISTRICT_INTROS } from "./data/district-intros";
import { TOWN_ABOUT } from "./data/town-about";
import { haversineKm } from "./geo-radius";
import { foldName } from "./tn-places";
import { findTripTown } from "./town-places";

globalThis.fetch = (async () =>
  new Response(readFileSync("public/data/tn-places.json"))) as unknown as typeof fetch;

// Every town with its own text on the site is found, and in the right place.
for (const [name, at] of Object.entries(TOWN_ABOUT)) {
  const centre = (await findTripTown(name))?.centre;
  assert.ok(centre && haversineKm(at.lat, at.lng, centre.lat, centre.lng) < 15, name);
}

// So are the towns named on the district pages, under their own name or one the site uses for them.
const OTHER_NAMES: Record<string, string> = {
  Nagercoil: "Kanniyakumari",
  Ramanathapuram: "Ramanathapuram & Rameswaram",
  Chidambaram: "Thillai Nataraja Temple",
  Tiruchengode: "Tiruchengodu",
  Bodinayakanur: "Bodinayakanur Hills & Cardamom Valley",
  Jolarpettai: "Jolarpet",
  Udumalpet: "Udumalapettai",
};
// Not in the list under any spelling. They must stay unknown, never become another town.
const MISSING = ["Tirukoilur", "Ulundurpet"];
for (const name of new Set(Object.values(DISTRICT_INTROS).flatMap((d) => d.towns ?? []))) {
  const town = await findTripTown(name);
  if (MISSING.includes(name)) assert.equal(town, undefined, name);
  else assert.equal(foldName(town?.name ?? ""), foldName(OTHER_NAMES[name] ?? name));
}

for (const name of ["Delhi", "Paris", "Mumbai", "Goa", "London"])
  assert.equal(await findTripTown(name), undefined, name);
assert.equal((await findTripTown("Madurrai"))?.name, "Madurai");
assert.equal((await findTripTown("கொடைக்கானல்"))?.name, "Kodaikanal");
console.log("trip-town: ok");
