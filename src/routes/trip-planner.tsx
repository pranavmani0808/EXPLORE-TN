import React, { useState, useEffect, useRef, useMemo, useCallback } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { motion, AnimatePresence } from "motion/react";
import {
  MapPin, Navigation, Car, Bike, Footprints, Clock, Route as RouteIcon,
  Plus, X, ChevronDown, Fuel, Wallet, Search, Loader2,
  ArrowRight, Bookmark, RefreshCw, Trash2, CheckCircle2,
  Mountain, Waves, TreePine, Landmark, UtensilsCrossed, Bus,
  Calendar, Timer, LocateFixed, ChevronRight, Star, Info,
  Compass, Home
} from "lucide-react";
import { AppShell } from "@/components/site/app-shell";
import { toast } from "sonner";
import { openLiveDrive } from "@/lib/live-navigation";
import { PlaceQuickDetailsModal } from "@/components/site/place-quick-details-modal";
import {
  CANONICAL_PLACES,
  searchEntities,
  ExplorerPlace,
  PlaceCategory,
} from "@/lib/data/canonical-places";
import { RouteApiRepository, IsolatedRouteResultDTO } from "@/lib/api-client/routes";
import { getPlacesWithinRadius, getPlacesInBand, NearbyPlace } from "@/lib/geo-radius";
import {
  createNewTrip, getActiveTrip, saveActiveTrip, clearActiveTrip,
  addStopToTrip, removeStopFromTrip, estimateFuelCost, formatDuration,
  ActiveTrip, TripStop
} from "@/lib/trip-store";
import { loadTnPlaces, suggestPlaces, type TnPlaceList } from "@/lib/tn-places";
import { savePlaceToCollection, getSavedPlaces } from "@/lib/explorer-gamification";

export const Route = createFileRoute("/trip-planner")({
  head: () => ({
    meta: [
      { title: "Smart Trip Planner — ExplorerTN" },
      { name: "description", content: "Plan your Tamil Nadu road trip with interactive maps, nearby discovery, route calculation and budget estimation." },
    ],
  }),
  component: TripPlannerPage,
});

// ─── Types ────────────────────────────────────────────────────────────────────

interface LocationSuggestion {
  id: string;
  name: string;
  sublabel: string;
  lat: number;
  lng: number;
}

// ─── Well-known city coordinates ──────────────────────────────────────────────
const CITY_COORDS: Record<string, { lat: number; lng: number }> = {
  "Chennai": { lat: 13.0827, lng: 80.2707 },
  "Madurai": { lat: 9.9252, lng: 78.1198 },
  "Coimbatore": { lat: 11.0168, lng: 76.9558 },
  "Ooty": { lat: 11.4102, lng: 76.6950 },
  "Kodaikanal": { lat: 10.2381, lng: 77.4892 },
  "Kanyakumari": { lat: 8.0883, lng: 77.5385 },
  "Thanjavur": { lat: 10.7870, lng: 79.1378 },
  "Trichy": { lat: 10.7905, lng: 78.7047 },
  "Salem": { lat: 11.6643, lng: 78.1460 },
  "Pondicherry": { lat: 11.9416, lng: 79.8083 },
  "Rameswaram": { lat: 9.2876, lng: 79.3129 },
  "Valparai": { lat: 10.3270, lng: 76.9554 },
  "Yercaud": { lat: 11.7753, lng: 78.2093 },
  "Hogenakkal": { lat: 12.1182, lng: 77.7761 },
  "Courtallam": { lat: 8.9395, lng: 77.2776 },
  "Vellore": { lat: 12.9165, lng: 79.1325 },
  "Tirunelveli": { lat: 8.7139, lng: 77.7567 },
};

