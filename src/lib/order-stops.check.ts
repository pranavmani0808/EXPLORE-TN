// Self-check: npx tsx src/lib/order-stops.check.ts
import assert from "node:assert";
import { orderStops } from "./order-stops";
const line = [3, 0, 4, 1, 2].map((x) => ({ id: x, lat: 10, lng: 77 + x }));
assert.deepEqual(orderStops(line, 10, { lat: 10, lng: 76 }).map((p) => p.id), [0, 1, 2, 3, 4]);
assert.deepEqual(orderStops(line, 10, { lat: 10, lng: 82 }).map((p) => p.id), [4, 3, 2, 1, 0]);
assert.equal(orderStops(line, 3).length, 3);
assert.deepEqual(orderStops([], 5), []);
console.log("ok");
