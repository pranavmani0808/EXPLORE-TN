// Run: npx tsx src/lib/data/events-data.check.ts
import assert from "node:assert/strict";
import type { ExploreTNEvent } from "../types/events";
import { byStart, eventDateLabel, EXPLORE_TN_EVENTS, hasEnded, isYearly } from "./events-data";

const event = (e: Partial<ExploreTNEvent>) => e as ExploreTNEvent;
const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });

assert.equal(hasEnded(event({ startDate: "2020-01-01" })), true);
assert.equal(hasEnded(event({ startDate: today })), false, "an event today is not over");
assert.equal(hasEnded(event({ startDate: "2020-01-01", endDate: "2999-01-01" })), false);
assert.equal(hasEnded(event({ startDate: "" })), false, "a yearly festival never ends");
assert.equal(
  eventDateLabel(event({ startDate: "2026-11-15T05:30:00+05:30" })),
  "Sun, 15 Nov 2026 · 5:30 AM",
);
assert.equal(eventDateLabel(event({ startDate: "2026-11-15" })), "Sun, 15 Nov 2026");
assert.match(eventDateLabel(event({ startDate: "" })), /^Dates vary each year/);

const christmas = EXPLORE_TN_EVENTS.find((e) => e.slug.startsWith("christmas"))!;
assert.match(christmas.startDate, /-12-24$/);
assert.equal(hasEnded(christmas), false);
const sorted = [...EXPLORE_TN_EVENTS].sort(byStart);
const dated = sorted.filter((e) => !isYearly(e));
assert.deepEqual(sorted.slice(0, dated.length), dated, "dated events come before undated ones");
dated.forEach((e, i) => assert.ok(!i || dated[i - 1]!.startDate <= e.startDate, "soonest first"));
assert.ok(isYearly(sorted.at(-1)!));
console.log("events-data: ok");
