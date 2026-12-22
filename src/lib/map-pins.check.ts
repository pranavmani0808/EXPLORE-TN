import assert from "node:assert/strict";
import { FAMOUS_PLACES } from "./data/famous-places";
import { groupPins, pinIcon, pinsAt, rankPlaces } from "./map-pins";

const at = (p: { x: number; y: number }) => p;
const groups = groupPins(
  [
    { id: "a", x: 0, y: 0 },
    { id: "b", x: 100, y: 0 },
    { id: "c", x: 10, y: 0 },
    { id: "d", x: 80, y: 0 },
  ],
  at,
  30,
);
assert.deepEqual(
  groups.map((g) => [g.place.id, g.hidden.map((h) => h.id)]),
  [
    ["a", ["c"]],
    ["b", ["d"]],
  ],
);

const place = (id: string, name: string, dbCategory: string, state = "Tamil Nadu") => ({
  id,
  name,
  dbCategory,
  state,
});
assert.equal(pinIcon(place("x", "Kazimar Big Mosque", "temple")), "mosque");
assert.equal(pinIcon(place("x", "St. Mary's Cathedral", "heritage")), "church");
assert.equal(pinIcon(place("x", "Fort St. George", "fort")), "heritage");
assert.equal(pinIcon(place("x", "Saint Monica Lake", "lake")), "nature");
assert.equal(pinIcon(place("x", "Stone House", "heritage")), "heritage");

const all = rankPlaces([
  place("small", "Small temple", "temple"),
  place("marina-beach", "Marina Beach", "beach"),
  place("far", "Kerala temple", "temple", "Kerala"),
]);
assert.equal(all[0]!.id, "marina-beach");
const ids = (zoom: number, everyKind = true) =>
  pinsAt(all, zoom, (p) => ({ x: all.indexOf(p) * 1000, y: 0 }), everyKind).map((g) => g.place.id);
assert.deepEqual(ids(7), ["marina-beach"]);
assert.deepEqual(ids(7, false), ["marina-beach", "small"]);
assert.equal(ids(8).length, 3);
assert.equal(Object.keys(FAMOUS_PLACES).length, 40);
