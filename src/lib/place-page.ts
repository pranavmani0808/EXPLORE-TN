import { getPlace, places, type CategoryId, type Place } from "@/data/places";
import type { DistrictSpot } from "@/lib/data/districts";
import { getAllDistrictsDetailed, getDistrictBySlug } from "@/lib/data/districts";
import { getPlaceGuide, PLACE_GUIDES } from "@/lib/data/place-guides";
import { PHOTOS } from "@/lib/data/place-guides/photos";
import type { PlaceGuide } from "@/lib/data/place-guides/types";
import { haversine } from "@/lib/live-navigation";
import { isAiIllustration, isUsablePhoto, photoUrl, samePlace } from "@/lib/place-photos";
import { currentSlug } from "@/lib/place-redirects";
import { loadCatalogue } from "@/lib/supabase-places-service";

const CATEGORY: Record<string, CategoryId> = {
  temples: "spiritual",
  "food-spots": "food",
  hills: "hills",
  falls: "waterfalls",
  beaches: "beaches",
};

type Known = Pick<
  Place,
  | "slug"
  | "name"
  | "district"
  | "category"
  | "image"
  | "tagline"
  | "story"
  | "latitude"
  | "longitude"
> &
  Partial<Place>;

/** Fills what is not stored with blanks. The page leaves blank parts out. */
function toPlace(known: Known): Place {
  return {
    difficulty: "Easy",
    bestSeason: "",
    roadCondition: "",
    parking: "",
    entryFee: "",
    timings: "",
    safety: "",
    weather: "",
    tips: [],
    nearbyFood: [],
    nearbyFuel: [],
    x: 50,
    y: 50,
    coords: [known.latitude, known.longitude],
    ...known,
  };
}

const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-");

function placeFromSpot(s: DistrictSpot, district: string): Place {
  return toPlace({
    slug: s.id,
    name: s.name,
    district,
    category: CATEGORY[s.category] ?? "photography",
    kind: s.dbCategory ?? s.category,
    image: s.image,
    tagline: s.tagline,
    story: s.description,
    latitude: s.latitude,
    longitude: s.longitude,
    ...storedFacts(s),
  });
}

/** The facts only the database holds, for a place that is also described in the code. */
const storedFacts = (s: DistrictSpot) => ({
  timings: s.timings,
  entryFee: s.entryFee ?? "",
  bestSeason: s.bestSeason ?? "",
  bestSeasonTa: s.bestSeasonTa,
  howToReach: s.howToReach,
  howToReachTa: s.howToReachTa,
  state: s.state,
  nameTa: s.nameTa,
  descriptionTa: s.descriptionTa,
  factsCheckedAt: s.factsCheckedAt,
  factsSourceUrl: s.factsSourceUrl,
  photoCredit: s.photoCredit,
});

/** The district's name for people: "The Nilgiris", or the last town in the address outside Tamil Nadu. */
function districtOf(s: DistrictSpot): string {
  if (s.district && s.district !== "around") {
    return getDistrictBySlug(s.district)?.name.replace(/\s+District$/i, "") ?? s.district;
  }
  const parts = s.address
    .split(",")
    .map((p) => p.trim())
    .filter(Boolean);
  return parts.at(-2)?.replace(/\s+district$/i, "") ?? "";
}

function districtSpotPlace(slug: string): Place | undefined {
  for (const d of getAllDistrictsDetailed()) {
    const s = d.spots.find((x) => x.id.toLowerCase() === slug || slugify(x.name) === slug);
    if (s) return placeFromSpot(s, d.name.replace(/\s+District$/i, ""));
  }
  return undefined;
}

/** A place that only has a guide. The guide brings its own text and photo. */
function placeFromGuide(g: PlaceGuide): Place {
  return toPlace({
    slug: g.slug,
    name: g.name,
    district: g.where
      .split(",")
      .pop()!
      .replace(/\s+district$/i, "")
      .trim(),
    category: g.kind === "hill" ? "hills" : "spiritual",
    image: "",
    tagline: g.where,
    story: g.summary,
    latitude: g.lat,
    longitude: g.lng,
  });
}

/** A slug that is a district's own name belongs on the district page, unless a place guide uses it (Ooty). */
export function districtForSlug(slug: string): string | undefined {
  const q = slug.toLowerCase().trim();
  if (getPlaceGuide(q)) return undefined;
  const district = getDistrictBySlug(q)?.slug;
  return district === q ? district : undefined;
}

/** The slug a place's page really lives at. Other slugs for it only redirect there. */
export function pageSlug(slug: string): string {
  const q = currentSlug(slug);
  return getPlaceGuide(q)?.slug ?? getPlace(q)?.slug ?? q;
}