const CATEGORY_ICONS: Record<string, React.ReactNode> = {
  waterfalls: <Waves className="w-3.5 h-3.5" />,
  hills: <Mountain className="w-3.5 h-3.5" />,
  beaches: <Waves className="w-3.5 h-3.5" />,
  temples: <Landmark className="w-3.5 h-3.5" />,
  heritage: <Landmark className="w-3.5 h-3.5" />,
  trekking: <TreePine className="w-3.5 h-3.5" />,
  food: <UtensilsCrossed className="w-3.5 h-3.5" />,
};
const CATEGORY_EMOJI: Record<string, string> = {
  waterfalls: "💧", hills: "⛰️", beaches: "🏖️", temples: "🛕",
  heritage: "🏛️", trekking: "🥾", food: "🍲", museums: "🏛",
  wildlife: "🌿", adventure: "🧗", lakes: "🏞️",
};
const CAT_COLOR: Record<string, string> = {
  waterfalls: "text-sky-700 bg-sky-100 border-sky-200",
  hills: "text-sky-700 bg-sky-100 border-sky-200",
  beaches: "text-cyan-800 bg-cyan-100 border-cyan-500/30",
  temples: "text-amber-800 bg-amber-100 border-amber-500/30",
  heritage: "text-purple-800 bg-purple-100 border-purple-500/30",
  trekking: "text-lime-800 bg-lime-100 border-lime-500/30",
  food: "text-orange-800 bg-orange-100 border-orange-500/30",
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

function buildSuggestions(query: string, tnPlaces: TnPlaceList | null): LocationSuggestion[] {
  if (!query.trim()) return [];
  const own = searchEntities(query).map((r) => ({
    id: r.id,
    name: r.name,
    sublabel: r.sublabel,
    lat: r.place?.latitude ?? r.area?.latitude ?? 0,
    lng: r.place?.longitude ?? r.area?.longitude ?? 0,
  })).filter((s) => s.lat !== 0);
  return suggestPlaces(query, own, tnPlaces);
}

function catColorClass(cat: string) {
  return CAT_COLOR[cat] || "text-slate-600 bg-sky-50 border-sky-100";
}

// ─── Place Card ───────────────────────────────────────────────────────────────
function NearbyPlaceCard({
  place,
  onAddToTrip,
  onOpenDetails,
  isInTrip,
}: {
  place: NearbyPlace;
  onAddToTrip: (p: NearbyPlace) => void;
  onOpenDetails?: (p: NearbyPlace) => void;
  isInTrip: boolean;
}) {
  const emoji = CATEGORY_EMOJI[place.primaryCategory] || "📍";
  const colorCls = catColorClass(place.primaryCategory);

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="shrink-0 w-56 bg-white border border-sky-100 rounded-2xl overflow-hidden shadow-lg hover:border-sky-300 transition-all group"
    >
      {/* Image area */}
      <div
        className="h-28 bg-gradient-to-br from-sky-100 to-sky-200 relative overflow-hidden cursor-pointer"
        onClick={() => onOpenDetails?.(place)}
      >
        {place.image ? (
          <img
            src={place.image}
            alt={place.canonicalName}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            loading="lazy"
            onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }}
          />
        ) : (
          <div className="flex items-center justify-center h-full text-4xl">{emoji}</div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
        <span className={`absolute top-2 left-2 text-[10px] font-bold px-2 py-0.5 rounded-full border ${colorCls}`}>
          {emoji} {place.primaryCategory}
        </span>
        {place.rating && (
          <span className="absolute top-2 right-2 text-[10px] font-bold text-amber-300 flex items-center gap-0.5 bg-black/50 px-1.5 py-0.5 rounded-full">
            <Star className="w-2.5 h-2.5 fill-amber-400 text-amber-400" /> {place.rating}
          </span>
        )}
      </div>

      {/* Content */}
      <div className="p-3 space-y-2">
        <h4 className="font-bold text-slate-900 text-xs leading-tight line-clamp-2">
          {place.canonicalName || place.name}
        </h4>
        <p className="text-[10px] text-slate-600 line-clamp-2">{place.tagline || place.description}</p>

        {/* Distance badges */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="flex items-center gap-1 text-[10px] text-sky-700 font-semibold bg-sky-100 px-1.5 py-0.5 rounded-full border border-sky-200">
            <Navigation className="w-2.5 h-2.5" /> {place.distanceKm} km
          </span>
          <span className="flex items-center gap-1 text-[10px] text-sky-700 bg-sky-100 px-1.5 py-0.5 rounded-full border border-sky-200">
            <Clock className="w-2.5 h-2.5" /> ~{formatDuration(place.estimatedDriveMins)}
          </span>
        </div>

        {/* Card Actions */}
        <div className="flex items-center gap-1.5 pt-0.5">
          <button
            type="button"
            onClick={() => onOpenDetails?.(place)}
            className="flex-1 py-1.5 rounded-xl text-[11px] font-bold bg-sky-50 border border-sky-100 text-slate-700 hover:text-slate-900 hover:bg-sky-100 transition cursor-pointer"
          >
            Details
          </button>
          <button
            type="button"
            onClick={() => onAddToTrip(place)}
            className={`flex-[1.4] py-1.5 rounded-xl text-[11px] font-bold transition-all flex items-center justify-center gap-1 cursor-pointer ${
              isInTrip
                ? "bg-sky-100 border border-sky-300 text-sky-700"
                : "bg-sky-100 border border-sky-200 text-sky-700 hover:bg-sky-400 hover:text-black hover:border-sky-500"
            }`}
          >
            {isInTrip ? <CheckCircle2 className="w-3 h-3" /> : <Plus className="w-3 h-3" />}
            {isInTrip ? "In Trip" : "Add Stop"}
          </button>
        </div>
      </div>
    </motion.div>
  );
}

// ─── Location Input with autocomplete ─────────────────────────────────────────
function LocationInput({
  label, icon, value, placeholder, onChange, onSelect, suggestions, showDropdown, onFocus, onBlur,
}: {
  label: string;
  icon: React.ReactNode;
  value: string;
  placeholder: string;
  onChange: (v: string) => void;
  onSelect: (s: LocationSuggestion) => void;
  suggestions: LocationSuggestion[];
  showDropdown: boolean;
  onFocus: () => void;
  onBlur: () => void;
}) {
  return (
    <div className="relative">
      <label className="text-[10px] font-mono font-bold text-slate-600 uppercase tracking-widest block mb-1">{label}</label>
      <div className="flex items-center gap-2 bg-sky-50 border border-sky-200 focus-within:border-sky-500 px-3 py-2.5 rounded-xl transition">
        <span className="text-sky-700 shrink-0">{icon}</span>
        <input
          type="text"
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onFocus={onFocus}
          onBlur={() => setTimeout(onBlur, 180)}
          className="w-full bg-transparent text-sm text-slate-900 placeholder-slate-500 focus:outline-none font-medium"
        />
        {value && (
          <button type="button" onClick={() => onChange("")} className="text-slate-600 hover:text-slate-900 shrink-0">
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
      <AnimatePresence>
        {showDropdown && suggestions.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="absolute top-full left-0 right-0 z-50 mt-1 bg-white backdrop-blur-2xl border border-sky-200 rounded-2xl max-h-52 overflow-y-auto shadow-2xl p-1.5 custom-scrollbar"
          >
            {suggestions.map((s) => (
              <button
                key={s.id}
                type="button"
                onMouseDown={() => onSelect(s)}
                className="w-full flex items-center gap-2 px-3 py-2 rounded-xl hover:bg-sky-100 text-left transition cursor-pointer"
              >
                <MapPin className="w-3.5 h-3.5 text-sky-700 shrink-0" />
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-900 truncate">{s.name}</p>
                  <p className="text-[10px] text-slate-600 truncate">{s.sublabel}</p>
                </div>
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────
function TripPlannerPage() {
  // ── Origin / Destination / Hometown state
  const [originText, setOriginText] = useState("");
  const [originCoords, setOriginCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [originName, setOriginName] = useState("");
  const [hometownText, setHometownText] = useState("");
  const [destText, setDestText] = useState("");
  const [destCoords, setDestCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [destName, setDestName] = useState("");

  // Initialize from URL search parameters on mount if provided (e.g. ?dest=Ooty&origin=Chennai)
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const destParam = params.get("destination") || params.get("dest") || params.get("to");
    const originParam = params.get("origin") || params.get("start") || params.get("from");
    const hometownParam = params.get("hometown");

    // No trip in the link: open the plan kept in this browser (e.g. places added on the Explore page).
    const plan = getActiveTrip();
    if (plan && !destParam && !originParam) {
      if (plan.originName) {
        setOriginText(plan.originName);
        setOriginName(plan.originName);
        setOriginCoords({ lat: plan.originLat, lng: plan.originLng });
      }
      if (plan.destinationName) {
        setDestText(plan.destinationName);
        setDestName(plan.destinationName);
        setDestCoords({ lat: plan.destinationLat, lng: plan.destinationLng });
      }
      setExtraStops(plan.stops);
      setTravelMode(plan.travelMode);
      if (plan.travelDate) setTravelDate(plan.travelDate);
      if (plan.departureTime) setDepartureTime(plan.departureTime);
    }

    if (destParam) {
      setDestText(destParam);
      setDestName(destParam);
      const matchedCity = CITY_COORDS[destParam];
      if (matchedCity) {
        setDestCoords(matchedCity);
      } else {
        const found = CANONICAL_PLACES.find((p) => p.name.toLowerCase().includes(destParam.toLowerCase()) || p.canonicalName.toLowerCase().includes(destParam.toLowerCase()));
        if (found) {
          setDestCoords({ lat: found.latitude, lng: found.longitude });
        }
      }
    }

    if (originParam) {
      setOriginText(originParam);
      setOriginName(originParam);
      const matchedCity = CITY_COORDS[originParam];
      if (matchedCity) {
        setOriginCoords(matchedCity);
      }
    }

    if (hometownParam) {
      setHometownText(hometownParam);
    }
  }, []);

  // ── Autocomplete suggestions
  const [tnPlaces, setTnPlaces] = useState<TnPlaceList | null>(null);
  // If the list can't load, the boxes still suggest the site's own places.
  const loadPlaces = () => { loadTnPlaces().then(setTnPlaces, () => {}); };
  const [originSugs, setOriginSugs] = useState<LocationSuggestion[]>([]);
  const [hometownSugs, setHometownSugs] = useState<LocationSuggestion[]>([]);
  const [destSugs, setDestSugs] = useState<LocationSuggestion[]>([]);
  const [showOriginDrop, setShowOriginDrop] = useState(false);
  const [showHometownDrop, setShowHometownDrop] = useState(false);
  const [showDestDrop, setShowDestDrop] = useState(false);

  // ── Selected place for Quick Details Modal
  const [detailsModalPlace, setDetailsModalPlace] = useState<any | null>(null);

  // ── Trip config
  const [travelMode, setTravelMode] = useState<"driving" | "motorcycle" | "walking" | "cycling">("driving");
  const [travelDate, setTravelDate] = useState(() => new Date().toISOString().split("T")[0]);
  const [departureTime, setDepartureTime] = useState("07:00");

  // ── Extra stops
  const [extraStops, setExtraStops] = useState<TripStop[]>([]);
  const [stopText, setStopText] = useState("");
  const [stopSugs, setStopSugs] = useState<LocationSuggestion[]>([]);
  const [showStopDrop, setShowStopDrop] = useState(false);

  // ── Route result
  const [routeResult, setRouteResult] = useState<IsolatedRouteResultDTO | null>(null);
  const [routeLoading, setRouteLoading] = useState(false);
  const [routeError, setRouteError] = useState<string | null>(null);

  // ── Active trip
  const [activeTrip, setActiveTrip] = useState<ActiveTrip | null>(() => getActiveTrip());

  // ── Nearby discovery
  const [nearbyCategory, setNearbyCategory] = useState<PlaceCategory>("all");
  const [exploreRangeKm, setExploreRangeKm] = useState<"50-100" | "100-200" | "200+">("50-100");

  // ── Map
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const leafletMapRef = useRef<any>(null);
  const [mapReady, setMapReady] = useState(false);
  const leafletModRef = useRef<any>(null);
  const markersRef = useRef<any[]>([]);
  const polylineRef = useRef<any>(null);

  // ── Derived: nearby and explore-more places
  const nearbyPlaces = useMemo<NearbyPlace[]>(() => {
    if (!destCoords) return [];
    return getPlacesWithinRadius(
      destCoords.lat, destCoords.lng, 50,
      nearbyCategory === "all" ? undefined : nearbyCategory,
      activeTrip?.stops.map((s) => s.id) || []
    ).slice(0, 30);
  }, [destCoords, nearbyCategory, activeTrip]);

  const explorePlaces = useMemo<NearbyPlace[]>(() => {
    if (!destCoords) return [];
    const [min, max] = exploreRangeKm === "50-100" ? [50, 100] : exploreRangeKm === "100-200" ? [100, 200] : [200, 600];
    return getPlacesInBand(
      destCoords.lat, destCoords.lng, min, max,
      nearbyCategory === "all" ? undefined : nearbyCategory,
      activeTrip?.stops.map((s) => s.id) || []
    ).slice(0, 30);
  }, [destCoords, exploreRangeKm, nearbyCategory, activeTrip]);

  const tripStopIds = useMemo(() => new Set(activeTrip?.stops.map((s) => s.id) || []), [activeTrip]);

  // ── Fuel & cost
  const fuelCost = useMemo(() => {
    if (!routeResult) return 0;
    const vType = travelMode === "motorcycle" ? "bike" : travelMode === "walking" ? "car" : "car";
    return estimateFuelCost(routeResult.distanceKm, vType as any);
  }, [routeResult, travelMode]);

  // ─────────────────────────────────────────────────────
  // Autocomplete handlers
  // ─────────────────────────────────────────────────────
  useEffect(() => {
    setOriginSugs(buildSuggestions(originText, tnPlaces));
  }, [originText, tnPlaces]);

  useEffect(() => {
    setHometownSugs(buildSuggestions(hometownText, tnPlaces));
  }, [hometownText, tnPlaces]);

  useEffect(() => {
    setDestSugs(buildSuggestions(destText, tnPlaces));
  }, [destText, tnPlaces]);

  useEffect(() => {
    setStopSugs(buildSuggestions(stopText, tnPlaces));
  }, [stopText, tnPlaces]);

  const handleSelectHometown = useCallback((s: LocationSuggestion) => {
    setHometownText(s.name);
    setShowHometownDrop(false);
  }, []);

  const handleSelectOrigin = useCallback((s: LocationSuggestion) => {
    setOriginText(s.name);
    setOriginName(s.name);
    setOriginCoords({ lat: s.lat, lng: s.lng });
    setShowOriginDrop(false);
  }, []);

  const handleSelectDest = useCallback((s: LocationSuggestion) => {
    setDestText(s.name);
    setDestName(s.name);
    setDestCoords({ lat: s.lat, lng: s.lng });
    setShowDestDrop(false);
  }, []);

  const handleAddStop = useCallback((s: LocationSuggestion) => {
    const stop: TripStop = {
      id: s.id,
      name: s.name,
      latitude: s.lat,
      longitude: s.lng,
      addedAt: new Date().toISOString(),
    };
    setExtraStops((prev) => prev.some((p) => p.id === s.id) ? prev : [...prev, stop]);
    addStopToTrip(stop);
    setActiveTrip(getActiveTrip());
    setStopText("");
    setShowStopDrop(false);
  }, []);

  // ─────────────────────────────────────────────────────
  // Route Calculation
  // ─────────────────────────────────────────────────────
  const handleCalculateRoute = useCallback(async () => {
    if (!originCoords || !destCoords) {
      toast.error("Please enter both origin and destination.");
      return;
    }
    setRouteLoading(true);
    setRouteError(null);
    try {
      const allStops = [
        { name: originName, latitude: originCoords.lat, longitude: originCoords.lng, state: "Tamil Nadu", country: "India" },
        ...extraStops.map((s) => ({ name: s.name, latitude: s.latitude, longitude: s.longitude, state: "Tamil Nadu", country: "India" })),
        { name: destName, latitude: destCoords.lat, longitude: destCoords.lng, state: "Tamil Nadu", country: "India" },
      ];

      const result = await RouteApiRepository.calculateRoute({
        requestId: `trip-${Date.now()}`,
        origin: allStops[0],
        waypoints: allStops.slice(1, -1),
        destination: allStops[allStops.length - 1],
        travelMode,
      });
      setRouteResult(result);

      // Create / update active trip
      const trip = createNewTrip({
        originName,
        originLat: originCoords.lat,
        originLng: originCoords.lng,
        destinationName: destName,
        destinationLat: destCoords.lat,
        destinationLng: destCoords.lng,
        travelMode,
        travelDate,
        departureTime,
      });
      // Add extra stops
      extraStops.forEach((stop) => addStopToTrip(stop));
      setActiveTrip(getActiveTrip());
      toast.success(`Route calculated: ${result.distanceKm} km · ${formatDuration(result.durationMinutes)} 🗺️`);
    } catch (err: any) {
      setRouteError(err?.message || "Could not calculate route. Please check your locations.");
      toast.error("Route calculation failed.");
    } finally {
      setRouteLoading(false);
    }
  }, [originCoords, destCoords, originName, destName, extraStops, travelMode, travelDate, departureTime]);

  // ─────────────────────────────────────────────────────
  // Map initialization & updates
  // ─────────────────────────────────────────────────────
  useEffect(() => {
    if (typeof window === "undefined") return;
    let map: any;
    (async () => {
      const L = await import("leaflet");
      await import("leaflet/dist/leaflet.css");
      leafletModRef.current = L;
      if (!mapContainerRef.current || leafletMapRef.current) return;

      map = L.map(mapContainerRef.current, { zoomControl: false, attributionControl: false })
        .setView([10.5, 78.5], 7);
      leafletMapRef.current = map;

      try {
        const { getGoogleTileUrl } = await import("@/lib/google-maps-loader");
        const tileUrl = getGoogleTileUrl("roadmap");
        L.tileLayer(tileUrl, { maxZoom: 20 }).addTo(map);
      } catch {
        L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19 }).addTo(map);
      }

      L.control.zoom({ position: "bottomright" }).addTo(map);
      setMapReady(true);
    })();

    return () => {
      if (leafletMapRef.current) {
        leafletMapRef.current.remove();
        leafletMapRef.current = null;
      }
    };
  }, []);

  // Update markers & polyline whenever route or stops change
  useEffect(() => {
    const map = leafletMapRef.current;
    const L = leafletModRef.current;
    if (!map || !L) return;

    // Clear existing
    markersRef.current.forEach((m) => map.removeLayer(m));
    markersRef.current = [];
    if (polylineRef.current) { map.removeLayer(polylineRef.current); polylineRef.current = null; }

    const bounds = L.latLngBounds([]);

    const makeDotIcon = (color: string, label: string) => L.divIcon({
      className: "",
      html: `<div style="position:relative;display:flex;flex-direction:column;align-items:center;">
        <div style="width:16px;height:16px;border-radius:50%;background:${color};border:3px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,0.5);"></div>
        <div style="background:${color};color:#fff;font-size:10px;font-weight:800;padding:2px 7px;border-radius:999px;margin-top:3px;white-space:nowrap;box-shadow:0 2px 6px rgba(0,0,0,0.4);">${label}</div>
      </div>`,
      iconSize: [80, 40],
      iconAnchor: [40, 16],
    });

    if (originCoords) {
      const m = L.marker([originCoords.lat, originCoords.lng], { icon: makeDotIcon("#10b981", `🚦 ${originName || "Start"}`) }).addTo(map);
      markersRef.current.push(m);
      bounds.extend([originCoords.lat, originCoords.lng]);
    }

    extraStops.forEach((stop, idx) => {
      const m = L.marker([stop.latitude, stop.longitude], { icon: makeDotIcon("#f59e0b", `⏸ Stop ${idx + 1}`) }).addTo(map);
      markersRef.current.push(m);
      bounds.extend([stop.latitude, stop.longitude]);
    });

    if (destCoords) {
      const m = L.marker([destCoords.lat, destCoords.lng], { icon: makeDotIcon("#3b82f6", `🏁 ${destName || "Destination"}`) }).addTo(map);
      markersRef.current.push(m);
      bounds.extend([destCoords.lat, destCoords.lng]);
    }

    // Draw polyline
    if (routeResult?.geometry?.coordinates?.length) {
      const coords = routeResult.geometry.coordinates as [number, number][];
      const shadow = L.polyline(coords, { color: "#0f172a", weight: 9, opacity: 0.8 }).addTo(map);
      const line = L.polyline(coords, { color: "#3b82f6", weight: 6, opacity: 1 }).addTo(map);
      polylineRef.current = shadow;
      markersRef.current.push(shadow, line);
      coords.forEach((c) => bounds.extend(c));
    }

    if (bounds.isValid()) {
      map.fitBounds(bounds, { padding: [50, 50], maxZoom: 13 });
    }
  }, [mapReady, originCoords, destCoords, extraStops, routeResult]);

  // ─────────────────────────────────────────────────────
  // Add to trip handler (from nearby section)
  // ─────────────────────────────────────────────────────
  const handleAddNearbyToTrip = useCallback((place: NearbyPlace) => {
    const stop: TripStop = {
      id: place.id,
      name: place.canonicalName || place.name,
      latitude: place.latitude,
      longitude: place.longitude,
      district: place.district,
      category: place.primaryCategory,
      addedAt: new Date().toISOString(),
    };

    setExtraStops((prev) => (prev.some((s) => s.id === place.id) ? prev : [...prev, stop]));

    if (activeTrip) {
      addStopToTrip(stop);
      setActiveTrip(getActiveTrip());
    }

    toast.success(`${place.canonicalName || place.name} added to your trip stops! 📍`);
  }, [activeTrip]);

  const handleRemoveStop = useCallback((stopId: string) => {
    setExtraStops((prev) => prev.filter((s) => s.id !== stopId));
    removeStopFromTrip(stopId);
    setActiveTrip(getActiveTrip());
  }, []);

  const handleClearTrip = useCallback(() => {
    clearActiveTrip();
    setActiveTrip(null);
    setRouteResult(null);
    setExtraStops([]);
    toast.info("Trip cleared.");
  }, []);

  // ─────────────────────────────────────────────────────
  // Quick city select for origin
  // ─────────────────────────────────────────────────────
  const QUICK_CITIES = ["Chennai", "Madurai", "Coimbatore", "Salem", "Trichy"];

  // ─────────────────────────────────────────────────────
  // Category filter pills
  // ─────────────────────────────────────────────────────
  const NEARBY_CATS: { id: PlaceCategory; label: string }[] = [
    { id: "all", label: "All" },
    { id: "waterfalls", label: "💧 Waterfalls" },
    { id: "hills", label: "⛰️ Hill Stations" },
    { id: "beaches", label: "🏖️ Beaches" },
    { id: "trekking", label: "🥾 Trekking" },
    { id: "temples", label: "🛕 Temples" },
    { id: "heritage", label: "🏛️ Historical" },
    { id: "wildlife", label: "🌿 Nature" },
    { id: "adventure", label: "🧗 Adventure" },
    { id: "food", label: "🍲 Food" },
  ];

  return (
    <AppShell>
      <div className="mt-24 min-h-screen bg-sky-50 text-slate-900">
        {/* ── Header ──────────────────────────────────────────── */}
        <div className="bg-white/90 backdrop-blur-xl border-b border-sky-100 px-4 py-3 flex items-center gap-3">
          <Compass className="w-5 h-5 text-sky-700" />
          <div>
            <h1 className="text-sm font-extrabold text-slate-900">Smart Trip Planner</h1>
            <p className="text-[10px] text-slate-600">Plan · Discover · Explore Tamil Nadu</p>
          </div>
          {activeTrip && (
            <div className="ml-auto flex items-center gap-2">
              <span className="text-[10px] font-semibold text-sky-700 bg-sky-100 border border-sky-200 px-2 py-1 rounded-full">
                🗺️ {[activeTrip.originName, activeTrip.destinationName].filter(Boolean).join(" → ") || "My plan"}
              </span>
              <button
                type="button"
                onClick={handleClearTrip}
                className="text-[10px] text-rose-700 hover:text-rose-900 flex items-center gap-1 cursor-pointer"
              >
                <Trash2 className="w-3 h-3" /> Clear
              </button>
            </div>
          )}
        </div>

        <div className="max-w-7xl mx-auto px-4 py-6 space-y-8">
          {/* ── Main Grid: Config + Map ──────────────────────── */}
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
            {/* ── Left Panel: Trip Configuration ─────────────── */}
            <div className="lg:col-span-2 space-y-4">
              <div className="bg-white border border-sky-100 rounded-3xl p-5 space-y-4 shadow-xl">
                <div className="flex items-center gap-2 border-b border-sky-100 pb-3">
                  <RouteIcon className="w-4 h-4 text-sky-700" />
                  <h2 className="font-bold text-sm text-slate-900">Trip Configuration</h2>
                </div>

                {/* Origin */}
                <LocationInput
                  label="Starting Origin"
                  icon={<MapPin className="w-4 h-4" />}
                  value={originText}
                  placeholder="Your city or location..."
                  onChange={(v) => { setOriginText(v); setOriginCoords(null); setOriginName(v); }}
                  onSelect={handleSelectOrigin}
                  suggestions={originSugs}
                  showDropdown={showOriginDrop && originSugs.length > 0}
                  onFocus={() => { loadPlaces(); setShowOriginDrop(true); }}
                  onBlur={() => setShowOriginDrop(false)}
                />

                {/* Quick city select */}
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_CITIES.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => {
                        const coords = CITY_COORDS[c];
                        if (coords) {
                          setOriginText(c);
                          setOriginName(c);
                          setOriginCoords(coords);
                        }
                      }}
                      className={`px-2.5 py-1 rounded-full text-[10px] font-semibold transition cursor-pointer ${
                        originName === c ? "bg-sky-500 text-black" : "bg-sky-50 border border-sky-100 text-slate-600 hover:text-slate-900 hover:bg-sky-100"
                      }`}
                    >
                      {c}
                    </button>
                  ))}
                </div>

                {/* Hometown */}
                <LocationInput
                  label="Hometown (Return Location)"
                  icon={<Home className="w-4 h-4" />}
                  value={hometownText}
                  placeholder="Enter your hometown..."
                  onChange={(v) => setHometownText(v)}
                  onSelect={handleSelectHometown}
                  suggestions={hometownSugs}
                  showDropdown={showHometownDrop && hometownSugs.length > 0}
                  onFocus={() => { loadPlaces(); setShowHometownDrop(true); }}
                  onBlur={() => setShowHometownDrop(false)}
                />

                {/* Destination */}
                <LocationInput
                  label="Destination"
                  icon={<Navigation className="w-4 h-4" />}
                  value={destText}
                  placeholder="Where are you going?"
                  onChange={(v) => { setDestText(v); setDestCoords(null); setDestName(v); }}
                  onSelect={handleSelectDest}
                  suggestions={destSugs}
                  showDropdown={showDestDrop && destSugs.length > 0}
                  onFocus={() => { loadPlaces(); setShowDestDrop(true); }}
                  onBlur={() => setShowDestDrop(false)}
                />

                {/* Extra stops */}
                {extraStops.length > 0 && (
                  <div className="space-y-1.5">
                    {extraStops.map((stop, i) => (
                      <div key={stop.id} className="flex items-center justify-between bg-amber-50 border border-amber-500/25 px-3 py-1.5 rounded-xl text-xs">
                        <span className="flex items-center gap-2 text-amber-800">
                          <span className="w-4 h-4 bg-amber-500 text-black rounded-full flex items-center justify-center text-[9px] font-black">{i + 1}</span>
                          {stop.name}
                        </span>
                        <button type="button" onClick={() => handleRemoveStop(stop.id)} className="text-slate-600 hover:text-rose-700">
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {/* Add stop input */}
                <div className="relative">
                  <LocationInput
                    label="Add Stop (optional)"
                    icon={<Plus className="w-4 h-4" />}
                    value={stopText}
                    placeholder="Add a waypoint stop..."
                    onChange={setStopText}
                    onSelect={handleAddStop}
                    suggestions={stopSugs}
                    showDropdown={showStopDrop && stopSugs.length > 0}
                    onFocus={() => { loadPlaces(); setShowStopDrop(true); }}
                    onBlur={() => setShowStopDrop(false)}
                  />
                </div>

                <p className="text-[10px] text-slate-600">
                  Place names ©{" "}
                  <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer" className="underline">
                    OpenStreetMap contributors
                  </a>
                </p>

                {/* Date & Time */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[10px] font-mono font-bold text-slate-600 uppercase tracking-widest block mb-1">Travel Date</label>
                    <div className="flex items-center gap-2 bg-sky-50 border border-sky-200 px-3 py-2.5 rounded-xl">
                      <Calendar className="w-3.5 h-3.5 text-sky-700" />
                      <input
                        type="date"
                        value={travelDate}
                        onChange={(e) => setTravelDate(e.target.value)}
                        className="bg-transparent text-xs text-slate-900 focus:outline-none w-full"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="text-[10px] font-mono font-bold text-slate-600 uppercase tracking-widest block mb-1">Departure</label>
                    <div className="flex items-center gap-2 bg-sky-50 border border-sky-200 px-3 py-2.5 rounded-xl">
                      <Timer className="w-3.5 h-3.5 text-sky-700" />
                      <input
                        type="time"
                        value={departureTime}
                        onChange={(e) => setDepartureTime(e.target.value)}
                        className="bg-transparent text-xs text-slate-900 focus:outline-none w-full"
                      />
                    </div>
                  </div>
                </div>

                {/* Travel Mode */}
                <div>
                  <label className="text-[10px] font-mono font-bold text-slate-600 uppercase tracking-widest block mb-2">Travel Mode</label>
                  <div className="grid grid-cols-4 gap-2">
                    {([
                      { id: "driving", label: "Car", icon: <Car className="w-4 h-4" /> },
                      { id: "motorcycle", label: "Bike", icon: <Bike className="w-4 h-4" /> },
                      { id: "cycling", label: "Cycle", icon: <Bike className="w-4 h-4" /> },
                      { id: "walking", label: "Walk", icon: <Footprints className="w-4 h-4" /> },
                    ] as const).map((mode) => (
                      <button
                        key={mode.id}
                        type="button"
                        onClick={() => setTravelMode(mode.id)}
                        className={`flex flex-col items-center gap-1 py-2.5 rounded-xl border text-xs font-bold transition cursor-pointer ${
                          travelMode === mode.id
                            ? "bg-sky-500 text-black border-sky-500"
                            : "bg-sky-50 text-slate-600 border-sky-100 hover:bg-sky-100 hover:text-slate-900"
                        }`}
                      >
                        {mode.icon}
                        <span className="text-[10px]">{mode.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Calculate Route */}
                <button
                  type="button"
                  onClick={handleCalculateRoute}
                  disabled={routeLoading || !originText || !destText}
                  className="w-full flex items-center justify-center gap-2 py-3 rounded-2xl bg-sky-500 hover:bg-sky-400 text-black font-extrabold text-sm transition disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-sky-500/25 cursor-pointer"
                >
                  {routeLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RouteIcon className="w-4 h-4" />}
                  {routeLoading ? "Calculating..." : "Calculate Route"}
                </button>

                {routeError && (
                  <p className="text-xs text-rose-700 bg-rose-50 border border-rose-500/30 px-3 py-2 rounded-xl">{routeError}</p>
                )}
              </div>

              {/* ── Route Stats Card ─────────────────────────────── */}
              {routeResult && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-white border border-sky-200 rounded-3xl p-5 space-y-4 shadow-xl"
                >
                  <div className="flex items-center gap-2 border-b border-sky-100 pb-3">
                    <CheckCircle2 className="w-4 h-4 text-sky-700" />
                    <h3 className="font-bold text-sm text-slate-900">Route Summary</h3>
                    <span className="text-[9px] font-mono text-slate-600 ml-auto">via {routeResult.provider?.split(" ")[0] || "OSRM"}</span>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="bg-sky-50 border border-sky-100 rounded-2xl p-3 text-center">
                      <Navigation className="w-4 h-4 text-sky-700 mx-auto mb-1" />
                      <p className="text-[10px] font-mono text-slate-600 uppercase">Distance</p>
                      <p className="text-lg font-black text-sky-700">{routeResult.distanceKm}<span className="text-xs font-bold ml-0.5">km</span></p>
                    </div>
                    <div className="bg-sky-50 border border-sky-100 rounded-2xl p-3 text-center">
                      <Clock className="w-4 h-4 text-sky-700 mx-auto mb-1" />
                      <p className="text-[10px] font-mono text-slate-600 uppercase">Est. Time</p>
                      <p className="text-lg font-black text-sky-700">{formatDuration(routeResult.durationMinutes)}</p>
                    </div>
                    <div className="bg-sky-50 border border-sky-100 rounded-2xl p-3 text-center">
                      <Fuel className="w-4 h-4 text-amber-800 mx-auto mb-1" />
                      <p className="text-[10px] font-mono text-slate-600 uppercase">Fuel Est.</p>
                      <p className="text-lg font-black text-amber-800">₹{fuelCost}</p>
                    </div>
                    <div className="bg-sky-50 border border-sky-100 rounded-2xl p-3 text-center">
                      <MapPin className="w-4 h-4 text-purple-800 mx-auto mb-1" />
                      <p className="text-[10px] font-mono text-slate-600 uppercase">Stops</p>
                      <p className="text-lg font-black text-purple-800">{extraStops.length + 2}</p>
                    </div>
                  </div>

                  {originCoords && destCoords && (
                    <button
                      type="button"
                      data-testid="start-trip"
                      onClick={() =>
                        openLiveDrive(
                          [
                            { name: originName || "Start", lat: originCoords.lat, lng: originCoords.lng },
                            ...extraStops.map((st) => ({ name: st.name, lat: st.latitude, lng: st.longitude })),
                            { name: destName || "Destination", lat: destCoords.lat, lng: destCoords.lng },
                          ],
                          travelMode,
                        )
                      }
                      className="w-full flex items-center justify-center gap-2 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-sm transition shadow-lg shadow-emerald-600/25 cursor-pointer"
                    >
                      <Navigation className="w-4 h-4" /> Start trip · live GPS navigation
                    </button>
                  )}

                  {/* Route line: origin → stops → dest */}
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-xs">
                      <span className="w-5 h-5 rounded-full bg-sky-500 text-black font-bold flex items-center justify-center text-[9px] shrink-0">S</span>
                      <span className="text-sky-700 font-semibold">{originName}</span>
                    </div>
                    {extraStops.map((stop, i) => (
                      <div key={stop.id} className="flex items-center gap-2 text-xs pl-1">
                        <span className="w-3 h-3 border-l-2 border-sky-200 ml-1 mr-1 inline-block" />
                        <span className="w-5 h-5 rounded-full bg-amber-500 text-black font-bold flex items-center justify-center text-[9px] shrink-0">{i + 1}</span>
                        <span className="text-amber-800 font-semibold truncate">{stop.name}</span>
                        <button type="button" onClick={() => handleRemoveStop(stop.id)} className="ml-auto text-slate-500 hover:text-rose-700">
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                    <div className="flex items-center gap-2 text-xs">
                      <span className="w-5 h-5 rounded-full bg-sky-500 text-black font-bold flex items-center justify-center text-[9px] shrink-0">E</span>
                      <span className="text-sky-700 font-semibold">{destName}</span>
                    </div>
                  </div>
                </motion.div>
              )}

              {/* ── Active Trip Stops ────────────────────────────── */}
              {activeTrip && activeTrip.stops.length > 0 && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="bg-white border border-sky-200 rounded-3xl p-4 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <h3 className="font-bold text-xs text-sky-700 flex items-center gap-2">
                      <Bookmark className="w-3.5 h-3.5" /> My Trip Stops ({activeTrip.stops.length})
                    </h3>
                    <button type="button" onClick={handleClearTrip} className="text-[10px] text-slate-600 hover:text-rose-700 flex items-center gap-1">
                      <Trash2 className="w-3 h-3" /> Clear All
                    </button>
                  </div>
                  <div className="space-y-1.5">
                    {activeTrip.stops.map((stop) => (
                      <div key={stop.id} className="flex items-center justify-between bg-sky-50 border border-sky-100 px-3 py-2 rounded-xl text-xs">
                        <span className="text-slate-900 font-medium truncate flex-1">{stop.name}</span>
                        <span className="text-slate-600 text-[10px] ml-2 shrink-0">{stop.district}</span>
                        <button type="button" onClick={() => handleRemoveStop(stop.id)} className="ml-2 text-slate-500 hover:text-rose-700 shrink-0">
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                </motion.div>
              )}
            </div>

            {/* ── Right: Map ──────────────────────────────────── */}
            <div className="lg:col-span-3">
              <div className="rounded-3xl overflow-hidden border border-sky-100 shadow-2xl h-[500px] lg:h-[640px] relative">
                <div ref={mapContainerRef} className="w-full h-full" />
                {!originCoords && !destCoords && !extraStops.length && (
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    <div className="bg-white/90 backdrop-blur-md rounded-2xl px-6 py-4 text-center space-y-2">
                      <MapPin className="w-8 h-8 text-sky-700 mx-auto" />
                      <p className="text-sm font-bold text-slate-900">Enter origin & destination</p>
                      <p className="text-xs text-slate-600">Your route will appear here</p>
                    </div>
                  </div>
                )}
              </div>

              {/* Map tip */}
              {routeResult && (
                <p className="text-[10px] text-slate-600 text-center mt-2 flex items-center justify-center gap-1">
                  <Info className="w-3 h-3" /> Blue line = OSRM road network route · Green = Origin · Blue = Destination
                </p>
              )}
            </div>
          </div>

          {/* ═══════════════════════════════════════════════════════════ */}
          {/* Phase 2 — Nearby Places within 50km                        */}
          {/* ═══════════════════════════════════════════════════════════ */}
          {destCoords && (
            <section className="space-y-4">
              <div className="flex items-center justify-between flex-wrap gap-3">
                <div>
                  <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
                    <span className="text-sky-700">📍</span> Explore Nearby — Within 50 km
                  </h2>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Attractions around <strong className="text-slate-900">{destName}</strong> · {nearbyPlaces.length} places found
                  </p>
                </div>
                {/* Category filter */}
                <div className="flex items-center gap-1.5 overflow-x-auto custom-scrollbar pb-1">
                  {NEARBY_CATS.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setNearbyCategory(c.id)}
                      className={`px-3 py-1 rounded-full text-[11px] font-bold shrink-0 transition cursor-pointer ${
                        nearbyCategory === c.id
                          ? "bg-sky-500 text-black shadow"
                          : "bg-white border border-sky-100 text-slate-600 hover:text-slate-900 hover:bg-sky-100"
                      }`}
                    >
                      {c.label}
                    </button>
                  ))}
                </div>
              </div>

              {nearbyPlaces.length === 0 ? (
                <div className="bg-white border border-sky-100 rounded-2xl p-8 text-center text-slate-600 text-sm">
                  <Mountain className="w-8 h-8 mx-auto mb-2 text-slate-500" />
                  No {nearbyCategory !== "all" ? nearbyCategory : ""} places found within 50km of {destName}.
                  <button type="button" onClick={() => setNearbyCategory("all")} className="block mt-2 text-sky-700 text-xs font-semibold underline mx-auto cursor-pointer">
                    Show all categories
                  </button>
                </div>
              ) : (
                <div className="flex gap-4 overflow-x-auto pb-4 custom-scrollbar">
                  {nearbyPlaces.map((place) => (
                    <NearbyPlaceCard
                      key={place.id}
                      place={place}
                      onAddToTrip={handleAddNearbyToTrip}
                      onOpenDetails={(p) => setDetailsModalPlace(p)}
                      isInTrip={tripStopIds.has(place.id)}
                    />
                  ))}
                </div>
              )}
            </section>
          )}

          {/* ═══════════════════════════════════════════════════════════ */}
          {/* Phase 2 — Explore More: Beyond 50km                        */}
          {/* ═══════════════════════════════════════════════════════════ */}
          {destCoords && (
            <section className="space-y-4">
              <div className="flex items-center justify-between flex-wrap gap-3">
                <div>
                  <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
                    <span className="text-sky-700">🌏</span> Explore More Destinations
                  </h2>
                  <p className="text-xs text-slate-600 mt-0.5">Farther destinations from {destName}</p>
                </div>

                {/* Distance band filter */}
                <div className="flex items-center gap-2">
                  {([
                    { id: "50-100", label: "50–100 km" },
                    { id: "100-200", label: "100–200 km" },
                    { id: "200+", label: "200+ km" },
                  ] as const).map((band) => (
                    <button
                      key={band.id}
                      type="button"
                      onClick={() => setExploreRangeKm(band.id)}
                      className={`px-3 py-1 rounded-full text-[11px] font-bold shrink-0 transition cursor-pointer ${
                        exploreRangeKm === band.id
                          ? "bg-sky-500 text-slate-900 shadow"
                          : "bg-white border border-sky-100 text-slate-600 hover:text-slate-900 hover:bg-sky-100"
                      }`}
                    >
                      {band.label}
                    </button>
                  ))}
                </div>
              </div>

              {explorePlaces.length === 0 ? (
                <div className="bg-white border border-sky-100 rounded-2xl p-8 text-center text-slate-600 text-sm">
                  <Compass className="w-8 h-8 mx-auto mb-2 text-slate-500" />
                  No places found in this range. Try a different distance band.
                  <button
                    type="button"
                    onClick={() => setExploreRangeKm("100-200")}
                    className="block mt-2 text-sky-700 text-xs font-semibold underline mx-auto cursor-pointer"
                  >
                    Expand to 100–200 km
                  </button>
                </div>
              ) : (
                <>
                  <div className="flex gap-4 overflow-x-auto pb-4 custom-scrollbar">
                    {explorePlaces.map((place) => (
                      <NearbyPlaceCard
                        key={place.id}
                        place={place}
                        onAddToTrip={handleAddNearbyToTrip}
                        onOpenDetails={(p) => setDetailsModalPlace(p)}
                        isInTrip={tripStopIds.has(place.id)}
                      />
                    ))}
                  </div>
                  <p className="text-[10px] text-slate-600 text-center">
                    Distances shown are straight-line estimates. Road distances are approximately 28% longer.
                  </p>
                </>
              )}
            </section>
          )}

          {/* ─── Empty state when no dest yet ───────────────────────── */}
          {!destCoords && (
            <div className="bg-white border border-sky-100 rounded-3xl p-12 text-center space-y-4">
              <div className="text-6xl">🗺️</div>
              <h3 className="text-xl font-extrabold text-slate-900">Where do you want to go?</h3>
              <p className="text-slate-600 text-sm max-w-sm mx-auto">
                Enter your origin and destination above. Once you calculate a route, nearby attractions, waterfalls, temples, hill stations and more will appear here.
              </p>
              <div className="flex flex-wrap gap-2 justify-center mt-4">
                {["Ooty", "Kodaikanal", "Madurai", "Kanyakumari", "Valparai", "Rameswaram"].map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => {
                      const coords = CITY_COORDS[d];
                      if (coords) {
                        setDestText(d);
                        setDestName(d);
                        setDestCoords(coords);
                      }
                    }}
                    className="px-4 py-2 bg-sky-50 hover:bg-sky-100 border border-sky-100 hover:border-sky-300 rounded-full text-sm font-semibold text-slate-700 hover:text-sky-700 transition cursor-pointer"
                  >
                    {d}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* ─── Destination Intelligence Quick Details Modal ─── */}
        <PlaceQuickDetailsModal
          place={detailsModalPlace}
          isOpen={!!detailsModalPlace}
          onClose={() => setDetailsModalPlace(null)}
          onToggleTrip={(p) => {
            if (detailsModalPlace) {
              handleAddNearbyToTrip(detailsModalPlace);
            }
          }}
          isAddedToTrip={detailsModalPlace ? tripStopIds.has(detailsModalPlace.id) : false}
        />
      </div>
    </AppShell>
  );
}
