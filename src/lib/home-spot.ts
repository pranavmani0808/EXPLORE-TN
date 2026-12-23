// The visitor's home for "Head back home" on the map, kept on this device per signed-in user.
import { getCurrentAuthUser } from "@/lib/auth-rbac";
import type { DriveStop } from "@/lib/live-navigation";
import { findMapSpot } from "@/lib/map-spots";
import { getHomeTown } from "@/lib/user-location-manager";

/** `town` is the profile's home town when this was saved: once that changes, the profile wins. */
type Stored = { spot: DriveStop; town: string };

function key(): string {
  try {
    const user = getCurrentAuthUser();
    if (user?.id) return `etn_home_spot_${user.id}`;
  } catch {
    /* signed out */
  }
  return "etn_home_spot_guest";
}

export function savedHome(): DriveStop | null {
  if (typeof window === "undefined") return null;
  try {
    const stored = JSON.parse(localStorage.getItem(key()) ?? "null") as Stored | null;
    if (!stored || !Number.isFinite(stored.spot?.lat) || !Number.isFinite(stored.spot?.lng))
      return null;
    return stored.town === (getHomeTown() ?? "") ? stored.spot : null;
  } catch {
    return null;
  }
}

export function saveHome({ name, lat, lng }: DriveStop) {
  try {
    const stored: Stored = { spot: { name, lat, lng }, town: getHomeTown() ?? "" };
    localStorage.setItem(key(), JSON.stringify(stored));
  } catch {
    /* storage is full or blocked: ask again next time */
  }
}

/** The home picked on the map, or else the home town from the profile. */
export async function findHome(): Promise<DriveStop | null> {
  const saved = savedHome();
  if (saved) return saved;
  const town = getHomeTown();
  if (!town) return null;
  const spot =
    (await findMapSpot(town).catch(() => undefined)) ??
    (await findMapSpot(town.split(",")[0]!).catch(() => undefined));
  return spot ? { name: spot.name, lat: spot.lat, lng: spot.lng } : null;
}
