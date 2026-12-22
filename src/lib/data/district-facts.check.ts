import assert from "node:assert/strict";
import { pleasantMonths } from "../pleasant-months";
import { DISTRICT_FACTS } from "./district-facts";
import outlines from "./district-outlines.json";
import { DISTRICT_DETAILS } from "./districts";

const slugs = DISTRICT_DETAILS.map((d) => d.slug).sort();
assert.equal(slugs.length, 38);
assert.deepEqual(Object.keys(DISTRICT_FACTS).sort(), slugs);
assert.deepEqual(Object.keys(outlines).sort(), slugs);

const facts = Object.values(DISTRICT_FACTS);
assert.equal(
  facts.reduce((n, f) => n + f.seats, 0),
  234,
);
const area = facts.reduce((n, f) => n + f.areaKm2, 0);
assert.ok(Math.abs(area - 130_060) < 2600, `districts add up to ${area} sq km, not Tamil Nadu's`);
for (const f of facts) {
  assert.ok(f.source.startsWith("https://") && f.famousFor.length && f.history);
  assert.ok(f.climate?.length === 12 && f.climate.every(([high, low]) => high! > low!));
  assert.ok(f.festivals.every((x) => x.source.startsWith("https://")));
}
assert.deepEqual(
  pleasantMonths([
    [30, 20, 10],
    [33, 20, 10],
    [30, 20, 60],
  ]),
  [0],
);
