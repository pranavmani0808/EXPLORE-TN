import { CANONICAL_PLACES } from "./data/canonical-places";
import { TAMIL_NADU_DISTRICTS, type DistrictSpot } from "./data/districts";
import {
  calculateHaversineKm,
  PRIMARY_HUB_ORIGINS,
  type TravelOriginCity,
} from "./data/travel-origins";
import { buildPhotoIndex, hasRealPhoto, photoFor, photoUrl } from "./place-photos";
import { getDistrictTableName } from "./supabase-places-service";

/** Groups shown as filter chips, in display order. */
export const HUB_KINDS = [
  ["temples", "Temples & worship"],
  ["heritage", "Heritage & museums"],
  ["water", "Waterfalls & lakes"],
  ["hills", "Hills & views"],
  ["nature", "Nature & wildlife"],
  ["beaches", "Beaches"],
  ["food", "Food & shopping"],
  ["fun", "Things to do"],
] as const;
export type HubKind = (typeof HUB_KINDS)[number][0];

const KIND_OF: Record<string, HubKind> = {
  temple: "temples",
  temples: "temples",
  heritage: "heritage",
  fort: "heritage",
  museum: "heritage",
  museums: "heritage",
  falls: "water",
  waterfalls: "water",
  lake: "water",
  dams: "water",
  rivers: "water",
  hill: "hills",
  hills: "hills",
  mountains: "hills",
  viewpoint: "hills",
  trekking: "hills",
  wildlife: "nature",
  park: "nature",
  nature: "nature",
  cave: "nature",
  beach: "beaches",
  beaches: "beaches",
  coastal: "beaches",
  market: "food",
  food: "food",
  "food-spots": "food",
  shopping: "food",
  "thrift-streets": "food",
  "street-shopping": "food",
  "fashion-textiles": "food",
};

export interface HubPlace {
  id: string;
  name: string;
  /** Shown on the card: the district, or the state for places outside Tamil Nadu. */
  area: string;
  kind: HubKind;
  description: string;
  latitude: number;
  longitude: number;
  /** A photo of the place itself. Undefined when we have none; never a stock picture. */
  photo?: string | undefined;
  /** Hand-written entry of the site, as opposed to a database row. */
  curated: boolean;
  /** Road distance from the hub. An estimate until the road table loads; see `measured`. */
  km: number;
  minutes: number;
  /** True when km and minutes come from the road network instead of an estimate. */
  measured?: boolean;
  /** Straight-line distance from the hub. */
  directKm: number;
  inCity: boolean;
}

export interface DayPlan {
  id: string;
  title: string;
  stops: HubPlace[];
  /** Road km and driving minutes for the whole loop, back to the hub. */
  totalKm: number;
  driveMinutes: number;
}

/** Up to this far (straight line) and in the same district counts as "in" a city. */
const CITY_KM = 25;
const TOWN_KM = 12;
export const AROUND_BANDS = [50, 100, 150] as const;
// Straight line to road, typical for Tamil Nadu. Shown as "about".
const ROAD_FACTOR = 1.3;
const ROAD_KMH = 45;
/** A day trip may take this long to drive in total; the rest of the day is for the stops. */
const DAY_DRIVE_MINUTES = 6 * 60;

// The first things to see in each main hub, so the one-day plan starts with what the city is known for.
const CITY_PICKS: Record<string, string[]> = {
  madurai: ["Meenakshi Sundar", "Thirumalai Nayak", "Gandhi Memorial", "Thirupparankundram"],
  chennai: ["Kapaleeshwarar", "San Thome", "Marina Beach", "Fort St. George"],
  coimbatore: ["Marudhamalai", "Gedee Car", "Perur Pat", "Adiyogi"],
  trichy: ["Rockfort", "Srirangam", "Jambukeswarar", "Kallanai"],
  salem: ["Yercaud Hill", "Kiliyur", "Kurumbapatti"],
};

const estimate = (directKm: number) => {
  const km = Math.round(directKm * ROAD_FACTOR);
  return { km, minutes: Math.round((km / ROAD_KMH) * 60) };
};

export function driveTime(minutes: number): string {
  const total = Math.max(5, Math.round(minutes / 5) * 5);
  const h = Math.floor(total / 60);
  const m = total % 60;
  return h ? `${h} hr${m ? ` ${m} min` : ""}` : `${m} min`;
}

// One key for the different spellings of a district (Kanchipuram, Kancheepuram).
const districtKey = (name: string) =>
  getDistrictTableName(name.replace(/ district/i, "").replace(/^thiru/i, "tiru"));

