import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type * as Leaflet from "leaflet";
import type { Map as LeafletMap } from "leaflet";
import {
  ArrowUpDown,
  Bookmark,
  BookmarkCheck,
  Trash2,
  Bike,
  Car,
  Footprints,
  House,
  Loader2,
  LocateFixed,
  MapPin,
  Navigation,
  Plus,
  X,
} from "lucide-react";
import { AppShell } from "@/components/site/app-shell";
import { searchEntities } from "@/lib/data/canonical-places";
import {
  loadTnPlaces,
  suggestPlaces,
  type PlaceSuggestion,
  type TnPlaceList,
} from "@/lib/tn-places";
import {
  decodeStops,
  encodeStops,
  fetchNavRoute,
  formatDuration,
  type DriveMode,
  type DriveStop,
  type NavRoute,
} from "@/lib/live-navigation";
import {
  findSavedDrive,
  getSavedDrives,
  removeSavedDrive,
  saveDrive,
  SAVED_DRIVES_EVENT,
  type SavedDrive,
} from "@/lib/saved-drives";
import { escapeHtml } from "@/lib/html-escape";
import { mapTiles } from "@/lib/map-tiles";
import { StateTag } from "@/components/site/state-tag";
import { WorshipChips } from "@/components/site/worship-chips";
import { useLang, useT } from "@/hooks/use-lang";
import { getKindLabel } from "@/lib/categoryLabels";
import type { DistrictSpot } from "@/lib/data/districts";
import { placesAlongRoute, stopsOnTheWay } from "@/lib/places-along-route";
import { placesCatalogue } from "@/lib/supabase-places-service";
import { currentSlug } from "@/lib/place-redirects";
import { withPages } from "@/lib/town-places";
import { findMapSpot } from "@/lib/map-spots";
import { readMapSearch } from "@/lib/map-search";
import { findPincode, readPincode } from "@/lib/pincodes";
import {
  groupPins,
  pinIcon,
  pinIconUrl,
  pinsAt,
  pinSize,
  rankPlaces,
  SPLIT_ZOOM,
  type PinIcon,
} from "@/lib/map-pins";
import { drawPlacePins } from "@/lib/place-pins";
import { getActiveTrip } from "@/lib/trip-store";
import { findHome, saveHome } from "@/lib/home-spot";
import { findWorship, type WorshipKey } from "@/lib/worship";
import { isHome, leaveFrom, newOnTheWay } from "@/lib/way-home";

// "Map" in the navbar: choose a start (your location by default), stops and an end, then start
// live turn-by-turn navigation on /drive.
export const Route = createFileRoute("/map")({
  validateSearch: readMapSearch,
  head: () => ({
    meta: [
      { title: "Map of Tamil Nadu: find places and plan a drive — ExploreTN" },
      {
        name: "description",
        content:
          "See temples, hills, waterfalls and beaches on one map. Pick a start, stops and an end, then follow turn-by-turn directions.",
      },
    ],
  }),
  ssr: false,
  // The map only draws in the browser. Until then the page still says what it is.
  pendingComponent: MapPending,
  component: MapPage,
});

function MapPending() {
  const t = useT();
  return (
    <AppShell hideFooter>
      <h1 className="px-4 pt-32 text-center text-base font-extrabold text-slate-900">{t("Map")}</h1>
    </AppShell>
  );
}

type Spot = DriveStop & { sublabel?: string };

const MODES: { id: DriveMode; label: string; icon: typeof Car }[] = [
  { id: "driving", label: "Car", icon: Car },
  { id: "motorcycle", label: "Bike", icon: Bike },
  { id: "walking", label: "Walk", icon: Footprints },
];

function suggestionsFor(query: string, list: TnPlaceList | null): PlaceSuggestion[] {
  if (!query.trim()) return [];
  const own = searchEntities(query)
    .map((r) => ({
      id: r.id,
      name: r.name,
      sublabel: r.sublabel,
      lat: r.place?.latitude ?? r.area?.latitude ?? 0,
      lng: r.place?.longitude ?? r.area?.longitude ?? 0,
    }))
    .filter((s) => s.lat !== 0);
  return suggestPlaces(query, own, list, 8);
}

const LOCATION_WAIT_MS = 5000;

/** Places along the way shown before "Show more". */
const ALONG_SHOWN = 15;

/** Pin groups, the same ones the place pages use. */
const PIN_GROUPS: { id: DistrictSpot["category"]; label: string; icon: PinIcon }[] = [
  { id: "temples", label: "Worship", icon: "temple" },
  { id: "falls", label: "Waterfalls", icon: "falls" },
  { id: "hills", label: "Hills", icon: "hills" },
  { id: "food-spots", label: "Food and markets", icon: "food" },
  { id: "beaches", label: "Beaches", icon: "beaches" },
];
const groupOf = (s: DistrictSpot) => (s.category === "thrift-streets" ? "food-spots" : s.category);

/** Room to leave at the map's edges, so the panels don't cover what it shows. */
function clearOf(hasRoute: boolean, homeward: boolean) {
  const wide = window.innerWidth >= 768;
  return {
    paddingTopLeft: (wide ? [420, 60] : [30, hasRoute ? (homeward ? 330 : 290) : 450]) as [
      number,
      number,
    ],
    // On a phone the places on the way home sit in a sheet at the bottom.
    paddingBottomRight: (wide ? [60, 60] : [30, homeward ? 300 : 110]) as [number, number],
  };
}