/** The place a slug names, from the code or the database. Undefined only when neither has it. */
export async function findPlace(slug: string): Promise<Place | undefined> {
  const q = slug.toLowerCase().trim();
  const guide = getPlaceGuide(q);
  const known = getPlace(q) ?? (guide && placeFromGuide(guide));
  if (known) {
    // The page still works from the code when the database is down.
    const row = (await loadCatalogue().catch(() => [])).find((s) => s.id === known.slug);
    if (!row) return known;
    const { state, photoCredit, ...facts } = storedFacts(row);
    // The credit belongs to the database's photo, and a cleared DB image switches to the category illustration.
    const photo = isUsablePhoto(row.image)
      ? { image: row.image, photoCredit }
      : { image: "", photoCredit: undefined };
    return { ...known, ...facts, ...photo, state: known.state ?? state };
  }
  // Fails when the database is down: a place we cannot look up is not a place that does not exist.
  const row = (await loadCatalogue()).find((s) => s.id === q);
  // The code's district lists only hold a name, a photo and a position.
  return row ? placeFromSpot(row, districtOf(row)) : districtSpotPlace(q);
}

export interface NearbyPlace {
  slug: string;
  name: string;
  nameTa?: string | undefined;
  kind: string | undefined;
  state?: string | undefined;
  image: string;
  km: number;
}

const NEARBY_KM = 30;

/** Up to six other places within 30 km in a straight line, nearest first. */
export async function nearbyPlaces(place: Place): Promise<NearbyPlace[]> {
  if (!place.latitude || !place.longitude) return [];
  const spots = await loadCatalogue().catch(() => [] as DistrictSpot[]);
  const self = getPlaceGuide(place.slug);
  const pool = [
    ...PLACE_GUIDES.map((g) => ({
      slug: g.slug,
      name: g.name,
      kind: g.kind as string,
      latitude: g.lat,
      longitude: g.lng,
      image: (g.photo && PHOTOS[g.photo]?.url) || getPlace(g.slug)?.image || "",
      state: undefined as string | undefined,
      nameTa: undefined as string | undefined,
    })),
    ...places.map((p) => ({ ...p, kind: p.kind ?? p.category })),
    ...spots.map((s) => ({ ...s, slug: s.id, kind: s.dbCategory ?? s.category })),
  ];
  const near = pool
    .filter((p) => p.latitude && p.longitude && !/^food|^market$/.test(p.kind))
    .map((p) => ({
      p,
      km: haversine([place.latitude, place.longitude], [p.latitude, p.longitude]) / 1000,
    }))
    .filter(
      ({ p, km }) =>
        km <= NEARBY_KM &&
        p.slug !== place.slug &&
        p.slug !== self?.slug &&
        !self?.aliases?.includes(p.slug) &&
        !samePlace(p, place) &&
        !districtForSlug(p.slug) &&
        !/ (city|town|corporation|municipality)$/i.test(p.name),
    )
    .sort((a, b) => a.km - b.km);
  const out: typeof near = [];
  for (const n of near) {
    if (out.length === 6) break;
    if (!out.some((o) => o.p.slug === n.p.slug || samePlace(o.p, n.p))) out.push(n);
  }
  return out.map(({ p, km }) => ({
    slug: pageSlug(p.slug),
    name: p.name,
    nameTa: p.nameTa,
    kind: p.kind,
    state: p.state,
    image: isUsablePhoto(p.image) ? photoUrl(p.image) : "",
    km: Math.round(km * 10) / 10,
  }));
}

/** "…/thumb/7/75/Name.jpg/1280px-Name.jpg", "…/7/75/Name.jpg" and "…/Special:FilePath/Name.jpg" are the same Commons file. */
const commonsFile = (url: string) => {
  const file = /(?:\/commons\/(?:thumb\/)?\w\/\w\w|\/Special:FilePath)\/([^/?#]+)/.exec(url)?.[1];
  // "Name,_x.jpg" and "Name%2C_x.jpg" are the same file too.
  return file && encodeURIComponent(decodeURIComponent(file));
};

export interface PagePhoto {
  url: string;
  author?: string | undefined;
  license?: string | undefined;
  source: string;
  isAiIllustration?: boolean | undefined;
}

/** The place's own photo with its credit, or its bespoke AI illustration. Unknown sources are hidden. */
export async function photoOf(
  place: Pick<Place, "image" | "photoCredit">,
  guide?: PlaceGuide,
): Promise<PagePhoto | undefined> {
  const guidePhoto = guide?.photo && PHOTOS[guide.photo];
  if (guidePhoto) return guidePhoto;
  if (!isUsablePhoto(place.image)) return undefined;
  const url = photoUrl(place.image);
  if (isAiIllustration(url)) {
    return {
      url,
      source: "",
      isAiIllustration: true,
    };
  }
  const file = commonsFile(url);
  if (place.photoCredit) {
    return {
      url,
      author: place.photoCredit.author,
      license: place.photoCredit.license,
      source:
        place.photoCredit.source || (file ? `https://commons.wikimedia.org/wiki/File:${file}` : ""),
    };
  }
  if (!file) return undefined;
  const own = Object.values(PHOTOS).find((p) => commonsFile(p.url) === file);
  if (own) return { ...own, url };
  // Large list, so only pages that need it load it. It moves to the database with the photo credit migration.
  const { PHOTO_CREDITS } = await import("@/lib/data/photo-credits");
  const credit = PHOTO_CREDITS.find((c) => commonsFile(c.url) === file);
  return {
    url,
    author: credit?.author,
    license: credit?.license,
    source: credit?.source ?? `https://commons.wikimedia.org/wiki/File:${file}`,
  };
}
