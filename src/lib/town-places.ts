import { CANONICAL_PLACES } from "./data/canonical-places";
import { DISTRICT_DETAILS, type DistrictSpot } from "./data/districts";
import { byDistance, type Centre } from "./destination-places";
import { readPlanRequest } from "./day-plan";
import {
  findDestination,
  findExactDestination,
  titleCase,
  type Destination,
} from "./find-destination";
import { findNearbyTown } from "./nearby-towns";
import { findPincode, readPincode } from "./pincodes";
import { hasRealPhoto, photoUrl } from "./place-photos";
import { foldName, loadTnPlaces, placeNamed, suggestPlaces } from "./tn-places";

export type Town = { name: string; centre: Centre };
/** `guessed`: no place has this name, so this is only one that looks like it. */
export type TownMatch = { town: Town; guessed?: boolean } | { town: null; suggestions: string[] };

export type TownPlace = {
  name: string;
  text: string;
  image?: string | undefined;
  latitude: number;
  longitude: number;
  distanceKm: number;
  slug: string;
  category: string;
};

/** The four towns offered before anything is typed. */
export const QUICK_PICKS = [
  { town: "Madurai", ta: "மதுரை" },
  { town: "Ooty", ta: "ஊட்டி" },
  { town: "Rameswaram", ta: "இராமேஸ்வரம்" },
  { town: "Thanjavur", ta: "தஞ்சாவூர்" },
];

/** A town the site already knows by exactly this name, without loading anything. */
export function knownTown(typed: string): Town | null {
  const found = findExactDestination(typed);
  return found?.centre ? { name: found.name, centre: found.centre } : null;
}

/** The town the visitor typed, or names close to it. Never swaps in a different-looking town. */
export async function matchTown(typed: string): Promise<TownMatch> {
  if (readPincode(typed)) {
    const area = await findPincode(typed).catch(() => null);
    return area
      ? { town: { name: area.name, centre: { lat: area.lat, lng: area.lng } } }
      : { town: null, suggestions: [] };
  }
  const known = knownTown(typed);
  if (known) return { town: known };

  const list = await loadTnPlaces().catch(() => null);
  const near = suggestPlaces(typed, [], list, 8);
  const same = near.find((p) => foldName(p.name) === foldName(typed));
  if (same) return { town: { name: same.name, centre: { lat: same.lat, lng: same.lng } } };
  const other = placeNamed(list, typed);
  if (other) return { town: { name: other[0], centre: { lat: other[1], lng: other[2] } } };
  // A Tamil name matches through the list's other names; the first letter check below can't see that.
  if (/[\u0B80-\u0BFF]/.test(typed) && near[0])
    return { town: { name: near[0].name, centre: { lat: near[0].lat, lng: near[0].lng } } };

  // Short names and typos ("Trichy"). The resolver also guesses wildly ("Paris" gives Karur), so the
  // guess has to start with the same letter.
  const guess = findDestination(typed);
  if (guess.centre && guess.name[0]?.toLowerCase() === typed[0]?.toLowerCase())
    return { town: { name: guess.name, centre: guess.centre }, guessed: true };
  return { town: null, suggestions: [...new Set(near.map((p) => titleCase(p.name)))].slice(0, 4) };
}

/**
 * The town a trip starts from, stops at or goes to. Looks in the full Tamil Nadu list too, so
 * "Kodaikanal" and "Kumbakonam" are found and "Hosur" is not taken for Karur.
 */
export async function findTripTown(typed: string): Promise<Destination | undefined> {
  const read = readPlanRequest(typed).destination;
  if (read) return read;
  const match = await matchTown(typed);
  if (!match.town) return undefined;
  const town = { ...match.town, name: match.town.name.replace(/ \(.*| corporation$/i, "") };
  // A typo keeps the start of the name ("Madurrai"); Tirukoilur is not Tiruvallur.
  const start = (s: string) => foldName(s).slice(0, 5);
  return match.guessed && start(town.name) !== start(typed) ? undefined : town;
}

const GENERIC = new Set(
  "the of and in at a sri shri arulmigu temple kovil church lake falls waterfall waterfalls beach hill hills station park garden gardens government museum fort palace view point viewpoint sanctuary forest village street unesco city town famous ancient tamil nadu".split(
    " ",
  ),
);

const words = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, " ")
    .trim()
    .split(" ");

/** The same place listed under two names: close together and sharing a telling word. */
function sameSpot(a: TownPlace, b: TownPlace, town: string) {
  if (Math.abs(a.latitude - b.latitude) > 0.03 || Math.abs(a.longitude - b.longitude) > 0.03)
    return false;
  // "Ooty Lake" and "Ooty Lake & Boat House".
  const [x, y] = [foldName(a.name), foldName(b.name)];
  if (x.startsWith(y) || y.startsWith(x)) return true;
  const skip = new Set([...GENERIC, ...words(town)]);
  const key = (p: TownPlace) => {
    const all = words(p.name).filter((w) => !words(town).includes(w));
    const telling = all.filter((w) => !skip.has(w));
    return telling.length ? telling : all;
  };
  const other = new Set(key(b));
  return key(a).some((w) => other.has(w));
}

