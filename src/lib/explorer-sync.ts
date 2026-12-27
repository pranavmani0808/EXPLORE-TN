import { supabase } from "./supabase-client";
import type { PlaceVisit } from "./explorer-activity";
import type { SavedPlaceItem } from "./explorer-gamification";

export const SAVED_PLACES_UPDATED_EVENT = "etn-saved-places-updated";
export const USER_VISITS_UPDATED_EVENT = "etn-user-visits-updated";

const SAVED_PLACES_SYNCED_PREFIX = "etn_saved_places_synced_";
const SAVED_PLACES_PENDING_DEL_PREFIX = "etn_saved_places_pending_del_";
const DISTRICT_VISITS_PREFIX = "etn_district_visits_";
const VISITS_STORAGE_KEY = "etn_user_visits_v3";

export interface SavedPlaceRow {
  user_id: string;
  slug: string;
  name: string;
  category: string | null;
  district: string | null;
  image_url: string | null;
  saved_at: string;
}

export interface PlaceVisitRow {
  id?: string;
  user_id: string;
  place_slug: string;
  place_name: string;
  district: string;
  verification_method?: string | null;
  visited_at?: string | null;
}

export function normalizeSavedSlug(itemOrSlug: Pick<SavedPlaceItem, "id" | "slug"> | string): string {
  const raw = typeof itemOrSlug === "string" ? itemOrSlug : itemOrSlug.slug || itemOrSlug.id;
  return raw.trim().toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-+|-+$/g, "") || raw.trim().toLowerCase();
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

function pendingDeleteKey(userId: string): string {
  return `${SAVED_PLACES_PENDING_DEL_PREFIX}${userId}`;
}

export function getPendingSavedPlaceDeletes(userId: string): Set<string> {
  return new Set(readJsonArray<string>(pendingDeleteKey(userId)).map((s) => s.toLowerCase()));
}

function addPendingSavedPlaceDelete(userId: string, slug: string) {
  const set = getPendingSavedPlaceDeletes(userId);
  set.add(slug.toLowerCase());
  writeJson(pendingDeleteKey(userId), [...set]);
}

function clearPendingSavedPlaceDelete(userId: string, slug: string) {
  const set = getPendingSavedPlaceDeletes(userId);
  if (!set.delete(slug.toLowerCase())) return;
  writeJson(pendingDeleteKey(userId), [...set]);
}

