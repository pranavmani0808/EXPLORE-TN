// Self-check: npx tsx src/lib/rail-station.check.ts
import assert from "node:assert";
import { nearestStation } from "./rail-station";
assert.equal(nearestStation(9.9195, 78.1193)?.code, "MDU", "Meenakshi temple");
assert.equal(nearestStation(8.4957, 78.1289)?.code, "TCN", "Tiruchendur temple");
assert.equal(nearestStation(9.2881, 79.3174)?.code, "RMM", "Rameswaram temple");
assert.equal(nearestStation(0, 0), undefined);
console.log("ok");
