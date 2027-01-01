// Self-check: npx tsx src/lib/trail-schedule.check.ts
import assert from "node:assert";
import { openRanges } from "./open-hours";
import { VISIT, scheduleTrail } from "./trail-schedule";

const temple = [
  { label: "Morning", value: "6:00 am – 12:00 pm" },
  { label: "Evening", value: "4:00 pm – 8:30 pm" },
];
const six = Array.from({ length: 9 }, () => temple);
const days = scheduleTrail(six, [0, 30, 30, 30, 30, 30, 30, 30, 30], { leaveAt: 360, weekday: 1 });
assert.deepEqual(
  days.flatMap((d) => d.stops.map((s) => s.stop)),
  [0, 1, 2, 3, 4, 5, 6, 7, 8],
  "every stop once, in order",
);
for (const d of days)
  for (const s of d.stops) {
    assert(s.enter >= s.arrive);
    assert(
      openRanges(temple, d.weekday).some(([a, b]) => s.enter >= a && s.enter + VISIT <= b),
      "only while open",
    );
  }
// Reached in the midday break: wait for the doors.
assert.equal(scheduleTrail([temple], [420], { leaveAt: 360, weekday: 1 })[0]!.stops[0]!.enter, 960);
// Reached too late: drive there, sleep, go in first thing.
const late = scheduleTrail([temple, temple], [600, 240], { leaveAt: 360, weekday: 6, home: 400 });
assert.deepEqual(
  late.map((d) => d.weekday),
  [6, 0],
);
assert.deepEqual(late[1]!.stops[0], {
  stop: 1,
  arrive: 360,
  enter: 360,
  leave: 420,
  travelMinutes: 0,
});
assert.equal(late[1]!.homeAt, 820);
// Slept at the temple: no wait outside before it opens.
assert.equal(scheduleTrail([temple], [0], { leaveAt: 300, weekday: 1 })[0]!.stops[0]!.arrive, 360);
// The way home never runs into the night.
const far = scheduleTrail([temple], [60], { leaveAt: 360, weekday: 1, home: 900 });
assert.equal(far.length, 2);
// A place closed on the day is left for the next one; hours nobody published use daylight.
assert.equal(
  scheduleTrail(
    [
      [
        { label: "Every day", value: "9:00 am – 5:00 pm" },
        { label: "Closed", value: "Mondays" },
      ],
    ],
    [0],
    { leaveAt: 540, weekday: 1 },
  ).length,
  2,
);
assert.equal(scheduleTrail([[]], [0], { leaveAt: 360, weekday: 1 })[0]!.stops[0]!.enter, 360);
// A ride longer than a day still ends at the temple instead of dropping it.
assert.deepEqual(
  scheduleTrail([temple], [1200], { leaveAt: 360, weekday: 1 }).map((d) => d.stops.length),
  [0, 1],
);
console.log("ok");
