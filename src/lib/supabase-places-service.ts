import { queryOptions } from "@tanstack/react-query";
import { supabase } from "./supabase-client";
import { currentSlug } from "./place-redirects";
import type { DistrictSpot } from "./data/districts";
import { getKindLabel } from "./categoryLabels";
import { CATEGORY_FIX, DISTRICT_FIX } from "./data/category-fixes";
import { AROUND_DISTRICT } from "./data/around-districts";
import { isUsablePhoto } from "./place-photos";
import { worshipKind } from "./worship";

/**
 * Normalizes user-facing district slug into the Supabase table name
 * Example: 'the-nilgiris' -> 'places_nilgiris', 'chennai' -> 'places_chennai'
 */
export function getDistrictTableName(slug: string): string {
  const s = (slug || "").toLowerCase().trim();
  if (s.includes("chennai")) return "places_chennai";
  if (s.includes("coimbatore")) return "places_coimbatore";
  if (s.includes("dindigul") || s.includes("kodai")) return "places_dindigul";
  if (s.includes("nilgiri") || s.includes("ooty")) return "places_nilgiris";
  if (s.includes("kancheepuram") || s.includes("kanchipuram")) return "places_kancheepuram";
  if (s.includes("chengalpattu")) return "places_chengalpattu";
  if (s.includes("kanniyakumari") || s.includes("kanyakumari")) return "places_kanniyakumari";
  if (s.includes("tiruchirappalli") || s.includes("trichy")) return "places_tiruchirappalli";
  if (s.includes("tirunelveli")) return "places_tirunelveli";
  if (s.includes("tiruvannamalai")) return "places_tiruvannamalai";
  if (s.includes("thanjavur")) return "places_thanjavur";
  if (s.includes("madurai")) return "places_madurai";
  if (s.includes("salem")) return "places_salem";
  if (s.includes("erode")) return "places_erode";
  if (s.includes("tenkasi")) return "places_tenkasi";
  if (s.includes("theni")) return "places_theni";
  if (s.includes("thoothukudi") || s.includes("tuticorin")) return "places_thoothukudi";
  if (s.includes("tiruppur") || s.includes("tirupur")) return "places_tiruppur";
  if (s.includes("tirupathur") || s.includes("tirupattur") || s.includes("yelagiri")) return "places_tirupattur";
  if (s.includes("tiruvallur")) return "places_tiruvallur";
  if (s.includes("tiruvarur")) return "places_tiruvarur";
  if (s.includes("vellore")) return "places_vellore";
  if (s.includes("viluppuram") || s.includes("villupuram") || s.includes("auroville") || s.includes("gingee")) return "places_viluppuram";
  if (s.includes("virudhunagar")) return "places_virudhunagar";
  if (s.includes("ariyalur")) return "places_ariyalur";
  if (s.includes("cuddalore")) return "places_cuddalore";
  if (s.includes("dharmapuri")) return "places_dharmapuri";
  if (s.includes("kallakurichi")) return "places_kallakurichi";
  if (s.includes("karur")) return "places_karur";
  if (s.includes("krishnagiri")) return "places_krishnagiri";
  if (s.includes("mayiladuthurai")) return "places_mayiladuthurai";
  if (s.includes("nagapattinam")) return "places_nagapattinam";
  if (s.includes("namakkal")) return "places_namakkal";
  if (s.includes("perambalur")) return "places_perambalur";
  if (s.includes("pudukkottai")) return "places_pudukkottai";
  if (s.includes("ramanathapuram") || s.includes("rameswaram")) return "places_ramanathapuram";
  if (s.includes("ranipet")) return "places_ranipet";
  if (s.includes("sivaganga") || s.includes("chettinad")) return "places_sivaganga";
  return `places_${s.replace(/[^a-z0-9]/g, "")}`;
}

/**
 * Maps Supabase database category constraint value to front-end DistrictCategoryKey
 */
function mapDbCategoryToSpotCategory(cat: string): DistrictSpot["category"] {
  const c = (cat || "").toLowerCase();
  if (c === "temple" || c === "church" || c === "mosque") return "temples";
  if (c === "falls") return "falls";
  if (c === "hill" || c === "viewpoint") return "hills";
  if (c === "beach") return "beaches";
  if (c === "market") return "thrift-streets";
  if (c === "food") return "food-spots";
  return "tourist-spots";
}

const AROUND_STATES = ["Kerala", "Karnataka", "Andhra Pradesh", "Puducherry"];

