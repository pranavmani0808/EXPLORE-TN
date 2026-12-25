import assert from "node:assert/strict";
import { fillClass, nearbyFill } from "./row-fill";

const at = (id: string, latitude: number, dbCategory = "falls") => ({
  id,
  latitude,
  longitude: 78,
  dbCategory,
});
const all = [
  at("a", 10),
  at("b", 10.1),
  at("c", 10.2),
  at("d", 10.3),
  at("t", 10.01, "temple"),
  at("far", 13),
];
const slug = (p: { id: string }) => p.id;
const kind = (p: { dbCategory: string }) => p.dbCategory;
assert.deepEqual(nearbyFill([all[0]!], all, slug, kind).map(slug), ["b", "c"]);
assert.deepEqual(nearbyFill([all[0]!, all[1]!], all, slug, kind).map(slug), ["c"]);
assert.deepEqual(nearbyFill(all.slice(0, 3), all, slug, kind), []);
assert.deepEqual(nearbyFill([], all, slug, kind), []);
assert.deepEqual(nearbyFill([all[4]!], all, slug, kind), []);
assert.equal(fillClass(1), "hidden sm:flex");
assert.equal(fillClass(2), "hidden lg:flex");
console.log("row fill ok");