const isPrimary = (origin: TravelOriginCity) => origin.id in PRIMARY_HUB_ORIGINS;

export function originDistrict(origin: TravelOriginCity): string {
  return (isPrimary(origin) ? origin.name : (origin.popularRegions[0] ?? origin.name)).replace(
    / district/i,
    "",
  );
}

/** "Dindigul Rock Fort (Padmagiri)" reads better without the brackets in a title. */
export const shortName = (name: string) => name.replace(/ *\(.*?\)/g, "");

const GENERIC = new Set("the of and temple arulmigu sri shri tamil nadu".split(" "));
const words = (name: string) =>
  name
    .toLowerCase()
    .replace(/&/g, " ")
    .replace(/waterfalls?/g, "falls")
    .split(/[^\p{L}\p{M}\p{N}]+/u)
    .filter((w) => w.length > 1 && !GENERIC.has(w));

/** "Konar Mess" and "Konar Mess — Famous Kari Dosa" a few hundred metres apart are one place. */
function samePlace(a: HubPlace & { words: string[] }, b: HubPlace & { words: string[] }) {
  const apart = calculateHaversineKm(a.latitude, a.longitude, b.latitude, b.longitude);
  if (apart > 5) return false;
  const [short, long] = a.words.length <= b.words.length ? [a.words, b.words] : [b.words, a.words];
  // "Puthu Mandapam Ancient Thrift Arcade" and "Puthu Mandapam Ancient Thrift & Tailor Market".
  if (apart < 1 && short.length > 1 && short[0] === long[0] && short[1] === long[1]) return true;
  if (!short.length || !short.every((w) => long.includes(w))) return false;
  return short.length > 1 || short.length === long.length || apart < 1.5;
}

// Rows for a whole town or district are not somewhere to visit.
const isTownRow = (name: string) =>
  / (city|town|corporation|municipality)$/i.test(name) ||
  /\bcity & district\b|\w district &/i.test(name);

/** Everything within reach of the hub, nearest first, from the site's own list and the database. */
export function hubPlaces(origin: TravelOriginCity, spots: DistrictSpot[] | undefined): HubPlace[] {
  const home = districtKey(originDistrict(origin));
  const isTown = !isPrimary(origin) && !/ District & Region$/.test(origin.canonicalName);
  const cityKm = isTown ? TOWN_KM : CITY_KM;
  const guide = Object.values(TAMIL_NADU_DISTRICTS).flatMap((d) => d.spots);
  const photos = {
    ...buildPhotoIndex([...guide, ...(spots ?? [])].filter((s) => !s.image?.includes("unsplash"))),
    // By name only: in a city centre the nearest photo is often of the place next door.
    located: [],
  };
  const found: (HubPlace & { words: string[] })[] = [];

  const add = (
    p: Pick<
      HubPlace,
      "id" | "name" | "area" | "description" | "latitude" | "longitude" | "curated"
    > & {
      category: string;
      district: string;
      image?: string;
      altNames?: string[];
    },
  ) => {
    if (!p.latitude || !p.longitude || isTownRow(p.name)) return;
    // A pin on whole degrees is a rough guess and can be 70 km off.
    if (Number.isInteger(p.latitude) && Number.isInteger(p.longitude)) return;
    const directKm = calculateHaversineKm(
      origin.latitude,
      origin.longitude,
      p.latitude,
      p.longitude,
    );
    const { km, minutes } = estimate(directKm);
    if (km > AROUND_BANDS[AROUND_BANDS.length - 1]!) return;
    const own =
      hasRealPhoto(p.image) && !p.image.includes("unsplash") ? photoUrl(p.image) : undefined;
    const place = {
      id: p.id,
      name: p.name,
      area: p.area,
      kind: KIND_OF[p.category] ?? "fun",
      description: p.description,
      latitude: p.latitude,
      longitude: p.longitude,
      photo:
        own ??
        photoFor(photos, {
          name: p.name,
          lat: p.latitude,
          lng: p.longitude,
          altNames: p.altNames ?? [],
        }),
      curated: p.curated,
      km,
      minutes,
      directKm,
      inCity: directKm <= cityKm && districtKey(p.district) === home,
      words: words(p.name),
    };
    const twin = found.find((f) => samePlace(f, place));
    if (!twin) found.push(place);
    else twin.photo ??= place.photo;
  };

  for (const p of CANONICAL_PLACES) {
    if (p.placeType === "city" || p.placeType === "town" || p.placeType === "region") continue;
    if ((p.slug || p.id).toLowerCase() === origin.id) continue;
    add({
      id: p.slug || p.id,
      name: p.canonicalName,
      area: p.state === "Tamil Nadu" ? p.district : `${p.district}, ${p.state}`,
      description: p.description,
      latitude: p.latitude,
      longitude: p.longitude,
      curated: true,
      category: p.primaryCategory,
      district: p.district,
      image: p.image,
      altNames: [p.name],
    });
  }
  for (const s of spots ?? []) {
    // Rows of places_around keep their district in the address: "Vadipatti, Madurai, Tamil Nadu".
    const parts = s.address.split(",").map((x) => x.trim());
    const state = parts[parts.length - 1] ?? "";
    const around = s.district === "around";
    const district = around ? (parts[parts.length - 2] ?? state) : (s.district ?? "");
    const label = district.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
    add({
      id: `db-${s.id}`,
      name: s.name,
      area: around && state !== "Tamil Nadu" ? `${label}, ${state}` : label,
      description: s.description,
      latitude: s.latitude,
      longitude: s.longitude,
      curated: false,
      category: s.dbCategory ?? s.category,
      district,
      image: s.image,
    });
  }
  return found.map(({ words: _words, ...p }) => p).sort((a, b) => a.directKm - b.directKm);
}

