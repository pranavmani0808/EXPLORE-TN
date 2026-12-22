// Run: npx tsx src/lib/places-along-route.check.ts
import assert from "node:assert/strict";
import { haversine } from "./live-navigation";
import { placesAlongRoute } from "./places-along-route";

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
console.log("places-along-route: ok");
