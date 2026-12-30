import { supabase } from "./supabase-client";
import type { PlaceVisit } from "./explorer-activity";

export const SAVED_PLACES_UPDATED_EVENT = "etn-saved-places-updated";
export const USER_VISITS_UPDATED_EVENT = "etn-user-visits-updated";

const DISTRICT_VISITS_PREFIX = "etn_district_visits_";
const VISITS_STORAGE_KEY = "etn_user_visits_v3";

export interface PlaceVisitRow {
  id?: string;
  user_id: string;
  place_slug: string;
  place_name: string;
  district: string;
  verification_method?: string | null;
  visited_at?: string | null;
}

export function normalizeDistrictKey(district: string): string {
  return district.trim().toLowerCase();
}

function readJsonArray<T>(key: string): T[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

function writeJson(key: string, value: unknown) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore quota errors
  }
}

/** Pure merge for BeenHere place visits + districts across local and Supabase rows. */
export function mergePlaceVisits(input: {
  userId: string;
  local: PlaceVisit[];
  remote: PlaceVisit[];
  remoteDistricts?: string[];
}): { merged: PlaceVisit[]; toUpload: PlaceVisit[]; districts: string[] } {
  const bySlug = new Map<string, PlaceVisit>();
  for (const v of input.remote) {
    bySlug.set(v.placeSlug.trim().toLowerCase(), v);
  }
  const toUpload: PlaceVisit[] = [];
  for (const v of input.local) {
    if (v.userId && v.userId !== input.userId) continue;
    const key = v.placeSlug.trim().toLowerCase();
    if (!bySlug.has(key)) {
      const normalized = { ...v, userId: input.userId };
      bySlug.set(key, normalized);
      toUpload.push(normalized);
    }
  }
  const districtSet = new Set<string>(
    (input.remoteDistricts ?? []).map(normalizeDistrictKey).filter(Boolean),
  );
  for (const v of bySlug.values()) {
    const d = normalizeDistrictKey(v.district);
    if (d) districtSet.add(d);
  }
  const merged = [...bySlug.values()].sort(
    (a, b) => (Date.parse(b.visitedAt) || 0) - (Date.parse(a.visitedAt) || 0),
  );
  return { merged, toUpload, districts: [...districtSet].sort() };
}

export function getSyncedDistrictVisits(userId?: string): string[] {
  if (typeof window === "undefined") return [];
  const districts = new Set<string>();
  if (userId) {
    for (const d of readJsonArray<string>(`${DISTRICT_VISITS_PREFIX}${userId}`)) {
      const k = normalizeDistrictKey(d);
      if (k) districts.add(k);
    }
  }
  for (const v of readJsonArray<PlaceVisit>(VISITS_STORAGE_KEY)) {
    if (!userId || v.userId === userId) {
      const k = normalizeDistrictKey(v.district || "");
      if (k) districts.add(k);
    }
  }
  return [...districts].sort();
}

function toPlaceVisitRow(userId: string, visit: PlaceVisit): PlaceVisitRow {
  const parsed = Date.parse(visit.visitedAt);
  return {
    user_id: userId,
    place_slug: visit.placeSlug,
    place_name: visit.placeName,
    district: normalizeDistrictKey(visit.district),
    verification_method: visit.verificationMethod,
    visited_at: Number.isNaN(parsed) ? new Date().toISOString() : new Date(parsed).toISOString(),
  };
}

function fromPlaceVisitRow(row: PlaceVisitRow): PlaceVisit {
  return {
    id: row.id || `vst-${row.place_slug}`,
    userId: row.user_id,
    placeSlug: row.place_slug,
    placeName: row.place_name,
    district: row.district,
    visitedAt: row.visited_at || new Date().toISOString(),
    verificationMethod:
      row.verification_method === "GPS Check-in" ? "GPS Check-in" : "Manual Explorer Log",
  };
}

