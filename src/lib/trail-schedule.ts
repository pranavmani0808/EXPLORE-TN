import type { GuideRow } from "./data/place-guides/types";
import { hasHours, openRanges } from "./open-hours";

export type ScheduledStop = {
  /** Index in the list of stops. */
  stop: number;
  /** Minutes after midnight of its day. */
  arrive: number;
  enter: number;
  leave: number;
  travelMinutes: number;
};
export type ScheduledDay = { stops: ScheduledStop[]; weekday: number; homeAt?: number };

/** Time inside each temple, with the walk from the car. */
export const VISIT = 60;
/** Nobody should still be on the road after this. */
const DAY_END = 21 * 60;
const MAX_DAYS = 14;
/** A road time is an estimate, so a plan to the minute would promise too much. */
const toFive = (m: number) => Math.ceil(m / 5) * 5;

/** Buses and trains: slower than a car, with half an hour to wait for each. A rough allowance, not a timetable. */
export const byBusOrTrain = (driveMinutes: number) =>
  driveMinutes ? Math.round(driveMinutes * 1.3) + 30 : 0;

/** The first moment from `at` with time for a visit before the doors close, on that day. */
function entry(rows: GuideRow[], weekday: number, at: number): number | undefined {
  // Hours nobody has published: count on daylight and say so on the page.
  const ranges = hasHours(rows) ? openRanges(rows, weekday) : ([[360, 1080]] as const);
  for (const [from, to] of ranges) {
    const enter = Math.max(from, at);
    if (enter + VISIT <= to) return enter;
  }
  return undefined;
}

/**
 * Puts stops, in their given order, into days so that each is reached while it is open. `legs[i]` is the
 * travel time to stop i (the first from the start, 0 when starting there); `home` is the way back.
 * A day ends where the next stop cannot be seen before night; the next day starts from there.
 */
export function scheduleTrail(
  hours: GuideRow[][],
  legs: number[],
  { leaveAt, weekday, home }: { leaveAt: number; weekday: number; home?: number | undefined },
): ScheduledDay[] {
  const days: ScheduledDay[] = [{ stops: [], weekday }];
  let now = leaveAt;
  const nextDay = () => {
    days.push({ stops: [], weekday: (days.at(-1)!.weekday + 1) % 7 });
    now = leaveAt;
  };
  hours.forEach((rows, stop) => {
    let travel = legs[stop] ?? 0;
    while (days.length <= MAX_DAYS) {
      const day = days.at(-1)!;
      const arrive = toFive(now + travel);
      const enter = entry(rows, day.weekday, arrive);
      if (enter !== undefined && enter + VISIT <= DAY_END) {
        // Already there overnight: come when the doors open, with no wait outside.
        const reach = travel || day.stops.length ? arrive : enter;
        day.stops.push({ stop, arrive: reach, enter, leave: enter + VISIT, travelMinutes: travel });
        now = enter + VISIT;
        return;
      }
      // Use what is left of the day to drive there, so the next morning starts at the temple.
      // A leg longer than a whole day (a long bus ride) is taken on a day, or a night, of its own.
      if (travel && (arrive <= DAY_END || !day.stops.length)) travel = 0;
      nextDay();
    }
  });
  if (home !== undefined) {
    if (now + home > DAY_END && days.at(-1)!.stops.length) nextDay();
    days.at(-1)!.homeAt = toFive(now + home);
  }
  return days;
}
