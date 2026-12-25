// Saved trips for live navigation: the start, stops, end and travel mode of a drive, kept on this
// device (per signed-in user) so a trip can be started again from /map, /saved or /drive.

import { getCurrentAuthUser } from "@/lib/auth-rbac";
import { encodeStops, type DriveMode, type DriveStop } from "@/lib/live-navigation";

export type SavedDrive = {
  id: string;
  title: string;
  stops: DriveStop[];
  mode: DriveMode;
  savedAt: string;
};

export const SAVED_DRIVES_EVENT = "etn_saved_drives_updated";

function key(): string {
  try {
    const user = getCurrentAuthUser();
    if (user?.id) return `etn_saved_drives_${user.id}`;
  } catch {
    /* signed out */
  }
  return "etn_saved_drives_guest";
}

/** Same stops in the same order (to about 10 m) and the same mode. */
function sameTrip(
  a: { stops: DriveStop[]; mode: DriveMode },
  b: { stops: DriveStop[]; mode: DriveMode },
) {
  return (
    a.mode === b.mode &&
    a.stops.length === b.stops.length &&
    a.stops.every((s, i) => {
      const other = b.stops[i];
      return !!other && Math.abs(s.lat - other.lat) < 1e-4 && Math.abs(s.lng - other.lng) < 1e-4;
    })
  );
}

export function tripTitle(stops: DriveStop[]): string {
  const first = stops[0];
  const last = stops[stops.length - 1];
  if (!first || !last || stops.length < 2) return "My trip";
  const via = stops.length > 2 ? ` via ${stops.length - 2} stop${stops.length > 3 ? "s" : ""}` : "";
  return `${first.name} to ${last.name}${via}`;
}

export function getSavedDrives(): SavedDrive[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(key());
    const list = raw ? (JSON.parse(raw) as SavedDrive[]) : [];
    return Array.isArray(list)
      ? list.filter((d) => Array.isArray(d.stops) && d.stops.length >= 2)
      : [];
  } catch {
    return [];
  }
}

function write(list: SavedDrive[]) {
  localStorage.setItem(key(), JSON.stringify(list.slice(0, 50)));
  window.dispatchEvent(new CustomEvent(SAVED_DRIVES_EVENT));
}

export function findSavedDrive(stops: DriveStop[], mode: DriveMode): SavedDrive | undefined {
  return getSavedDrives().find((d) => sameTrip(d, { stops, mode }));
}

/** Save a trip (or refresh an identical one). Returns the saved entry. */
export function saveDrive(stops: DriveStop[], mode: DriveMode, title?: string): SavedDrive {
  const list = getSavedDrives();
  const existing = list.find((d) => sameTrip(d, { stops, mode }));
  const entry: SavedDrive = {
    id: existing?.id ?? `drive-${Date.now().toString(36)}`,
    title: (title ?? existing?.title ?? tripTitle(stops)).slice(0, 120),
    stops: stops.map((s) => ({ name: s.name, lat: s.lat, lng: s.lng })),
    mode,
    savedAt: new Date().toISOString(),
  };
  write([entry, ...list.filter((d) => d.id !== entry.id)]);
  return entry;
}

export function removeSavedDrive(id: string) {
  write(getSavedDrives().filter((d) => d.id !== id));
}

export function driveHref(d: { stops: DriveStop[]; mode: DriveMode }): string {
  return `/drive?stops=${encodeURIComponent(encodeStops(d.stops))}&mode=${d.mode}`;
}
