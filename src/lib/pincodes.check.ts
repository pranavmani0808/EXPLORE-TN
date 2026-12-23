// Self-check: npx esbuild src/lib/pincodes.check.ts --bundle --platform=node --format=esm | node --input-type=module
import assert from "node:assert";
import { readFileSync } from "node:fs";
import { findPincode, readPincode } from "./pincodes";

globalThis.fetch = (async () =>
  new Response(readFileSync("public/data/tn-pincodes.json"))) as typeof fetch;

assert.equal(readPincode("625 001"), "625001");
for (const no of ["62500", "6250011", "025001", "Madurai 625001", ""])
  assert.equal(readPincode(no), null);

/** Within about 5 km of the real spot. */
async function near(pin: string, lat: number, lng: number) {
  const found = await findPincode(pin);
  assert.ok(found, pin);
  assert.ok(
    Math.hypot(found.lat - lat, found.lng - lng) < 0.045,
    `${pin} ${found.lat},${found.lng}`,
  );
}
await near("625001", 9.9195, 78.1193); // Meenakshi Amman Temple
await near("623526", 9.2881, 79.3174); // Ramanathaswamy Temple; the source is 60 km off
await near("600020", 13.0067, 80.2574); // Adyar; the source says T Nagar
await near("643001", 11.4102, 76.695); // Ooty
await near("629702", 8.0883, 77.5385); // Kanniyakumari
assert.equal(await findPincode("560001"), null); // Bengaluru
console.log("pincodes ok");
