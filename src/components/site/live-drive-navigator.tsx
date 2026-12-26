import { useT } from "@/hooks/use-lang";
import type * as Leaflet from "leaflet";
import { SafeImage } from "@/components/ui/safe-image";
import type { Map as LeafletMap } from "leaflet";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowUp,
  ArrowUpLeft,
  ArrowUpRight,
  CornerUpLeft,
  CornerUpRight,
  Flag,
  Layers,
  LocateFixed,
  Loader2,
  MapPin,
  Navigation,
  PlayCircle,
  RotateCw,
  Undo2,
  Volume2,
  VolumeX,
  X,
  CheckCircle2,
  Bookmark,
  BookmarkCheck,
  Copy,
  Fuel,
  House,
  Radio,
  Share2,
  Toilet,
  Zap,
} from "lucide-react";
import {
  bearing,
  encodeStops,
  currentStepIndex,
  fetchNavRoute,
  formatDuration,
  formatMetres,
  haversine,
  instructionFor,
  secondsBetween,
  snapToRoute,
  type DriveMode,
  type DriveStop,
  type NavRoute,
  type NavStep,
  type Snap,
} from "@/lib/live-navigation";
import { useQuery } from "@tanstack/react-query";
import { getPlacesWithinRadius } from "@/lib/geo-radius";
import { buildPhotoIndex, photoFor, photoPlacesNear, samePlace } from "@/lib/place-photos";
import { placesCatalogue } from "@/lib/supabase-places-service";
import { getCurrentAuthUser } from "@/lib/auth-rbac";
import { savedHome } from "@/lib/home-spot";
import { isHome } from "@/lib/way-home";
import { mapTiles } from "@/lib/map-tiles";
import {
  fetchRouteAmenities,
  matchesKind,
  type AmenityKind,
  type RouteAmenity,
} from "@/lib/route-amenities";
import {
  findSavedDrive,
  removeSavedDrive,
  saveDrive,
  SAVED_DRIVES_EVENT,
} from "@/lib/saved-drives";
import {
  followUrl,
  getActiveShare,
  pushLiveShare,
  startLiveShare,
  stopLiveShare,
  type LiveShare,
} from "@/lib/live-share";

/** A place to see at the destination: from the site's own list or the Supabase catalogue. */
type Attraction = {
  id: string;
  /** Only places with their own page on the site have a slug. */
  slug?: string | undefined;
  name: string;
  latitude: number;
  longitude: number;
  primaryCategory: string;
  distanceKm: number;
  photo?: string | undefined;
  /** Plan index to insert this place at when added as a stop (default: just before the end). */
  insertAt?: number | undefined;
  /** Text under the name in the map popup, in place of the category. */
  detail?: string | undefined;
};

const AMENITY_KINDS: { id: AmenityKind; label: string; icon: typeof Fuel; color: string }[] = [
  { id: "fuel", label: "Fuel", icon: Fuel, color: "#ea580c" },
  { id: "restroom", label: "Restrooms", icon: Toilet, color: "#0284c7" },
  { id: "ev", label: "EV charging", icon: Zap, color: "#0284C7" },
];
/** Look this far ahead for fuel and restrooms, and fetch again after driving this much of it. */
const AMENITY_LOOKAHEAD = 80_000;
const AMENITY_REFETCH_AFTER = 50_000;

type Fix = {
  lat: number;
  lng: number;
  heading: number | null;
  speed: number | null;
  accuracy: number;
  at: number;
};
type GpsState = "waiting" | "ok" | "denied" | "unsupported" | "preview";

const OFF_ROUTE_METRES = 60;
const ARRIVE_METRES = 45;
const NEAR_START_METRES = 3000;

function ManeuverIcon({ step, className }: { step?: NavStep | undefined; className?: string }) {
  if (!step) return <ArrowUp className={className} />;
  if (step.type === "arrive") return <Flag className={className} />;
  if (step.type === "roundabout" || step.type === "rotary")
    return <RotateCw className={className} />;
  const m = step.modifier ?? "straight";
  if (m === "uturn") return <Undo2 className={className} />;
  if (m === "right" || m === "sharp right") return <CornerUpRight className={className} />;
  if (m === "left" || m === "sharp left") return <CornerUpLeft className={className} />;
  if (m === "slight right") return <ArrowUpRight className={className} />;
  if (m === "slight left") return <ArrowUpLeft className={className} />;
  return <ArrowUp className={className} />;
}

function clockIn(secs: number): string {
  return new Date(Date.now() + secs * 1000).toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit",
  });
}

function pointAt(route: NavRoute, along: number): { p: [number, number]; idx: number } {
  const { cum, coords } = route;
  let lo = 0;
  let hi = cum.length - 1;
  while (lo < hi - 1) {
    const mid = (lo + hi) >> 1;
    if ((cum[mid] ?? 0) <= along) lo = mid;
    else hi = mid;
  }
  const cumLo = cum[lo] ?? 0;
  const cumHi = cum[hi] ?? cumLo;
  const seg = Math.max(1e-6, cumHi - cumLo);
  const t = Math.max(0, Math.min(1, (along - cumLo) / seg));
  const a = coords[lo] ?? [0, 0];
  const b = coords[hi] ?? a;
  return { p: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], idx: lo };
}

type DriveLayers = {
  road?: Leaflet.TileLayer | undefined;
  sat?: Leaflet.TileLayer | undefined;
  stops?: Leaflet.LayerGroup | undefined;
  amenities?: Leaflet.LayerGroup | undefined;
  passed?: Leaflet.Polyline | undefined;
  casing?: Leaflet.Polyline | undefined;
  line?: Leaflet.Polyline | undefined;
  acc?: Leaflet.Circle | undefined;
  me?: Leaflet.Marker | undefined;
  focus?: Leaflet.Marker | undefined;
};

