import assert from "node:assert";
import { byQuality } from "./destination-places";

const text = "A long enough description to tell a visitor what the place is about.";
const at = (name: string, lat: number, extra = {}) => ({
  name,
  address: "",
  latitude: lat,
  longitude: 80,
  ...extra,
});
const names = byQuality(
  [
    at("near, empty", 13.01),
    at("far, full", 13.7, { image: "x.jpg", description: text }),
    at("near, full", 13.2, { image: "x.jpg", description: text }),
    at("very far, full", 15, { image: "x.jpg", description: text }),
  ],
  { lat: 13, lng: 80 },
).map((p) => p.name);
assert.deepEqual(names, ["near, full", "far, full", "near, empty", "very far, full"]);
console.log("destination-places ok");
