// Self-check: npx tsx src/lib/open-hours.check.ts
import assert from "node:assert";
import { HERITAGE_GUIDES } from "./data/place-guides/heritage";
import { TEMPLE_GUIDES } from "./data/place-guides/temples";
import { TEMPLE_HOURS } from "./data/temple-hours";
import { clockText, hasHours, indiaNow, openRanges, openStatus } from "./open-hours";

const temple = [
  { label: "Morning", value: "5:00 am – 12:30 pm" },
  { label: "Evening", value: "4:00 pm – 10:00 pm" },
  { label: "Pooja times", value: "5:30, 6:30 and 10:30 am; 4:30 and 7:30 pm" },
  { label: "Thousand Pillar Hall", value: "9:00 am – 6:00 pm" },
];
assert.deepEqual(
  openRanges(temple, 1),
  [
    [300, 750],
    [960, 1320],
  ],
  "halls and poojas are not opening hours",
);
assert.deepEqual(openStatus(temple, 1, 300), { open: true, until: 750 });
assert.deepEqual(openStatus(temple, 1, 750), { open: false, opens: 960, inDays: 0 });
assert.deepEqual(openStatus(temple, 1, 1350), { open: false, opens: 300, inDays: 1 });

const byDay = [
  { label: "Monday to Thursday", value: "6:00 am – 1:00 pm, 3:00 pm – 9:00 pm" },
  { label: "Friday to Sunday", value: "6:00 am – 9:00 pm" },
];
assert.deepEqual(openRanges(byDay, 4), [
  [360, 780],
  [900, 1260],
]);
for (const d of [5, 6, 0]) assert.deepEqual(openRanges(byDay, d), [[360, 1260]], `day ${d}`);

const breaks = [
  { label: "Temple", value: "6:00 am – 9:00 pm" },
  { label: "No darshan", value: "7:15 – 9:00 am, 12:30 – 2:15 pm and 5:30 – 7:00 pm" },
];
assert.deepEqual(openRanges(breaks, 2), [
  [360, 435],
  [540, 750],
  [855, 1050],
  [1140, 1260],
]);

const museum = [
  { label: "Every day", value: "9:00 am – 5:00 pm" },
  { label: "Closed", value: "Mondays" },
];
assert.equal(openRanges(museum, 1).length, 0);
assert.deepEqual(openStatus(museum, 1, 600), { open: false, opens: 540, inDays: 1 });
assert.equal(openStatus([], 1, 600), undefined);

// Every guide that publishes clock times for the whole place can be read.
for (const g of [...TEMPLE_GUIDES, ...HERITAGE_GUIDES])
  if (g.timings.some((r) => /\d ?[ap]m/i.test(r.value))) assert(hasHours(g.timings), g.slug);
for (const [slug, h] of Object.entries(TEMPLE_HOURS)) assert(hasHours(h.rows), slug);

assert.deepEqual(indiaNow(new Date("2027-01-01T20:00:00Z")), { day: 6, minute: 90 });
assert.equal(clockText(0), "12:00 AM");
assert.equal(clockText(750), "12:30 PM");
console.log("ok");
