import { SupabaseDatabaseRepository, SupabaseSavedTripRecord } from "./supabase-database";

export interface SavedTripPlan {
  id: string;
  userId?: string;
  title: string;
  summary?: string;
  origin: string;
  destination: string;
  days: number;
  stops: any[];
  totalDistanceKm: number;
  totalDurationMins: number;
  routePolylinePoints?: Array<[number, number]>;
  savedAt: string;
  // Lifecycle: a saved plan starts as a draft, gets a date (upcoming), then is marked completed.
  status?: TripStatus;
  startDate?: string;
  completedAt?: string;
  travelMode?: TravelMode;
  /** Distance actually travelled, entered when the trip is marked completed. */
  actualDistanceKm?: number;
}

export type TripStatus = "draft" | "upcoming" | "completed";
export type TravelMode = "Bike" | "Car" | "Bus" | "Train" | "Walk / Trek" | "Cycle";
export const TRAVEL_MODES: TravelMode[] = ["Bike", "Car", "Bus", "Train", "Walk / Trek", "Cycle"];
export const TRIPS_UPDATED_EVENT = "etn_user_trips_updated";

export function tripStatus(t: SavedTripPlan): TripStatus {
  return t.status ?? "draft";
}

const GUEST_DRAFT_KEY = "explore_tn_guest_ai_plan";
const USER_SAVED_TRIPS_KEY = "explore_tn_user_saved_trips";

/**
 * Keeps a plan in this browser until its owner signs in; then it moves to their account
 */
export function saveGuestTripDraft(plan: any) {
  if (typeof window === "undefined" || !plan) return;
  try {
    const draftData: SavedTripPlan = {
      id: plan.id || `trip-${Date.now()}`,
      title: plan.title || `${plan.origin?.name || 'Madurai'} to ${plan.destination?.name || 'Kanyakumari'} AI Road Trip`,
      summary: plan.summary || "",
      origin: plan.origin?.name || plan.origin || "Madurai",
      destination: plan.destination?.name || plan.destination || "Kanyakumari",
      days: plan.raw_intent?.days || plan.days || 2,
      stops: plan.ordered_stops || plan.stops || [],
      totalDistanceKm: plan.total_distance_km || 0,
      totalDurationMins: plan.total_driving_time_mins || 0,
      routePolylinePoints: plan.route_polyline_points || [],
      savedAt: new Date().toISOString(),
      ...(plan.startDate && { startDate: plan.startDate }),
    };

    const jsonStr = JSON.stringify(draftData);
    localStorage.setItem(GUEST_DRAFT_KEY, jsonStr);

  } catch (e) {
    console.error("Failed to save guest trip draft:", e);
  }
}

/**
 * Retrieves guest AI trip draft from localStorage
 */
export function getGuestTripDraft(): SavedTripPlan | null {
  if (typeof window === "undefined") return null;
  try {
    const data = localStorage.getItem(GUEST_DRAFT_KEY);
    if (data) return JSON.parse(data);

    return null;
  } catch (e) {
    return null;
  }
}

/**
 * Saves a trip directly into user's account saved trips in Supabase Primary Database Memory
 */
export function saveTripToUserAccount(plan: any, userId: string): SavedTripPlan {
  const existingTrips = getUserSavedTrips(userId);
  const tripId = plan.id || `trip-${Date.now()}`;

  const savedItem: SavedTripPlan = {
    id: tripId,
    userId,
    title: plan.title || `${plan.origin?.name || 'Madurai'} to ${plan.destination?.name || 'Kanyakumari'} AI Road Trip`,
    summary: plan.summary || "",
    origin: plan.origin?.name || plan.origin || "Madurai",
    destination: plan.destination?.name || plan.destination || "Kanyakumari",
    days: plan.raw_intent?.days || plan.days || 2,
    stops: plan.ordered_stops || plan.stops || [],
    totalDistanceKm: plan.total_distance_km || 0,
    totalDurationMins: plan.total_driving_time_mins || 0,
    routePolylinePoints: plan.route_polyline_points || [],
    savedAt: new Date().toISOString(),
    status: plan.status || (plan.startDate ? "upcoming" : "draft"),
    ...(plan.startDate && { startDate: plan.startDate }),
  };

  const updatedTrips = [savedItem, ...existingTrips.filter((t) => t.id !== tripId)];
  if (typeof window !== "undefined") {
    localStorage.setItem(`${USER_SAVED_TRIPS_KEY}_${userId}`, JSON.stringify(updatedTrips));
    // Clear guest draft once saved to user account
    localStorage.removeItem(GUEST_DRAFT_KEY);
    window.dispatchEvent(new CustomEvent(TRIPS_UPDATED_EVENT));
  }

  // Write directly to Supabase Primary Database Memory
  const dbRecord: SupabaseSavedTripRecord = {
    id: savedItem.id,
    user_id: userId,
    title: savedItem.title,
    ...(savedItem.summary !== undefined ? { summary: savedItem.summary } : {}),
    origin: savedItem.origin,
    destination: savedItem.destination,
    days: savedItem.days,
    stops: savedItem.stops,
    total_distance_km: savedItem.totalDistanceKm,
    total_duration_mins: savedItem.totalDurationMins,
    ...(savedItem.routePolylinePoints !== undefined ? { route_polyline_points: savedItem.routePolylinePoints } : {}),
    saved_at: savedItem.savedAt,
  };
  SupabaseDatabaseRepository.saveTripRecord(dbRecord);

  return savedItem;
}

/**
 * Automatically syncs guest trip draft to user account upon authentication
 */
export function syncGuestDraftToUserAccount(userId: string): SavedTripPlan | null {
  const draft = getGuestTripDraft();
  if (!draft) return null;

  return saveTripToUserAccount(draft, userId);
}

/**
 * Returns saved trips list for a given user ID from Supabase Primary Database Memory
 */
export function getUserSavedTrips(userId: string): SavedTripPlan[] {
  if (typeof window === "undefined" || !userId) return [];
  try {
    const data = localStorage.getItem(`${USER_SAVED_TRIPS_KEY}_${userId}`);
    return data ? JSON.parse(data) : [];
  } catch (e) {
    return [];
  }
}


function writeUserTrips(userId: string, trips: SavedTripPlan[]) {
  if (typeof window === "undefined") return;
  localStorage.setItem(`${USER_SAVED_TRIPS_KEY}_${userId}`, JSON.stringify(trips));
  window.dispatchEvent(new CustomEvent(TRIPS_UPDATED_EVENT));
}

/** Updates one saved trip (status, dates, mode, distance) and returns the new list. */
export function updateUserTrip(userId: string, tripId: string, patch: Partial<SavedTripPlan>): SavedTripPlan[] {
  const trips = getUserSavedTrips(userId).map((t) => (t.id === tripId ? { ...t, ...patch } : t));
  writeUserTrips(userId, trips);
  return trips;
}

export function deleteUserTrip(userId: string, tripId: string): SavedTripPlan[] {
  const trips = getUserSavedTrips(userId).filter((t) => t.id !== tripId);
  writeUserTrips(userId, trips);
  return trips;
}