export async function syncPlaceVisitToSupabase(userId: string, visit: PlaceVisit): Promise<void> {
  if (typeof window === "undefined" || !userId) return;
  try {
    const row = toPlaceVisitRow(userId, visit);
    const { error: visitErr } = await supabase
      .from("user_place_visits")
      .upsert([row], { onConflict: "user_id,place_slug", ignoreDuplicates: true });
    if (visitErr) {
      console.warn("[ExplorerSync] user_place_visits upsert skipped:", visitErr.message);
    }
    if (row.district) {
      const { error: distErr } = await supabase
        .from("user_district_visits")
        .upsert(
          [{ user_id: userId, district: row.district, visited_at: row.visited_at }],
          { onConflict: "user_id,district", ignoreDuplicates: true },
        );
      if (distErr) {
        console.warn("[ExplorerSync] user_district_visits upsert skipped:", distErr.message);
      }
      const nextDistricts = new Set([...readJsonArray<string>(`${DISTRICT_VISITS_PREFIX}${userId}`), row.district]);
      writeJson(`${DISTRICT_VISITS_PREFIX}${userId}`, [...nextDistricts].sort());
      window.dispatchEvent(new CustomEvent(USER_VISITS_UPDATED_EVENT));
    }
  } catch (err) {
    console.warn("[ExplorerSync] Failed to sync place visit:", err);
  }
}

const inFlightHydrations = new Map<string, Promise<void>>();

/**
 * Hydrate place visits and district stamps from Supabase on sign-in. Saved places and trips
 * are kept in step by account-sync.ts.
 */
export function hydrateExplorerActivity(userId: string): Promise<void> {
  if (typeof window === "undefined" || !userId) return Promise.resolve();
  const existing = inFlightHydrations.get(userId);
  if (existing) return existing;

  const task = (async () => {
    try {
      const [placeVisitRes, districtRes] = await Promise.all([
        supabase
          .from("user_place_visits")
          .select("id,user_id,place_slug,place_name,district,verification_method,visited_at")
          .eq("user_id", userId)
          .order("visited_at", { ascending: false }),
        supabase
          .from("user_district_visits")
          .select("district")
          .eq("user_id", userId),
      ]);

      // Visits + Districts merge
      if (!placeVisitRes.error && placeVisitRes.data) {
        const allLocalVisits = readJsonArray<PlaceVisit>(VISITS_STORAGE_KEY);
        const userLocalVisits = allLocalVisits.filter((v) => v.userId === userId);
        const otherVisits = allLocalVisits.filter((v) => v.userId !== userId);
        const remoteVisits = (placeVisitRes.data as PlaceVisitRow[]).map(fromPlaceVisitRow);
        const remoteDistricts = !districtRes.error && districtRes.data
          ? (districtRes.data as Array<{ district: string }>).map((d) => d.district)
          : [];

        const { merged, toUpload, districts } = mergePlaceVisits({
          userId,
          local: userLocalVisits,
          remote: remoteVisits,
          remoteDistricts,
        });

        if (toUpload.length > 0) {
          await supabase
            .from("user_place_visits")
            .upsert(
              toUpload.map((v) => toPlaceVisitRow(userId, v)),
              { onConflict: "user_id,place_slug", ignoreDuplicates: true },
            );
        }

        const missingDistricts = districts.filter(
          (d) => !remoteDistricts.some((rd) => normalizeDistrictKey(rd) === d),
        );
        if (missingDistricts.length > 0 && !districtRes.error) {
          await supabase
            .from("user_district_visits")
            .upsert(
              missingDistricts.map((d) => ({ user_id: userId, district: d })),
              { onConflict: "user_id,district", ignoreDuplicates: true },
            );
        }

        writeJson(VISITS_STORAGE_KEY, [...merged, ...otherVisits]);
        writeJson(`${DISTRICT_VISITS_PREFIX}${userId}`, districts);
        window.dispatchEvent(new CustomEvent(USER_VISITS_UPDATED_EVENT, { detail: merged }));
      }
    } catch (err) {
      console.warn("[ExplorerSync] Hydration error:", err);
    } finally {
      inFlightHydrations.delete(userId);
    }
  })();

  inFlightHydrations.set(userId, task);
  return task;
}