export function LiveDriveNavigator({
  plan: initialPlan,
  mode,
  simulate = false,
}: {
  plan: DriveStop[];
  mode: DriveMode;
  simulate?: boolean;
}) {
  const t = useT();
  // Stops can be added during the drive ("Add stop" on a suggested place), so the plan is state.
  const [plan, setPlan] = useState<DriveStop[]>(initialPlan);
  const planRef = useRef(plan);
  planRef.current = plan;
  const mapEl = useRef<HTMLDivElement>(null);
  const mapRef = useRef<LeafletMap | null>(null);
  const Lref = useRef<typeof Leaflet | null>(null);
  // Leaflet layers kept between renders (tile layers, route lines, markers).
  const layers = useRef<DriveLayers>({});
  const [mapReady, setMapReady] = useState(false);

  const [route, setRoute] = useState<NavRoute | null>(null);
  /** Plan index of the first target of `route` (leg 0 drives to plan[routeBase]). */
  const [routeBase, setRouteBase] = useState(1);
  const [routing, setRouting] = useState(false);
  const [routeError, setRouteError] = useState<string | null>(null);

  const [fix, setFix] = useState<Fix | null>(null);
  const [gps, setGps] = useState<GpsState>(simulate ? "preview" : "waiting");
  const [snap, setSnap] = useState<Snap | null>(null);
  const [following, setFollowing] = useState(true);
  const [voiceOn, setVoiceOn] = useState(true);
  const [arrived, setArrived] = useState(false);
  const [farFromStart, setFarFromStart] = useState<number | null>(null);
  const [satellite, setSatellite] = useState(false);

  const routeRef = useRef<NavRoute | null>(null);
  const baseRef = useRef(1);
  const snapIdxRef = useRef(0);
  const offCountRef = useRef(0);
  const lastRouteAtRef = useRef(0);
  const abortRef = useRef<AbortController | null>(null);
  const spokenRef = useRef<Set<string>>(new Set());
  const firstFixRef = useRef(true);
  const lastFixRef = useRef<Fix | null>(null);
  const passedLegRef = useRef(0);

  const [notice, setNotice] = useState<string | null>(null);
  const noticeTimer = useRef<number | undefined>(undefined);
  const flash = useCallback((text: string) => {
    setNotice(text);
    window.clearTimeout(noticeTimer.current);
    noticeTimer.current = window.setTimeout(() => setNotice(null), 5000);
  }, []);

  routeRef.current = route;
  baseRef.current = routeBase;

  const speak = useCallback(
    (text: string) => {
      if (!voiceOn || typeof window === "undefined" || !("speechSynthesis" in window)) return;
      try {
        window.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(text);
        u.lang = "en-IN";
        u.rate = 1;
        window.speechSynthesis.speak(u);
      } catch {
        /* speech not available */
      }
    },
    [voiceOn],
  );

  // ── Routing ───────────────────────────────────────────────
  const buildRoute = useCallback(
    async (from: [number, number], base: number, planArg?: DriveStop[]) => {
      const targets = (planArg ?? planRef.current).slice(base);
      if (!targets.length) return;
      abortRef.current?.abort();
      const ctrl = new AbortController();
      abortRef.current = ctrl;
      lastRouteAtRef.current = Date.now();
      setRouting(true);
      setRouteError(null);
      try {
        const r = await fetchNavRoute(from, targets, mode, ctrl.signal);
        if (ctrl.signal.aborted) return;
        snapIdxRef.current = 0;
        offCountRef.current = 0;
        passedLegRef.current = 0;
        spokenRef.current = new Set();
        setRouteBase(base);
        setRoute(r);
        // Place you on the new route now: the last snap belongs to the old route, and
        // a phone standing still may not send another fix for a while.
        const last = lastFixRef.current;
        const s = last ? snapToRoute(r, [last.lat, last.lng], 0) : null;
        if (s) snapIdxRef.current = s.idx;
        setSnap(s);
      } catch (e) {
        if ((e as Error)?.name === "AbortError") return;
        setRouteError((e as Error)?.message || "Could not get a route.");
      } finally {
        if (!ctrl.signal.aborted) setRouting(false);
      }
    },
    [mode],
  );

  // First route: from the planned start, so the trip shows while GPS warms up.
  useEffect(() => {
    const first = plan[0];
    if (first && plan.length >= 2) buildRoute([first.lat, first.lng], 1);
    return () => abortRef.current?.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── Each GPS fix ──────────────────────────────────────────
  const onFix = useCallback(
    (f: Fix) => {
      const prev = lastFixRef.current;
      if (f.heading == null && prev && haversine([prev.lat, prev.lng], [f.lat, f.lng]) > 3) {
        f = { ...f, heading: bearing([prev.lat, prev.lng], [f.lat, f.lng]) };
      } else if (f.heading == null && prev) {
        f = { ...f, heading: prev.heading };
      }
      lastFixRef.current = f;
      setFix(f);
      const here: [number, number] = [f.lat, f.lng];
      const startStop = plan[0];
      const lastStop = plan[plan.length - 1];

      if (firstFixRef.current) {
        firstFixRef.current = false;
        const dStart = startStop ? haversine(here, [startStop.lat, startStop.lng]) : 0;
        if (dStart > NEAR_START_METRES) setFarFromStart(dStart);
        const r = routeRef.current;
        const routeStart = r?.coords[0];
        if (!r || !routeStart || haversine(routeStart, here) > 150) {
          buildRoute(here, 1);
          return;
        }
      }

      const r = routeRef.current;
      if (!r || r.coords.length < 2) return;
      const s = snapToRoute(r, here, snapIdxRef.current);
      snapIdxRef.current = s.idx;
      setSnap(s);

      // Off the route for a few fixes in a row: get a new route from here.
      const limit = Math.max(OFF_ROUTE_METRES, Math.min(f.accuracy * 1.5, 150));
      if (s.offRoute > limit) {
        offCountRef.current += 1;
        if (offCountRef.current >= 3 && Date.now() - lastRouteAtRef.current > 8000) {
          flash("Re-routing…");
          speak("Re-routing");
          const leg = r.legEnds.findIndex((end) => s.along < end - ARRIVE_METRES);
          buildRoute(here, baseRef.current + Math.max(0, leg));
        }
      } else {
        offCountRef.current = 0;
      }

      // Arrived at a stop?
      const legIdx = r.legEnds.findIndex((end) => s.along < end - ARRIVE_METRES);
      const leg = legIdx === -1 ? r.legEnds.length - 1 : legIdx;
      const onLastLeg = baseRef.current + leg === plan.length - 1;
      if (
        legIdx === -1 ||
        (onLastLeg && lastStop && haversine(here, [lastStop.lat, lastStop.lng]) < ARRIVE_METRES)
      ) {
        setArrived(true);
        if (!spokenRef.current.has("arrived")) {
          spokenRef.current.add("arrived");
          speak(`You have arrived at ${lastStop?.name ?? "your destination"}`);
        }
        return;
      }
      if (leg > passedLegRef.current) {
        const reached = plan[baseRef.current + passedLegRef.current];
        passedLegRef.current = leg;
        if (reached) {
          flash(`Reached ${reached.name}. Next: ${plan[baseRef.current + leg]?.name}`);
          speak(
            `You have reached ${reached.name}. Continuing to ${plan[baseRef.current + leg]?.name}.`,
          );
        }
      }
    },
    [plan, buildRoute, speak, flash],
  );

  // ── Live GPS (or the preview drive) ──────────────────────
  const [previewOn, setPreviewOn] = useState(simulate);
  useEffect(() => {
    if (previewOn) return;
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setGps("unsupported");
      return;
    }
    const id = navigator.geolocation.watchPosition(
      (p) => {
        setGps("ok");
        onFix({
          lat: p.coords.latitude,
          lng: p.coords.longitude,
          heading:
            p.coords.heading != null && !Number.isNaN(p.coords.heading) && (p.coords.speed ?? 0) > 1
              ? p.coords.heading
              : null,
          speed: p.coords.speed,
          accuracy: p.coords.accuracy,
          at: p.timestamp,
        });
      },
      (err) => setGps(err.code === err.PERMISSION_DENIED ? "denied" : "waiting"),
      { enableHighAccuracy: true, maximumAge: 1000, timeout: 20000 },
    );
    return () => navigator.geolocation.clearWatch(id);
  }, [onFix, previewOn]);

  // Preview drive: moves a pretend car along the route so people can see how the trip goes.
  const simPathRef = useRef<NavRoute | null>(null);
  useEffect(() => {
    if (!previewOn || !route) return;
    if (!simPathRef.current) simPathRef.current = route;
    const path = simPathRef.current;
    const fast =
      typeof window !== "undefined" &&
      new URLSearchParams(window.location.search).get("sim") === "fast";
    const metresPerTick = fast ? 400 : 28; // ~100 km/h at one tick a second
    let along = 0;
    firstFixRef.current = false;
    const id = window.setInterval(() => {
      along = Math.min(path.totalDistance, along + metresPerTick);
      const { p, idx } = pointAt(path, along);
      const a = path.coords[idx];
      const b = path.coords[Math.min(path.coords.length - 1, idx + 1)];
      onFix({
        lat: p[0],
        lng: p[1],
        heading: a && b && haversine(a, b) > 0.5 ? bearing(a, b) : null,
        speed: 27.8,
        accuracy: 8,
        at: Date.now(),
      });
      if (along >= path.totalDistance) window.clearInterval(id);
    }, 1000);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [previewOn, route ? 1 : 0]);

  // Keep the screen on while driving.
  useEffect(() => {
    let lock: WakeLockSentinel | null = null;
    const ask = async () => {
      try {
        lock = (await navigator.wakeLock?.request("screen")) ?? null;
      } catch {
        /* not allowed */
      }
    };
    ask();
    const onVis = () => document.visibilityState === "visible" && ask();
    document.addEventListener("visibilitychange", onVis);
    return () => {
      document.removeEventListener("visibilitychange", onVis);
      lock?.release?.();
    };
  }, []);

  // ── Derived guidance ──────────────────────────────────────
  const along = snap?.along ?? 0;
  const guide = useMemo(() => {
    if (!route || !route.steps.length) return null;
    const i = currentStepIndex(route, along);
    const next = route.steps[i + 1] ?? route.steps[i];
    if (!next) return null;
    const after = route.steps[i + 2];
    const toNext = Math.max(0, (route.steps[i + 1]?.startAlong ?? route.totalDistance) - along);
    const legIdx = Math.max(
      0,
      route.legEnds.findIndex((end) => along < end - ARRIVE_METRES),
    );
    const target = plan[routeBase + legIdx];
    const targetName = next.type === "arrive" ? plan[routeBase + next.leg]?.name : undefined;
    const remaining = Math.max(0, route.totalDistance - along);
    const remainingSecs = secondsBetween(route, along, route.totalDistance);
    const legEnd = route.legEnds[legIdx] ?? route.totalDistance;
    const toTarget = Math.max(0, legEnd - along);
    const toTargetSecs = secondsBetween(route, along, legEnd);
    const thenStep = after && after.startAlong - (next.startAlong ?? 0) < 300 ? after : undefined;
    return {
      stepIdx: i,
      next,
      thenStep,
      toNext,
      text: instructionFor(next, targetName),
      thenText: thenStep ? instructionFor(thenStep, plan[routeBase + thenStep.leg]?.name) : "",
      target,
      legIdx,
      remaining,
      remainingSecs,
      toTarget,
      toTargetSecs,
    };
  }, [route, along, plan, routeBase]);

  // Voice prompts: once when a new turn comes up, once more close to it.
  useEffect(() => {
    if (!guide || !fix || arrived) return;
    const key = `${guide.stepIdx}`;
    if (!spokenRef.current.has(`far-${key}`) && guide.toNext > 250) {
      spokenRef.current.add(`far-${key}`);
      speak(
        `In ${formatMetres(guide.toNext).replace(" m", " metres").replace(" km", " kilometres")}, ${guide.text}`,
      );
    } else if (!spokenRef.current.has(`near-${key}`) && guide.toNext <= 150) {
      spokenRef.current.add(`near-${key}`);
      spokenRef.current.add(`far-${key}`);
      speak(guide.text);
    }
  }, [guide, fix, arrived, speak]);

  // ── Map ───────────────────────────────────────────────────
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const mod = await import("leaflet");
      const L = ((mod as { default?: typeof Leaflet }).default ?? mod) as typeof Leaflet;
      await import("leaflet/dist/leaflet.css");
      if (cancelled || !mapEl.current || mapRef.current) return;
      Lref.current = L;
      const map = L.map(mapEl.current, { zoomControl: false, attributionControl: true }).setView(
        [plan[0]?.lat ?? 11, plan[0]?.lng ?? 78.6],
        13,
      );
      mapRef.current = map;
      layers.current.road = L.tileLayer(...mapTiles());
      layers.current.sat = L.tileLayer(...mapTiles("satellite"));
      layers.current.road.addTo(map);
      map.on("dragstart", () => setFollowing(false));
      setMapReady(true);
    })();
    return () => {
      cancelled = true;
      mapRef.current?.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!mapReady || !map) return;
    const { road, sat } = layers.current;
    if (!road || !sat) return;
    if (satellite) {
      map.removeLayer(road);
      sat.addTo(map);
    } else {
      map.removeLayer(sat);
      road.addTo(map);
    }
  }, [satellite, mapReady]);

  // Stops
  useEffect(() => {
    const L = Lref.current;
    const map = mapRef.current;
    if (!mapReady || !L || !map) return;
    layers.current.stops?.remove();
    const group = L.layerGroup();
    plan.forEach((s, i) => {
      const isStart = i === 0;
      const isEnd = i === plan.length - 1;
      const done = i < routeBase + (guide?.legIdx ?? 0) && i !== 0;
      const bg = isEnd ? "#dc2626" : isStart ? "#0284C7" : done ? "#94a3b8" : "#f59e0b";
      const label = isEnd ? "🏁" : isStart ? "S" : String(i);
      L.marker([s.lat, s.lng], {
        icon: L.divIcon({
          className: "",
          html: `<div style="transform:translate(-50%,-100%);display:flex;flex-direction:column;align-items:center">
            <div style="background:${bg};color:#fff;font:800 12px system-ui;min-width:26px;height:26px;border-radius:13px;display:flex;align-items:center;justify-content:center;border:2px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.35)">${label}</div>
            <div style="width:2px;height:8px;background:${bg}"></div></div>`,
          iconSize: [0, 0],
        }),
        title: s.name,
      })
        .bindTooltip(s.name, { direction: "top", offset: [0, -34] })
        .addTo(group);
    });
    group.addTo(map);
    layers.current.stops = group;
  }, [mapReady, plan, routeBase, guide?.legIdx]);

  // Route line, split into the part already driven (grey) and the part ahead (blue).
  useEffect(() => {
    const L = Lref.current;
    const map = mapRef.current;
    if (!mapReady || !L || !map || !route) return;
    const idx = snap ? snap.idx : 0;
    const p = snap ? snap.point : route.coords[0];
    if (!p) return;
    const done = [...route.coords.slice(0, idx + 1), p];
    const ahead = [p, ...route.coords.slice(idx + 1)];
    if (!layers.current.casing) {
      layers.current.passed = L.polyline(done, { color: "#9ca3af", weight: 7, opacity: 0.9 }).addTo(
        map,
      );
      layers.current.casing = L.polyline(ahead, {
        color: "#1e40af",
        weight: 11,
        opacity: 0.9,
      }).addTo(map);
      layers.current.line = L.polyline(ahead, { color: "#3b82f6", weight: 7, opacity: 1 }).addTo(
        map,
      );
    } else {
      layers.current.passed?.setLatLngs(done);
      layers.current.casing.setLatLngs(ahead);
      layers.current.line?.setLatLngs(ahead);
    }
  }, [mapReady, route, snap]);

  // Fit the whole trip when a new route arrives and we are not following a live position yet.
  const fittedRef = useRef(false);
  useEffect(() => {
    const map = mapRef.current;
    if (!mapReady || !map || !route || fittedRef.current) return;
    fittedRef.current = true;
    if (!fix) map.fitBounds(route.coords, { padding: [60, 60] });
  }, [mapReady, route, fix]);

  // The car marker
  useEffect(() => {
    const L = Lref.current;
    const map = mapRef.current;
    if (!mapReady || !L || !map || !fix) return;
    // Show the car on the road when it is close to the route, like Google Maps does.
    const onRoad =
      snap && snap.offRoute < 25 ? snap.point : ([fix.lat, fix.lng] as [number, number]);
    const heading = fix.heading ?? 0;
    const html = `<div style="transform:translate(-50%,-50%) rotate(${heading}deg);width:44px;height:44px;display:flex;align-items:center;justify-content:center">
      <svg width="44" height="44" viewBox="0 0 44 44"><circle cx="22" cy="22" r="20" fill="rgba(59,130,246,.18)"/>
      <path d="M22 6 L33 34 L22 28 L11 34 Z" fill="#2563eb" stroke="#fff" stroke-width="2.5" stroke-linejoin="round"/></svg></div>`;
    if (!layers.current.me) {
      layers.current.acc = L.circle(onRoad, {
        radius: fix.accuracy,
        color: "#3b82f6",
        weight: 1,
        fillOpacity: 0.08,
      }).addTo(map);
      layers.current.me = L.marker(onRoad, {
        icon: L.divIcon({ className: "", html, iconSize: [0, 0] }),
        zIndexOffset: 1000,
      }).addTo(map);
    } else {
      layers.current.me.setLatLng(onRoad);
      layers.current.me.setIcon(L.divIcon({ className: "", html, iconSize: [0, 0] }));
      layers.current.acc?.setLatLng(onRoad).setRadius(fix.accuracy);
    }
    if (following) {
      const speedKmh = (fix.speed ?? 0) * 3.6;
      const zoom = speedKmh > 70 ? 15 : speedKmh > 35 ? 16 : 17;
      map.setView(onRoad, zoom, { animate: true });
    }
  }, [mapReady, fix, snap, following]);

  const recenter = () => {
    flyTokenRef.current++;
    setFocusedPlaceId(null);
    layers.current.focus?.remove();
    layers.current.focus = undefined;
    setFollowing(true);
    if (fix && mapRef.current) mapRef.current.setView([fix.lat, fix.lng], 17, { animate: true });
  };
  const overview = () => {
    setFollowing(false);
    if (route && mapRef.current) mapRef.current.fitBounds(route.coords, { padding: [80, 80] });
  };
  const isInPlan = (lat: number, lng: number) =>
    planRef.current.some((s) => Math.abs(s.lat - lat) < 1e-4 && Math.abs(s.lng - lng) < 1e-4);

  // "Add stop" on a suggested place: visit it just before the destination, re-routing from here.
  const addStop = (p: Attraction) => {
    const cur = planRef.current;
    if (isInPlan(p.latitude, p.longitude)) return;
    const stop: DriveStop = { name: p.name, lat: p.latitude, lng: p.longitude };
    const at =
      p.insertAt != null ? Math.max(1, Math.min(cur.length - 1, p.insertAt)) : cur.length - 1;
    const next = [...cur.slice(0, at), stop, ...cur.slice(at)];
    setPlan(next);
    planRef.current = next;
    // Keep the new stop list in the address so a reload keeps it.
    try {
      const url = new URL(window.location.href);
      url.searchParams.set("stops", encodeStops(next));
      window.history.replaceState(window.history.state, "", url);
    } catch {
      /* ignore */
    }
    const r = routeRef.current;
    let base = baseRef.current;
    if (r && snap) {
      const legIdx = r.legEnds.findIndex((end) => snap.along < end - ARRIVE_METRES);
      base = baseRef.current + (legIdx === -1 ? r.legEnds.length - 1 : legIdx);
    }
    const curStart = cur[0];
    const from: [number, number] = fix
      ? [fix.lat, fix.lng]
      : [curStart?.lat ?? stop.lat, curStart?.lng ?? stop.lng];
    buildRoute(from, fix ? base : 1, next);
    flash(`Added ${stop.name} as a stop`);
    speak(`Added ${stop.name} as a stop. Re-routing.`);
    mapRef.current?.closePopup();
    recenter();
  };

  const popupFor = (p: Attraction, name: string) => {
    const box = document.createElement("div");
    box.style.cssText = "font:600 13px system-ui;min-width:170px;max-width:220px";
    if (p.photo) {
      const img = document.createElement("img");
      img.src = p.photo;
      img.alt = "";
      img.style.cssText =
        "display:block;width:100%;height:96px;object-fit:cover;border-radius:10px;margin-bottom:8px;background:#f1f5f9";
      img.onerror = () => img.remove();
      box.append(img);
    }
    const title = document.createElement("div");
    // Built with textContent: place names and details come from data we don't
    // control, so they must never be parsed as HTML.
    title.textContent = name;
    const sub = document.createElement("div");
    sub.style.cssText = `font:400 11px system-ui;color:#64748b;${p.detail ? "" : "text-transform:capitalize;"}margin:2px 0 8px`;
    sub.textContent = p.detail ? p.detail : p.primaryCategory.replace(/-/g, " ");
    title.append(sub);
    box.append(title);
    const row = document.createElement("div");
    row.style.cssText = "display:flex;align-items:center;gap:10px";
    const add = document.createElement("button");
    add.type = "button";
    add.dataset["testid"] = "popup-add-stop";
    const added = isInPlan(p.latitude, p.longitude);
    add.textContent = added ? "✓ In your trip" : "+ Add stop";
    add.disabled = added;
    add.style.cssText = `font:800 12px system-ui;color:#fff;background:${added ? "#64748b" : "#0284C7"};border:0;border-radius:999px;padding:6px 12px;cursor:${added ? "default" : "pointer"}`;
    add.onclick = () => addStop(p);
    const link = document.createElement("a");
    // Places from the Supabase catalogue have no page yet: open them in Google Maps instead.
    link.href = p.slug
      ? `/place/${encodeURIComponent(p.slug)}`
      : `https://www.google.com/maps/search/?api=1&query=${p.latitude},${p.longitude}`;
    link.target = "_blank";
    link.rel = "noreferrer";
    link.textContent = p.slug ? "Open page ↗" : "Google Maps ↗";
    link.style.cssText = "font:700 12px system-ui;color:#0369a1";
    row.append(add, link);
    box.append(row);
    return box;
  };

  // Tapping a "things to see" card: zoom out to show you and the place, then fly in and pin it.
  const [focusedPlaceId, setFocusedPlaceId] = useState<string | null>(null);
  const flyTokenRef = useRef(0);
  const locatePlace = (p: Attraction) => {
    const L = Lref.current;
    const map = mapRef.current;
    if (!L || !map) return;
    setFollowing(false);
    setFocusedPlaceId(p.id);
    const token = ++flyTokenRef.current;
    const place: [number, number] = [p.latitude, p.longitude];
    const from: [number, number] = fix
      ? [fix.lat, fix.lng]
      : [finalStop?.lat ?? p.latitude, finalStop?.lng ?? p.longitude];
    // Keep the place clear of the turn banner at the top and the cards and trip panel at the bottom.
    const pad = {
      paddingTopLeft: [40, 190] as [number, number],
      paddingBottomRight: [40, 430] as [number, number],
    };

    layers.current.focus?.remove();
    const name = p.name.replace(
      /[<>&"]/g,
      (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;" })[c] ?? c,
    );
    const marker = L.marker(place, {
      zIndexOffset: 2000,
      icon: L.divIcon({
        className: "",
        iconSize: [0, 0],
        html: `<div style="position:relative;transform:translate(-50%,-100%)">
          <span class="animate-ping" style="position:absolute;left:50%;bottom:-6px;width:28px;height:28px;margin-left:-14px;border-radius:50%;background:rgba(124,58,237,.35)"></span>
          <svg width="34" height="44" viewBox="0 0 34 44" style="position:relative;filter:drop-shadow(0 3px 4px rgba(0,0,0,.35))"><path d="M17 1C8.2 1 1 8 1 16.7 1 28.5 17 43 17 43s16-14.5 16-26.3C33 8 25.8 1 17 1z" fill="#7c3aed" stroke="#fff" stroke-width="2"/><circle cx="17" cy="16.5" r="6" fill="#fff"/></svg>
        </div>`,
      }),
    })
      .bindPopup(popupFor(p, name), {
        offset: [0, -40],
        closeButton: true,
        // Keep the photo clear of the turn banner.
        autoPanPaddingTopLeft: [20, 200],
        autoPanPaddingBottomRight: [20, 120],
      })
      .addTo(map);
    layers.current.focus = marker;

    // Step 1: zoom out so both you and the place are on screen.
    map.flyToBounds(L.latLngBounds([from, place]), { ...pad, maxZoom: 13, duration: 1 });
    map.once("moveend", () => {
      if (token !== flyTokenRef.current) return;
      // Step 2: fly in to the place.
      map.flyToBounds(L.latLngBounds([place, place]), { ...pad, maxZoom: 16, duration: 1.6 });
      map.once("moveend", () => token === flyTokenRef.current && marker.openPopup());
    });
  };

  const exitTrip = () => {
    window.speechSynthesis?.cancel();
    if (shareRef.current) stopLiveShare(shareRef.current).catch(() => {});
    window.close();
    // A tab that the script did not open cannot close itself; go back to the planner instead.
    setTimeout(() => window.location.assign("/map"), 150);
  };
  // Trip done: plan the way home on the map, unless this drive ended there.
  const finalStop = plan[plan.length - 1] ?? plan[0]!;
  const home = arrived ? savedHome() : null;
  const headHomeHref =
    home && isHome(finalStop, home)
      ? null
      : `/map?home=true&stops=${encodeURIComponent(encodeStops(plan))}${mode === "cycling" ? "" : `&mode=${mode}`}`;
  const goToStartFirst = () => {
    setFarFromStart(null);
    if (fix) buildRoute([fix.lat, fix.lng], 0);
  };

  const speedKmh = fix?.speed != null && fix.speed >= 0 ? Math.round(fix.speed * 3.6) : null;

  // Things to see at the destination: shown once it is 10 to 50 km away, and again on arrival.
  // Real place photos from the Supabase catalogue, in place of "Photo coming soon".
  const catalogue = useQuery({ ...placesCatalogue, retry: 1 });
  const photoIndex = useMemo(() => buildPhotoIndex(catalogue.data), [catalogue.data]);
  const endAttractions = useMemo(() => {
    const own: Attraction[] = getPlacesWithinRadius(finalStop.lat, finalStop.lng, 15)
      .filter((p) => !["DISTRICT", "CITY", "TOWN"].includes(p.entityType ?? ""))
      .map((p) => ({
        id: p.id,
        slug: p.slug,
        name: p.canonicalName || p.name,
        latitude: p.latitude,
        longitude: p.longitude,
        primaryCategory: p.primaryCategory,
        distanceKm: p.distanceKm,
        photo: photoFor(photoIndex, {
          name: p.canonicalName || p.name,
          lat: p.latitude,
          lng: p.longitude,
          image: p.image,
          altNames: [p.name, ...(p.aliases ?? [])],
        }),
      }));
    // Places from the Supabase catalogue that have their own photo, when they are not already listed.
    const extra = photoPlacesNear(catalogue.data, finalStop.lat, finalStop.lng, 15).filter(
      (c) => !own.some((o) => samePlace(o, c)),
    );
    // Places with a photo first, nearest first within each group.
    return [...own, ...extra]
      .sort((a, b) => Number(!a.photo) - Number(!b.photo) || a.distanceKm - b.distanceKm)
      .slice(0, 10);
  }, [finalStop.lat, finalStop.lng, photoIndex, catalogue.data]);
  const kmToEnd = guide ? guide.remaining / 1000 : null;
  const inWindow = kmToEnd != null && kmToEnd >= 10 && kmToEnd <= 50;
  const [attractionsClosed, setAttractionsClosed] = useState(false);
  const showAttractions = endAttractions.length > 0 && !attractionsClosed && (inWindow || arrived);
  const announcedAttractionsRef = useRef(false);
  useEffect(() => {
    if (inWindow && endAttractions.length && !announcedAttractionsRef.current) {
      announcedAttractionsRef.current = true;
      speak(
        `${finalStop.name} is ${Math.round(kmToEnd ?? 0)} kilometres away. Here are some places to see there.`,
      );
    }
  }, [inWindow, endAttractions.length, finalStop.name, kmToEnd, speak]);
  useEffect(() => {
    if (arrived) setAttractionsClosed(false);
  }, [arrived]);

  // ── Fuel, restrooms and EV chargers along the road ahead ─────────────
  const [amenityKind, setAmenityKind] = useState<AmenityKind | null>(null);
  const [amenities, setAmenities] = useState<RouteAmenity[]>([]);
  const [amenityLoading, setAmenityLoading] = useState(false);
  const [amenityError, setAmenityError] = useState<string | null>(null);
  /** The route and the stretch of it [from, to] that `amenities` covers. */
  const amenityWindowRef = useRef<{ route: NavRoute; from: number; to: number } | null>(null);
  const amenityAbortRef = useRef<AbortController | null>(null);
  const loadAmenities = useCallback(async (r: NavRoute, from: number) => {
    amenityAbortRef.current?.abort();
    const ctrl = new AbortController();
    amenityAbortRef.current = ctrl;
    const to = from + AMENITY_LOOKAHEAD;
    amenityWindowRef.current = { route: r, from, to };
    setAmenityLoading(true);
    setAmenityError(null);
    try {
      const list = await fetchRouteAmenities(r, from, to, ctrl.signal);
      if (ctrl.signal.aborted) return;
      setAmenities(list);
    } catch (e) {
      if ((e as Error)?.name === "AbortError") return;
      amenityWindowRef.current = null;
      setAmenityError("Couldn't load fuel and restroom stops. Check your connection.");
    } finally {
      if (!ctrl.signal.aborted) setAmenityLoading(false);
    }
  }, []);
  useEffect(() => {
    if (!amenityKind || !route || arrived) return;
    const w = amenityWindowRef.current;
    const stale =
      !w ||
      w.route !== route ||
      (along > w.from + AMENITY_REFETCH_AFTER && w.to < route.totalDistance);
    if (stale && !amenityLoading) loadAmenities(route, along);
  }, [amenityKind, route, along, arrived, amenityLoading, loadAmenities]);
  useEffect(() => () => amenityAbortRef.current?.abort(), []);

  const amenitiesAhead = useMemo(() => {
    if (!amenityKind || !route || amenityWindowRef.current?.route !== route) return [];
    return amenities
      .filter((a) => matchesKind(a, amenityKind) && a.along >= along - 30)
      .slice(0, 12);
  }, [amenities, amenityKind, along, route]);

  const amenityToAttraction = (a: RouteAmenity): Attraction => {
    const ahead = Math.max(0, a.along - along);
    const r = routeRef.current;
    const legIdx = r ? r.legEnds.findIndex((end) => a.along < end) : -1;
    const extras = [
      a.kind === "fuel" && a.hasToilets ? "restroom" : "",
      a.open24 ? "open 24 hours" : "",
    ].filter(Boolean);
    return {
      id: `amenity-${a.id}`,
      name: a.name,
      latitude: a.lat,
      longitude: a.lng,
      primaryCategory: a.kind === "fuel" ? "fuel" : a.kind === "ev" ? "ev charging" : "restroom",
      distanceKm: Math.round(ahead / 100) / 10,
      insertAt: legIdx === -1 ? undefined : routeBase + legIdx,
      detail: `In ${formatMetres(ahead).replace("Now", "0 m")} · ${Math.round(a.offRoad) < 150 ? "on the road" : `${formatMetres(a.offRoad)} off the road`}${extras.length ? ` · ${extras.join(", ")}` : ""}`,
    };
  };

  // Small markers for the stops in the list while it is open.
  useEffect(() => {
    const L = Lref.current;
    const map = mapRef.current;
    layers.current.amenities?.remove();
    layers.current.amenities = undefined;
    if (!mapReady || !L || !map || !amenityKind || !amenitiesAhead.length) return;
    const meta = AMENITY_KINDS.find((k) => k.id === amenityKind)!;
    const glyph = amenityKind === "fuel" ? "⛽" : amenityKind === "ev" ? "⚡" : "🚻";
    const group = L.layerGroup();
    amenitiesAhead.forEach((a) => {
      L.marker([a.lat, a.lng], {
        icon: L.divIcon({
          className: "",
          iconSize: [0, 0],
          html: `<div style="transform:translate(-50%,-50%);width:28px;height:28px;border-radius:14px;background:#fff;border:2px solid ${meta.color};display:flex;align-items:center;justify-content:center;font-size:14px;box-shadow:0 2px 6px rgba(0,0,0,.3)">${glyph}</div>`,
        }),
        title: a.name,
      })
        .on("click", () => locatePlace(amenityToAttraction(a)))
        .addTo(group);
    });
    group.addTo(map);
    layers.current.amenities = group;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mapReady, amenityKind, amenitiesAhead]);

  // ── Saved trips ───────────────────────────────────────────
  const [savedId, setSavedId] = useState<string | null>(null);
  useEffect(() => {
    const check = () => setSavedId(findSavedDrive(plan, mode)?.id ?? null);
    check();
    window.addEventListener(SAVED_DRIVES_EVENT, check);
    return () => window.removeEventListener(SAVED_DRIVES_EVENT, check);
  }, [plan, mode]);
  const toggleSaved = () => {
    if (savedId) {
      removeSavedDrive(savedId);
      flash("Removed from your saved trips");
    } else {
      saveDrive(plan, mode);
      flash("Trip saved. Find it under Map or Saved.");
    }
  };

  // ── Share live location with family ───────────────────────
  const [share, setShare] = useState<LiveShare | null>(() => getActiveShare());
  const shareRef = useRef(share);
  shareRef.current = share;
  const [sharing, setSharing] = useState(false);
  const [sharePanel, setSharePanel] = useState(false);
  const lastPushRef = useRef(0);
  const shareLink = share ? followUrl(share.id) : "";
  const shareText = `Follow my trip to ${finalStop.name} live on ExploreTN`;

  const offerLink = async (link: string) => {
    try {
      if (navigator.share) {
        await navigator.share({ title: "My live location", text: shareText, url: link });
        return;
      }
    } catch {
      /* closed the share sheet: fall back to copying */
    }
    try {
      await navigator.clipboard.writeText(link);
      flash("Link copied. Send it to your family.");
    } catch {
      flash("Copy the link below and send it to your family.");
    }
  };
  const beginShare = async () => {
    if (share) {
      setSharePanel(true);
      return;
    }
    setSharing(true);
    try {
      const s = await startLiveShare({
        name: getCurrentAuthUser()?.name?.trim().split(/\s+/)[0] ?? "",
        destination: finalStop.name,
        destLat: finalStop.lat,
        destLng: finalStop.lng,
        mode,
      });
      setShare(s);
      setSharePanel(true);
      lastPushRef.current = 0;
      await offerLink(followUrl(s.id));
    } catch (e) {
      flash((e as Error).message);
    } finally {
      setSharing(false);
    }
  };
  const endShare = () => {
    if (share) stopLiveShare(share).catch(() => {});
    setShare(null);
    setSharePanel(false);
    flash("Stopped sharing your location");
  };
  // Send the position every 10 seconds while sharing (right away on the first fix and on arrival).
  useEffect(() => {
    if (!share || !fix) return;
    const now = Date.now();
    if (now - lastPushRef.current < 10_000 && !arrived) return;
    if (arrived && lastPushRef.current < 0) return;
    lastPushRef.current = arrived ? -1 : now;
    const remaining = arrived ? 0 : guide ? guide.remaining : null;
    const eta = arrived ? new Date() : guide ? new Date(now + guide.remainingSecs * 1000) : null;
    pushLiveShare(share, {
      lat: fix.lat,
      lng: fix.lng,
      heading: fix.heading,
      speed: fix.speed,
      accuracy: fix.accuracy,
      remainingM: remaining,
      etaAt: eta,
    })
      .then((result) => {
        if (arrived && shareRef.current?.id === share.id) {
          // Family now see "has arrived"; the link stops updating.
          stopLiveShare(share).catch(() => {});
          setShare(null);
          flash("You've arrived, so location sharing has stopped");
        } else if (result === "ended" && shareRef.current?.id === share.id) {
          // Expired or stopped elsewhere.
          setShare(null);
          flash("Live location sharing has ended");
        }
      })
      .catch(() => {});
  }, [share, fix, guide, arrived, flash]);

  return (
    <div
      className="fixed inset-0 bg-sky-50 text-slate-900 overflow-hidden select-none"
      data-testid="live-drive"
    >
      <div ref={mapEl} className="absolute inset-0 z-0" aria-label={t("Navigation map")} />

      {/* ── Turn banner ─────────────────────────────── */}
      <div className="absolute top-0 inset-x-0 z-[500] p-3 pointer-events-none">
        <div className="max-w-xl mx-auto pointer-events-auto">
          {arrived ? (
            <div className="rounded-2xl bg-primary text-primary-foreground shadow-2xl p-4 flex items-center gap-3">
              <CheckCircle2 className="w-10 h-10 shrink-0" />
              <div>
                <p className="text-xl font-extrabold leading-tight">{t("You have arrived")}</p>
                <p className="text-sm opacity-90">{t(finalStop.name)}</p>
                {headHomeHref && (
                  <a
                    href={headHomeHref}
                    data-testid="drive-head-home"
                    className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-full bg-white px-4 text-sm font-bold text-sky-800 hover:bg-sky-50"
                  >
                    <House className="w-4 h-4" aria-hidden /> {t("Head back home")}
                  </a>
                )}
              </div>
            </div>
          ) : guide ? (
            <div
              className="rounded-2xl bg-[#0670B8] text-white shadow-2xl overflow-hidden"
              role="status"
              aria-live="polite"
            >
              <div className="p-4 flex items-center gap-4">
                <ManeuverIcon step={guide.next} className="w-12 h-12 shrink-0" />
                <div className="min-w-0">
                  <p
                    className="text-3xl font-extrabold leading-none tabular-nums"
                    data-testid="turn-distance"
                  >
                    {formatMetres(guide.toNext)}
                  </p>
                  <p
                    className="text-lg font-semibold leading-snug mt-1 line-clamp-2"
                    data-testid="turn-text"
                  >
                    {t(guide.text)}
                  </p>
                </div>
              </div>
              {guide.thenStep && (
                <div className="bg-[#075985] px-4 py-1.5 text-sm font-semibold flex items-center gap-2">
                  {t("Then")} <ManeuverIcon step={guide.thenStep} className="w-4 h-4" />
                  <span className="truncate opacity-90">{guide.thenText}</span>
                </div>
              )}
            </div>
          ) : (
            <div className="rounded-2xl bg-white shadow-xl p-4 flex items-center gap-3">
              {routeError ? (
                <p className="text-sm font-semibold text-rose-700">{routeError}</p>
              ) : (
                <>
                  <Loader2 className="w-5 h-5 animate-spin text-sky-600" />
                  <p className="text-sm font-semibold">{t("Finding the best road route…")}</p>
                </>
              )}
            </div>
          )}

          {/* GPS state */}
          {gps !== "ok" && !arrived && (
            <div className="mt-2 rounded-xl bg-white/95 shadow-lg px-3 py-2 text-xs font-semibold flex items-center gap-2 flex-wrap">
              {gps === "preview" ? (
                <>
                  <PlayCircle className="w-4 h-4 text-violet-600" />{" "}
                  {t("Preview drive. This is a simulation, not your real location.")}
                </>
              ) : gps === "denied" || gps === "unsupported" ? (
                <>
                  <MapPin className="w-4 h-4 text-rose-600" />
                  {gps === "denied"
                    ? t("Location is blocked. Allow location for this site to track your drive.")
                    : t("This browser can't share your location.")}
                  <button
                    type="button"
                    onClick={() => {
                      setGps("preview");
                      setPreviewOn(true);
                    }}
                    className="ml-auto px-2 py-1 rounded-lg bg-violet-600 text-white"
                  >
                    {t("Preview drive")}
                  </button>
                </>
              ) : (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-sky-600" />{" "}
                  {t("Waiting for GPS… keep this page open.")}
                  <button
                    type="button"
                    onClick={() => {
                      setGps("preview");
                      setPreviewOn(true);
                    }}
                    className="ml-auto px-2 py-1 rounded-lg bg-slate-100 text-slate-700"
                  >
                    {t("Preview drive")}
                  </button>
                </>
              )}
            </div>
          )}

          {farFromStart != null && !arrived && (
            <div className="mt-2 rounded-xl bg-amber-50 border border-amber-200 shadow-lg px-3 py-2 text-xs font-semibold flex items-center gap-2 flex-wrap">
              <span>
                {t("You're")} {formatMetres(farFromStart)} {t("from the start (")}
                {t(plan[0]?.name ?? "")}
                {t("). Driving from your location to")} {t(plan[1]?.name ?? "")}.
              </span>
              <span className="ml-auto flex gap-1.5">
                <button
                  type="button"
                  onClick={goToStartFirst}
                  className="px-2 py-1 rounded-lg bg-amber-500 text-white"
                >
                  {t("Go to start first")}
                </button>
                <button
                  type="button"
                  onClick={() => setFarFromStart(null)}
                  className="px-2 py-1 rounded-lg bg-white border"
                >
                  {t("OK")}
                </button>
              </span>
            </div>
          )}
        </div>
      </div>

      {/* ── Bottom sheet ────────────────────────────── */}
      <div className="absolute bottom-0 inset-x-0 z-[500] pointer-events-none">
        <div className="flex items-end justify-between px-3 mb-3 pointer-events-none">
          <div className="flex flex-col items-start gap-2">
            {speedKmh != null && gps !== "preview" && (
              <div className="pointer-events-auto w-16 h-16 rounded-full bg-white shadow-xl flex flex-col items-center justify-center border-4 border-slate-200">
                <span className="text-xl font-black leading-none tabular-nums">{speedKmh}</span>
                <span className="text-xs font-bold text-slate-500">km/h</span>
              </div>
            )}
            {!following && fix && (
              <button
                type="button"
                onClick={recenter}
                className="pointer-events-auto px-4 h-12 rounded-full bg-white shadow-xl flex items-center gap-2 font-bold text-sm text-sky-700"
              >
                <LocateFixed className="w-5 h-5" /> {t("Re-centre")}
              </button>
            )}
          </div>
          <div className="flex flex-col gap-2 pointer-events-auto">
            <button
              type="button"
              onClick={() => setAmenityKind((k) => (k ? null : "fuel"))}
              className={`w-12 h-12 rounded-full shadow-xl flex items-center justify-center ${
                amenityKind ? "bg-orange-500 text-white" : "bg-white text-orange-600"
              }`}
              aria-label={
                amenityKind ? t("Hide fuel and restroom stops") : t("Fuel and restroom stops")
              }
              aria-pressed={!!amenityKind}
              data-testid="amenities-toggle"
            >
              <Fuel className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={beginShare}
              disabled={sharing}
              className={`w-12 h-12 rounded-full shadow-xl flex items-center justify-center ${
                share ? "bg-primary text-primary-foreground" : "bg-white text-sky-700"
              }`}
              aria-label={
                share ? t("Live location sharing is on") : t("Share live location with family")
              }
              data-testid="share-live"
            >
              {sharing ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : share ? (
                <Radio className="w-5 h-5" />
              ) : (
                <Share2 className="w-5 h-5" />
              )}
            </button>
            <button
              type="button"
              onClick={() => setVoiceOn((v) => !v)}
              className="w-12 h-12 rounded-full bg-white shadow-xl flex items-center justify-center"
              aria-label={voiceOn ? t("Mute voice guidance") : t("Turn on voice guidance")}
            >
              {voiceOn ? (
                <Volume2 className="w-5 h-5" />
              ) : (
                <VolumeX className="w-5 h-5 text-rose-600" />
              )}
            </button>
            <button
              type="button"
              onClick={() => setSatellite((v) => !v)}
              className="w-12 h-12 rounded-full bg-white shadow-xl flex items-center justify-center"
              aria-label={t("Switch map view")}
            >
              <Layers className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={overview}
              className="w-12 h-12 rounded-full bg-white shadow-xl flex items-center justify-center"
              aria-label={t("Show the whole route")}
            >
              <Navigation className="w-5 h-5 rotate-45" />
            </button>
          </div>
        </div>
        {share && sharePanel && (
          <div
            className="pointer-events-auto max-w-xl mb-2 mx-3 sm:mx-auto rounded-2xl bg-white shadow-2xl border border-sky-200 p-3"
            data-testid="share-panel"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
                <span className="relative flex w-2.5 h-2.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-sky-400 opacity-75" />
                  <span className="relative inline-flex rounded-full w-2.5 h-2.5 bg-sky-600" />
                </span>
                {t("Sharing your live location")}
              </p>
              <button
                type="button"
                onClick={() => setSharePanel(false)}
                className="p-1 rounded-lg text-slate-500 hover:bg-slate-100"
                aria-label={t("Hide sharing panel")}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-600 mt-1">
              {t("Anyone with this link can see where you are until you stop sharing, reach")}{" "}
              {t(finalStop.name)}
              {t(", or 12 hours pass.")}
            </p>
            <div className="mt-2 flex items-center gap-2 rounded-xl bg-slate-50 border px-2 py-1.5">
              <span className="text-xs font-mono truncate flex-1" data-testid="share-link">
                {shareLink}
              </span>
              <button
                type="button"
                onClick={() => offerLink(shareLink)}
                className="shrink-0 p-1.5 rounded-lg bg-white border text-slate-700"
                aria-label={t("Copy or send the link")}
              >
                <Copy className="w-4 h-4" />
              </button>
            </div>
            <div className="mt-2 flex gap-2">
              <a
                href={`https://wa.me/?text=${encodeURIComponent(`${shareText}: ${shareLink}`)}`}
                target="_blank"
                rel="noreferrer"
                className="flex-1 text-center px-3 py-2 rounded-xl bg-primary text-primary-foreground text-sm font-bold"
              >
                {t("Send on WhatsApp")}
              </a>
              <button
                type="button"
                onClick={endShare}
                className="px-3 py-2 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm font-bold"
                data-testid="stop-sharing"
              >
                {t("Stop sharing")}
              </button>
            </div>
          </div>
        )}
        {amenityKind && (
          <div
            className="pointer-events-auto max-w-xl mb-2 mx-3 sm:mx-auto rounded-2xl bg-white/97 backdrop-blur shadow-2xl border border-slate-200 p-3"
            data-testid="amenities-panel"
          >
            <div className="flex items-center gap-1.5 mb-2">
              {AMENITY_KINDS.map((k) => (
                <button
                  key={k.id}
                  type="button"
                  onClick={() => setAmenityKind(k.id)}
                  aria-pressed={amenityKind === k.id}
                  className={`flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold border ${
                    amenityKind === k.id
                      ? "bg-primary text-primary-foreground border-primary"
                      : "bg-white text-slate-700 border-slate-200"
                  }`}
                >
                  <k.icon className="w-3.5 h-3.5" /> {t(k.label)}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setAmenityKind(null)}
                className="ml-auto p-1 rounded-lg text-slate-500 hover:bg-slate-100"
                aria-label={t("Hide fuel and restroom stops")}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {amenityLoading && !amenitiesAhead.length ? (
              <p className="text-xs text-slate-500 flex items-center gap-2 py-2">
                <Loader2 className="w-4 h-4 animate-spin" /> {t("Looking along your route…")}
              </p>
            ) : amenityError ? (
              <p className="text-xs text-rose-700 py-2">{amenityError}</p>
            ) : !amenitiesAhead.length ? (
              <p className="text-xs text-slate-500 py-2">
                {t("None found within 1.5 km of the road in the next")}{" "}
                {Math.round(AMENITY_LOOKAHEAD / 1000)} {t("km.")}
              </p>
            ) : (
              <div className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]">
                {amenitiesAhead.map((a) => {
                  const ahead = Math.max(0, a.along - along);
                  const secs = route ? secondsBetween(route, along, a.along) : 0;
                  const id = `amenity-${a.id}`;
                  return (
                    <button
                      type="button"
                      key={a.id}
                      onClick={() => locatePlace(amenityToAttraction(a))}
                      className={`shrink-0 w-40 text-left rounded-xl border px-2.5 py-2 bg-white ${
                        focusedPlaceId === id
                          ? "border-violet-500 ring-2 ring-violet-400"
                          : "border-slate-200 hover:border-sky-300"
                      }`}
                      data-testid="amenity-card"
                    >
                      <p className="text-xs font-bold text-slate-900 truncate">{t(a.name)}</p>
                      <p className="text-xs font-semibold text-sky-700 tabular-nums">
                        {formatMetres(ahead).replace("Now", "Here")}
                        {ahead >= 50 ? ` · ${formatDuration(secs)}` : ""}
                      </p>
                      <p className="text-xs text-slate-500 truncate">
                        {a.offRoad < 150
                          ? t("On the road")
                          : t("{offRoad} off road", { offRoad: formatMetres(a.offRoad) })}
                        {a.kind === "fuel" && a.hasToilets ? " · 🚻" : ""}
                        {a.open24 ? " · 24h" : ""}
                      </p>
                    </button>
                  );
                })}
              </div>
            )}
            <p className="mt-1 text-xs text-slate-400">{t("Data © OpenStreetMap contributors")}</p>
          </div>
        )}
        {showAttractions && !amenityKind && (
          <div
            className="pointer-events-auto max-w-xl mb-2 mx-3 sm:mx-auto rounded-2xl bg-white/97 backdrop-blur shadow-2xl border border-slate-200 p-3"
            data-testid="end-attractions"
          >
            <div className="flex items-center justify-between gap-2 mb-2">
              <p className="text-sm font-extrabold text-slate-900 truncate">
                {arrived
                  ? t("Things to see here")
                  : t("Things to see in {name}", { name: finalStop.name })}
                <span className="ml-1.5 text-xs font-semibold text-slate-500">
                  {arrived
                    ? t("· {length} nearby", { length: endAttractions.length })
                    : t("· {x} km to go", { x: Math.round(kmToEnd ?? 0) })}
                </span>
              </p>
              <button
                type="button"
                onClick={() => setAttractionsClosed(true)}
                className="p-1 rounded-lg text-slate-500 hover:bg-slate-100"
                aria-label={t("Hide places to see")}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]">
              {endAttractions.map((p) => (
                <button
                  type="button"
                  key={p.id}
                  onClick={() => locatePlace(p)}
                  aria-label={t("Show {name} on the map", { name: p.name })}
                  className={`shrink-0 w-36 text-left rounded-xl border overflow-hidden bg-white transition ${
                    focusedPlaceId === p.id
                      ? "border-violet-500 ring-2 ring-violet-400"
                      : "border-slate-200 hover:border-sky-300"
                  }`}
                >
                  <div className="h-16 bg-slate-100">
                    {p.photo ? (
                      <SafeImage
                        src={p.photo}
                        category={p.primaryCategory}
                        alt=""
                        loading="lazy"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full grid place-items-center bg-gradient-to-br from-sky-100 to-sky-100 text-sky-600">
                        <MapPin className="w-5 h-5" />
                      </div>
                    )}
                  </div>
                  <div className="px-2 py-1.5">
                    <p className="text-xs font-bold text-slate-900 truncate">{t(p.name)}</p>
                    <p className="text-xs text-slate-500 truncate">
                      <span className="capitalize">{p.primaryCategory.replace(/-/g, " ")}</span> ·{" "}
                      {p.distanceKm} km
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}
        {notice && (
          <div
            role="status"
            className="mx-auto mb-2 w-fit max-w-[90%] rounded-full bg-slate-900/90 text-white text-sm font-semibold px-4 py-2 shadow-xl"
          >
            {notice}
          </div>
        )}
        <div className="pointer-events-auto max-w-xl mx-auto bg-white rounded-t-3xl shadow-[0_-8px_30px_rgba(0,0,0,.25)] px-5 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <div className="w-10 h-1 rounded-full bg-slate-300 mx-auto mb-3" />
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={exitTrip}
              className="w-12 h-12 rounded-full bg-rose-50 border border-rose-200 text-rose-700 flex items-center justify-center shrink-0"
              aria-label={t("End trip")}
            >
              <X className="w-6 h-6" />
            </button>
            <div className="flex-1 text-center min-w-0">
              {guide && !arrived ? (
                <>
                  <p
                    className="text-2xl font-extrabold text-sky-700 tabular-nums"
                    data-testid="eta"
                  >
                    {formatDuration(guide.remainingSecs)}
                  </p>
                  <p className="text-sm text-slate-600 font-semibold tabular-nums">
                    {formatMetres(guide.remaining).replace("Now", "0 m")} {t("· arrive")}{" "}
                    {clockIn(guide.remainingSecs)}
                  </p>
                </>
              ) : arrived ? (
                <p className="text-lg font-extrabold text-sky-700">{t("Trip complete")}</p>
              ) : (
                <p className="text-sm text-slate-500 font-semibold">
                  {routing ? t("Calculating…") : t("Getting ready")}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={toggleSaved}
              className={`w-12 h-12 rounded-full border flex items-center justify-center shrink-0 ${
                savedId
                  ? "bg-sky-50 border-sky-200 text-sky-700"
                  : "bg-slate-50 border-slate-200 text-slate-700"
              }`}
              aria-label={savedId ? t("Remove from saved trips") : t("Save this trip")}
              aria-pressed={!!savedId}
              data-testid="save-trip"
            >
              {savedId ? <BookmarkCheck className="w-6 h-6" /> : <Bookmark className="w-6 h-6" />}
            </button>
          </div>

          {/* Stops */}
          <div className="mt-3 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]">
            {plan.map((s, i) => {
              const reached =
                arrived ||
                (i > 0 && i < routeBase + (guide?.legIdx ?? 0)) ||
                (i === 0 && (routeBase > 0 || !!fix));
              const isNext = !arrived && guide && i === routeBase + guide.legIdx;
              return (
                <div
                  key={`${s.name}-${i}`}
                  className={`shrink-0 rounded-xl border px-3 py-2 text-xs max-w-[11rem] ${
                    isNext
                      ? "border-sky-400 bg-sky-50"
                      : reached
                        ? "border-slate-200 bg-slate-50 text-slate-400"
                        : "border-slate-200"
                  }`}
                >
                  <p className="font-bold truncate flex items-center gap-1">
                    {reached && <CheckCircle2 className="w-3 h-3 text-sky-600 shrink-0" />}
                    {i === 0 ? t("Start") : i === plan.length - 1 ? t("End") : t("Stop {i}", { i })}
                  </p>
                  <p className="truncate">{t(s.name)}</p>
                  {isNext && guide && (
                    <p className="text-sky-700 font-semibold tabular-nums">
                      {formatMetres(guide.toTarget).replace("Now", "here")} ·{" "}
                      {formatDuration(guide.toTargetSecs)}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
