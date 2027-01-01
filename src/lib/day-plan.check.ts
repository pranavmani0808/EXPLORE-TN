// Self-check (the place lists import images, so bundle first):
// npx esbuild src/lib/day-plan.check.ts --bundle --platform=node --format=esm --loader:.jpg=empty --alias:@=./src | node --input-type=module
import assert from "node:assert";
import {
  arrivalEvening,
  foodAndMarkets,
  planDays,
  readPlanRequest,
  wantsDaytimeDrive,
} from "./day-plan";

const read = (s: string) => {
  const r = readPlanRequest(s);
  return [r.destination?.name, r.days, r.interests.join("+"), r.unknown];
};
assert.deepEqual(read("plan a 3 day trip to ooty from chennai"), ["Ooty", 3, "", undefined]);
assert.deepEqual(read("From Chennai to Munnar for 2 nights"), ["Munnar", 3, "", undefined]);
assert.deepEqual(read("Madurai temples and food, weekend"), [
  "Madurai",
  2,
  "temple+market",
  undefined,
]);
assert.deepEqual(read("Nandi Hills"), ["Nandi Hills", undefined, "", undefined]);
assert.deepEqual(read("kodai 2 days"), ["Kodaikanal", 2, "", undefined]);
assert.deepEqual(read("திருச்சி"), ["Tiruchirappalli", undefined, "", undefined]);
assert.deepEqual(read("4"), [undefined, 4, "", undefined]);
assert.deepEqual(read("only waterfalls please"), [undefined, undefined, "falls", undefined]);
assert.deepEqual(read("3 days in Delhi"), [undefined, 3, "", "delhi"]);
assert.deepEqual(read("99 days in Coorg")[1], 10);

const ooty = { name: "Ooty", centre: { lat: 11.41, lng: 76.7 } };
const p = (name: string, dbCategory: string, lat: number, lng: number, timings?: string) => ({
  name,
  dbCategory,
  latitude: lat,
  longitude: lng,
  ...(timings ? { timings } : {}),
  address: "",
  district: "x",
});
const all = [
  p("Lake, unchecked", "lake", 11.4098, 76.6908, "6:00 AM – 6:00 PM"),
  p("Lake", "lake", 11.4098, 76.6908, "9:00 AM – 6:00 PM"),
  p("Cafe", "market", 11.411, 76.701),
  p("Garden", "park", 11.4172, 76.7118),
  p("Sanctuary", "wildlife", 11.33, 76.6, "9:00 AM – 3:00 PM"),
  p("Falls", "falls", 11.47, 76.59),
  p("Far away", "falls", 13, 80),
];
const names = (days: number, interests: string[] = []) =>
  planDays(all, ooty, days, interests).map((d) => d.map((x) => x.name));
const one = names(1)[0] ?? [];
assert.equal(one.length, 3);
assert(!one.includes("Cafe") && !one.includes("Lake, unchecked"));
assert.deepEqual(names(2).flat().sort(), ["Cafe", "Falls", "Garden", "Lake", "Sanctuary"]);
assert(names(2).every((d) => d[2] !== "Sanctuary"));
assert(names(1, ["market"])[0]?.includes("Cafe"));
assert.equal(names(7).length, 7);
assert.deepEqual(planDays([], ooty, 2, []), [[], []]);

const eat = foodAndMarkets(
  [
    ...all,
    p("Silk Bazaar", "market", 11.412, 76.702),
    p("Punjabi Restaurant", "fort", 11.413, 76.7),
    p("Far Cafe", "market", 11.41, 76.88),
  ],
  ooty,
);
assert.deepEqual(eat.restaurants.map((x) => x.name).sort(), ["Cafe", "Punjabi Restaurant"]);
assert.deepEqual(
  eat.markets.map((x) => x.name),
  ["Silk Bazaar"],
);

// Evening sights on the day of the drive: open, close by, none once it is dark.
const evening = (arrive: number, planned: string[] = []) =>
  arrivalEvening(
    [
      { ...p("Temple", "temple", 11.412, 76.702), id: "temple" },
      { ...p("Garden", "park", 11.4172, 76.7118), id: "garden" },
      { ...p("Falls", "falls", 11.41, 76.71), id: "falls" },
      { ...p("Far temple", "temple", 11.6, 76.7), id: "far" },
    ],
    ooty,
    arrive,
    ["temple"],
    planned,
  ).map((x) => [x.place.name, x.at]);
assert.deepEqual(evening(14 * 60), [
  ["Temple", 990],
  ["Garden", 1095],
]);
assert.deepEqual(evening(16 * 60 + 30), [["Temple", 1050]]);
assert.deepEqual(evening(14 * 60, ["temple"]), [["Garden", 990]]);
assert.deepEqual(evening(18 * 60), []);

assert(wantsDaytimeDrive("2 days in Madurai with my parents"));
assert(wantsDaytimeDrive("குடும்பத்துடன் மதுரை"));
assert(!wantsDaytimeDrive("Madurai temples, weekend"));
console.log("ok");