/** Raw database row shape across places_<district> and places_around tables. */
interface SupabasePlaceRow {
  id?: string;
  slug?: string;
  name: string;
  category?: string | null;
  description?: string | null;
  address?: string | null;
  latitude?: number | string | null;
  longitude?: number | string | null;
  entry_fee?: string | null;
  timings?: string | null;
  best_season?: string | null;
  best_season_ta?: string | null;
  how_to_reach?: string | null;
  how_to_reach_ta?: string | null;
  district?: string | null;
  source_table?: string | null;
  tags?: string[] | null;
  image_url?: string | null;
  state?: string | null;
  name_ta?: string | null;
  description_ta?: string | null;
  facts_checked_at?: string | null;
  facts_source_url?: string | null;
  image_author?: string | null;
  image_license?: string | null;
  image_source_url?: string | null;
  is_listed?: boolean | null;
}

/** The stored state, or the one its address ends with. Rows with neither are in a Tamil Nadu district table. */
function stateOf(row: SupabasePlaceRow): string {
  const address: string = row.address ?? "";
  return row.state || AROUND_STATES.find((s) => address.includes(s)) || "Tamil Nadu";
}

/**
 * Converts a database row from places_<district> into a frontend DistrictSpot.
 * The ratings, review counts, timings and "verified" flags in these tables have no source, so they are left
 * out. Timings and fees show once `facts_source_url` says where they came from.
 */
export function mapSupabaseRowToDistrictSpot(row: SupabasePlaceRow): DistrictSpot {
  const sourced = !!row.facts_source_url;
  // Churches and mosques are not temples, whatever column they are filed under.
  const category: string | undefined =
    CATEGORY_FIX[currentSlug(row.slug ?? "")] ?? worshipKind(row) ?? row.category ?? undefined;
  return {
    id: currentSlug(row.slug || row.id || ""),
    name: row.name,
    category: mapDbCategoryToSpotCategory(category ?? ""),
    categoryLabel: getKindLabel(category),
    tagline: row.description?.slice(0, 100) || "",
    description: row.description || "",
    latitude: Number(row.latitude) || 0,
    longitude: Number(row.longitude) || 0,
    image: isUsablePhoto(row.image_url) ? row.image_url : "",
    address: row.address || "",
    timings: (sourced && row.timings) || "",
    entryFee: (sourced && row.entry_fee) || undefined,
    bestSeason: (sourced && row.best_season) || undefined,
    bestSeasonTa: (sourced && row.best_season_ta) || undefined,
    howToReach: (sourced && row.how_to_reach) || undefined,
    howToReachTa: (sourced && row.how_to_reach_ta) || undefined,
    highlights: Array.isArray(row.tags) ? row.tags.filter((t: string) => !/[:_-]/.test(t)) : [],
    dbCategory: category,
    state: stateOf(row),
    nameTa: row.name_ta || undefined,
    descriptionTa: row.description_ta || undefined,
    factsCheckedAt: row.facts_checked_at || undefined,
    factsSourceUrl: row.facts_source_url || undefined,
    photoCredit:
      row.image_source_url || row.image_author || row.image_license
        ? {
            author: row.image_author || "",
            license: row.image_license || "",
            source: row.image_source_url || "",
          }
        : undefined,
  };
}

async function loadDistrictSpots(districtSlug: string): Promise<DistrictSpot[]> {
  const { data, error } = await supabase
    .from(getDistrictTableName(districtSlug))
    .select("*")
    .order("name");
  if (error) throw new Error(error.message);
  return (data ?? [])
    .filter((row: SupabasePlaceRow) => row.is_listed !== false)
    .map((row: SupabasePlaceRow) => {
      const key = row.slug ?? "";
      return {
        ...mapSupabaseRowToDistrictSpot(row),
        district: DISTRICT_FIX[key] ?? AROUND_DISTRICT[key] ?? districtSlug,
      };
    });
}

/** One entry per page: rows that share a slug after redirects become one, with the longer text and a photo. */
function onePerPage(spots: DistrictSpot[]): DistrictSpot[] {
  const byId = new Map<string, DistrictSpot>();
  for (const spot of spots) {
    const twin = byId.get(spot.id);
    if (!twin) {
      byId.set(spot.id, spot);
      continue;
    }
    const [best, other] =
      spot.description.length > twin.description.length ? [spot, twin] : [twin, spot];
    if (!best.image) Object.assign(best, { image: other.image, photoCredit: other.photoCredit });
    byId.set(spot.id, best);
  }
  return [...byId.values()];
}

const UNIFIED_PAGE_SIZE = 1000;

function mapUnifiedPlaceRow(row: SupabasePlaceRow): DistrictSpot {
  const key = row.slug ?? "";
  const baseDistrict = row.district === "nilgiris" ? "the-nilgiris" : row.district || "around";
  return {
    ...mapSupabaseRowToDistrictSpot(row),
    district: DISTRICT_FIX[key] ?? AROUND_DISTRICT[key] ?? baseDistrict,
  };
}

