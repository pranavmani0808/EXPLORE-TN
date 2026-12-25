// Turn-by-turn driving navigation helpers for the /drive page.
// Routes come from the public OSRM server with steps=true; everything else (snapping the GPS fix
// to the route, distance to the next turn, re-routing) runs in the browser.

export type DriveStop = { name: string; lat: number; lng: number };
export type DriveMode = "driving" | "motorcycle" | "cycling" | "walking";

export type NavStep = {
  /** Index in NavRoute.coords where this step's maneuver happens. */
  startIdx: number;
  /** Metres from the start of the route to this step's maneuver. */
  startAlong: number;
  distance: number; // metres, OSRM
  duration: number; // seconds, OSRM
  type: string;
  modifier?: string | undefined;
  exit?: number | undefined;
  name: string;
  ref?: string | undefined;
  /** Which leg (0 = towards the first target) the step belongs to. */
  leg: number;
};

export type NavRoute = {
  coords: [number, number][]; // [lat, lng]
  cum: number[]; // metres from route start to each coord
  steps: NavStep[];
  /** Metres from route start at which each leg ends (arrival at a target). */
  legEnds: number[];
  totalDistance: number;
  totalDuration: number;
};

const R = 6371000;
const rad = (d: number) => (d * Math.PI) / 180;

