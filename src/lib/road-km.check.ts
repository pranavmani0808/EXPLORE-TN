import assert from "node:assert/strict";
import { CITY_GUIDES } from "./data/city-guides";
import cityRoads from "./data/city-road-km.json";
import roads from "./data/road-km.json";
import { haversineKm } from "./geo-radius";
import { CHENNAI } from "./road-route";

// A road is never shorter than the straight line. The 3 km allow for the nearest road being a little off the pin.
const short = Object.entries(roads as unknown as Record<string, [number, number, number]>).filter(
  ([, [km, lat, lng]]) => km + 3 < haversineKm(CHENNAI[0], CHENNAI[1], lat, lng),
);
assert.deepEqual(short, []);

for (const city of CITY_GUIDES) {
  for (const [slug, km] of Object.entries(
    (cityRoads as Record<string, Record<string, number>>)[city.slug] ?? {},
  )) {
    const at = (roads as unknown as Record<string, number[]>)[slug];
    if (at)
      assert.ok(
        km + 3 >= haversineKm(city.lat, city.lng, at[1]!, at[2]!),
        `${city.slug} to ${slug}: ${km} km`,
      );
  }
}
