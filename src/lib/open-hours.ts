import type { GuideRow } from "./data/place-guides/types";

/** Minutes after midnight. */
export type OpenRange = [from: number, to: number];

const DAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
/** Rows that say when the whole place is open. Pooja times, halls and shows are not opening hours. */
const WHOLE_PLACE = /^(morning|afternoon|evening|every day|temple)$/i;

const minutes = (h: string, m: string | undefined, half: string) =>
  (Number(h) % 12) * 60 + Number(m ?? 0) + (half.toLowerCase() === "p" ? 720 : 0);

/** "6:00 am – 1:00 pm, 3:00 pm – 9:00 pm" and "12:30 – 2:15 pm" as ranges. */
function readRanges(text: string): OpenRange[] {
  const found = text.matchAll(
    /(\d{1,2})(?::(\d{2}))?\s*(?:([ap])m)?\s*[–-]\s*(\d{1,2})(?::(\d{2}))?\s*([ap])m/gi,
  );
  return [...found].map(([, h1, m1, half1, h2, m2, half2]) => {
    const to = minutes(h2!, m2, half2!);
    let from = minutes(h1!, m1, half1 ?? half2!);
    if (!half1 && from > to) from -= 720;
    return [from, to];
  });
}

/** True when a label like "Monday to Thursday" covers the day, undefined when it names no day. */
function coversDay(label: string, day: number): boolean | undefined {
  const named = [
    ...label.toLowerCase().matchAll(/(sun|mon|tues|wednes|thurs|fri|satur)days?/g),
  ].map((m) => DAYS.indexOf(`${m[1]}day`));
  if (!named.length) return undefined;
  const [a, b] = named;
  if (b !== undefined && /\bto\b/i.test(label)) return (day - a! + 7) % 7 <= (b - a! + 7) % 7;
  return named.includes(day);
}

/** The opening ranges on a day of the week (0 is Sunday), from a guide's timing rows. Empty when closed or not known. */
export function openRanges(rows: GuideRow[], day: number): OpenRange[] {
  if (rows.some((r) => /^closed$/i.test(r.label) && coversDay(r.value, day))) return [];
  let open = rows
    .filter((r) => coversDay(r.label, day) ?? WHOLE_PLACE.test(r.label))
    .flatMap((r) => readRanges(r.value))
    .sort((a, b) => a[0] - b[0]);
  for (const [from, to] of rows
    .filter((r) => /^no darshan$/i.test(r.label))
    .flatMap((r) => readRanges(r.value)))
    open = open.flatMap(([a, b]): OpenRange[] =>
      to <= a || from >= b
        ? [[a, b]]
        : (
            [
              [a, from],
              [to, b],
            ] as OpenRange[]
          ).filter(([x, y]) => x < y),
    );
  return open;
}

/** Whether the rows give opening hours for any day at all. */
export const hasHours = (rows: GuideRow[]) => DAYS.some((_, d) => openRanges(rows, d).length > 0);

export type OpenStatus =
  { open: true; until: number } | { open: false; opens: number; inDays: number } | undefined;

/** Open or closed by the published hours at a moment. Undefined when no hours are known. */
export function openStatus(rows: GuideRow[], day: number, minute: number): OpenStatus {
  for (let d = 0; d < 7; d++)
    for (const [from, to] of openRanges(rows, (day + d) % 7)) {
      if (d === 0 && minute >= to) continue;
      if (d === 0 && minute >= from) return { open: true, until: to };
      return { open: false, opens: from, inDays: d };
    }
  return undefined;
}

/** The day of the week and minute of the day in India, wherever the visitor's clock is. */
export function indiaNow(now = new Date()) {
  const ist = new Date(now.getTime() + 330 * 60_000);
  return { day: ist.getUTCDay(), minute: ist.getUTCHours() * 60 + ist.getUTCMinutes() };
}

/** 990 → "4:30 PM" */
export function clockText(minute: number) {
  const m = Math.round(minute) % 1440;
  const h = Math.floor(m / 60);
  return `${h % 12 || 12}:${String(m % 60).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
}