export function haversine(a: [number, number], b: [number, number]): number {
  const dLat = rad(b[0] - a[0]);
  const dLng = rad(b[1] - a[1]);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(rad(a[0])) * Math.cos(rad(b[0])) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function bearing(a: [number, number], b: [number, number]): number {
  const y = Math.sin(rad(b[1] - a[1])) * Math.cos(rad(b[0]));
  const x =
    Math.cos(rad(a[0])) * Math.sin(rad(b[0])) -
    Math.sin(rad(a[0])) * Math.cos(rad(b[0])) * Math.cos(rad(b[1] - a[1]));
  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
}

const PROFILE: Record<DriveMode, string> = {
  driving: "driving",
  motorcycle: "driving",
  cycling: "bike",
  walking: "foot",
};

/** Fetch a road route from `from` through every target, one OSRM request per leg. */
export async function fetchNavRoute(
  from: [number, number],
  targets: DriveStop[],
  mode: DriveMode,
  signal?: AbortSignal,
): Promise<NavRoute> {
  const coords: [number, number][] = [];
  const steps: NavStep[] = [];
  const legEnds: number[] = [];
  let totalDuration = 0;
  const points: [number, number][] = [
    from,
    ...targets.map((t) => [t.lat, t.lng] as [number, number]),
  ];

  for (let leg = 0; leg < points.length - 1; leg++) {
    const a = points[leg];
    const b = points[leg + 1];
    if (!a || !b) continue;
    const url = `https://router.project-osrm.org/route/v1/${PROFILE[mode]}/${a[1]},${a[0]};${b[1]},${b[0]}?overview=false&steps=true&geometries=geojson`;
    const res = await fetch(url, signal ? { signal } : undefined);
    if (!res.ok)
      throw new Error("The routing service did not answer. Check your connection and try again.");
    const route = (await res.json()).routes?.[0];
    if (!route?.legs?.[0])
      throw new Error(`No road route found to ${targets[leg]?.name ?? "the next stop"}.`);
    totalDuration += route.duration;

    for (const s of route.legs[0].steps as OsrmStep[]) {
      const stepCoords: [number, number][] = (s.geometry?.coordinates ?? []).map(
        (pair: number[]) => [pair[1] ?? 0, pair[0] ?? 0] as [number, number],
      );
      // Steps share their joining point; keep one copy of it.
      const prevCoord = coords[coords.length - 1];
      const nextCoord = stepCoords[0];
      if (prevCoord && nextCoord && haversine(prevCoord, nextCoord) < 0.5) {
        stepCoords.shift();
      }
      steps.push({
        startIdx: coords.length ? coords.length - 1 : 0,
        startAlong: 0,
        distance: s.distance,
        duration: s.duration,
        type: s.maneuver?.type ?? "continue",
        modifier: s.maneuver?.modifier,
        exit: s.maneuver?.exit,
        name: s.name ?? "",
        ref: s.ref,
        leg,
      });
      coords.push(...stepCoords);
    }
    legEnds.push(coords.length - 1); // index for now; turned into metres below
  }

  const cum: number[] = new Array(coords.length).fill(0);
  for (let i = 1; i < coords.length; i++) {
    const prev = coords[i - 1];
    const curr = coords[i];
    cum[i] = (cum[i - 1] ?? 0) + (prev && curr ? haversine(prev, curr) : 0);
  }
  for (const s of steps) s.startAlong = cum[Math.min(s.startIdx, cum.length - 1)] ?? 0;
  const legEndAlong = legEnds.map((idx) => cum[Math.max(0, idx)] ?? 0);

  return {
    coords,
    cum,
    steps,
    legEnds: legEndAlong,
    totalDistance: cum[cum.length - 1] ?? 0,
    totalDuration,
  };
}

type OsrmStep = {
  distance: number;
  duration: number;
  name?: string;
  ref?: string;
  geometry?: { coordinates: number[][] };
  maneuver?: { type?: string; modifier?: string; exit?: number };
};

export type Snap = { idx: number; along: number; offRoute: number; point: [number, number] };

/** Closest point of the route to `p`. Searches near `hintIdx` first, then the whole route. */
export function snapToRoute(route: NavRoute, p: [number, number], hintIdx = 0): Snap {
  const n = route.coords.length;
  if (n < 2)
    return {
      idx: 0,
      along: 0,
      offRoute: route.coords[0] ? haversine(route.coords[0], p) : 0,
      point: p,
    };
  const search = (from: number, to: number): Snap => {
    let best: Snap = { idx: 0, along: 0, offRoute: Infinity, point: p };
    const cosLat = Math.cos(rad(p[0]));
    for (let i = Math.max(0, from); i < Math.min(n - 1, to); i++) {
      const a = route.coords[i];
      const b = route.coords[i + 1];
      if (!a || !b) continue;
      // Flat projection is accurate enough over one road segment.
      const ax = (a[1] - p[1]) * cosLat,
        ay = a[0] - p[0];
      const bx = (b[1] - p[1]) * cosLat,
        by = b[0] - p[0];
      const dx = bx - ax,
        dy = by - ay;
      const len2 = dx * dx + dy * dy;
      const t = len2 ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / len2)) : 0;
      const q: [number, number] = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
      const d = haversine(q, p);
      if (d < best.offRoute) {
        const cumI = route.cum[i] ?? 0;
        const cumNext = route.cum[i + 1] ?? cumI;
        best = {
          idx: i,
          along: cumI + (cumNext - cumI) * t,
          offRoute: d,
          point: q,
        };
      }
    }
    return best;
  };
  const near = search(hintIdx - 30, hintIdx + 400);
  if (near.offRoute < 40) return near;
  const all = search(0, n - 1);
  return all.offRoute < near.offRoute ? all : near;
}

/** Index of the step the driver is on: the last step whose maneuver is behind them. */
export function currentStepIndex(route: NavRoute, along: number): number {
  let i = 0;
  while (i + 1 < route.steps.length && (route.steps[i + 1]?.startAlong ?? Infinity) <= along + 1)
    i++;
  return i;
}

/** Seconds left from `along` to the metre mark `toAlong`, using OSRM's step speeds. */
export function secondsBetween(route: NavRoute, along: number, toAlong: number): number {
  let secs = 0;
  for (let i = 0; i < route.steps.length; i++) {
    const s = route.steps[i];
    if (!s) continue;
    const end =
      i + 1 < route.steps.length
        ? (route.steps[i + 1]?.startAlong ?? route.totalDistance)
        : route.totalDistance;
    const len = Math.max(1, end - s.startAlong);
    const from = Math.max(s.startAlong, along);
    const to = Math.min(end, toAlong);
    if (to > from) secs += s.duration * ((to - from) / len);
  }
  return secs;
}

const ORDINAL = ["", "1st", "2nd", "3rd", "4th", "5th", "6th", "7th", "8th"];

