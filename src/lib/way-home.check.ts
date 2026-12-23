// Run: npx tsx src/lib/way-home.check.ts
import assert from "node:assert/strict";
import { isHome, leaveFrom, newOnTheWay } from "./way-home";

const chennai = { name: "Chennai", lat: 13.0827, lng: 80.2707 };
const vellore = { name: "Vellore", lat: 12.9165, lng: 79.1325 };
const ooty = { name: "Ooty", lat: 11.4102, lng: 76.695 };

assert.equal(leaveFrom([chennai, vellore, ooty], chennai), ooty);
assert.equal(leaveFrom([chennai, ooty, chennai], chennai), ooty, "a round trip starts home again");
assert.equal(leaveFrom([chennai, ooty], null), ooty);
assert.equal(leaveFrom([], chennai), null);
assert.equal(leaveFrom([chennai], chennai), null);
assert.ok(isHome({ lat: 13.09, lng: 80.28 }, chennai));

const place = (name: string, latitude: number, longitude: number) => ({
  name,
  latitude,
  longitude,
});
assert.deepEqual(
  newOnTheWay(
    [
      place("seen on the way out", 12.9167, 79.1327),
      place("new", 12.22, 79.07),
      place("in the town just visited", 11.42, 76.71),
      place("in the home town", 13.08, 80.28),
    ],
    [vellore],
    ooty,
    chennai,
  ).map((p) => p.name),
  ["new"],
);
console.log("way-home: ok");
