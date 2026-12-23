import type { DriveMode } from "@/lib/live-navigation";

const LINK_MODES: Record<string, DriveMode> = {
  driving: "driving",
  motorcycle: "motorcycle",
  walking: "walking",
};

export type MapSearch = {
  origin?: string;
  destination?: string;
  stops?: string;
  mode?: DriveMode;
  place?: string;
  plan?: boolean;
  home?: boolean;
};

/** `place` only shows a place, `destination` starts a route to it, `plan` loads the places picked on /places,
 * `home` heads back home from the trip in `stops`. */
export function readMapSearch(search: Record<string, unknown>): MapSearch {
  const text = (value: unknown, max = 300) =>
    String(value ?? "")
      .trim()
      .slice(0, max) || undefined;
  const origin = text(search["origin"]);
  const destination = text(search["destination"]);
  const stops = text(search["stops"], 3000);
  const mode = LINK_MODES[text(search["mode"]) ?? ""];
  const place = text(search["place"]) ?? text(search["area"]);
  return {
    ...(origin && origin !== "current-location" && { origin }),
    ...(destination && { destination }),
    ...(stops && { stops }),
    ...(mode && { mode }),
    ...(place && { place }),
    ...(search["plan"] ? { plan: true } : {}),
    ...(search["home"] ? { home: true } : {}),
  };
}
