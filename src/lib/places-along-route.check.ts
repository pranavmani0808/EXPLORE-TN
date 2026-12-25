// Run: npx tsx src/lib/places-along-route.check.ts
import assert from "node:assert/strict";
import { haversine } from "./live-navigation";
import { placesAlongRoute, stopsOnTheWay } from "./places-along-route";

const coords: [number, number][] = Array.from({ length: 200 }, (_, i) => [13 - i * 0.01, 80]);
const cum = coords.map((c) => haversine(coords[0]!, c));
const at = (name: string, latitude: number, longitude: number) => ({ name, latitude, longitude });
const found = placesAlongRoute({ coords, cum }, [
  at("late", 11.5, 80.02),
  at("early", 12.8, 79.95),
  at("too far", 12, 80.15),
  at("past the end", 10.5, 80),
]);
assert.deepEqual(
  found.map((p) => p.name),
  ["early", "late"],
);
assert.ok(Math.abs(found[0]!.alongKm - 22) < 2);
assert.ok(found.every((p) => p.offKm <= 10));

// The same road is about 221 km long: stretches 0-50, 50-100, 100-150, 150-200 and the end.
const stops = stopsOnTheWay({ coords, cum }, [
  at("in the start town", 12.95, 80.01),
  at("near the end", 11.05, 80),
  ...["a", "b", "c", "d"].map((n, i) => at(n, 12.7 - i * 0.02, 80.01)),
  at("unneeded side trip", 12.7, 80.2),
  at("lone", 12.3, 80.01),
  at("side trip", 12.2, 80.3),
  at("too far", 11.8, 80.8),
]);
assert.deepEqual(
  stops.map((p) => [p.name, p.sideTrip]),
  [
    ["a", false],
    ["b", false],
    ["c", false],
    ["lone", false],
    ["side trip", true],
  ],
);
console.log("places-along-route: ok");
