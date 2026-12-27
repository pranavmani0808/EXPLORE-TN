export interface SavedPlaceItem {
  id: string;
  slug?: string;
  name: string;
  category: string;
  district: string;
  imageUrl?: string;
  rating?: number;
  savedAt: string;
}

export function placeHrefSlug(place: Pick<SavedPlaceItem, "id" | "slug">): string {
  return place.slug || place.id.toLowerCase().replace(/[^a-z0-9]+/g, "-");
}

export interface SavedRouteItem {
  id: string;
  title: string;
  district?: string;
  date: string;
  stops: number;
  status: "Upcoming" | "Completed";
  savedAt: string;
}

export interface ExplorerStats {
  districtsExplored: number;
  hillStations: number;
  waterfalls: number;
  placesVisited: number;
  xpEarned: number;
  level: number;
  rankTitle: string;
}

import { getCurrentAuthUser } from "./auth-rbac";
import {
  SAVED_PLACES_UPDATED_EVENT,
  deleteSavedPlaceFromSupabase,
  getSyncedDistrictVisits,
  syncSavedPlaceToSupabase,
} from "./explorer-sync";

function getUserStorageKey(baseKey: string): string {
  if (typeof window === "undefined") return baseKey;
  try {
    const user = getCurrentAuthUser();
    if (user && user.id) {
      return `${baseKey}_${user.id}`;
    }
  } catch {
    // fallback
  }
  return `${baseKey}_guest`;
}

export function getSavedPlaces(): SavedPlaceItem[] {
  if (typeof window === "undefined") return [];
  try {
    const key = getUserStorageKey("etn_saved_places");
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function savePlaceToCollection(item: SavedPlaceItem) {
  if (typeof window === "undefined") return;
  const key = getUserStorageKey("etn_saved_places");
  const current = getSavedPlaces();
  if (current.some((p) => p.id === item.id || (item.slug && p.slug === item.slug))) return;
  const updated = [item, ...current];
  localStorage.setItem(key, JSON.stringify(updated));
  window.dispatchEvent(new CustomEvent(SAVED_PLACES_UPDATED_EVENT, { detail: updated }));
  const user = getCurrentAuthUser();
  if (user?.id) {
    void syncSavedPlaceToSupabase(user.id, item);
  }
}

export function isPlaceSaved(idOrSlug: string): boolean {
  const target = idOrSlug.trim().toLowerCase();
  if (!target) return false;
  return getSavedPlaces().some(
    (p) => p.id.toLowerCase() === target || (p.slug && p.slug.toLowerCase() === target)
  );
}

export function toggleSavedPlace(item: SavedPlaceItem): boolean {
  const target = (item.slug || item.id).trim().toLowerCase();
  const current = getSavedPlaces();
  const match = current.find(
    (p) =>
      p.id === item.id ||
      p.id.toLowerCase() === target ||
      (p.slug && p.slug.toLowerCase() === target)
  );
  if (match) {
    removeSavedPlace(match.id);
    return false;
  }
  savePlaceToCollection(item);
  return true;
}

export function removeSavedPlace(id: string) {
  if (typeof window === "undefined") return;
  const key = getUserStorageKey("etn_saved_places");
  const current = getSavedPlaces();
  const target = current.find((p) => p.id === id || p.slug === id);
  const updated = current.filter((p) => p.id !== id && p.slug !== id);
  localStorage.setItem(key, JSON.stringify(updated));
  window.dispatchEvent(new CustomEvent(SAVED_PLACES_UPDATED_EVENT, { detail: updated }));
  const user = getCurrentAuthUser();
  if (user?.id) {
    void deleteSavedPlaceFromSupabase(user.id, target ? placeHrefSlug(target) : id);
  }
}

export function getSavedRoutes(): SavedRouteItem[] {
  if (typeof window === "undefined") return [];
  try {
    const key = getUserStorageKey("etn_saved_routes");
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveRouteToCollection(route: SavedRouteItem) {
  if (typeof window === "undefined") return;
  const key = getUserStorageKey("etn_saved_routes");
  const current = getSavedRoutes();
  if (current.some((r) => r.id === route.id)) return;
  const updated = [route, ...current];
  localStorage.setItem(key, JSON.stringify(updated));
  window.dispatchEvent(new CustomEvent("etn_saved_routes_updated", { detail: updated }));
}

export function removeSavedRoute(id: string) {
  if (typeof window === "undefined") return;
  const key = getUserStorageKey("etn_saved_routes");
  const current = getSavedRoutes();
  const updated = current.filter((r) => r.id !== id);
  localStorage.setItem(key, JSON.stringify(updated));
  window.dispatchEvent(new CustomEvent("etn_saved_routes_updated", { detail: updated }));
}

export function getExplorerGamificationStats(): ExplorerStats {
  const savedPlaces = getSavedPlaces();
  const savedRoutes = getSavedRoutes();
  const user = getCurrentAuthUser();

  const placesVisited = savedPlaces.length;

  const districtsSet = new Set<string>(getSyncedDistrictVisits(user?.id));
  savedPlaces.forEach((p) => {
    if (p.district) districtsSet.add(p.district.trim().toLowerCase());
  });
  savedRoutes.forEach((r) => {
    if (r.district) districtsSet.add(r.district.trim().toLowerCase());
  });
  const districtsExplored = districtsSet.size;

  const hillStations = savedPlaces.filter(
    (p) =>
      p.category?.toLowerCase().includes("hill") ||
      p.category?.toLowerCase().includes("ghat") ||
      p.category?.toLowerCase().includes("mountain")
  ).length;

  const waterfalls = savedPlaces.filter(
    (p) =>
      p.category?.toLowerCase().includes("waterfall") ||
      p.category?.toLowerCase().includes("falls")
  ).length;

  const xpEarned = districtsExplored * 100 + placesVisited * 50 + savedRoutes.length * 75;
  const level = Math.floor(xpEarned / 100) + 1;

  let rankTitle = "Novice Explorer";
  if (level >= 10) rankTitle = "Master Explorer";
  else if (level >= 5) rankTitle = "Ghat Conqueror";
  else if (level >= 3) rankTitle = "District Scout";
  else if (level >= 2) rankTitle = "Trail Pathfinder";

  return {
    districtsExplored,
    hillStations,
    waterfalls,
    placesVisited,
    xpEarned,
    level,
    rankTitle,
  };
}
