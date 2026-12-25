// Self-check: npx esbuild src/lib/rule-planner.check.ts --bundle --platform=node --format=esm --loader:.jpg=empty --alias:@=./src | node --input-type=module
import assert from "node:assert";
import { planByRules, understandByRules } from "./rule-planner";

const read = (s: string, current = { interests: [] as string[] }) => {
  const r = understandByRules(s, current);
  return [r.action, r.origin, r.destination, r.days, r.interests.join("+")];
};
assert.deepEqual(read("Chennai to Madurai, 3 days, temples and local food"), [
  "plan",
  "Chennai",
  "Madurai",
  3,
  "temple+market",
]);
assert.deepEqual(read("Madurai temples, 2 days"), ["plan", null, "Madurai", 2, "temple"]);
assert.deepEqual(read("plan a 3 day trip to ooty from chennai"), ["plan", "Chennai", "Ooty", 3, ""]);
assert.deepEqual(read("I want to go to Salem"), ["plan", null, "Salem", 2, ""]);
assert.deepEqual(read("3 days in Delhi"), ["ask", null, "delhi", 3, ""]);
assert.deepEqual(read("hello"), ["ask", null, null, null, ""]);
const now = { destination: "Madurai", days: 3, interests: ["temple"], origin: "Chennai" };
assert.deepEqual(read("4 days", now), ["plan", "Chennai", "Madurai", 4, "temple"]);
assert.deepEqual(read("A different plan", now), ["plan", "Chennai", "Madurai", 3, "temple"]);

const spot = (id: string, n: number) =>
  ({ id, name: id, address: "", dbCategory: "temple", latitude: 9.92 + n / 50, longitude: 78.12 }) as never;
const catalogue = Array.from({ length: 8 }, (_, i) => spot(`p${i}`, i));
const destination = { name: "Madurai", centre: { lat: 9.92, lng: 78.12 } };
const plan = (previous: string[]) =>
  planByRules({ catalogue, destination, days: 1, interests: [], previous }).days.flat() as { id: string }[];
const first = plan([]).map((p) => p.id);
assert.equal(first.length, 3);
assert.ok(plan(first).every((p) => !first.includes(p.id)));
console.log("rule planner ok");