/** Pure merge used by both runtime hydration and unit checks. */
export function mergeSavedPlaces(input: {
  local: SavedPlaceItem[];
  guest: SavedPlaceItem[];
  remote: SavedPlaceItem[];
  hasSyncedBefore: boolean;
  pendingDeletes?: Set<string>;
}): { merged: SavedPlaceItem[]; toUpload: SavedPlaceItem[] } {
  const pendingDel = input.pendingDeletes ?? new Set<string>();
  const remoteMap = new Map<string, SavedPlaceItem>();
  for (const r of input.remote) {
    const key = normalizeSavedSlug(r);
    if (!pendingDel.has(key)) remoteMap.set(key, r);
  }

  const uploadCandidates = input.hasSyncedBefore ? input.guest : [...input.guest, ...input.local];
  const toUploadMap = new Map<string, SavedPlaceItem>();
  const mergedMap = new Map<string, SavedPlaceItem>(remoteMap);

  for (const item of uploadCandidates) {
    const key = normalizeSavedSlug(item);
    if (!key || pendingDel.has(key)) continue;
    if (!remoteMap.has(key) && !toUploadMap.has(key)) {
      toUploadMap.set(key, { ...item, id: key, slug: key });
    }
    if (!mergedMap.has(key)) {
      mergedMap.set(key, { ...item, id: key, slug: key });
    }
  }

  const merged = [...mergedMap.values()].sort(
    (a, b) => Date.parse(b.savedAt || "") - Date.parse(a.savedAt || "") || a.name.localeCompare(b.name),
  );
  return { merged, toUpload: [...toUploadMap.values()] };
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

function toSavedPlaceRow(userId: string, item: SavedPlaceItem): SavedPlaceRow {
  const slug = normalizeSavedSlug(item);
  return {
    user_id: userId,
    slug,
    name: item.name,
    category: item.category || null,
    district: item.district ? normalizeDistrictKey(item.district) : null,
    image_url: item.imageUrl || null,
    saved_at: item.savedAt && !Number.isNaN(Date.parse(item.savedAt)) ? item.savedAt : new Date().toISOString(),
  };
}

function fromSavedPlaceRow(row: SavedPlaceRow): SavedPlaceItem {
  return {
    id: row.slug,
    slug: row.slug,
    name: row.name,
    category: row.category || "destination",
    district: row.district || "",
    ...(row.image_url ? { imageUrl: row.image_url } : {}),
    savedAt: row.saved_at,
  };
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

export async function syncSavedPlaceToSupabase(userId: string, item: SavedPlaceItem): Promise<void> {
  if (typeof window === "undefined" || !userId) return;
  const slug = normalizeSavedSlug(item);
  clearPendingSavedPlaceDelete(userId, slug);
  try {
    const { error } = await supabase
      .from("user_saved_places")
      .upsert([toSavedPlaceRow(userId, item)], { onConflict: "user_id,slug" });
    if (error) {
      console.warn("[ExplorerSync] user_saved_places upsert skipped:", error.message);
    }
  } catch (err) {
    console.warn("[ExplorerSync] Failed to sync saved place:", err);
  }
}

export async function deleteSavedPlaceFromSupabase(userId: string, idOrSlug: string): Promise<void> {
  if (typeof window === "undefined" || !userId) return;
  const slug = normalizeSavedSlug(idOrSlug);
  addPendingSavedPlaceDelete(userId, slug);
  try {
    const { error } = await supabase
      .from("user_saved_places")
      .delete()
      .eq("user_id", userId)
      .eq("slug", slug);
    if (!error) {
      clearPendingSavedPlaceDelete(userId, slug);
    } else {
      console.warn("[ExplorerSync] user_saved_places delete skipped:", error.message);
    }
  } catch (err) {
    console.warn("[ExplorerSync] Failed to delete saved place:", err);
  }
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
 * Hydrate saved places, place visits, and district stamps from Supabase on sign-in,
 * merging any guest or pre-sync localStorage entries once authenticated.
 */
export function hydrateExplorerActivity(userId: string): Promise<void> {
  if (typeof window === "undefined" || !userId) return Promise.resolve();
  const existing = inFlightHydrations.get(userId);
  if (existing) return existing;

  const task = (async () => {
    try {
      const [savedRes, placeVisitRes, districtRes] = await Promise.all([
        supabase
          .from("user_saved_places")
          .select("user_id,slug,name,category,district,image_url,saved_at")
          .eq("user_id", userId)
          .order("saved_at", { ascending: false }),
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

      // 1. Saved Places merge
      if (!savedRes.error && savedRes.data) {
        const userKey = `etn_saved_places_${userId}`;
        const guestKey = "etn_saved_places_guest";
        const syncedFlagKey = `${SAVED_PLACES_SYNCED_PREFIX}${userId}`;
        const localItems = readJsonArray<SavedPlaceItem>(userKey);
        const guestItems = readJsonArray<SavedPlaceItem>(guestKey);
        const pendingDeletes = getPendingSavedPlaceDeletes(userId);
        const hasSyncedBefore = localStorage.getItem(syncedFlagKey) === "1";
        const remoteItems = (savedRes.data as SavedPlaceRow[]).map(fromSavedPlaceRow);

        for (const delSlug of pendingDeletes) {
          const { error: delErr } = await supabase
            .from("user_saved_places")
            .delete()
            .eq("user_id", userId)
            .eq("slug", delSlug);
          if (!delErr) clearPendingSavedPlaceDelete(userId, delSlug);
        }

        const { merged, toUpload } = mergeSavedPlaces({
          local: localItems,
          guest: guestItems,
          remote: remoteItems,
          hasSyncedBefore,
          pendingDeletes: getPendingSavedPlaceDeletes(userId),
        });

        let uploadOk = true;
        if (toUpload.length > 0) {
          const { error: upErr } = await supabase
            .from("user_saved_places")
            .upsert(
              toUpload.map((item) => toSavedPlaceRow(userId, item)),
              { onConflict: "user_id,slug" },
            );
          if (upErr) {
            uploadOk = false;
            console.warn("[ExplorerSync] saved places batch upload skipped:", upErr.message);
          }
        }
        if (guestItems.length > 0 && uploadOk) {
          localStorage.removeItem(guestKey);
        }
        writeJson(userKey, merged);
        localStorage.setItem(syncedFlagKey, "1");
        window.dispatchEvent(new CustomEvent(SAVED_PLACES_UPDATED_EVENT, { detail: merged }));
      }

      // 2. Visits + Districts merge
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