async function fetchAllFromUnifiedPlaces(): Promise<DistrictSpot[]> {
  const rows: SupabasePlaceRow[] = [];
  for (let from = 0; ; from += UNIFIED_PAGE_SIZE) {
    const { data, error } = await supabase
      .from("places")
      .select("*")
      .order("id")
      .range(from, from + UNIFIED_PAGE_SIZE - 1);
    if (error) throw new Error(error.message);
    const batch = (data ?? []) as SupabasePlaceRow[];
    rows.push(...batch);
    if (batch.length < UNIFIED_PAGE_SIZE) break;
  }
  rows.sort((a, b) => a.name.localeCompare(b.name));
  return rows.filter((row) => row.is_listed !== false).map(mapUnifiedPlaceRow);
}

/**
 * Fetches every listed place: prefers the unified public.places table (with fallback to the
 * 39 legacy places_* tables if an environment has not applied 20261228_places_table yet).
 */
export async function fetchAllDistrictSpotsFromSupabase(): Promise<DistrictSpot[]> {
  const districtSlugs = [
    "ariyalur", "chengalpattu", "chennai", "coimbatore", "cuddalore",
    "dharmapuri", "dindigul", "erode", "kallakurichi", "kancheepuram",
    "kanniyakumari", "karur", "krishnagiri", "madurai", "mayiladuthurai",
    "nagapattinam", "namakkal", "the-nilgiris", "perambalur", "pudukkottai",
    "ramanathapuram", "ranipet", "salem", "sivaganga", "tenkasi",
    "thanjavur", "theni", "thoothukudi", "tiruchirappalli", "tirunelveli",
    "tirupathur", "tiruppur", "tiruvallur", "tiruvannamalai", "tiruvarur",
    "vellore", "viluppuram", "virudhunagar", "around"
  ];

  let rawSpots: DistrictSpot[];
  try {
    rawSpots = await fetchAllFromUnifiedPlaces();
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (!/relation .*places.* does not exist|Could not find the table 'public\.places'/i.test(msg)) {
      throw err;
    }
    // One unreadable table fails the whole load: a place in it must not look like it does not exist.
    rawSpots = (await Promise.all(districtSlugs.map(loadDistrictSpots))).flat();
  }

  const spots = onePerPage(rawSpots);
  const { default: tamil } = await import("./data/ta/places.json");
  const names: Record<string, string[] | undefined> = tamil;
  return spots.map((s) => {
    const [nameTa, descriptionTa] = names[s.id] ?? [];
    return { ...s, nameTa: s.nameTa ?? nameTa, descriptionTa: s.descriptionTa ?? descriptionTa };
  });
}

export const CATALOGUE_PATH = "/api/v1/catalogue";

/** The browser's copy comes ready-made from our server's cache, or from the database when that fails. */
async function fetchCatalogue(): Promise<DistrictSpot[]> {
  try {
    const res = await fetch(CATALOGUE_PATH);
    if (res.ok) return await res.json();
  } catch {
    // Read the database below.
  }
  return fetchAllDistrictSpotsFromSupabase();
}

const CATALOGUE_TTL = 10 * 60_000;
let catalogue: { at: number; spots: Promise<DistrictSpot[]> } | undefined;

/** Every place, loaded once per 10 minutes on the server and in the browser. Fails when the database cannot be read. */
export function loadCatalogue(): Promise<DistrictSpot[]> {
  if (!catalogue || Date.now() - catalogue.at > CATALOGUE_TTL) {
    const load = typeof window === "undefined" ? fetchAllDistrictSpotsFromSupabase : fetchCatalogue;
    const spots = load().then((all) => {
      if (!all.length) throw new Error("The places catalogue did not load");
      return all;
    });
    const entry = { at: Date.now(), spots };
    catalogue = entry;
    // A failed load is not kept, so the next visitor tries again.
    spots.catch(() => catalogue === entry && (catalogue = undefined));
  }
  return catalogue.spots;
}

/** The places of one district, or none when the database cannot be read. */
export async function fetchDistrictSpotsFromSupabase(districtSlug: string): Promise<DistrictSpot[]> {
  try {
    return (await loadCatalogue()).filter((s) => s.district === districtSlug);
  } catch (err) {
    console.warn(`[SupabasePlacesService] ${districtSlug}:`, err instanceof Error ? err.message : err);
    return [];
  }
}

/** Every place, shared by the pages that search or plan across all of them. */
export const placesCatalogue = queryOptions({
  queryKey: ["all-district-places"],
  queryFn: loadCatalogue,
  staleTime: CATALOGUE_TTL,
});
