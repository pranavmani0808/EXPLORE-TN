import { FAMOUS_PLACES } from "./data/famous-places";
import { PLACE_GROUPS, placesForDestination, type CataloguePlace } from "./destination-places";
import { findDestination, findExactDestination, type Destination } from "./find-destination";
import { orderStops } from "./order-stops";
import { isKnownName } from "./planner-engine/destination-resolver";

export const SLOTS = ["Morning", "Afternoon", "Evening"] as const;
export const MAX_DAYS = 10;

const INTERESTS: [category: string, words: RegExp][] = [
  ["falls", /\b(water ?)?falls?\b/],
  ["viewpoint", /\bview ?points?\b|\bviews?\b/],
  ["hill", /\b(hills?|peaks?|mountains?)\b/],
  ["lake", /\b(lakes?|dams?|boating)\b/],
  ["wildlife", /\b(wildlife|forests?|safari|animals?)\b/],
  ["park", /\b(parks?|gardens?)\b/],
  ["beach", /\bbeach(es)?\b/],
  ["adventure", /\b(adventure|trek(king)?s?)\b/],
  ["cave", /\bcaves?\b/],
  ["temple", /\b(temples?|worship|spiritual)\b/],
  ["church", /\b(church(es)?|cathedrals?|worship)\b/],
  ["mosque", /\b(mosques?|dargahs?|worship)\b/],
  ["fort", /\bforts?\b/],
  ["heritage", /\b(heritage|history|historic|palaces?)\b/],
  ["museum", /\bmuseums?\b/],
  ["market", /\b(markets?|food|restaurants?|cafes?|shopping)\b/],
];
const NUMBERS = ["one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
const FILLER =
  /\b(i|we|me|my|a|an|the|want|need|like|love|would|please|can|you|plan|make|create|show|give|trip|tour|travel|visit|visiting|go|going|to|in|at|for|and|or|with|of|near|around|only|more|some|days?|nights?|weekend|next|this|hi|hello|ok|okay|yes|places?|itinerary|is|it|change|add|lots?|family|friends|couple|stations?|\d+|one|two|three|four|five|six|seven|eight|nine|ten)\b/g;

export type PlanRequest = {
  destination?: Destination | undefined;
  days?: number | undefined;
  /** Category keys of PLACE_GROUPS. */
  interests: string[];
  /** What is left when nothing above explains it: probably a place name we do not know. */
  unknown?: string | undefined;
};

/** Reads a destination, number of days and interests from one chat message. */
export function readPlanRequest(message: string): PlanRequest {
  const text = message
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, " ")
    .trim();
  // The town they start from is not where they are going.
  const going = text.replace(/\bfrom .*?(?= (to|for|in|with)\b|$)/g, " ").trim();

  const words = going.split(/\s+/);
  let destination: Destination | undefined;
  let rest = going;
  for (let size = Math.min(4, words.length); size && !destination; size--)
    for (let i = 0; i + size <= words.length && !destination; i++) {
      const name = words.slice(i, i + size).join(" ");
      const found =
        findExactDestination(name) ?? (isKnownName(name) ? findDestination(name) : undefined);
      // A state has no centre but has places; a name we cannot locate has neither.
      if (found && (found.centre || findExactDestination(name))) {
        // "Tiruchirappalli (Trichy) Corporation" reads badly in a sentence.
        destination = { ...found, name: found.name.replace(/ \(.*| corporation$/i, "") };
        rest = [...words.slice(0, i), ...words.slice(i + size)].join(" ");
      }
    }

  const count = text.match(new RegExp(`\\b(\\d+|${NUMBERS.join("|")}) (day|night)`));
  const given = count?.[1] ?? (/^\d+$/.test(text) ? text : undefined);
  let days = given ? Number(given) || NUMBERS.indexOf(given) + 1 : undefined;
  if (days !== undefined && count?.[2] === "night") days += 1;
  if (days === undefined && /\bweekend\b/.test(text)) days = 2;

  const interests = INTERESTS.filter(([, w]) => w.test(rest)).map(([key]) => key);
  const left = INTERESTS.reduce((s, [, w]) => s.replace(new RegExp(w, "g"), " "), rest)
    .replace(FILLER, " ")
    .replace(/\s+/g, " ")
    .trim();
  return {
    destination,
    days: days === undefined ? undefined : Math.min(MAX_DAYS, Math.max(1, days)),
    interests,
    unknown: !destination && left ? left : undefined,
  };
}

type PlanPlace = CataloguePlace & {
  id?: string;
  description?: string;
  timings?: string;
  categoryLabel?: string;
};

/** Well-known places come first, then those with more written about them: the database has no ratings. */
export const worthSeeing = (p: { id?: string; description?: string }) =>
  (FAMOUS_PLACES[p.id ?? ""] ? 20 : 0) + Math.min(8, (p.description?.length ?? 0) / 25);

// Written on rows whose opening hours nobody checked.
const DEFAULT_HOURS = ["6:00 AM – 6:00 PM", "Open Daily: 6:00 AM – 6:00 PM"];
export const realHours = (p: PlanPlace) =>
  p.timings && !DEFAULT_HOURS.includes(p.timings) ? p.timings : undefined;

/** Category key of a place; some eateries are filed under other categories. */
export const categoryOf = (p: PlanPlace) =>
  /\b(restaurants?|cafe|hotel)\b/i.test(p.name) ? "market" : (p.dbCategory ?? "other");

/** Places to eat and to shop within 12 km, nearest first: further off can be a different town up a ghat road. */
export function foodAndMarkets<T extends PlanPlace>(catalogue: T[], destination: Destination) {
  const found = placesForDestination(catalogue, [destination.name], destination.centre).filter(
    (p) => categoryOf(p) === "market" && p.distanceKm <= 12 && !/\btown\b/i.test(p.name),
  );
  const isShop = (p: PlanPlace) =>
    /shop|market|bazaar|silk|thrift|retail|boutique|mall\b/i.test(`${p.name} ${p.categoryLabel}`);
  return { restaurants: found.filter((p) => !isShop(p)), markets: found.filter(isShop) };
}

/** True when the last time in the opening hours is before 5 PM, too early for an evening visit. */
function closesEarly(p: PlanPlace) {
  const last = [...(realHours(p) ?? "").matchAll(/(\d{1,2})(?::\d{2})? ?([AP])M/gi)].at(-1);
  if (!last?.[1] || !last[2]) return false;
  return (Number(last[1]) % 12) + (last[2].toUpperCase() === "P" ? 12 : 0) < 17;
}

/** Places that can be a stop on a trip to the destination, nearest first. */
export function tripStops<T extends PlanPlace>(catalogue: T[], destination: Destination) {
  const found = placesForDestination(catalogue, [destination.name], destination.centre);
  // The catalogue lists some places twice under different names; keep the row with checked hours.
  const bySpot = new Map<string, (typeof found)[number]>();
  for (const p of found) {
    // Rows for a whole town are not a stop.
    if (/ (city|town|corporation|municipality)$/i.test(p.name)) continue;
    const spot = `${p.latitude.toFixed(3)},${p.longitude.toFixed(3)}`;
    const other = bySpot.get(spot);
    if (!other || (!realHours(other) && realHours(p))) bySpot.set(spot, p);
  }
  return [...bySpot.values()];
}

/**
 * Up to three stops a day: places matching the interests first, then a mix of categories close to
 * the destination. Neighbouring stops share a day.
 */
export function planDays<T extends PlanPlace>(
  catalogue: T[],
  destination: Destination,
  days: number,
  interests: string[],
): (T & { distanceKm: number })[][] {
  const pool = tripStops(catalogue, destination);
  const used: Record<string, number> = {};
  const picked: typeof pool = [];
  const score = (p: (typeof pool)[number]) => {
    const category = categoryOf(p);
    return (
      (interests.includes(category) ? 100 : category === "market" ? -20 : 0) +
      (realHours(p) ? 2 : 0) +
      worthSeeing(p) -
      p.distanceKm / 10 -
      (used[category] ?? 0)
    );
  };
  while (pool.length && picked.length < days * SLOTS.length) {
    const best = pool.reduce((a, b) => (score(b) > score(a) ? b : a));
    pool.splice(pool.indexOf(best), 1);
    picked.push(best);
    used[categoryOf(best)] = (used[categoryOf(best)] ?? 0) + 1;
  }

  const route = orderStops(
    picked.map((place) => ({ lat: place.latitude, lng: place.longitude, place })),
    picked.length,
    destination.centre,
  ).map((s) => s.place);
  return Array.from({ length: days }, (_, d) => {
    const stops = route.slice(
      Math.round((d * route.length) / days),
      Math.round(((d + 1) * route.length) / days),
    );
    const evening = stops[SLOTS.length - 1];
    const swap = evening && closesEarly(evening) ? stops.findIndex((p) => !closesEarly(p)) : -1;
    const other = swap >= 0 ? stops[swap] : undefined;
    if (evening && other) {
      stops[swap] = evening;
      stops[SLOTS.length - 1] = other;
    }
    return stops;
  });
}

export const categoryLabel = (key: string) =>
  PLACE_GROUPS.find(([k]) => k === key)?.[1].toLowerCase() ?? key;

/** Travellers who should not be on the road through the night, and anyone who asks for that. */
export const wantsDaytimeDrive = (text: string) =>
  /\b(famil(y|ies)|kids?|child(ren)?|bab(y|ies)|toddlers?|parents?|grand(ma|pa|parents?|mother|father)|elder(s|ly)?|senior citizens?|daytime|no night|not at night)\b|குடும்ப|குழந்தை|பெற்றோர்|அம்மா|அப்பா|பாட்டி|தாத்தா|முதியவர்|பெரியவர்|பகலில்/i.test(
    text,
  );

/** Latest arrival that still leaves an evening for sights. */
const EVENING_FROM = 16 * 60 + 30;

/**
 * Sights for the evening of a day that was spent driving: close to the town, not in the plan yet, the kinds
 * asked for first. Two when there is an hour to rest first, one when they arrive later, none at night.
 */
export function arrivalEvening<T extends PlanPlace>(
  catalogue: T[],
  destination: Destination,
  arrive: number,
  interests: string[],
  planned: (string | undefined)[],
): { place: T; at: number }[] {
  const first = Math.max(EVENING_FROM, arrive + 60);
  if (first > 18 * 60) return [];
  const count = first <= EVENING_FROM + 15 ? 2 : 1;
  const score = (p: T & { distanceKm: number }) =>
    (interests.includes(categoryOf(p)) ? 100 : 0) + worthSeeing(p) - p.distanceKm;
  return tripStops(catalogue, destination)
    .filter(
      (p) =>
        p.distanceKm <= 8 &&
        !planned.includes(p.id) &&
        !closesEarly(p) &&
        // Forest sights and falls shut or get dark early.
        !["market", "falls", "wildlife", "hill", "cave", "adventure"].includes(categoryOf(p)),
    )
    .sort((a, b) => score(b) - score(a))
    .slice(0, count)
    .map((place, i) => ({ place, at: first + i * 105 }));
}
