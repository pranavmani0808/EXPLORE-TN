// Self-check: npx tsx src/lib/order-stops.check.ts
import assert from "node:assert";
import { orderStops, orderStopsByRoad } from "./order-stops";
const line = [3, 0, 4, 1, 2].map((x) => ({ id: x, lat: 10, lng: 77 + x }));
assert.deepEqual(orderStops(line, 10, { lat: 10, lng: 76 }).map((p) => p.id), [0, 1, 2, 3, 4]);
assert.deepEqual(orderStops(line, 10, { lat: 10, lng: 82 }).map((p) => p.id), [4, 3, 2, 1, 0]);
assert.equal(orderStops(line, 3).length, 3);
assert.deepEqual(orderStops([], 5), []);
console.log("ok");

const pancha = [
  { id: "kanchipuram", lat: 12.8475, lng: 79.6997 },
  { id: "thiruvanaikaval", lat: 10.8534, lng: 78.7054 },
  { id: "tiruvannamalai", lat: 12.2319, lng: 79.0677 },
  { id: "srikalahasti", lat: 13.7498, lng: 79.6984 },
  { id: "chidambaram", lat: 11.3992, lng: 79.6934 },
];
const chennai = { lat: 13.0827, lng: 80.2757 };
assert.deepEqual(
  orderStopsByRoad(pancha, chennai).map((p) => p.id),
  ["srikalahasti", "kanchipuram", "tiruvannamalai", "thiruvanaikaval", "chidambaram"],
);
assert.equal(orderStopsByRoad([...line, ...line], chennai).length, line.length * 2);
assert.deepEqual(orderStopsByRoad([], chennai), []);
