// Self-check: npx tsx src/lib/destination-places.check.ts
import assert from "node:assert";
import { groupByCategory, placesForDestination } from "./destination-places";
import { findNearbyTown } from "./nearby-towns";
const p = (
  name: string,
  dbCategory: string,
  latitude: number,
  longitude: number,
  district = "around",
  address = "",
) => ({ name, dbCategory, latitude, longitude, district, address });
const munnar = { lat: 10.0889, lng: 77.0595 };
const all = [
  p("Attukad Waterfalls", "falls", 10.0535, 77.0586),
  p("attukad waterfalls", "falls", 10.06, 77.06),
  p("Chinnar Wildlife Sanctuary", "wildlife", 10.3052, 77.1794, "around", "Munnar–Udumalpet road"),
  p("Kodaikanal Lake", "lake", 10.2343, 77.4868, "dindigul"),
  p("Munnar Road Cafe", "cafe", 13.08, 80.27, "chennai"),
  p("No coordinates", "falls", 0, 0),
];
const found = placesForDestination(all, ["munnar"], munnar);
assert.deepEqual(
  found.map((x) => x.name),
  ["attukad waterfalls", "Chinnar Wildlife Sanctuary", "Munnar Road Cafe"],
);
assert.deepEqual(
  groupByCategory(found).map((g) => g.label),
  ["Waterfalls", "Wildlife & forests", "More places"],
);
assert.deepEqual(
  placesForDestination(all, ["Dindigul"], null).map((x) => x.name),
  ["Kodaikanal Lake"],
);
assert.deepEqual(placesForDestination(all, ["zzz"], null), []);
assert.equal(findNearbyTown(" Kodagu ")?.name, "Coorg");
assert.deepEqual(findNearbyTown("kerala"), { name: "Kerala", centre: null });
assert.equal(findNearbyTown("madurai"), null);

console.log("ok");