/** How long the mouse rests on a place in the list before the map flies there. */
const HOVER_MS = 200;

function PlaceBox({
  value,
  placeholder,
  dot,
  onPick,
  onClear,
  autoFocus,
  focusNow,
  testId,
}: {
  value: Spot | null;
  placeholder: string;
  dot: string;
  onPick: (s: Spot) => void;
  onClear?: (() => void) | undefined;
  autoFocus?: boolean | undefined;
  /** Moves the cursor here when it turns true, unless the visitor is typing somewhere else. */
  focusNow?: boolean | undefined;
  testId?: string | undefined;
}) {
  const t = useT();
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (focusNow && document.activeElement?.tagName !== "INPUT") input.current?.focus();
  }, [focusNow]);
  const [text, setText] = useState("");
  const [focused, setFocused] = useState(false);
  const [list, setList] = useState<TnPlaceList | null>(null);
  const pincode = readPincode(text);
  const area = useQuery({
    queryKey: ["pincode", pincode],
    queryFn: () => findPincode(pincode!),
    enabled: !!pincode,
    staleTime: Infinity,
  }).data;
  const shown = useMemo(() => {
    if (!focused) return [];
    return pincode ? (area ? [area] : []) : suggestionsFor(text, list);
  }, [focused, text, list, pincode, area]);

  return (
    <div className="relative flex items-center gap-2">
      <span
        className={`size-3 rounded-full shrink-0 ring-2 ring-white shadow ${dot}`}
        aria-hidden
      />
      <input
        ref={input}
        data-testid={testId}
        autoFocus={autoFocus}
        value={focused ? text : (value?.name ?? "")}
        placeholder={placeholder}
        onFocus={() => {
          setFocused(true);
          setText("");
          loadTnPlaces().then(setList, () => {});
        }}
        onBlur={() => setTimeout(() => setFocused(false), 150)}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && shown[0]) {
            const s = shown[0];
            onPick({ name: s.name, lat: s.lat, lng: s.lng, sublabel: s.sublabel });
            (e.target as HTMLInputElement).blur();
          }
        }}
        className="w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-medium text-slate-900 placeholder:text-slate-500 focus:border-sky-400 focus:bg-white focus:outline-none"
        aria-label={placeholder}
      />
      {onClear && (
        <button
          type="button"
          onClick={onClear}
          className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50"
          aria-label={t("Remove")}
        >
          <X className="size-4" />
        </button>
      )}
      {shown.length > 0 && (
        <ul className="absolute left-5 right-0 top-full z-[1000] mt-1 max-h-72 overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-2xl">
          {shown.map((s) => (
            <li key={s.id}>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  onPick({ name: s.name, lat: s.lat, lng: s.lng, sublabel: s.sublabel });
                  setFocused(false);
                }}
                className="w-full text-left px-3 py-2 hover:bg-sky-50 flex items-start gap-2"
              >
                <MapPin className="size-4 text-sky-600 mt-0.5 shrink-0" />
                <span className="min-w-0">
                  <span className="block text-sm font-semibold text-slate-900 truncate">
                    {t(s.name)}
                  </span>
                  <span className="block text-xs text-slate-500 truncate">{t(s.sublabel)}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function MapPage() {
  const navigate = useNavigate();
  const t = useT();
  const { lang } = useLang();
  const given = Route.useSearch().stops;
  const [first] = useState(() => decodeStops(given));
  const [me, setMe] = useState<{ lat: number; lng: number } | null>(null);
  const [locating, setLocating] = useState(true);
  const [locError, setLocError] = useState<string | null>(null);
  /** null start = "Your location" */
  const [start, setStart] = useState<Spot | null>(first[0] ?? null);
  const [stops, setStops] = useState<(Spot | null)[]>(first.slice(1, -1));
  const [end, setEnd] = useState<Spot | null>((first.length > 1 && first.at(-1)) || null);
  const [mode, setMode] = useState<DriveMode>("driving");
  const [route, setRoute] = useState<NavRoute | null>(null);
  const [routing, setRouting] = useState(false);
  const [routeError, setRouteError] = useState<string | null>(null);

  // What the link asked for: a place to look at, a route, or the plan made on /places.
  const search = Route.useSearch();
  const [linkError, setLinkError] = useState<string | null>(null);
  const [look, setLook] = useState<Spot | null>(null);
  useEffect(() => {
    let stale = false;
    const missing: string[] = [];
    const find = async (name?: string) => {
      if (!name || name === "current-location") return null;
      const spot = await findMapSpot(name).catch(() => undefined);
      if (!spot) missing.push(name);
      return spot ?? null;
    };
    (async () => {
      setLinkError(null);
      if (search.mode) setMode(search.mode);
      if (search.plan) {
        const picked = (getActiveTrip()?.stops ?? []).map((s) => ({
          name: s.name,
          lat: s.latitude,
          lng: s.longitude,
        }));
        const last = picked.pop();
        if (last) {
          setStops(picked.slice(0, 8));
          setEnd(last);
        }
        return;
      }
      const [from, to, at, ...via] = await Promise.all([
        find(search.origin),
        find(search.destination),
        find(search.place),
        // A trail link holds full stops, already read into `first`; other links hold names.
        ...(first.length ? [] : (search.stops?.split(",") ?? []))
          .slice(0, 8)
          .map((s) => find(s.trim())),
      ]);
      if (stale) return;
      if (from) setStart(from);
      if (to) setEnd(to);
      if (at) setLook(at);
      const stopsFound = via.filter((s): s is Spot => !!s);
      if (stopsFound.length) setStops(stopsFound);
      if (missing.length)
        setLinkError(`We couldn't find ${missing.join(", ")}. Search for it here.`);
    })();
    return () => {
      stale = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search.origin, search.destination, search.stops, search.mode, search.place, search.plan]);

  const locate = useCallback(() => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setLocating(false);
      setLocError("Type your starting point");
      return;
    }
    setLocating(true);
    setLocError(null);
    const giveUp = () => {
      setLocating(false);
      setLocError("Type your starting point");
    };
    // The browser's own timeout does not count the time its permission question stays open.
    const timer = setTimeout(giveUp, LOCATION_WAIT_MS);
    navigator.geolocation.getCurrentPosition(
      (p) => {
        clearTimeout(timer);
        setLocError(null);
        setMe({ lat: p.coords.latitude, lng: p.coords.longitude });
        setLocating(false);
      },
      () => {
        clearTimeout(timer);
        giveUp();
      },
      { enableHighAccuracy: true, timeout: LOCATION_WAIT_MS, maximumAge: 30000 },
    );
  }, []);
  useEffect(() => {
    if (!first.length) locate();
    else setLocating(false);
  }, [first, locate]);

  const origin: Spot | null =
    start ?? (me ? { name: "Your location", lat: me.lat, lng: me.lng } : null);
  const plan: Spot[] = useMemo(
    () => (origin && end ? [origin, ...stops.filter((s): s is Spot => !!s), end] : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [origin?.lat, origin?.lng, origin?.name, stops, end],
  );

  // ── Head back home ──
  /** Set while planning the way home: the trip just done, and the boxes to put back on cancel. */
  const [homeward, setHomeward] = useState<{
    trip: Spot[];
    before: { start: Spot | null; stops: (Spot | null)[]; end: Spot | null };
  } | null>(null);
  const [findingHome, setFindingHome] = useState(false);
  const homeAsk = useRef(0);
  const goHome = async (trip: Spot[]) => {
    const ask = ++homeAsk.current;
    setHomeward({ trip, before: { start, stops, end } });
    setShowStops(false);
    setPicked(null);
    setStops([]);
    setEnd(null);
    setFindingHome(true);
    const home = await findHome();
    if (ask !== homeAsk.current) return;
    setFindingHome(false);
    if (trip.length) setStart(leaveFrom(trip, home));
    if (home) setEnd(home);
  };
  const pickHome = (spot: Spot) => {
    saveHome(spot);
    setEnd(spot);
    // A round trip already ended at home, so leave from the stop before that.
    if (homeward?.trip.length && start && isHome(start, spot))
      setStart(leaveFrom(homeward.trip, spot));
  };
  const cancelHome = () => {
    homeAsk.current++;
    setFindingHome(false);
    if (homeward) {
      setStart(homeward.before.start);
      setStops(homeward.before.stops);
      setEnd(homeward.before.end);
    }
    setHomeward(null);
    setPicked(null);
  };
  const alreadyHome = !!homeward && !!origin && !!end && isHome(origin, end);
  const setOff = homeward?.trip[0];
  useEffect(() => {
    if (search.home) void goHome(first);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search.home]);

  // Route preview
  useEffect(() => {
    const startPoint = plan[0];
    if (!startPoint || plan.length < 2) {
      setRoute(null);
      return;
    }
    const ctrl = new AbortController();
    setRouting(true);
    setRouteError(null);
    fetchNavRoute([startPoint.lat, startPoint.lng], plan.slice(1), mode, ctrl.signal)
      .then((r) => setRoute(r))
      .catch((e: Error) => {
        if (e.name !== "AbortError") {
          setRoute(null);
          setRouteError(e.message || "Could not find a road route.");
        }
      })
      .finally(() => !ctrl.signal.aborted && setRouting(false));
    return () => ctrl.abort();
  }, [plan, mode]);

  // ── Places ──
  const { data: spots } = useQuery(placesCatalogue);
  const [group, setGroup] = useState<DistrictSpot["category"] | "all">("all");
  const [worship, setWorship] = useState<WorshipKey>();
  const planning = plan.length > 0;
  // On a phone the full list of stops would cover the route, so it folds away once there is one.
  const [showStops, setShowStops] = useState(false);
  const fold = route && !showStops && !alreadyHome ? "max-md:hidden" : "";
  const shownSpots = useMemo(
    () =>
      (spots ?? []).filter(
        (s) =>
          s.latitude &&
          s.longitude &&
          (group === "all" || groupOf(s) === group) &&
          (group !== "temples" || !worship || s.dbCategory === findWorship(worship)!.kind),
      ),
    [spots, group, worship],
  );
  const along = useMemo(() => {
    const firstStop = plan[0];
    const lastStop = plan[plan.length - 1];
    if (!route || !firstStop || !lastStop || plan.length < 2 || alreadyHome) return [];
    const near = (a: Spot, s: DistrictSpot) =>
      Math.abs(a.lat - s.latitude) < 0.005 && Math.abs(a.lng - s.longitude) < 0.005;
    const others = shownSpots.filter((s) => !plan.some((p) => near(p, s)));
    if (!homeward) return stopsOnTheWay(route, others);
    return newOnTheWay(
      placesAlongRoute(route, others),
      homeward.trip,
      firstStop,
      lastStop,
    ).map((s) => ({ ...s, sideTrip: false }));
  }, [route, shownSpots, plan, homeward, alreadyHome]);
  const [allAlong, setAllAlong] = useState(false);
  useEffect(() => setAllAlong(false), [along]);
  const canAddStop = stops.length < 8;
  /** Puts the place between the stops it lies between on the road, so the drive never doubles back. */
  const addStop = (s: DistrictSpot & { alongKm: number }) => {
    const before = route ? route.legEnds.filter((m) => m / 1000 < s.alongKm).length : 0;
    const spot: Spot = { name: s.name, lat: s.latitude, lng: s.longitude };
    setStops((all) => {
      const chosen = all.filter((x): x is Spot => !!x);
      return [...chosen.slice(0, before), spot, ...chosen.slice(before)];
    });
  };
  const nameOf = (s: DistrictSpot) => (lang === "ta" && s.nameTa) || t(s.name);

  // ── Map ──
  const mapEl = useRef<HTMLDivElement>(null);
  const mapRef = useRef<LeafletMap | null>(null);
  const Lref = useRef<typeof Leaflet | null>(null);
  const overlay = useRef<Leaflet.LayerGroup | null>(null);
  const [mapReady, setMapReady] = useState(false);
  const [picked, setPicked] = useState<DistrictSpot | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const mod = await import("leaflet");
      const L = ((mod as { default?: typeof Leaflet }).default ?? mod) as typeof Leaflet;
      await import("leaflet/dist/leaflet.css");
      if (cancelled || !mapEl.current || mapRef.current) return;
      Lref.current = L;
      const map = L.map(mapEl.current, { zoomControl: false }).setView([11.0, 78.6], 7);
      mapRef.current = map;
      L.tileLayer(...mapTiles()).addTo(map);
      L.control
        .zoom({
          position: "bottomright",
          zoomInTitle: t("Zoom in"),
          zoomOutTitle: t("Zoom out"),
        })
        .addTo(map);
      overlay.current = L.layerGroup().addTo(map);
      setMapReady(true);
    })();
    return () => {
      cancelled = true;
      mapRef.current?.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    const L = Lref.current;
    const map = mapRef.current;
    // A trip shows only its own stops and road. The way home also shows what there is to see on it.
    if (!mapReady || !L || !map || (planning && !homeward)) return;
    const ranked = rankPlaces(planning ? along : shownSpots);
    return drawPlacePins<DistrictSpot>(L, map, {
      groupsAt: (zoom, at) =>
        planning
          ? groupPins(ranked, at, zoom >= SPLIT_ZOOM ? 0 : pinSize(zoom) * 1.2)
          : pinsAt(ranked, zoom, at, group === "all"),
      label: (s, more) =>
        more ? `${nameOf(s)}, ${t("{n} more places here", { n: more })}` : nameOf(s),
      onPick: setPicked,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mapReady, shownSpots, group, lang, planning, homeward, along]);

  useEffect(() => {
    const L = Lref.current;
    const map = mapRef.current;
    const group = overlay.current;
    if (!mapReady || !L || !map || !group) return;
    group.clearLayers();
    const pin = (bg: string, label: string) =>
      L.divIcon({
        className: "",
        iconSize: [0, 0],
        html: `<div style="transform:translate(-50%,-50%);background:${bg};color:#fff;font:800 11px system-ui;min-width:24px;height:24px;border-radius:12px;display:flex;align-items:center;justify-content:center;border:2px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.35)">${escapeHtml(label)}</div>`,
      });
    if (me) {
      L.circleMarker([me.lat, me.lng], {
        radius: 8,
        color: "#fff",
        weight: 3,
        fillColor: "#2563eb",
        fillOpacity: 1,
      })
        .bindTooltip("You are here")
        .addTo(group);
    }
    if (route) {
      L.polyline(route.coords, { color: "#1e40af", weight: 9, opacity: 0.9 }).addTo(group);
      L.polyline(route.coords, { color: "#3b82f6", weight: 5 }).addTo(group);
    }
    const pts: [number, number][] = [];
    plan.forEach((s, i) => {
      const last = i === plan.length - 1;
      if (i === 0 && !start) return; // "Your location" already has the blue dot
      L.marker([s.lat, s.lng], {
        icon: pin(i === 0 ? "#0284C7" : last ? "#dc2626" : "#f59e0b", String(start ? i + 1 : i)),
      })
        .bindTooltip(escapeHtml(s.name))
        .addTo(group);
    });
    if (!plan.length) {
      if (start) pts.push([start.lat, start.lng]);
      if (end) pts.push([end.lat, end.lng]);
    }
    const pad = clearOf(!!route, !!homeward);
    if (route) map.fitBounds(route.coords, pad);
    else if (plan.length)
      map.fitBounds(
        plan.map((s) => [s.lat, s.lng] as [number, number]),
        pad,
      );
    else if (pts[0]) map.setView(pts[0], 12);
    else if (look) map.setView([look.lat, look.lng], 13);
    else if (me && !search.place) map.setView([me.lat, me.lng], 11);
  }, [mapReady, me, route, plan, start, end, look, search.place, homeward]);

  // ── Look at a place in the list: the map flies there and back, the trip stays as it is ──
  const [preview, setPreview] = useState<DistrictSpot | null>(null);
  const hover = useRef<{ id?: string; timer?: ReturnType<typeof setTimeout> }>({});
  const stopHover = () => {
    clearTimeout(hover.current.timer);
    hover.current = {};
  };
  const hoverPlace = (s: DistrictSpot) => {
    if (hover.current.id === s.id) return;
    stopHover();
    hover.current = { id: s.id, timer: setTimeout(() => showPlace(s), HOVER_MS) };
  };
  const showPlace = (s: DistrictSpot) => {
    setPicked(null);
    setPreview(s);
  };
  const flight = () => ({
    ...clearOf(!!route, !!homeward),
    animate: !window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    duration: 1.2,
  });
  const backToRoute = () => {
    stopHover();
    if (!preview) return;
    setPreview(null);
    if (route) mapRef.current?.flyToBounds(route.coords, flight());
  };
  useEffect(() => {
    const L = Lref.current;
    const map = mapRef.current;
    if (!L || !map || !preview) return;
    const at: [number, number] = [preview.latitude, preview.longitude];
    const mark = L.circleMarker(at, {
      radius: 26,
      color: "#0284c7",
      weight: 4,
      fillColor: "#38bdf8",
      fillOpacity: 0.25,
      interactive: false,
    })
      .bindTooltip(escapeHtml(nameOf(preview)), {
        permanent: true,
        direction: "bottom",
        offset: [0, 26],
      })
      .addTo(map);
    // Flying between two far places zooms out, moves over and zooms in again.
    map.flyToBounds([at, at], { ...flight(), maxZoom: 13 });
    return () => {
      mark.remove();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [preview]);
  // A new route is shown whole by the map effect above.
  useEffect(() => {
    setPreview(null);
    return stopHover;
  }, [route]);

  useEffect(() => {
    if (!look || !spots) return;
    const slug = currentSlug(search.place ?? "");
    const all = withPages(spots);
    const hit = all.find((s) => s.pageSlug === slug) ?? all.find((s) => s.name === look.name);
    setPicked(hit ? { ...hit, id: hit.pageSlug } : null);
  }, [look, spots, search.place]);

  const swap = () => {
    if (!end) return;
    const from = origin;
    setStart(end);
    setEnd(from);
  };

  const startDrive = () => {
    if (plan.length < 2) return;
    navigate({
      to: "/drive",
      search: { stops: encodeStops(plan), mode, sim: undefined },
    });
  };

  const needsStart = !origin;

  // Saved trips: save the planned drive, or load one saved earlier (here or on /drive).
  const [saved, setSaved] = useState<SavedDrive[]>([]);
  useEffect(() => {
    const load = () => setSaved(getSavedDrives());
    load();
    window.addEventListener(SAVED_DRIVES_EVENT, load);
    return () => window.removeEventListener(SAVED_DRIVES_EVENT, load);
  }, []);
  const savedMatch = plan.length >= 2 ? findSavedDrive(plan, mode) : undefined;
  const isSaved = !!savedMatch;
  const toggleSave = () => {
    if (plan.length < 2) return;
    if (savedMatch) removeSavedDrive(savedMatch.id);
    else saveDrive(plan, mode);
  };
  const loadSaved = (d: SavedDrive) => {
    const [first, ...rest] = d.stops;
    const last = rest.pop();
    if (!first || !last) return;
    // A trip saved from "Your location" starts from wherever you are now.
    setStart(first.name === "Your location" ? null : first);
    setStops(rest);
    setEnd(last);
    setMode(d.mode === "cycling" ? "driving" : d.mode);
  };

  return (
    <AppShell hideFooter>
      <div className="relative isolate h-[calc(100dvh-4rem-env(safe-area-inset-bottom))] w-full lg:h-[100dvh] overflow-hidden">
        <div ref={mapEl} className="absolute inset-0 z-0" aria-label={t("Map")} />

        <div className="absolute z-[600] left-3 right-3 top-22 sm:top-24 md:right-auto md:w-[380px] space-y-2">
          <div className="rounded-3xl bg-white/97 backdrop-blur-xl border border-slate-200 shadow-2xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h1 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                {homeward ? (
                  <House className="size-4 text-sky-600" />
                ) : (
                  <Navigation className="size-4 text-sky-600" />
                )}{" "}
                {t(homeward ? "Way back home" : "Map")}
              </h1>
              <div className="flex gap-1" role="radiogroup" aria-label={t("Travel mode")}>
                {MODES.map((m) => {
                  const Icon = m.icon;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      role="radio"
                      aria-checked={mode === m.id}
                      onClick={() => setMode(m.id)}
                      title={t(m.label)}
                      className={`p-2 rounded-xl transition ${mode === m.id ? "bg-primary text-primary-foreground" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`}
                    >
                      <Icon className="size-4" aria-hidden />
                      <span className="sr-only">{t(m.label)}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className={`flex items-stretch gap-2 ${fold}`}>
              <div className="flex-1 min-w-0 space-y-2">
                <PlaceBox
                  testId="map-start"
                  value={origin}
                  placeholder={t(locating ? "Finding your location…" : "Type your starting point")}
                  focusNow={!!locError && !start}
                  dot="bg-sky-600"
                  onPick={setStart}
                  onClear={start ? () => setStart(null) : undefined}
                />
                {stops.map((s, i) => (
                  <PlaceBox
                    key={i}
                    testId={`map-stop-${i}`}
                    value={s}
                    autoFocus={!s}
                    placeholder={t("Stop {n}", { n: i + 1 })}
                    dot="bg-amber-500"
                    onPick={(p) => setStops((all) => all.map((x, j) => (j === i ? p : x)))}
                    onClear={() => setStops((all) => all.filter((_, j) => j !== i))}
                  />
                ))}
                <PlaceBox
                  testId="map-end"
                  value={end}
                  placeholder={t(
                    !homeward
                      ? "Where to?"
                      : findingHome
                        ? "Finding your home…"
                        : "Type your home town",
                  )}
                  focusNow={!!homeward && !findingHome && !end}
                  dot="bg-rose-600"
                  onPick={homeward ? pickHome : setEnd}
                  onClear={end ? () => setEnd(null) : undefined}
                />
              </div>
              <button
                type="button"
                onClick={swap}
                disabled={!end || !!homeward}
                className="self-center p-2 rounded-xl text-slate-500 hover:bg-slate-100 disabled:opacity-30"
                aria-label={t("Swap start and end")}
              >
                <ArrowUpDown className="size-4" />
              </button>
            </div>

            <div className={`flex items-center justify-between text-xs font-semibold ${fold}`}>
              <button
                type="button"
                onClick={() => setStops((all) => [...all, null])}
                disabled={stops.length >= 8}
                className="flex items-center gap-1 text-sky-700 hover:underline disabled:opacity-40"
              >
                <Plus className="size-3.5" /> {t("Add stop")}
              </button>
              {start ? (
                <button
                  type="button"
                  onClick={() => {
                    setStart(null);
                    if (!me) locate();
                  }}
                  className="flex items-center gap-1 text-slate-600 hover:text-sky-700"
                >
                  <LocateFixed className="size-3.5" /> {t("Start from my location")}
                </button>
              ) : (
                locError && <span className="text-rose-700 text-right">{t(locError)}</span>
              )}
            </div>

            {homeward && !findingHome && !end && setOff && (
              <button
                type="button"
                data-testid="map-home-start"
                onClick={() =>
                  pickHome(setOff.name === "Your location" ? { ...setOff, name: "Home" } : setOff)
                }
                className="flex min-h-11 w-full items-center gap-2 rounded-xl border border-sky-200 bg-sky-50 px-3 text-left text-sm font-semibold text-sky-800 hover:bg-sky-100"
              >
                <House className="size-4 shrink-0" aria-hidden />
                <span className="truncate">
                  {setOff.name === "Your location"
                    ? t("Home is where I started")
                    : t("Home is {name}", { name: setOff.name })}
                </span>
              </button>
            )}

            {alreadyHome && (
              <p role="status" className="text-sm font-medium text-slate-700">
                {t("You are already home. Change the start to where your trip ends.")}
              </p>
            )}

            {linkError && (
              <p role="alert" className="text-sm font-medium text-rose-700">
                {linkError}
              </p>
            )}

            {plan.length >= 2 && (
              <div
                className="flex items-center justify-between gap-2 rounded-2xl bg-sky-50 border border-sky-100 px-3 py-2 text-sm"
                data-testid="map-summary"
              >
                {routing ? (
                  <span className="flex items-center gap-2 text-slate-600">
                    <Loader2 className="size-4 animate-spin" /> {t("Finding the road route…")}
                  </span>
                ) : route ? (
                  <span className="font-semibold text-slate-800">
                    <span className="text-sky-700 font-extrabold">
                      {formatDuration(route.totalDuration)}
                    </span>{" "}
                    · {(route.totalDistance / 1000).toFixed(1)} km
                    {stops.filter(Boolean).length > 0 &&
                      ` · ${t("{n} stops", { n: stops.filter(Boolean).length })}`}
                  </span>
                ) : (
                  <span className="text-rose-700">{routeError}</span>
                )}
                {route && (
                  <button
                    type="button"
                    aria-expanded={showStops}
                    onClick={() => setShowStops(!showStops)}
                    className="-my-2 min-h-11 shrink-0 font-bold text-sky-700 md:hidden"
                  >
                    {t(showStops ? "Hide stops" : "Show stops")}
                  </button>
                )}
              </div>
            )}

            <div className="flex gap-2">
              <button
                type="button"
                data-testid="map-start-drive"
                onClick={startDrive}
                disabled={plan.length < 2}
                className="flex-1 flex items-center justify-center gap-2 py-3 rounded-2xl bg-primary hover:bg-primary/90 text-primary-foreground font-extrabold text-sm shadow-lg shadow-sky-600/25 transition disabled:opacity-40 disabled:shadow-none"
              >
                <Navigation className="size-4" />
                {t(
                  !end
                    ? homeward
                      ? "Choose your home"
                      : "Choose where you're going"
                    : needsStart
                      ? "Choose a start"
                      : "Start drive",
                )}
              </button>
              {plan.length >= 2 && (
                <button
                  type="button"
                  onClick={toggleSave}
                  data-testid="map-save-trip"
                  aria-pressed={isSaved}
                  aria-label={t(isSaved ? "Remove from saved trips" : "Save this trip")}
                  title={t(isSaved ? "Saved" : "Save")}
                  className={`shrink-0 px-3 rounded-2xl border flex items-center gap-1.5 text-sm font-bold ${
                    isSaved
                      ? "bg-sky-50 border-sky-200 text-sky-700"
                      : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  {isSaved ? <BookmarkCheck className="size-4" /> : <Bookmark className="size-4" />}
                  {t(isSaved ? "Saved" : "Save")}
                </button>
              )}
            </div>

            {homeward ? (
              <button
                type="button"
                data-testid="map-home-cancel"
                onClick={cancelHome}
                className="flex min-h-9 items-center gap-1.5 text-sm font-bold text-slate-600 hover:text-sky-700"
              >
                <X className="size-4" aria-hidden />
                {t(homeward.trip.length ? "Back to my trip" : "Cancel")}
              </button>
            ) : (
              <button
                type="button"
                data-testid="map-head-home"
                onClick={() => goHome(plan)}
                className={`flex min-h-11 w-full items-center justify-center gap-2 rounded-2xl border border-sky-200 bg-white px-3 text-sm font-bold text-sky-800 hover:bg-sky-50 ${fold}`}
              >
                <House className="size-4" aria-hidden /> {t("Head back home")}
              </button>
            )}

            {!end && !homeward && saved.length > 0 && (
              <div className="pt-1" data-testid="map-saved-trips">
                <p className="text-xs font-bold uppercase tracking-wide text-slate-500 mb-1">
                  {t("Saved trips")}
                </p>
                <ul className="space-y-1 max-h-40 overflow-y-auto">
                  {saved.slice(0, 8).map((d) => (
                    <li key={d.id} className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => loadSaved(d)}
                        className="flex-1 min-w-0 text-left px-2 py-1.5 rounded-xl hover:bg-sky-50"
                      >
                        <span className="block text-sm font-semibold text-slate-800 truncate">
                          {t(d.title)}
                        </span>
                        <span className="block text-xs text-slate-500">
                          {d.stops.length > 2
                            ? t("{x} stop{s} · ", {
                                x: d.stops.length - 2,
                                s: d.stops.length > 3 ? "s" : "",
                              })
                            : ""}
                          {t("saved")} {new Date(d.savedAt).toLocaleDateString()}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => removeSavedDrive(d.id)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                        aria-label={t("Delete saved trip {title}", { title: d.title })}
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <div
            role="group"
            aria-label={planning ? t("Places along the way") : t("Show on the map")}
            className={`flex gap-1.5 overflow-x-auto pb-1 pr-10 [mask-image:linear-gradient(to_right,#000_calc(100%-2.5rem),transparent)] [scrollbar-width:none] ${fold}`}
          >
            {[
              { id: "all" as const, label: "All places", icon: "other" as const },
              ...PIN_GROUPS,
            ].map((g) => (
              <button
                key={g.id}
                type="button"
                aria-pressed={group === g.id}
                onClick={(e) => {
                  setGroup(g.id);
                  setWorship(undefined);
                  // Brings a chip that is half behind the fade into view.
                  e.currentTarget.scrollIntoView({ block: "nearest", inline: "center" });
                }}
                className="flex min-h-10 shrink-0 items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-800 shadow-sm hover:border-sky-600 aria-pressed:border-sky-800 aria-pressed:bg-sky-800 aria-pressed:text-white"
              >
                <img src={pinIconUrl(g.icon)} alt="" width={24} height={24} />
                {t(g.label)}
              </button>
            ))}
          </div>

          {group === "temples" && (
            <WorshipChips value={worship} onChange={setWorship} className={fold} />
          )}

          {route && along.length > 0 && (
            <section
              aria-labelledby="along-title"
              data-testid="map-along"
              onPointerLeave={(e) => e.pointerType === "mouse" && backToRoute()}
              className={`max-h-[32dvh] overflow-y-auto rounded-3xl border border-slate-200 bg-white p-4 shadow-xl ${
                homeward
                  ? "max-md:fixed max-md:inset-x-3 max-md:bottom-[calc(5rem+env(safe-area-inset-bottom))]"
                  : fold
              }`}
            >
              <h2 id="along-title" className="text-base font-extrabold text-slate-900">
                {t(homeward ? "Places to see on the way home" : "Places along the way")}
              </h2>
              <p className="text-sm text-slate-600">
                {t(
                  homeward
                    ? "Within 10 km of your road, in driving order"
                    : "On your road, in driving order. Side trips are marked.",
                )}
              </p>
              <ul className="mt-2 divide-y divide-slate-100">
                {along.slice(0, homeward ? 60 : allAlong ? undefined : ALONG_SHOWN).map((s) => (
                  <li
                    key={s.id}
                    // Moving, not entering: scrolling the list under a still mouse must not move the map.
                    onPointerMove={(e) => e.pointerType === "mouse" && hoverPlace(s)}
                    className={`-mx-2 flex items-center gap-2 rounded-xl px-2 py-2 transition-colors ${preview?.id === s.id ? "bg-sky-50" : ""}`}
                  >
                    <button
                      type="button"
                      aria-pressed={preview?.id === s.id}
                      aria-label={t("Show {name} on the map", { name: nameOf(s) })}
                      onClick={(e) => {
                        // The mouse already shows the place by hovering; a tap or key press toggles it.
                        const mouse = (e.nativeEvent as PointerEvent).pointerType === "mouse";
                        if (!mouse && preview?.id === s.id) backToRoute();
                        else showPlace(s);
                      }}
                      className="grid size-11 shrink-0 place-items-center rounded-xl hover:bg-sky-100"
                    >
                      <img src={pinIconUrl(pinIcon(s))} alt="" width={32} height={32} />
                    </button>
                    <div className="min-w-0 flex-1">
                      <Link
                        to="/place/$slug"
                        params={{ slug: s.id }}
                        className="block truncate text-sm font-semibold text-slate-900 hover:text-sky-800 hover:underline"
                      >
                        {nameOf(s)}
                      </Link>
                      <p className="text-xs text-slate-600">
                        {getKindLabel(s.dbCategory ?? s.category, lang)} ·{" "}
                        {t("{km} km from start", { km: Math.round(s.alongKm) })}
                      </p>
                      {s.sideTrip && (
                        <p className="text-xs font-semibold text-amber-800">
                          {t("Side trip, {km} km off the route", { km: Math.round(s.offKm) })}
                        </p>
                      )}
                      <StateTag state={s.state} />
                    </div>
                    <button
                      type="button"
                      onClick={() => addStop(s)}
                      disabled={!canAddStop}
                      aria-label={t("Add {name} as a stop", { name: nameOf(s) })}
                      className="flex min-h-10 shrink-0 items-center gap-1 rounded-full border border-sky-700 px-3 text-sm font-bold text-sky-800 hover:bg-sky-50 disabled:opacity-40"
                    >
                      <Plus className="size-4" aria-hidden /> {t("Add stop")}
                    </button>
                  </li>
                ))}
              </ul>
              {!homeward && !allAlong && along.length > ALONG_SHOWN && (
                <button
                  type="button"
                  onClick={() => setAllAlong(true)}
                  className="mt-2 min-h-11 w-full rounded-xl border border-sky-200 text-sm font-bold text-sky-800 hover:bg-sky-50"
                >
                  {t("Show {n} more", { n: along.length - ALONG_SHOWN })}
                </button>
              )}
            </section>
          )}
        </div>

        {picked && (
          <div
            data-testid="map-place"
            className="absolute z-[650] bottom-24 left-3 right-3 rounded-2xl border border-sky-100 bg-white p-4 shadow-2xl md:bottom-6 md:left-auto md:right-20 md:w-80"
          >
            <div className="flex items-start gap-2">
              <div className="min-w-0 flex-1">
                <p className="text-base font-bold text-slate-900">{nameOf(picked)}</p>
                <p className="text-sm text-slate-600">
                  {getKindLabel(picked.dbCategory ?? picked.category, lang)}{" "}
                  <StateTag state={picked.state} />
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPicked(null)}
                aria-label={t("Close")}
                className="grid size-11 shrink-0 place-items-center rounded-xl text-slate-500 hover:bg-slate-100"
              >
                <X className="size-4" />
              </button>
            </div>
            <div className="mt-3 flex gap-2">
              <button
                type="button"
                disabled={!!homeward && planning && !canAddStop}
                onClick={() => {
                  const onWay = homeward && along.find((s) => s.id === picked.id);
                  if (onWay) addStop(onWay);
                  else setEnd({ name: picked.name, lat: picked.latitude, lng: picked.longitude });
                  setPicked(null);
                }}
                className="min-h-11 flex-1 rounded-xl bg-primary px-3 text-sm font-bold text-primary-foreground hover:bg-primary/90"
              >
                {t(homeward && planning ? "Add stop" : "Go here")}
              </button>
              <Link
                to="/place/$slug"
                params={{ slug: picked.id }}
                className="inline-flex min-h-11 flex-1 items-center justify-center rounded-xl border border-sky-200 px-3 text-sm font-bold text-sky-700 hover:bg-sky-50"
              >
                {t("View place")}
              </Link>
            </div>
          </div>
        )}

        {route && homeward && !routing && spots && !along.length && !alreadyHome && (
          <p
            data-testid="map-along-none"
            className="absolute z-[600] bottom-24 left-3 right-3 rounded-2xl border border-slate-200 bg-white p-3 text-sm text-slate-700 shadow-xl md:bottom-6 md:right-auto md:w-[380px]"
          >
            {t("No new places within 10 km of your road home.")}
          </p>
        )}

        {me && !picked && (
          <button
            type="button"
            onClick={() => mapRef.current?.setView([me.lat, me.lng], 15)}
            className={`absolute z-[600] right-3 bottom-48 sm:bottom-28 size-11 rounded-full bg-white shadow-xl flex items-center justify-center text-sky-700 ${homeward && route ? "max-md:hidden" : ""}`}
            aria-label={t("Show my location")}
          >
            <LocateFixed className="size-5" />
          </button>
        )}
      </div>
    </AppShell>
  );
}