type Leg = { km: number; minutes: number };
/** Road distance and time from the hub or a place id to another. */
export type RoadTable = Map<string, Leg>;
const HUB = "hub";
const legKey = (from: string, to: string) => `${from}>${to}`;

const TABLE_LIMIT = 100; // coordinates per request on the public OSRM server

/** The places whose driving times matter most: everything near, hand-picked ones first. */
function forTable(places: HubPlace[]) {
  const sights = places.filter((p) => p.photo && p.kind !== "food" && p.directKm <= 110);
  const rank = (p: HubPlace) => (p.inCity ? 0 : 60) + p.directKm - (p.curated ? 40 : 0);
  return sights.sort((a, b) => rank(a) - rank(b)).slice(0, TABLE_LIMIT - 1);
}

async function table(coords: { latitude: number; longitude: number }[], query: string) {
  const path = coords.map((c) => `${c.longitude.toFixed(5)},${c.latitude.toFixed(5)}`).join(";");
  const res = await fetch(
    `https://router.project-osrm.org/table/v1/driving/${path}?annotations=distance,duration${query}`,
    { signal: AbortSignal.timeout(15_000) },
  );
  if (!res.ok) throw new Error(`Road table: ${res.status}`);
  return (await res.json()) as { distances: (number | null)[][]; durations: (number | null)[][] };
}

/** Real road distances from the hub to its nearest places, and between the likely day-trip stops. */
export async function fetchRoadTable(
  origin: TravelOriginCity,
  places: HubPlace[],
): Promise<RoadTable> {
  const out: RoadTable = new Map();
  const put = (from: string, to: string, metres?: number | null, seconds?: number | null) => {
    if (metres == null || seconds == null) return;
    out.set(legKey(from, to), { km: Math.round(metres / 1000), minutes: Math.round(seconds / 60) });
  };
  const stops = forTable(places);
  const ids = [HUB, ...stops.map((p) => p.id)];
  const others = places.filter((p) => !ids.includes(p.id)).slice(0, TABLE_LIMIT - 1);
  const [all, more] = await Promise.all([
    table([origin, ...stops], ""),
    // Food places and the rest only need their distance from the hub; the page works without it.
    others.length ? table([origin, ...others], "&sources=0").catch(() => null) : null,
  ]);
  ids.forEach((from, i) =>
    ids.forEach((to, j) => i !== j && put(from, to, all.distances[i]?.[j], all.durations[i]?.[j])),
  );
  others.forEach((p, j) =>
    put(HUB, p.id, more?.distances[0]?.[j + 1], more?.durations[0]?.[j + 1]),
  );
  return out;
}

/** Replaces the estimates with road distances where the table has them, nearest first. */
export function withRoads(places: HubPlace[], roads: RoadTable | undefined): HubPlace[] {
  if (!roads) return places;
  return places
    .map((p) => {
      const leg = roads.get(legKey(HUB, p.id));
      return leg ? { ...p, ...leg, measured: true } : p;
    })
    .sort((a, b) => a.km - b.km);
}