/** The site's own places that are something to visit, without the towns and districts in that list. */
export const SIGHTS = CANONICAL_PLACES.filter(
  (p) =>
    !/^(CITY|TOWN|VILLAGE|DISTRICT|REGION|EXPERIENCE)$/.test(p.entityType ?? "") &&
    p.placeType !== "city" &&
    !DISTRICT_DETAILS.some((d) => [d.name, d.hq].includes(p.name)) &&
    !findNearbyTown(p.name),
);

const DB_CATEGORY: Record<string, string> = {
  waterfalls: "falls",
  hills: "hill",
  trekking: "hill",
  temples: "temple",
  beaches: "beach",
  coastal: "beach",
  heritage: "heritage",
  wildlife: "wildlife",
  rivers: "lake",
  "food-spots": "market",
  "thrift-streets": "market",
  shopping: "market",
  food: "market",
  dams: "lake",
  museums: "museum",
  adventure: "adventure",
  offroad: "adventure",
};
const SPOT_CATEGORY: Record<string, DistrictSpot["category"]> = {
  falls: "falls",
  hill: "hills",
  temple: "temples",
  beach: "beaches",
  market: "food-spots",
};

export type SpotWithPage = DistrictSpot & { pageSlug: string };

/** The catalogue plus the site's own places, each linked to its page. */
export function withPages(catalogue: DistrictSpot[]): SpotWithPage[] {
  const out: SpotWithPage[] = catalogue.map((s) => ({ ...s, pageSlug: s.id }));
  const taken = new Set<SpotWithPage>();
  for (const p of SIGHTS) {
    const telling = (name: string) => words(name).filter((w) => !GENERIC.has(w));
    const mine = telling(p.name);
    const twin = out.find((s) => {
      if (taken.has(s)) return false;
      if (Math.abs(s.latitude - p.latitude) > 0.05 || Math.abs(s.longitude - p.longitude) > 0.05)
        return false;
      if (foldName(s.name) === foldName(p.name)) return true;
      // "Kodaikanal Town" is not Kodaikanal Lake.
      if (/\b(town|city)$/i.test(s.name)) return false;
      // Every telling word of the shorter name has to be in the longer one, so that two temples
      // on one street never share a page.
      const theirs = telling(s.name);
      const [short, long] = mine.length < theirs.length ? [mine, theirs] : [theirs, mine];
      const place = [...words(p.district), ...words(p.nearbyTown ?? "")];
      return (
        s.dbCategory === (DB_CATEGORY[p.primaryCategory] ?? "other") &&
        short.some((w) => !place.includes(w)) &&
        short.every((w) => long.includes(w))
      );
    });
    if (twin) {
      twin.pageSlug = p.slug;
      taken.add(twin);
      continue;
    }
    const dbCategory = DB_CATEGORY[p.primaryCategory] ?? "other";
    out.push({
      id: p.slug,
      name: p.name,
      category: SPOT_CATEGORY[dbCategory] ?? "tourist-spots",
      categoryLabel: "",
      tagline: p.tagline,
      description: p.description,
      latitude: p.latitude,
      longitude: p.longitude,
      image: p.image,
      address: "",
      timings: "",
      highlights: [],
      dbCategory,
      district: p.district.toLowerCase().replace(/\s+/g, "-"),
      pageSlug: p.slug,
      ...(p.state !== "Tamil Nadu" && { state: p.state }),
    });
  }
  return out;
}

const FOOD_OR_SHOP = /food|market|shop|thrift|restaurant/;

/**
 * Places within 25 km of a town, nearest first. The site's own places come with a page; the
 * catalogue fills in the rest. Food and shopping, and places without their own photo, go last.
 */
export function placesInTown(town: Town, catalogue: DistrictSpot[] = [], radiusKm = 25) {
  const { name, centre } = town;
  const own = CANONICAL_PLACES.map((p) => ({
    name: p.name,
    text: p.tagline || p.description,
    image: p.image,
    latitude: p.latitude,
    longitude: p.longitude,
    slug: p.slug,
    address: "",
    category: p.primaryCategory as string,
  }));
  const more = catalogue.map((p) => ({
    name: p.name,
    text: p.description,
    image: p.image,
    latitude: p.latitude,
    longitude: p.longitude,
    slug: p.id,
    address: p.address,
    category: p.dbCategory ?? p.category,
  }));
  // "Madurai City" and "Thanjavur Corporation" are the town itself, not a place in it.
  const isTown = (n: string) =>
    words(n)
      .filter((w) => !["city", "town", "corporation"].includes(w))
      .join(" ") === words(name).join(" ");

  const out: (TownPlace & { last: number })[] = [];
  for (const group of [own, more]) {
    for (const p of byDistance(group, centre)) {
      if (p.distanceKm > radiusKm || isTown(p.name)) continue;
      // Other stock photos in the catalogue are shared by many places.
      const image =
        hasRealPhoto(p.image) && p.image.includes("wikimedia.org") ? photoUrl(p.image) : undefined;
      const place = {
        name: p.name,
        text: p.text,
        image,
        latitude: p.latitude,
        longitude: p.longitude,
        distanceKm: p.distanceKm,
        slug: p.slug,
        category: p.category,
        last: (image ? 0 : 2) + (FOOD_OR_SHOP.test(p.category) ? 1 : 0),
      };
      const twin = out.find((o) => sameSpot(o, place, name));
      if (!twin) out.push(place);
      else if (!twin.image && image) {
        twin.image = image;
        twin.last -= 2;
      }
    }
  }
  return out.sort((a, b) => a.last - b.last || a.distanceKm - b.distanceKm);
}