function roadOf(step: NavStep): string {
  if (step.name && step.ref && !step.name.includes(step.ref)) return `${step.name} (${step.ref})`;
  return step.name || step.ref || "";
}

/** Plain-English instruction for a step's maneuver, like Google Maps would say it. */
export function instructionFor(step: NavStep, targetName?: string): string {
  const road = roadOf(step);
  const onto = road ? ` onto ${road}` : "";
  const mod = step.modifier ?? "straight";
  const turnWord: Record<string, string> = {
    uturn: "Make a U-turn",
    "sharp right": "Turn sharp right",
    right: "Turn right",
    "slight right": "Keep right",
    straight: "Continue straight",
    "slight left": "Keep left",
    left: "Turn left",
    "sharp left": "Turn sharp left",
  };
  switch (step.type) {
    case "depart":
      return road ? `Head ${dirWord(mod)} on ${road}` : "Start driving";
    case "arrive":
      return targetName ? `Arrive at ${targetName}` : "You have arrived";
    case "roundabout":
    case "rotary":
      return step.exit
        ? `At the roundabout, take the ${ORDINAL[step.exit] ?? `${step.exit}th`} exit${onto}`
        : `Enter the roundabout${onto}`;
    case "exit roundabout":
    case "exit rotary":
      return `Exit the roundabout${onto}`;
    case "merge":
      return `Merge${onto}`;
    case "on ramp":
      return `Take the ramp${onto}`;
    case "off ramp":
      return `Take the exit${onto}`;
    case "fork":
      return `At the fork, ${mod.includes("left") ? "keep left" : mod.includes("right") ? "keep right" : "continue"}${onto}`;
    case "end of road":
      return `At the end of the road, ${(turnWord[mod] ?? "turn").toLowerCase()}${onto}`;
    case "new name":
    case "continue":
      return mod === "straight"
        ? `Continue${road ? ` on ${road}` : " straight"}`
        : `${turnWord[mod] ?? "Continue"}${onto}`;
    default:
      return `${turnWord[mod] ?? "Continue"}${onto}`;
  }
}

function dirWord(mod: string): string {
  // OSRM's depart modifier is relative; keep it simple.
  return mod.includes("left") ? "left" : mod.includes("right") ? "right" : "straight";
}

export function formatMetres(m: number): string {
  if (m < 50) return "Now";
  if (m < 1000) return `${Math.round(m / 10) * 10} m`;
  if (m < 10000) return `${(m / 1000).toFixed(1)} km`;
  return `${Math.round(m / 1000)} km`;
}

export function formatDuration(secs: number): string {
  const mins = Math.max(1, Math.round(secs / 60));
  if (mins < 60) return `${mins} min`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m ? `${h} hr ${m} min` : `${h} hr`;
}

// ── Links: the planners open /drive in a new window with the stops in the URL ──

export function encodeStops(stops: DriveStop[]): string {
  return stops
    .map((s) => `${s.name.replace(/[~|]/g, " ")}~${s.lat.toFixed(5)}~${s.lng.toFixed(5)}`)
    .join("|");
}

export function decodeStops(raw: string | undefined): DriveStop[] {
  if (!raw) return [];
  return raw
    .split("|")
    .map((part) => {
      const [name, lat, lng] = part.split("~");
      return { name: (name || "Stop").trim(), lat: Number(lat), lng: Number(lng) };
    })
    .filter(
      (s) =>
        Number.isFinite(s.lat) &&
        Number.isFinite(s.lng) &&
        Math.abs(s.lat) <= 90 &&
        Math.abs(s.lng) <= 180,
    )
    .slice(0, 25);
}

/** Open the live navigation page for these stops (first = start, last = end) in a new window. */
export function openLiveDrive(stops: DriveStop[], mode: string = "driving"): void {
  if (typeof window === "undefined" || stops.length < 2) return;
  const m: DriveMode =
    mode === "motorcycle" || mode === "cycling" || mode === "walking" ? mode : "driving";
  const url = `/drive?stops=${encodeURIComponent(encodeStops(stops))}&mode=${m}`;
  const win = window.open(url, "_blank");
  if (!win) window.location.assign(url); // pop-up blocked: open it here instead
}