function legBetween(roads: RoadTable | undefined, from: HubPlace | null, to: HubPlace | null): Leg {
  const known = roads?.get(legKey(from?.id ?? HUB, to?.id ?? HUB));
  if (known) return known;
  if (!from || !to) {
    const { km, minutes } = (from ?? to)!;
    return { km, minutes };
  }
  return estimate(calculateHaversineKm(from.latitude, from.longitude, to.latitude, to.longitude));
}

const orders = <T>(items: T[]): T[][] =>
  items.length < 2
    ? [items]
    : items.flatMap((x, i) =>
        orders([...items.slice(0, i), ...items.slice(i + 1)]).map((rest) => [x, ...rest]),
      );

/** The quickest loop from the hub through at most four stops and back. */
function makePlan(
  roads: RoadTable | undefined,
  id: string,
  title: string,
  stops: HubPlace[],
): DayPlan {
  let best: DayPlan | undefined;
  for (const order of orders(stops)) {
    const path = [null, ...order, null];
    const legs = path.slice(1).map((to, i) => legBetween(roads, path[i]!, to));
    const driveMinutes = legs.reduce((sum, l) => sum + l.minutes, 0);
    if (!best || driveMinutes < best.driveMinutes)
      best = {
        id,
        title,
        stops: order,
        driveMinutes,
        totalKm: legs.reduce((sum, l) => sum + l.km, 0),
      };
  }
  return best!;
}

/** Adds the best next stop until there are `count`: the site's own picks, a mix of kinds, then the nearest. */
function pickMixed(
  pool: HubPlace[],
  count: number,
  minutesTo: (p: HubPlace) => number,
  first: HubPlace[],
) {
  const picked = [...first];
  // "Kolli Hills viewpoint" next to "Kolli Hills camping" is one stop, not two.
  const isNew = (p: HubPlace) => !picked.some((x) => words(x.name)[0] === words(p.name)[0]);
  while (picked.length < count) {
    const score = (p: HubPlace) =>
      (p.curated ? 3 : 0) - 2 * picked.filter((x) => x.kind === p.kind).length - minutesTo(p) / 10;
    const rest = pool.filter(isNew);
    if (!rest.length) break;
    picked.push(rest.reduce((a, b) => (score(b) > score(a) ? b : a)));
  }
  return picked;
}

/** One day inside the city, then up to three day trips out of it, each a group of nearby stops. */
export function dayPlans(
  origin: TravelOriginCity,
  places: HubPlace[],
  roads: RoadTable | undefined,
): DayPlan[] {
  const plans: DayPlan[] = [];
  const sights = places.filter((p) => p.photo && p.kind !== "food");
  const city = sights.filter((p) => p.inCity);
  if (city.length >= 3) {
    const known = (CITY_PICKS[origin.id] ?? []).flatMap(
      (name) => city.find((p) => p.name.startsWith(name)) ?? [],
    );
    const stops = pickMixed(city, 4, (p) => p.minutes, known);
    plans.push(makePlan(roads, "city", `One day in ${shortName(origin.name)}`, stops));
  }

  const outside = sights.filter((p) => !p.inCity && p.minutes <= DAY_DRIVE_MINUTES / 2);
  const options = outside
    .map((anchor) => {
      const minutesTo = (p: HubPlace) => legBetween(roads, anchor, p).minutes;
      // Without road times, two sides of a mountain look close, so stay inside one district.
      const near = outside.filter(
        (p) => p !== anchor && minutesTo(p) <= 45 && (roads || p.area === anchor.area),
      );
      const plan = makePlan(roads, anchor.id, "", pickMixed(near, 3, minutesTo, [anchor]));
      const kinds = new Set(plan.stops.map((p) => p.kind)).size;
      const curated = plan.stops.filter((p) => p.curated).length;
      const score =
        plan.stops.length * 3 +
        curated * 2 +
        (anchor.curated ? 2 : 0) +
        kinds -
        plan.driveMinutes / 60;
      return { anchor, plan, score };
    })
    .filter((o) => o.plan.stops.length >= 2 && o.plan.driveMinutes <= DAY_DRIVE_MINUTES)
    .sort((a, b) => b.score - a.score);

  const taken: DayPlan[] = [];
  for (const { anchor, plan } of options) {
    if (taken.length === 3) break;
    // Each trip goes a different way.
    const near = (p: HubPlace) => plan.stops.some((q) => legBetween(roads, p, q).minutes < 40);
    if (taken.some((t) => t.stops.some(near))) continue;
    taken.push({ ...plan, title: `Day trip to ${shortName(anchor.name)}` });
  }
  return [...plans, ...taken.sort((a, b) => a.driveMinutes - b.driveMinutes)];
}
