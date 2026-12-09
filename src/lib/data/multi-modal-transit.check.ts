// Self-check: npx tsx src/lib/data/multi-modal-transit.check.ts
import assert from "node:assert";
import { getMultiStopJourney, generateMultiModalJourney } from "./multi-modal-transit";
const chennai = { name: "Chennai", lat: 13.08, lng: 80.27 }, trichy = { name: "Trichy", lat: 10.8, lng: 78.69 }, madurai = { name: "Madurai", lat: 9.93, lng: 78.12 };
const direct = generateMultiModalJourney(chennai, madurai).options.find((o) => o.id === "mode-car")!;
const multi = getMultiStopJourney([chennai, trichy, madurai])!.options.find((o) => o.id === "mode-car")!;
const a = generateMultiModalJourney(chennai, trichy).options.find((o) => o.id === "mode-car")!;
const b = generateMultiModalJourney(trichy, madurai).options.find((o) => o.id === "mode-car")!;
assert.equal(multi.distanceKm, a.distanceKm + b.distanceKm);
assert.equal(multi.totalDurationMinutes, a.totalDurationMinutes + b.totalDurationMinutes);
assert.ok(multi.distanceKm >= direct.distanceKm);
assert.equal(getMultiStopJourney([chennai, madurai])!.options.length, generateMultiModalJourney(chennai, madurai).options.length);
console.log("ok", direct.distanceKm, "->", multi.distanceKm, multi.totalCostEstimate);
