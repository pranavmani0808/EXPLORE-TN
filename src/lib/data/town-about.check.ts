import assert from "node:assert/strict";
import { districtAt } from "../district-at";
import outlines from "./district-outlines.json";
import { getPlaceGuide } from "./place-guides";
import { TOWN_ABOUT } from "./town-about";

const rings = outlines as unknown as Record<string, [number, number][][]>;
assert.equal(Object.keys(TOWN_ABOUT).length, 24);
for (const [name, town] of Object.entries(TOWN_ABOUT)) {
  assert.ok(town.source.startsWith("https://") && town.geography, name);
  assert.equal(!town.guide || getPlaceGuide(town.guide)?.kind === "hill", true, name);
  if (town.guide) assert.equal(town.climate?.length, 12, `${name} needs its own climate`);
}
const at = (name: string) => districtAt(TOWN_ABOUT[name]!.lat, TOWN_ABOUT[name]!.lng, rings);
assert.equal(at("ooty"), "the-nilgiris");
assert.equal(at("kodaikanal"), "dindigul");
assert.equal(at("madurai"), "madurai");
assert.equal(districtAt(10.0889, 77.0595, rings), undefined); // Munnar, Kerala
