// Self-check: npx tsx src/lib/trip-place.check.ts
import assert from "node:assert";
import { tripPlace } from "./trip-place";
for (const [title, place] of [
  ["OOTY 3 Days trip", "OOTY"],
  ["3 days in Munnar", "Munnar"],
  ["2 nights / 3 days trip to Kodaikanal", "Kodaikanal"],
  ["Ooty & Coonoor 4-day tour", "Ooty & Coonoor"],
  ["Munnar", "Munnar"],
  ["3 days trip", "3 days trip"],
] as const)
  assert.equal(tripPlace(title), place);
console.log("ok");
