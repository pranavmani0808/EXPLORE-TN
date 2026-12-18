import React, { useState, useEffect, useRef, useMemo } from "react";
import { motion, AnimatePresence, useDragControls } from "motion/react";
import { getGoogleTileUrl } from "@/lib/google-maps-loader";
import {
  MapPin,
  Navigation,
  Compass,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  LocateFixed,
  Car,
  Bike,
  Footprints,
  Coffee,
  Fuel,
  Utensils,
  Hotel,
  Clock,
  Sparkles,
  Check,
  Plus,
  Bookmark,
  Layers,
  Search,
  SlidersHorizontal,
  X,
  Plane,
  Train,
  Bus,
  Info,
  ArrowUpDown,
} from "lucide-react";
import {
  CANONICAL_PLACES,
  GEOGRAPHIC_AREAS,
  GeographicArea,
  getPlacesWithinArea,
  searchEntities,
  resolvePlaceById,
  searchLocations,
  ExplorerPlace,
  PlaceCategory,
  CategorizedSearchResult,
} from "@/lib/data/canonical-places";
import { RouteApiRepository, IsolatedRouteResultDTO, RouteOption } from "@/lib/api-client/routes";
import { RouteStopRecommendationEngine, RouteStopCandidate } from "@/lib/routing/stop-recommendation-engine";
import { getSavedPlaces, savePlaceToCollection, removeSavedPlace } from "@/lib/explorer-gamification";
import {
  getMultiStopJourney,
  MultiModalJourneyResult,
  MultiModalOption,
  CorridorPlace,
  TransitModeType,
} from "@/lib/data/multi-modal-transit";
import { calculateRailwayTrackGeometry, TN_RAILWAY_STATIONS } from "@/lib/data/railway-network-data";
import { useAuthGuard } from "@/lib/auth-guard-context";
import { getUserHomeLocation } from "@/lib/user-location-manager";
import { getPlace } from "@/data/places";
import { toast } from "sonner";
import { openLiveDrive } from "@/lib/live-navigation";
import { escapeHtml } from "@/lib/html-escape";

export type ExtendedTravelMode = "driving" | "flight" | "train" | "bus" | "motorcycle" | "walking" | "cycling";

export interface FullscreenRouteMapProps {
  isOpen?: boolean;
  onClose?: () => void;
  initialOriginPlaceId?: string;
  initialDestinationPlaceId?: string;
  initialTravelMode?: ExtendedTravelMode;
  initialArea?: string;
  initialPlaceId?: string;
  initialStopIds?: string[];
}


// All 38 Tamil Nadu Districts with approximate center coordinates
const TN_DISTRICTS: { name: string; lat: number; lng: number; zoom: number }[] = [
  { name: 'Chennai', lat: 13.0827, lng: 80.2707, zoom: 12 },
  { name: 'Tiruvallur', lat: 13.1436, lng: 79.9068, zoom: 11 },
  { name: 'Chengalpattu', lat: 12.6922, lng: 79.9722, zoom: 11 },
  { name: 'Kancheepuram', lat: 12.8308, lng: 79.7086, zoom: 11 },
  { name: 'Vellore', lat: 12.9165, lng: 79.1325, zoom: 10 },
  { name: 'Ranipet', lat: 12.9279, lng: 79.3328, zoom: 10 },
  { name: 'Tirupattur', lat: 12.4958, lng: 78.5683, zoom: 10 },
  { name: 'Krishnagiri', lat: 12.5266, lng: 78.2139, zoom: 10 },
  { name: 'Dharmapuri', lat: 12.1182, lng: 77.9283, zoom: 10 },
  { name: 'Salem', lat: 11.6643, lng: 78.1460, zoom: 10 },
  { name: 'Namakkal', lat: 11.2183, lng: 78.1673, zoom: 10 },
  { name: 'Erode', lat: 11.3410, lng: 77.7172, zoom: 10 },
  { name: 'Tirupur', lat: 11.1085, lng: 77.3411, zoom: 10 },
  { name: 'Coimbatore', lat: 11.0168, lng: 76.9558, zoom: 11 },
  { name: 'The Nilgiris', lat: 11.4067, lng: 76.6954, zoom: 10 },
  { name: 'Tiruvannamalai', lat: 12.2253, lng: 79.0747, zoom: 10 },
  { name: 'Viluppuram', lat: 11.9396, lng: 79.4927, zoom: 10 },
  { name: 'Villupuram', lat: 11.9396, lng: 79.4927, zoom: 10 },
  { name: 'Kallakurichi', lat: 11.7383, lng: 78.9590, zoom: 10 },
  { name: 'Cuddalore', lat: 11.7480, lng: 79.7714, zoom: 10 },
  { name: 'Ariyalur', lat: 11.1404, lng: 79.0783, zoom: 10 },
  { name: 'Perambalur', lat: 11.2339, lng: 78.8804, zoom: 10 },
  { name: 'Tiruchirappalli', lat: 10.7905, lng: 78.7047, zoom: 11 },
  { name: 'Karur', lat: 10.9601, lng: 78.0766, zoom: 10 },
  { name: 'Dindigul', lat: 10.3624, lng: 77.9695, zoom: 10 },
  { name: 'Theni', lat: 10.0130, lng: 77.4769, zoom: 10 },
  { name: 'Madurai', lat: 9.9252, lng: 78.1198, zoom: 11 },
  { name: 'Sivaganga', lat: 9.8464, lng: 78.4839, zoom: 10 },
  { name: 'Virudhunagar', lat: 9.5839, lng: 77.9628, zoom: 10 },
  { name: 'Tenkasi', lat: 8.9595, lng: 77.3155, zoom: 10 },
  { name: 'Tirunelveli', lat: 8.7139, lng: 77.7567, zoom: 11 },
  { name: 'Thoothukudi', lat: 8.7642, lng: 78.1348, zoom: 10 },
  { name: 'Kanyakumari', lat: 8.0883, lng: 77.5385, zoom: 11 },
  { name: 'Ramanathapuram', lat: 9.3638, lng: 78.8395, zoom: 10 },
  { name: 'Pudukottai', lat: 10.3793, lng: 78.8171, zoom: 10 },
  { name: 'Thanjavur', lat: 10.7870, lng: 79.1378, zoom: 11 },
  { name: 'Nagapattinam', lat: 10.7667, lng: 79.8420, zoom: 10 },
  { name: 'Tiruvarur', lat: 10.7694, lng: 79.6364, zoom: 10 },
  { name: 'Mayiladuthurai', lat: 11.1019, lng: 79.6516, zoom: 10 },
];

const ROUTE_LEG_CACHE = new Map<string, { distanceKm: number; durationMins: number; polyline: [number, number][] }>();

// Canonical id/slug first, then the site's own place pages (e.g. Arupadai Veedu temples),
// then the fuzzy resolver, which falls back to a generic Madurai point for unknown names.
// Category chips shown in the side panel (keep in step with the chip list below).
const SIDEBAR_CATEGORY_IDS = ["temples", "heritage", "waterfalls", "hills", "beaches", "food", "museums", "trekking"];

function resolveRoutePlace(placeId: string): ExplorerPlace {
  const raw = (placeId || "").toLowerCase().trim();
  const known = CANONICAL_PLACES.find((p) => p.id.toLowerCase() === raw || p.slug.toLowerCase() === raw);
  if (known) return known;
  const local = getPlace(placeId);
  // getPlace never returns undefined: unknown names get a made-up place (district "Tamil Nadu",
  // centre of the state). Skip that one so towns like "Chennai" resolve to their real location.
  const isMadeUp = local?.district === "Tamil Nadu";
  if (local && !isMadeUp && Number.isFinite(local.latitude) && Number.isFinite(local.longitude)) {
    return {
      id: local.slug,
      canonicalName: local.name,
      name: local.name,
      slug: local.slug,
      district: local.district,
      state: "Tamil Nadu",
      country: "India",
      latitude: local.latitude,
      longitude: local.longitude,
      categories: [local.category],
      primaryCategory: local.category,
      tagline: local.tagline,
      image: local.image,
      verified: true,
    } as ExplorerPlace;
  }
  return resolvePlaceById(placeId);
}

// The user's saved home town as a route origin, or null when it is not set or not a known place.
export function resolveHomeOrigin(): ExplorerPlace | null {
  const home = getUserHomeLocation();
  if (!home.isConfigured || !home.name) return null;
  const p = resolveRoutePlace(home.name);
  return p.id === `p-${home.name.toLowerCase().trim()}` ? null : p;
}

export function FullscreenRouteMap({
  isOpen = true,
  onClose,
  initialOriginPlaceId,
  initialDestinationPlaceId,
  initialTravelMode = "driving",
  initialArea,
  initialPlaceId,
  initialStopIds,
}: FullscreenRouteMapProps) {
  const { requireAuth } = useAuthGuard();

  // Saved Places Collection State & Sync
  const [savedPlaceIds, setSavedPlaceIds] = useState<Set<string>>(() => {
    return new Set(getSavedPlaces().map((p) => p.id));
  });

  useEffect(() => {
    const handleSavedUpdated = () => {
      setSavedPlaceIds(new Set(getSavedPlaces().map((p) => p.id)));
    };
    window.addEventListener("etn_saved_places_updated", handleSavedUpdated);
    return () => {
      window.removeEventListener("etn_saved_places_updated", handleSavedUpdated);
    };
  }, []);

  const toggleSavePlace = (place: ExplorerPlace) => {
    const isSaved = savedPlaceIds.has(place.id);
    if (isSaved) {
      removeSavedPlace(place.id);
      toast.success(`Removed ${place.canonicalName || place.name} from saved places`);
    } else {
      savePlaceToCollection({
        id: place.id,
        name: place.canonicalName || place.name,
        category: place.primaryCategory || "all",
        district: place.district || "Tamil Nadu",
        imageUrl: place.image,
        rating: place.rating,
        savedAt: new Date().toISOString(),
      });
      toast.success(`Saved ${place.canonicalName || place.name} to collection ⭐`);
    }
  };

  const [isDirectionsFocusMode, setIsDirectionsFocusMode] = useState<boolean>(false);
  const [focusOriginQuery, setFocusOriginQuery] = useState("");

  const handleGetDirections = (place: ExplorerPlace) => {
    setSelectedDestination(place);
    setIsDirectionsFocusMode(true);
    setPanelState("compact");
    if (leafletMapRef.current) {
      leafletMapRef.current.flyTo([place.latitude, place.longitude], 13, { animate: true, duration: 1.2 });
    }
    toast.info(`Please select your starting origin for directions to ${place.canonicalName || place.name} 🧭`);
  };

  // Map Explorer Scope State (GEOGRAPHIC SEARCH vs POI SEARCH)
  const [mapScope, setMapScope] = useState<{
    type: "ALL_TAMIL_NADU" | "CITY" | "DISTRICT" | "DESTINATION_AREA" | "POI";
    areaName: string;
    selectedArea?: GeographicArea | null;
    selectedPOI?: ExplorerPlace | null;
  }>(() => {
    if (initialPlaceId) {
      const p = resolveRoutePlace(initialPlaceId);
      return { type: "POI", areaName: p.district || "Tamil Nadu", selectedPOI: p };
    }
    if (initialArea) {
      const cleanAreaKey = initialArea.toLowerCase().replace(/[-+]/g, " ").trim();
      const areaKey = Object.keys(GEOGRAPHIC_AREAS).find(k => k.toLowerCase() === cleanAreaKey || k.toLowerCase().replace(/[-+]/g, " ") === cleanAreaKey);
      if (areaKey) {
        const area = GEOGRAPHIC_AREAS[areaKey];
        return { type: area.entityType, areaName: area.name, selectedArea: area };
      }
      const displayName = initialArea.replace(/\+/g, " ");
      return { type: "DESTINATION_AREA", areaName: displayName, selectedArea: null };
    }
    return { type: "ALL_TAMIL_NADU", areaName: "Tamil Nadu", selectedArea: GEOGRAPHIC_AREAS["tamil-nadu"] };
  });

  // Opened for one place ("View on Map"): start the side list on that place's category.
  const [activeCategoryFilter, setActiveCategoryFilter] = useState<PlaceCategory>(() => {
    if (!initialPlaceId) return "all";
    const p = resolveRoutePlace(initialPlaceId);
    const cats = [p.primaryCategory, ...(p.categories || [])] as string[];
    return (cats.find((c) => SIDEBAR_CATEGORY_IDS.includes(c)) as PlaceCategory) || "all";
  });
  const [selectedDistrict, setSelectedDistrict] = useState<string | null>(null);
  const [showDistrictPicker, setShowDistrictPicker] = useState(false);
  const [globalQuery, setGlobalQuery] = useState("");
  const [statusMessage, setStatusMessage] = useState<string>("");

  // Origin & Destination Routing State
  const [originQuery, setOriginQuery] = useState("");
  const [destinationQuery, setDestinationQuery] = useState("");
  const [selectedDestination, setSelectedDestination] = useState<ExplorerPlace | null>(() => {
    return initialDestinationPlaceId ? resolveRoutePlace(initialDestinationPlaceId) : null;
  });
  const [selectedOrigin, setSelectedOrigin] = useState<ExplorerPlace | null>(() => {
    // Home town is read from localStorage in the effect below, so server and client first render match.
    return initialOriginPlaceId ? resolveRoutePlace(initialOriginPlaceId) : null;
  });
  const [waypoints, setWaypoints] = useState<ExplorerPlace[]>(() =>
    (initialStopIds || []).filter(Boolean).map((id) => resolveRoutePlace(id))
  );
  const [waypointQuery, setWaypointQuery] = useState("");
  const [excludedStopIds, setExcludedStopIds] = useState<Set<string>>(new Set());
  const [travelMode, setTravelMode] = useState<ExtendedTravelMode>(initialTravelMode || "driving");
  const [selectedTransitOptionId, setSelectedTransitOptionId] = useState<string>("mode-drive");

  // Auto-close Focus Mode Origin Prompt once both Origin & Destination are selected
  useEffect(() => {
    if (selectedOrigin && selectedDestination) {
      setIsDirectionsFocusMode(false);
    }
  }, [selectedOrigin, selectedDestination]);

  // Alternative Routes State
  const [availableRoutes, setAvailableRoutes] = useState<RouteOption[]>([]);
  const [selectedRouteId, setSelectedRouteId] = useState<string>("fastest");

  // Drag Controls & Panel State
  const dragControls = useDragControls();
  const [panelState, setPanelState] = useState<"expanded" | "compact" | "hidden">("expanded");
  const [isCorridorCollapsed, setIsCorridorCollapsed] = useState<boolean>(false);
  const [activePanelTab, setActivePanelTab] = useState<"explore" | "timeline" | "suggestions">("explore");
  const [departureTime, setDepartureTime] = useState<string>("06:00 AM");
  const [searchFocused, setSearchFocused] = useState<"global" | "origin" | "destination" | "header-origin" | "header-destination" | null>(null);
  const [headerOriginQuery, setHeaderOriginQuery] = useState("");
  const [headerDestQuery, setHeaderDestQuery] = useState("");

  // Route Engine Calculation State
  const [routeLoading, setRouteLoading] = useState(false);
  const [routeError, setRouteError] = useState<string | null>(null);
  const [segmentData, setSegmentData] = useState<Array<{ distanceKm: number; durationMins: number; polyline: [number, number][] }>>([]);
  const [flightRoadSegments, setFlightRoadSegments] = useState<{ originRoad?: [number, number][]; destRoad?: [number, number][] }>({});
  const [selectedStopIndex, setSelectedStopIndex] = useState<number>(0);
  const [geoLocating, setGeoLocating] = useState(false);
  const [geoError, setGeoError] = useState<string | null>(null);

  // Map & Search References
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const searchContainerRef = useRef<HTMLDivElement>(null);
  const leafletMapRef = useRef<any>(null);
  const leafletModuleRef = useRef<any>(null);
  const markersRef = useRef<any[]>([]);
  const markersByIdRef = useRef<Record<string, any>>({});
  const polylineGroupRef = useRef<any>(null);
  const activeRequestIdRef = useRef<string>("");
  const [hoveredPlaceId, setHoveredPlaceId] = useState<string | null>(null);
  const [hoveredPlace, setHoveredPlace] = useState<ExplorerPlace | null>(null);

  // Derived list of places in current scope & category filter
  const placesInScope = useMemo(() => {
    let list = getPlacesWithinArea(mapScope.areaName);
    if (activeCategoryFilter !== "all") {
      list = list.filter((p) => p.categories?.includes(activeCategoryFilter) || p.primaryCategory === activeCategoryFilter);
    }
    if (selectedDistrict) {
      list = list.filter((p) => p.district?.toLowerCase() === selectedDistrict.toLowerCase());
    }
    return list;
  }, [mapScope.areaName, activeCategoryFilter, selectedDistrict]);

  // Sync initial props when passed
  useEffect(() => {
    if (initialOriginPlaceId) {
      const p = resolveRoutePlace(initialOriginPlaceId);
      if (p) setSelectedOrigin(p);
    }
    if (initialDestinationPlaceId) {
      const p = resolveRoutePlace(initialDestinationPlaceId);
      if (p) {
        setSelectedDestination(p);
        if (!initialOriginPlaceId) {
          const chosenOrigin = resolveHomeOrigin();
          if (chosenOrigin) {
            setSelectedOrigin(chosenOrigin);
            setIsDirectionsFocusMode(false);
            toast.success(`Generated route from ${chosenOrigin.name} to ${p.canonicalName || p.name} 🚗`);
          } else {
            // No home town saved: open the "Where are you starting your trip from?" prompt.
            setSelectedOrigin(null);
            setIsDirectionsFocusMode(true);
          }
        }
      }
    }
    if (!initialOriginPlaceId && !initialDestinationPlaceId) {
      const home = resolveHomeOrigin();
      if (home) setSelectedOrigin(home);
    }
  }, [initialOriginPlaceId, initialDestinationPlaceId]);

  // Fetch Alternative Routes when Origin/Destination/TravelMode changes
  useEffect(() => {
    if (!selectedOrigin || !selectedDestination) {
      setAvailableRoutes([]);
      setSelectedRouteId("fastest");
      return;
    }

    RouteApiRepository.fetchAlternativeRoutes({
      requestId: `alt-${Date.now()}`,
      origin: {
        latitude: selectedOrigin.latitude,
        longitude: selectedOrigin.longitude,
        name: selectedOrigin.canonicalName || selectedOrigin.name,
      },
      destination: {
        latitude: selectedDestination.latitude,
        longitude: selectedDestination.longitude,
        name: selectedDestination.canonicalName || selectedDestination.name,
      },
      travelMode,
    }).then((routes) => {
      setAvailableRoutes(routes);
      if (routes.length > 0 && !routes.some((r) => r.id === selectedRouteId)) {
        setSelectedRouteId(routes[0].id);
      }
    });
  }, [selectedOrigin, selectedDestination, travelMode]);

  // Click-Away Listener to Close Search Dropdowns
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (searchContainerRef.current && !searchContainerRef.current.contains(event.target as Node)) {
        setSearchFocused(null);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  // Request Client Browser Geolocation for Origin
  const handleUseCurrentLocation = () => {
    if (typeof window === "undefined" || !navigator.geolocation) {
      setGeoError("Geolocation is not supported by your browser.");
      return;
    }
    setGeoLocating(true);
    setGeoError(null);

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        const currentLocPlace: ExplorerPlace = {
          id: "current-location",
          canonicalName: "My Current Location",
          name: "My Current Location",
          slug: "current-location",
          district: "GPS Location",
          state: "Tamil Nadu",
          country: "India",
          latitude,
          longitude,
          categories: ["all"],
          primaryCategory: "all",
          tagline: "User Live GPS Location",
          description: "Live GPS coordinates detected from browser location API.",
          rating: 5.0,
          reviewsCount: 1,
          verified: true,
          source: "Device GPS",
          tags: ["gps"],
        };
        setSelectedOrigin(currentLocPlace);
        setGeoLocating(false);
        toast.success("Live GPS origin set ✓");
      },
      (err) => {
        setGeoLocating(false);
        if (err.code === err.PERMISSION_DENIED) {
          setGeoError("Location permission denied. Please search & select your starting location.");
        } else {
          setGeoError("Unable to retrieve GPS coordinates. Please select your starting origin.");
        }
      },
      { timeout: 10000, enableHighAccuracy: true }
    );
  };

  // Route Stops Array: [Origin, ...Waypoints, Destination]
  const stops: ExplorerPlace[] = useMemo(() => {
    const arr: ExplorerPlace[] = [];
    if (selectedOrigin) arr.push(selectedOrigin);
    arr.push(...waypoints);
    if (selectedDestination) arr.push(selectedDestination);
    return arr;
  }, [selectedOrigin, waypoints, selectedDestination]);

  // Aggregate Total Trip Metrics
  const totalDistanceKm = useMemo(() => {
    return Math.round(segmentData.reduce((acc, seg) => acc + seg.distanceKm, 0) * 10) / 10;
  }, [segmentData]);

  const totalDurationMins = useMemo(() => {
    return segmentData.reduce((acc, seg) => acc + seg.durationMins, 0);
  }, [segmentData]);

  const durationString = useMemo(() => {
    const hrs = Math.floor(totalDurationMins / 60);
    const mins = totalDurationMins % 60;
    if (hrs === 0) return `${mins} min`;
    return `${hrs} hr ${mins} min`;
  }, [totalDurationMins]);

  // Multi-Modal Journey Options & En-Route Corridor Discovery
  const multiModalData: MultiModalJourneyResult | null = useMemo(() => {
    if (!selectedOrigin || !selectedDestination) return null;
    // Every stop counts: origin -> waypoints -> destination, legs added up per mode.
    const journey = getMultiStopJourney(
      stops.map((p) => ({ name: p.canonicalName || p.name, lat: p.latitude, lng: p.longitude }))
    );
    // When driving, the map has the real road route: show its distance and time on the Car card
    // so the card and the route summary agree.
    if (!journey || travelMode !== "driving" || totalDistanceKm <= 0 || totalDurationMins <= 0) return journey;
    return {
      ...journey,
      options: journey.options.map((o) =>
        o.mode !== "car"
          ? o
          : {
              ...o,
              distanceKm: Math.round(totalDistanceKm),
              totalDurationMinutes: totalDurationMins,
              totalDurationText: `${Math.floor(totalDurationMins / 60)}h ${totalDurationMins % 60}m`,
            }
      ),
    };
  }, [selectedOrigin, selectedDestination, stops, travelMode, totalDistanceKm, totalDurationMins]);

  const activeTransitOption = useMemo(() => {
    if (!multiModalData) return null;
    return (
      multiModalData.options.find((opt) => opt.id === selectedTransitOptionId) ||
      multiModalData.options.find((opt) => opt.mode === travelMode) ||
      multiModalData.options[0]
    );
  }, [multiModalData, selectedTransitOptionId, travelMode]);

  // Rest & Meals Stop Recommendation Engine
  const recommendationResult = useMemo(() => {
    if (!selectedOrigin || !selectedDestination || segmentData.length === 0) return null;
    const combinedPolyline = segmentData.flatMap((seg) => seg.polyline || []);
    if (combinedPolyline.length < 2) return null;

    return RouteStopRecommendationEngine.generateRecommendations({
      routePolyline: combinedPolyline,
      totalDistanceKm,
      totalDurationMinutes: totalDurationMins,
      departureTime,
      maxDetourKm: 5.0,
    });
  }, [selectedOrigin, selectedDestination, segmentData, totalDistanceKm, totalDurationMins, departureTime]);

  const handleAddRecommendedStop = (candidate: RouteStopCandidate) => {
    const placeObj: ExplorerPlace = candidate.placeObject || {
      id: candidate.placeId,
      canonicalName: candidate.name,
      name: candidate.name,
      slug: candidate.placeId,
      district: candidate.district,
      state: "Tamil Nadu",
      country: "India",
      latitude: candidate.lat,
      longitude: candidate.lng,
      categories: ["food"],
      primaryCategory: "food",
      tagline: candidate.tagline,
      description: candidate.reason,
      image: "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=800&q=80",
      rating: candidate.rating,
      verified: true,
      source: "Route Stop Engine",
      tags: ["rest-stop", candidate.category],
    };

    setExcludedStopIds((prev) => {
      const next = new Set(prev);
      next.delete(candidate.placeId);
      return next;
    });

    if (!waypoints.some((w) => w.id === placeObj.id)) {
      setWaypoints((prev) => [...prev, placeObj]);
    }
  };

  const handleRemoveRecommendedStop = (placeId: string) => {
    setWaypoints((prev) => prev.filter((w) => w.id !== placeId));
    setExcludedStopIds((prev) => {
      const next = new Set(prev);
      next.add(placeId);
      return next;
    });
  };

  // Calculate Route via Provider-Agnostic Backend Route Engine
  useEffect(() => {
    if (!selectedOrigin || !selectedDestination) {
      setSegmentData([]);
      setRouteLoading(false);
      return;
    }

    const requestId = `route-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
    activeRequestIdRef.current = requestId;
    setRouteLoading(true);
    setRouteError(null);

    const activeRouteOpt = availableRoutes.find((r) => r.id === selectedRouteId);

    // If Train travel mode is selected, render authentic Southern Railway track geometry
    if (travelMode === "train") {
      try {
        const trainTrack = calculateRailwayTrackGeometry(
          { latitude: selectedOrigin.latitude, longitude: selectedOrigin.longitude },
          { latitude: selectedDestination.latitude, longitude: selectedDestination.longitude }
        );

        setSegmentData([
          {
            distanceKm: trainTrack.distanceKm,
            durationMins: trainTrack.durationMins,
            polyline: trainTrack.polyline,
          },
        ]);
        setRouteLoading(false);
        return;
      } catch (e) {
        console.warn("Railway track pathfinder notice, falling back to standard calculation", e);
      }
    }

    if (activeRouteOpt && waypoints.length === 0 && activeRouteOpt.geometry.length > 0) {
      setSegmentData([
        {
          distanceKm: activeRouteOpt.distanceKm,
          durationMins: activeRouteOpt.durationMins,
          polyline: activeRouteOpt.geometry,
        },
      ]);
      setRouteLoading(false);
      return;
    }

    const calculateAllSegments = async () => {
      // If travel mode is flight, fetch real driving road routes for airport transfers
      if (travelMode === "flight" && activeTransitOption?.flightArc) {
        const { from, to } = activeTransitOption.flightArc;
        const originRoadKey = `road:${selectedOrigin.latitude.toFixed(4)},${selectedOrigin.longitude.toFixed(4)}:${from[0].toFixed(4)},${from[1].toFixed(4)}`;
        const destRoadKey = `road:${to[0].toFixed(4)},${to[1].toFixed(4)}:${selectedDestination.latitude.toFixed(4)},${selectedDestination.longitude.toFixed(4)}`;

        let originPolyline: [number, number][] = [[selectedOrigin.latitude, selectedOrigin.longitude], from];
        let destPolyline: [number, number][] = [to, [selectedDestination.latitude, selectedDestination.longitude]];

        try {
          if (ROUTE_LEG_CACHE.has(originRoadKey)) {
            originPolyline = ROUTE_LEG_CACHE.get(originRoadKey)!.polyline;
          } else {
            const origRes = await RouteApiRepository.calculateRoute({
              requestId: `${requestId}-flight-origin`,
              origin: { latitude: selectedOrigin.latitude, longitude: selectedOrigin.longitude, label: selectedOrigin.name },
              destination: { latitude: from[0], longitude: from[1], label: activeTransitOption.originAirport?.name || "Origin Airport" },
              travelMode: "driving",
            });
            if (origRes.geometry?.coordinates?.length) {
              originPolyline = origRes.geometry.coordinates as [number, number][];
              ROUTE_LEG_CACHE.set(originRoadKey, { distanceKm: origRes.summary.distanceKm, durationMins: origRes.summary.durationMins, polyline: originPolyline });
            }
          }
        } catch {
          // Fallback to straight line
        }

        try {
          if (ROUTE_LEG_CACHE.has(destRoadKey)) {
            destPolyline = ROUTE_LEG_CACHE.get(destRoadKey)!.polyline;
          } else {
            const destRes = await RouteApiRepository.calculateRoute({
              requestId: `${requestId}-flight-dest`,
              origin: { latitude: to[0], longitude: to[1], label: activeTransitOption.destAirport?.name || "Dest Airport" },
              destination: { latitude: selectedDestination.latitude, longitude: selectedDestination.longitude, label: selectedDestination.name },
              travelMode: "driving",
            });
            if (destRes.geometry?.coordinates?.length) {
              destPolyline = destRes.geometry.coordinates as [number, number][];
              ROUTE_LEG_CACHE.set(destRoadKey, { distanceKm: destRes.summary.distanceKm, durationMins: destRes.summary.durationMins, polyline: destPolyline });
            }
          }
        } catch {
          // Fallback to straight line
        }

        if (activeRequestIdRef.current === requestId) {
          setFlightRoadSegments({ originRoad: originPolyline, destRoad: destPolyline });
          setRouteLoading(false);
        }
        return;
      }

      const segments: Array<{ distanceKm: number; durationMins: number; polyline: [number, number][] }> = [];

      for (let i = 0; i < stops.length - 1; i++) {
        const origin = stops[i];
        const dest = stops[i + 1];
        const cacheKey = `${origin.latitude.toFixed(4)},${origin.longitude.toFixed(4)}:${dest.latitude.toFixed(4)},${dest.longitude.toFixed(4)}:${travelMode}`;

        if (ROUTE_LEG_CACHE.has(cacheKey)) {
          segments.push(ROUTE_LEG_CACHE.get(cacheKey)!);
          continue;
        }

        try {
          const res: IsolatedRouteResultDTO = await RouteApiRepository.calculateRoute({
            requestId,
            origin: { latitude: origin.latitude, longitude: origin.longitude, label: origin.canonicalName || origin.name },
            destination: { latitude: dest.latitude, longitude: dest.longitude, label: dest.canonicalName || dest.name },
            travelMode,
          });

          if (activeRequestIdRef.current !== requestId) return;

          const segInfo = {
            distanceKm: res.summary.distanceKm,
            durationMins: res.summary.durationMins,
            polyline: res.geometry.coordinates as [number, number][],
          };

          ROUTE_LEG_CACHE.set(cacheKey, segInfo);
          segments.push(segInfo);
        } catch (err: any) {
          if (activeRequestIdRef.current !== requestId) return;
          setRouteError(err?.message || "Road route unavailable. Could not calculate road network geometry.");
          setRouteLoading(false);
          return;
        }
      }

      if (activeRequestIdRef.current === requestId) {
        setSegmentData(segments);
        setRouteLoading(false);
      }
    };

    calculateAllSegments();
  }, [selectedOrigin, selectedDestination, waypoints, travelMode, selectedRouteId, availableRoutes, activeTransitOption]);

  // Leaflet Map Initialization & Scope Lifecycle
  useEffect(() => {
    if (typeof window === "undefined" || !mapContainerRef.current) return;

    let isMounted = true;

    async function initMap() {
      const L = await import("leaflet");
      await import("leaflet/dist/leaflet.css");

      if (!isMounted || !mapContainerRef.current) return;
      leafletModuleRef.current = L;

      delete (L.Icon.Default.prototype as any)._getIconUrl;
      L.Icon.Default.mergeOptions({
        iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
        shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
      });

      if (!leafletMapRef.current) {
        const map = L.map(mapContainerRef.current, {
          center: [10.8, 78.7],
          zoom: 7,
          zoomControl: false,
          attributionControl: false,
        });

        L.tileLayer(getGoogleTileUrl("roadmap"), {
          maxZoom: 19,
          subdomains: "abcd",
        }).addTo(map);

        leafletMapRef.current = map;
        polylineGroupRef.current = L.layerGroup().addTo(map);

        requestAnimationFrame(() => {
          map.invalidateSize();
        });
      }

      renderMapElements();
    }

    initMap();

    return () => {
      isMounted = false;
      if (leafletMapRef.current) {
        leafletMapRef.current.remove();
        leafletMapRef.current = null;
      }
    };
  }, []);

  // ResizeObserver for Container Sizing
  useEffect(() => {
    if (typeof window === "undefined" || !mapContainerRef.current) return;

    const invalidate = () => {
      if (leafletMapRef.current) {
        requestAnimationFrame(() => {
          leafletMapRef.current?.invalidateSize();
        });
      }
    };

    const resizeObserver = new ResizeObserver(() => {
      invalidate();
    });

    resizeObserver.observe(mapContainerRef.current);
    window.addEventListener("resize", invalidate);

    return () => {
      resizeObserver.disconnect();
      window.removeEventListener("resize", invalidate);
    };
  }, []);

  // Render Map Markers & Geometry based on Scope / Active Route
  const renderMapElements = () => {
    const map = leafletMapRef.current;
    const L = leafletModuleRef.current;
    const polylineGroup = polylineGroupRef.current;

    if (!map || !L || !polylineGroup) return;

    markersRef.current.forEach((m) => map.removeLayer(m));
    markersRef.current = [];
    markersByIdRef.current = {};
    polylineGroup.clearLayers();

    const bounds = L.latLngBounds([]);

    // CASE A: Active Route Engine Mode (Origin & Destination selected)
    if (selectedOrigin && selectedDestination && stops.length > 1) {
      // 1. Origin & Destination Pins
      stops.forEach((place, idx) => {
        bounds.extend([place.latitude, place.longitude]);

        const numberLabel = idx === 0 ? "START" : idx === stops.length - 1 ? "END" : `${idx}`;
        const isSelected = idx === selectedStopIndex;
        const pinBg = isSelected ? "#2563eb" : idx === 0 ? "#0284c7" : "#0f172a";

        const customIcon = L.divIcon({
          className: `custom-route-pin-${place.id}`,
          html: `
            <div style="position: relative; display: flex; align-items: center; justify-content: center; cursor: pointer;">
              ${isSelected ? '<span style="position: absolute; width: 42px; height: 42px; border-radius: 50%; background: rgba(16,185,129,0.35); animation: ping 1.5s infinite;"></span>' : ''}
              <div style="
                background: ${pinBg};
                color: #ffffff;
                border: 2px solid ${isSelected ? '#6ee7b7' : '#38bdf8'};
                font-weight: 800;
                font-size: 11px;
                padding: 4px 10px;
                border-radius: 9999px;
                box-shadow: 0 4px 14px rgba(0,0,0,0.6);
                white-space: nowrap;
                display: flex;
                align-items: center;
                gap: 4px;
              ">
                <span style="width: 7px; height: 7px; border-radius: 50%; background: ${isSelected ? '#000000' : '#10b981'};"></span>
                ${escapeHtml(numberLabel)} · ${escapeHtml(place.canonicalName || place.name)}
              </div>
            </div>
          `,
          iconSize: [140, 28],
          iconAnchor: [70, 14],
        });

        const marker = L.marker([place.latitude, place.longitude], { icon: customIcon }).addTo(map);

        marker.bindPopup(`
          <div style="font-family: system-ui, sans-serif; width: 220px; color: #fff;">
            <strong style="font-size: 14px; display: block; color: #34d399;">${escapeHtml(place.canonicalName || place.name)}</strong>
            <span style="font-size: 11px; color: #a1a1aa;">${escapeHtml(place.district)} District</span>
            <p style="font-size: 12px; margin: 4px 0; color: #e4e4e7;">${escapeHtml(place.tagline || place.description)}</p>
          </div>
        `, { className: "custom-mapcn-popup-window" });

        marker.on("click", () => {
          setSelectedStopIndex(idx);
          map.flyTo([place.latitude, place.longitude], 12, { animate: true });
        });

        markersRef.current.push(marker);
      });

      // 2. Flight Arc Rendering if mode is Flight
      if (travelMode === "flight" && activeTransitOption?.flightArc) {
        const { from, to } = activeTransitOption.flightArc;
        bounds.extend(from);
        bounds.extend(to);

        // Generate curved quadratic arc coordinates between airports
        const arcPoints: [number, number][] = [];
        const stepsCount = 40;
        const midLat = (from[0] + to[0]) / 2 + 0.55; // bow curve outwards
        const midLng = (from[1] + to[1]) / 2 - 0.45;

        for (let i = 0; i <= stepsCount; i++) {
          const t = i / stepsCount;
          const lat = (1 - t) * (1 - t) * from[0] + 2 * (1 - t) * t * midLat + t * t * to[0];
          const lng = (1 - t) * (1 - t) * from[1] + 2 * (1 - t) * t * midLng + t * t * to[1];
          arcPoints.push([lat, lng]);
        }

        // Casing and animated flight arc
        L.polyline(arcPoints, {
          color: "#0f172a",
          weight: 7,
          opacity: 0.9,
          lineJoin: "round",
        }).addTo(polylineGroup);

        L.polyline(arcPoints, {
          color: "#38bdf8",
          weight: 4,
          dashArray: "8, 8",
          opacity: 0.95,
          lineJoin: "round",
        }).addTo(polylineGroup);

        // Airport transfer road lines (Real road geometry from airport to final destination via OSRM)
        const originRoadPts = flightRoadSegments.originRoad || [[selectedOrigin.latitude, selectedOrigin.longitude], from];
        const destRoadPts = flightRoadSegments.destRoad || [to, [selectedDestination.latitude, selectedDestination.longitude]];

        // Road route: Origin -> Origin Airport
        L.polyline(originRoadPts, {
          color: "#0f172a",
          weight: 6,
          opacity: 0.9,
          lineJoin: "round",
        }).addTo(polylineGroup);
        L.polyline(originRoadPts, {
          color: "#f59e0b",
          weight: 4,
          dashArray: "6, 6",
          opacity: 0.95,
          lineJoin: "round",
        }).addTo(polylineGroup);

        // Road route: Arrival Airport -> Final Destination (e.g. Madurai Airport to Virudhunagar)
        L.polyline(destRoadPts, {
          color: "#0f172a",
          weight: 6,
          opacity: 0.9,
          lineJoin: "round",
        }).addTo(polylineGroup);
        L.polyline(destRoadPts, {
          color: "#10b981", // Emerald road route to destination
          weight: 4,
          opacity: 0.95,
          lineJoin: "round",
        }).addTo(polylineGroup);

        destRoadPts.forEach((pt) => bounds.extend(pt));
        originRoadPts.forEach((pt) => bounds.extend(pt));

        // Arrival Airport Transfer Badge / Marker
        if (activeTransitOption.destAirport) {
          const destAirport = activeTransitOption.destAirport;
          const airportIcon = L.divIcon({
            className: `custom-airport-pin-${destAirport.code}`,
            html: `
              <div style="position: relative; display: flex; align-items: center; justify-content: center; cursor: pointer;">
                <div style="
                  background: #0284c7;
                  color: #ffffff;
                  border: 2px solid #38bdf8;
                  font-weight: 800;
                  font-size: 10px;
                  padding: 3px 8px;
                  border-radius: 9999px;
                  box-shadow: 0 4px 14px rgba(0,0,0,0.7);
                  white-space: nowrap;
                  display: flex;
                  align-items: center;
                  gap: 4px;
                ">
                  <span>✈️</span>
                  <span>${escapeHtml(destAirport.code)} Airport ➔ Road to ${escapeHtml(selectedDestination.canonicalName || selectedDestination.name)}</span>
                </div>
              </div>
            `,
            iconSize: [220, 24],
            iconAnchor: [110, 12],
          });
          const airportMarker = L.marker(to, { icon: airportIcon }).addTo(map);
          airportMarker.bindPopup(`
            <div style="font-family: system-ui, sans-serif; width: 220px; color: #fff;">
              <strong style="font-size: 13px; display: block; color: #38bdf8;">${escapeHtml(destAirport.name)} (${escapeHtml(destAirport.code)})</strong>
              <p style="font-size: 11px; margin: 4px 0; color: #94a3b8;">Flight Arrival Hub</p>
              <p style="font-size: 11px; color: #34d399; font-weight: bold;">🚗 Continues via Highway to ${escapeHtml(selectedDestination.canonicalName || selectedDestination.name)}</p>
            </div>
          `, { className: "custom-mapcn-popup-window" });
          markersRef.current.push(airportMarker);
        }
      } else {
        // Road / Train / Bus Polylines
        const routeColor = travelMode === "train" ? "#f59e0b" : travelMode === "bus" ? "#06b6d4" : "#10b981";
        const dashPattern = travelMode === "train" ? "10, 8" : undefined;

        // Draw segmented OSRM road routes if available, or fallback to straight connector
        if (segmentData.length > 0) {
          segmentData.forEach((seg, idx) => {
            if (seg.polyline && seg.polyline.length > 0) {
              const isSelectedLeg = idx === selectedStopIndex;

              L.polyline(seg.polyline, {
                color: "#0f172a",
                weight: isSelectedLeg ? 10 : 7,
                opacity: 0.85,
                lineJoin: "round",
              }).addTo(polylineGroup);

              L.polyline(seg.polyline, {
                color: isSelectedLeg ? "#38bdf8" : routeColor,
                weight: isSelectedLeg ? 7 : 5,
                dashArray: dashPattern,
                opacity: 0.95,
                lineJoin: "round",
              }).addTo(polylineGroup);

              seg.polyline.forEach((pt) => bounds.extend(pt));
            }
          });

          // If Train mode is active, render intermediate Southern Railway station markers along the tracks
          if (travelMode === "train" && segmentData[0]?.polyline) {
            const trackPoints = segmentData[0].polyline;
            // The points between origin (first) and destination (last) are the authentic railway stations
            const stationPoints = trackPoints.slice(1, trackPoints.length - 1);

            stationPoints.forEach((coord, idx) => {
              // Find matching station info
              const matchedStation = Object.values(TN_RAILWAY_STATIONS).find(
                (st) => Math.hypot(st.latitude - coord[0], st.longitude - coord[1]) < 0.08
              );

              const stationName = matchedStation ? `${matchedStation.name} (${matchedStation.code})` : `Railway Junction #${idx + 1}`;
              const divisionName = matchedStation ? `${matchedStation.division} Division` : "Southern Railway";

              const stationIcon = L.divIcon({
                className: "custom-station-pin",
                html: `
                  <div style="position: relative; display: flex; flex-direction: column; align-items: center; cursor: pointer;">
                    <div style="
                      background: #f59e0b;
                      color: #451a03;
                      border: 2px solid #ffffff;
                      border-radius: 9999px;
                      width: 22px;
                      height: 22px;
                      display: flex;
                      align-items: center;
                      justify-content: center;
                      font-size: 11px;
                      box-shadow: 0 2px 8px rgba(0,0,0,0.4);
                    ">
                      🚂
                    </div>
                  </div>
                `,
                iconSize: [22, 22],
                iconAnchor: [11, 11],
              });

              const stMarker = L.marker(coord, { icon: stationIcon }).addTo(map);
              stMarker.bindPopup(`
                <div style="font-family: system-ui, sans-serif; width: 220px; color: #fff;">
                  <strong style="font-size: 13px; display: block; color: #f59e0b;">${escapeHtml(stationName)}</strong>
                  <p style="font-size: 11px; margin: 4px 0; color: #94a3b8;">${escapeHtml(divisionName)} · Southern Railway</p>
                  <p style="font-size: 11px; color: #38bdf8;">Mainline Rail Track Node</p>
                </div>
              `, { className: "custom-mapcn-popup-window" });
              markersRef.current.push(stMarker);
            });
          }
        } else if (activeTransitOption?.routePolyline && activeTransitOption.routePolyline.length > 1) {
          L.polyline(activeTransitOption.routePolyline, {
            color: "#0f172a",
            weight: 7,
            opacity: 0.85,
          }).addTo(polylineGroup);
          L.polyline(activeTransitOption.routePolyline, {
            color: routeColor,
            weight: 5,
            dashArray: dashPattern,
            opacity: 0.95,
          }).addTo(polylineGroup);
          activeTransitOption.routePolyline.forEach((pt) => bounds.extend(pt));
        } else if (stops.length > 1) {
          // Direct fallback connecting stops so the route line is ALWAYS visible on the map
          const fallbackPoints: [number, number][] = stops.map((s) => [s.latitude, s.longitude]);
          L.polyline(fallbackPoints, {
            color: "#0f172a",
            weight: 7,
            opacity: 0.85,
          }).addTo(polylineGroup);
          L.polyline(fallbackPoints, {
            color: routeColor,
            weight: 5,
            dashArray: "6, 6",
            opacity: 0.95,
          }).addTo(polylineGroup);
          fallbackPoints.forEach((pt) => bounds.extend(pt));
        }
      }

      // 3. En-Route Corridor Places Markers (Places that cover the route!)
      if (multiModalData?.corridorPlaces && multiModalData.corridorPlaces.length > 0) {
        multiModalData.corridorPlaces.forEach((poi) => {
          bounds.extend([poi.latitude, poi.longitude]);

          const isAlreadyWaypoint = waypoints.some((w) => w.id === poi.id);
          const categoryColor =
            poi.primaryCategory === "temples" ? "#f59e0b" :
            poi.primaryCategory === "waterfalls" ? "#38bdf8" :
            poi.primaryCategory === "beaches" ? "#06b6d4" :
            poi.primaryCategory === "heritage" ? "#a78bfa" :
            poi.primaryCategory === "hills" ? "#4ade80" :
            poi.primaryCategory === "food" ? "#fb923c" :
            "#f59e0b";

          // Sleek route point dot marker (clean point effect, avoids clumsy text labels across the route corridor)
          const corridorPin = L.divIcon({
            className: `custom-corridor-point-${poi.id}`,
            html: `
              <div style="position: relative; display: flex; align-items: center; justify-content: center; cursor: pointer;">
                <span style="position: absolute; width: 22px; height: 22px; border-radius: 50%; background: ${isAlreadyWaypoint ? 'rgba(16,185,129,0.35)' : 'rgba(245,158,11,0.25)'}; animation: ping 2s cubic-bezier(0, 0, 0.2, 1) infinite;"></span>
                <div style="
                  width: 14px;
                  height: 14px;
                  border-radius: 50%;
                  background: ${isAlreadyWaypoint ? '#10b981' : categoryColor};
                  border: 2px solid #ffffff;
                  box-shadow: 0 0 0 2px ${isAlreadyWaypoint ? 'rgba(16,185,129,0.7)' : 'rgba(245,158,11,0.6)'}, 0 2px 8px rgba(0,0,0,0.6);
                  display: flex;
                  align-items: center;
                  justify-content: center;
                  transition: transform 0.2s ease;
                ">
                  <div style="width: 4px; height: 4px; border-radius: 50%; background: #ffffff;"></div>
                </div>
              </div>
            `,
            iconSize: [24, 24],
            iconAnchor: [12, 12],
          });

          const poiMarker = L.marker([poi.latitude, poi.longitude], {
            icon: corridorPin,
            zIndexOffset: 600,
          }).addTo(map);

          poiMarker.bindPopup(`
            <div style="font-family: system-ui, sans-serif; width: 230px; color: #fff; padding: 2px;">
              <div style="display: flex; align-items: center; justify-content: space-between; gap: 4px; margin-bottom: 2px;">
                <strong style="font-size: 13px; color: #fde047;">${escapeHtml(poi.canonicalName || poi.name)}</strong>
                <span style="font-size: 9px; font-weight: 800; background: rgba(234,179,8,0.2); color: #fde047; padding: 2px 6px; border-radius: 999px; border: 1px solid rgba(234,179,8,0.4);">
                  +${escapeHtml(poi.detourKm)} km Detour
                </span>
              </div>
              <span style="font-size: 10px; color: #94a3b8; display: block;">${escapeHtml(poi.district)} District · Near ${escapeHtml(poi.highwayNear)}</span>
              <p style="font-size: 11px; margin: 4px 0 8px 0; color: #e2e8f0; line-height: 1.35;">${escapeHtml(poi.tagline || poi.description)}</p>
              
              <button
                onclick="window.dispatchEvent(new CustomEvent('add-corridor-stop-event', { detail: ${escapeHtml(JSON.stringify(poi.id))} }))"
                style="width: 100%; padding: 6px 10px; border-radius: 8px; background: ${isAlreadyWaypoint ? 'rgba(16,185,129,0.3)' : 'rgba(16,185,129,0.9)'}; border: 1px solid #34d399; color: ${isAlreadyWaypoint ? '#34d399' : '#000'}; font-size: 11px; font-weight: 800; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 4px;"
              >
                ${isAlreadyWaypoint ? '✓ Added to Route Stops' : '+ Add to Trip Itinerary'}
              </button>
            </div>
          `, { className: "custom-mapcn-popup-window" });

          poiMarker.on("click", () => {
            if (leafletMapRef.current) {
              leafletMapRef.current.flyTo([poi.latitude, poi.longitude], 14, { animate: true, duration: 1 });
            }
            poiMarker.openPopup();
          });

          markersRef.current.push(poiMarker);
          markersByIdRef.current[poi.id] = poiMarker;
        });
      }

      if (bounds.isValid()) {
        map.fitBounds(bounds, window.innerWidth < 640
          ? { paddingTopLeft: [24, 290], paddingBottomRight: [24, window.innerHeight * 0.4 + 24], maxZoom: 14 }
          : { paddingTopLeft: [420, 100], paddingBottomRight: [80, 80], maxZoom: 14 });
      }
      return;
    }

    // CASE B: Geographic Scope / POI Area Exploration Mode
    placesInScope.forEach((place) => {
      bounds.extend([place.latitude, place.longitude]);

      const isSelectedPOI = mapScope.type === "POI" && mapScope.selectedPOI?.id === place.id;
      const categoryColor =
        place.primaryCategory === "temples" ? "#f59e0b" :
        place.primaryCategory === "waterfalls" ? "#38bdf8" :
        place.primaryCategory === "beaches" ? "#06b6d4" :
        place.primaryCategory === "heritage" ? "#a78bfa" :
        place.primaryCategory === "hills" ? "#4ade80" :
        place.primaryCategory === "food" ? "#fb923c" :
        "#10b981";

      // Minimal dot pin — no text label, just a clean circle
      const dotIcon = L.divIcon({
        className: `custom-dot-pin-${place.id}`,
        html: `
          <div style="position: relative; display: flex; align-items: center; justify-content: center; cursor: pointer;">
            ${isSelectedPOI ? '<span style="position: absolute; width: 28px; height: 28px; border-radius: 50%; background: rgba(16,185,129,0.35); animation: ping 1.5s infinite;"></span>' : ''}
            <div style="
              width: ${isSelectedPOI ? '14px' : '10px'};
              height: ${isSelectedPOI ? '14px' : '10px'};
              border-radius: 50%;
              background: ${isSelectedPOI ? '#10b981' : categoryColor};
              border: 2px solid ${isSelectedPOI ? '#6ee7b7' : 'rgba(255,255,255,0.55)'};
              box-shadow: 0 2px 8px rgba(0,0,0,0.55);
              transition: transform 0.15s ease;
            "></div>
          </div>
        `,
        iconSize: [20, 20],
        iconAnchor: [10, 10],
      });

      const marker = L.marker([place.latitude, place.longitude], {
        icon: dotIcon,
        zIndexOffset: isSelectedPOI ? 2000 : 1000,
      }).addTo(map);

      // Attach a lightweight tooltip that shows the place name on hover
      const categoryEmoji =
        place.primaryCategory === "temples" ? "🛕" :
        place.primaryCategory === "waterfalls" ? "💧" :
        place.primaryCategory === "beaches" ? "🏖️" :
        place.primaryCategory === "heritage" ? "🏛️" :
        place.primaryCategory === "hills" ? "⛰️" :
        place.primaryCategory === "food" ? "🍲" : "📍";

      marker.bindTooltip(
        `<div style="font-family:system-ui,sans-serif;font-size:12px;font-weight:700;color:#fff;background:#121821cc;padding:4px 10px;border-radius:999px;border:1px solid rgba(255,255,255,0.18);white-space:nowrap;box-shadow:0 2px 12px rgba(0,0,0,0.5);">${categoryEmoji} ${escapeHtml(place.canonicalName || place.name)}</div>`,
        {
          permanent: false,
          direction: "top",
          offset: [0, -10],
          className: "etn-minimal-tooltip",
          opacity: 1,
        }
      );

      const isSaved = savedPlaceIds.has(place.id);

      marker.bindPopup(`
        <div style="font-family: system-ui, -apple-system, sans-serif; width: 250px; color: #ffffff; padding: 4px;">
          <strong style="font-size: 15px; color: #34d399; display: block; margin-bottom: 2px;">${escapeHtml(place.canonicalName || place.name)}</strong>
          <span style="font-size: 11px; color: #a1a1aa;">${escapeHtml(place.primaryCategory?.toUpperCase())} · ${escapeHtml(place.district)} District</span>
          <p style="font-size: 12px; margin: 6px 0; color: #d4d4d8; line-height: 1.4;">${escapeHtml(place.tagline || place.description)}</p>
          
          <div style="display: flex; gap: 6px; margin-top: 10px;">
            <button
              onclick="window.dispatchEvent(new CustomEvent('directions-place-event', { detail: ${escapeHtml(JSON.stringify(place.id))} }))"
              style="flex: 1; padding: 6px; border-radius: 8px; background: rgba(59,130,246,0.25); border: 1px solid rgba(59,130,246,0.5); color: #60a5fa; font-size: 11px; font-weight: 700; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 4px;"
            >
              🧭 Directions
            </button>
            <button
              onclick="window.dispatchEvent(new CustomEvent('save-place-event', { detail: ${escapeHtml(JSON.stringify(place.id))} }))"
              style="flex: 1; padding: 6px; border-radius: 8px; background: ${isSaved ? 'rgba(16,185,129,0.3)' : 'rgba(255,255,255,0.1)'}; border: 1px solid ${isSaved ? 'rgba(16,185,129,0.6)' : 'rgba(255,255,255,0.2)'}; color: ${isSaved ? '#34d399' : '#e4e4e7'}; font-size: 11px; font-weight: 700; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 4px;"
            >
              ${isSaved ? '★ Saved' : '🔖 Save'}
            </button>
          </div>

          <div style="display: flex; gap: 6px; margin-top: 6px;">
            ${selectedOrigin && selectedDestination ? `
              <button
                onclick="window.dispatchEvent(new CustomEvent('add-corridor-stop-event', { detail: ${escapeHtml(JSON.stringify(place.id))} }))"
                style="flex: 1; padding: 5px; border-radius: 6px; background: rgba(245,158,11,0.2); border: 1px solid rgba(245,158,11,0.5); color: #fde047; font-size: 10px; font-weight: 700; cursor: pointer;"
              >
                + Stop
              </button>
            ` : ''}
            <button
              onclick="window.dispatchEvent(new CustomEvent('set-origin-event', { detail: ${escapeHtml(JSON.stringify(place.id))} }))"
              style="flex: 1; padding: 5px; border-radius: 6px; background: rgba(16,185,129,0.15); border: 1px solid rgba(16,185,129,0.3); color: #a7f3d0; font-size: 10px; font-weight: 600; cursor: pointer;"
            >
              + Origin
            </button>
            <button
              onclick="window.dispatchEvent(new CustomEvent('set-dest-event', { detail: ${escapeHtml(JSON.stringify(place.id))} }))"
              style="flex: 1; padding: 5px; border-radius: 6px; background: rgba(56,189,248,0.15); border: 1px solid rgba(56,189,248,0.3); color: #bae6fd; font-size: 10px; font-weight: 600; cursor: pointer;"
            >
              + Dest
            </button>
          </div>
        </div>
      `, { className: "custom-mapcn-popup-window" });

      marker.on("mouseover", () => {
        marker.openTooltip();
      });

      marker.on("click", () => {
        setMapScope({ type: "POI", areaName: place.district, selectedPOI: place });
        map.flyTo([place.latitude, place.longitude], 14, { animate: true, duration: 1 });
        marker.openPopup();
      });

      markersRef.current.push(marker);
      markersByIdRef.current[place.id] = marker;
    });



    if (mapScope.type === "POI" && mapScope.selectedPOI) {
      map.flyTo([mapScope.selectedPOI.latitude, mapScope.selectedPOI.longitude], 14, { animate: true });
    } else if (bounds.isValid() && placesInScope.length > 0) {
      map.fitBounds(bounds, window.innerWidth < 640
        ? { paddingTopLeft: [24, 290], paddingBottomRight: [24, window.innerHeight * 0.4 + 24], maxZoom: 13 }
        : { paddingTopLeft: [400, 80], paddingBottomRight: [60, 60], maxZoom: 13 });
    }
  };

  // Listen for popup event dispatches
  useEffect(() => {
    const handleSetOrigin = (e: any) => {
      const placeId = e.detail;
      const place = resolveRoutePlace(placeId) || placesInScope.find((p) => p.id === placeId);
      if (place) {
        setSelectedOrigin(place);
        toast.success(`Set ${place.canonicalName || place.name} as Route Origin ✓`);
      }
    };
    const handleSetDest = (e: any) => {
      const placeId = e.detail;
      const place = resolveRoutePlace(placeId) || placesInScope.find((p) => p.id === placeId);
      if (place) {
        setSelectedDestination(place);
        toast.success(`Set ${place.canonicalName || place.name} as Route Destination ✓`);
      }
    };
    const handleSave = (e: any) => {
      const placeId = e.detail;
      const place = resolveRoutePlace(placeId) || placesInScope.find((p) => p.id === placeId);
      if (place) {
        toggleSavePlace(place);
      }
    };
    const handleDirections = (e: any) => {
      const placeId = e.detail;
      const place = resolveRoutePlace(placeId) || placesInScope.find((p) => p.id === placeId);
      if (place) {
        handleGetDirections(place);
      }
    };
    const handleAddCorridorStop = (e: any) => {
      const placeId = e.detail;
      const place = resolveRoutePlace(placeId) || CANONICAL_PLACES.find((p) => p.id === placeId);
      if (place) {
        if (!waypoints.some((w) => w.id === place.id)) {
          setWaypoints((prev) => [...prev, place]);
          toast.success(`Added ${place.canonicalName || place.name} as En-Route Stop 📍`);
        } else {
          toast.info(`${place.canonicalName || place.name} is already in your stops`);
        }
      }
    };

    window.addEventListener("set-origin-event", handleSetOrigin);
    window.addEventListener("set-dest-event", handleSetDest);
    window.addEventListener("save-place-event", handleSave);
    window.addEventListener("directions-place-event", handleDirections);
    window.addEventListener("add-corridor-stop-event", handleAddCorridorStop);
    return () => {
      window.removeEventListener("set-origin-event", handleSetOrigin);
      window.removeEventListener("set-dest-event", handleSetDest);
      window.removeEventListener("save-place-event", handleSave);
      window.removeEventListener("directions-place-event", handleDirections);
      window.removeEventListener("add-corridor-stop-event", handleAddCorridorStop);
    };
  }, [placesInScope, savedPlaceIds, travelMode, waypoints]);

  // Re-render elements whenever scope, stops, route, or multi-modal mode updates
  useEffect(() => {
    renderMapElements();
  }, [mapScope, placesInScope, stops, segmentData, flightRoadSegments, selectedStopIndex, travelMode, activeTransitOption, multiModalData]);

  // Sidebar hover → highlight marker on map & update bottom-right preview
  const handleSidebarHover = (place: ExplorerPlace | null) => {
    const L = leafletModuleRef.current;
    if (!L) return;

    setHoveredPlaceId(place?.id ?? null);
    setHoveredPlace(place ?? null);

    if (place) {
      const marker = markersByIdRef.current[place.id];
      if (marker) {
        const categoryColor =
          place.primaryCategory === "temples" ? "#f59e0b" :
          place.primaryCategory === "waterfalls" ? "#38bdf8" :
          place.primaryCategory === "beaches" ? "#06b6d4" :
          place.primaryCategory === "heritage" ? "#a78bfa" :
          place.primaryCategory === "hills" ? "#4ade80" :
          place.primaryCategory === "food" ? "#fb923c" :
          "#10b981";

        // Enlarge the dot and give it a glowing ring
        const highlightIcon = L.divIcon({
          className: `custom-dot-hover-${place.id}`,
          html: `
            <div style="position: relative; display: flex; align-items: center; justify-content: center; cursor: pointer;">
              <span style="position: absolute; width: 26px; height: 26px; border-radius: 50%; background: ${categoryColor}44; animation: ping 1.2s infinite;"></span>
              <div style="
                width: 14px;
                height: 14px;
                border-radius: 50%;
                background: ${categoryColor};
                border: 2px solid #fff;
                box-shadow: 0 0 0 3px ${categoryColor}66, 0 4px 12px rgba(0,0,0,0.6);
                transform: scale(1.3);
              "></div>
            </div>
          `,
          iconSize: [28, 28],
          iconAnchor: [14, 14],
        });
        marker.setIcon(highlightIcon);
        marker.setZIndexOffset(3000);
        if (marker.getTooltip && marker.getTooltip()) {
          marker.openTooltip();
        }
      }
    } else {
      // Reset all markers back to their default dot icon
      renderMapElements();
    }
  };

  const handleFocusCorridorPlace = (poi: ExplorerPlace) => {
    if (leafletMapRef.current) {
      leafletMapRef.current.flyTo([poi.latitude, poi.longitude], 14, { animate: true, duration: 1 });
      const marker = markersByIdRef.current[poi.id];
      if (marker) {
        marker.openPopup();
      }
    }
    toast.info(`📍 Showing ${poi.canonicalName || poi.name} on map`);
  };


  const handleSelectArea = (area: GeographicArea) => {
    setMapScope({
      type: area.entityType,
      areaName: area.name,
      selectedArea: area,
      selectedPOI: null,
    });
    setGlobalQuery("");
    setSearchFocused(null);
    toast.info(`Loaded ${area.name} Area Destinations ✓`);
  };

  // Handle POI selection from search
  const handleSelectPOI = (place: ExplorerPlace) => {
    setMapScope({
      type: "POI",
      areaName: place.district,
      selectedPOI: place,
    });
    setGlobalQuery("");
    setSearchFocused(null);
  };


  // Handle District selection — zoom into district with dramatic animation
  const handleSelectDistrict = (district: { name: string; lat: number; lng: number; zoom: number }) => {
    setSelectedDistrict(district.name);
    setShowDistrictPicker(false);
    // Reset scope to all TN so district filter works across all places
    setMapScope({ type: "ALL_TAMIL_NADU", areaName: "Tamil Nadu", selectedArea: GEOGRAPHIC_AREAS["tamil-nadu"] });
    if (leafletMapRef.current) {
      // First zoom out slightly for dramatic effect, then zoom in
      leafletMapRef.current.flyTo([district.lat, district.lng], district.zoom, {
        animate: true,
        duration: 1.4,
        easeLinearity: 0.25,
      });
    }
    toast.success(`📍 Showing ${district.name} District spots`);
  };

  if (!isOpen) return null;

  const categorizedResults = searchEntities(globalQuery);

  return (
    <div className="fixed inset-0 z-50 w-full h-full h-[100vh] h-[100dvh] min-h-[100vh] overflow-hidden bg-[#0B0F14] font-sans text-white relative">
      {/* 100% Fullscreen Map Container */}
      <div ref={mapContainerRef} className="absolute inset-0 w-full h-full z-0" />

      {/* Permanently Fixed Back to Explorer Button (Moved slightly above) */}
      <div className="absolute top-2 left-4 z-40 flex items-center gap-2 pointer-events-auto">
        <button
          type="button"
          onClick={onClose}
          className="flex items-center gap-2 bg-white/95 backdrop-blur-2xl border border-sky-100 hover:border-sky-300 px-3.5 py-2 rounded-full text-xs font-bold text-slate-800 shadow-lg transition cursor-pointer active:scale-95 hover:bg-sky-50"
        >
          <ArrowRight className="w-4 h-4 rotate-180 text-sky-600" /> Back to Explorer
        </button>
      </div>

      {/* Top Header Bar */}
      <header className="absolute top-4 max-sm:top-14 left-4 right-4 z-30 flex flex-wrap items-center justify-between pointer-events-none gap-3">

        {/* Top Center: Draggable Plan Custom Route Corridor */}
        <motion.div
          drag
          dragMomentum={false}
          className="relative pointer-events-auto flex-1 max-sm:basis-full max-w-md w-full mx-auto flex flex-col gap-2 transition-shadow duration-300 touch-none"
        >
          <div className="bg-white/95 backdrop-blur-2xl border border-sky-100 rounded-2xl p-2.5 shadow-xl space-y-2">
            {/* Visual Drag Handle Bar */}
            <div className="w-full flex items-center justify-center cursor-grab active:cursor-grabbing pb-0.5 pt-0.5 group">
              <div className="w-10 h-1 rounded-full bg-slate-200 group-hover:bg-sky-400 transition" />
            </div>

            <div className="flex items-center justify-between text-[10px] font-mono font-bold text-slate-500 uppercase px-1">
              <span className="flex items-center gap-1.5 text-sky-700 cursor-grab active:cursor-grabbing">
                <Navigation className="w-3.5 h-3.5 text-sky-600" />
                Plan Custom Route
              </span>
              {(selectedOrigin || selectedDestination) && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedOrigin(null);
                    setSelectedDestination(null);
                    setWaypoints([]);
                    setHeaderOriginQuery("");
                    setHeaderDestQuery("");
                    setOriginQuery("");
                    setDestinationQuery("");
                    toast.info("Cleared route points");
                  }}
                  className="text-slate-400 hover:text-rose-500 text-[10px] font-bold cursor-pointer transition"
                >
                  Clear
                </button>
              )}
            </div>

            {/* Starting Origin Input */}
            <div className="relative">
              <div className={`flex items-center gap-2 bg-slate-50 border rounded-xl px-2.5 py-1.5 transition ${
                searchFocused === "header-origin" ? "border-sky-500 ring-1 ring-sky-500/40 bg-white" : "border-slate-200"
              }`}>
                <span className="w-2.5 h-2.5 rounded-full bg-sky-500 ring-2 ring-sky-500/30 shrink-0" />
                <input
                  type="text"
                  data-testid="header-start-origin-input"
                  placeholder={selectedOrigin ? (selectedOrigin.canonicalName || selectedOrigin.name) : "Enter Start Origin (e.g. Chennai, Madurai)..."}
                  value={headerOriginQuery}
                  onChange={(e) => {
                    setHeaderOriginQuery(e.target.value);
                    setSearchFocused("header-origin");
                  }}
                  onFocus={() => setSearchFocused("header-origin")}
                  className="w-full bg-transparent text-xs text-slate-900 placeholder-slate-400 focus:outline-none font-medium truncate"
                />
                {headerOriginQuery ? (
                  <button
                    type="button"
                    onClick={() => {
                      setHeaderOriginQuery("");
                      setSearchFocused(null);
                    }}
                    className="text-slate-400 hover:text-slate-700"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                ) : selectedOrigin ? (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedOrigin(null);
                      setHeaderOriginQuery("");
                    }}
                    title="Clear start origin"
                    className="text-slate-400 hover:text-rose-500 p-0.5"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleUseCurrentLocation}
                    title="Use My Live GPS Location"
                    className="text-sky-600 hover:text-sky-700 shrink-0 p-0.5"
                  >
                    <LocateFixed className={`w-3.5 h-3.5 ${geoLocating ? "animate-spin" : ""}`} />
                  </button>
                )}
              </div>

              {/* Starting Origin Dropdown Suggestions */}
              {searchFocused === "header-origin" && headerOriginQuery.trim() && (
                <div className="absolute top-full left-0 right-0 z-50 mt-1.5 bg-white/98 border border-sky-100 rounded-2xl max-h-64 overflow-y-auto shadow-2xl p-2 backdrop-blur-2xl space-y-1 custom-scrollbar no-scrollbar [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden pointer-events-auto">
                  {searchEntities(headerOriginQuery).length === 0 ? (
                    <div className="p-3 text-xs text-slate-400 text-center">No origin found matching '{headerOriginQuery}'</div>
                  ) : (
                    searchEntities(headerOriginQuery).map((item) => {
                      const targetPlace: ExplorerPlace | null = item.place || (item.area ? {
                        id: item.area.id,
                        canonicalName: item.area.name,
                        name: item.area.name,
                        slug: item.area.slug,
                        district: item.area.district,
                        state: "Tamil Nadu",
                        country: "India",
                        latitude: item.area.latitude,
                        longitude: item.area.longitude,
                        categories: ["all"],
                        primaryCategory: "all",
                        verified: true,
                      } : null);

                      if (!targetPlace) return null;

                      return (
                        <button
                          type="button"
                          key={item.id}
                          data-testid="header-origin-option"
                          onClick={() => {
                            setSelectedOrigin(targetPlace);
                            setHeaderOriginQuery("");
                            setSearchFocused("header-destination"); // Smoothly jump to destination input
                            toast.success(`Starting origin set to ${targetPlace.canonicalName || targetPlace.name} 📍`);
                          }}
                          className="w-full text-left p-2 rounded-xl hover:bg-sky-50 text-xs text-slate-800 flex items-center justify-between gap-2 transition border border-transparent hover:border-sky-200 cursor-pointer pointer-events-auto"
                        >
                          <div className="flex items-center gap-2 truncate">
                            <span className="text-sm">📍</span>
                            <span className="font-bold truncate text-[11px] text-slate-900">{item.name}</span>
                            <span className="text-[10px] text-slate-400 truncate">{item.sublabel}</span>
                          </div>
                          <span className="text-[9px] text-sky-600 font-bold shrink-0">+ Set Origin</span>
                        </button>
                      );
                    })
                  )}
                </div>
              )}
            </div>

            {/* End Destination Input with Swap Button */}
            <div className="relative">
              <div className={`flex items-center gap-2 bg-slate-50 border rounded-xl px-2.5 py-1.5 transition ${
                searchFocused === "header-destination" ? "border-sky-500 ring-1 ring-sky-500/40 bg-white" : "border-slate-200"
              }`}>
                <span className="w-2.5 h-2.5 rounded-full bg-sky-500 ring-2 ring-sky-500/30 shrink-0" />
                <input
                  type="text"
                  data-testid="header-destination-input"
                  placeholder={selectedDestination ? (selectedDestination.canonicalName || selectedDestination.name) : "Enter End Destination (e.g. Kanyakumari, Ooty)..."}
                  value={headerDestQuery}
                  onChange={(e) => {
                    setHeaderDestQuery(e.target.value);
                    setSearchFocused("header-destination");
                  }}
                  onFocus={() => setSearchFocused("header-destination")}
                  className="w-full bg-transparent text-xs text-slate-900 placeholder-slate-400 focus:outline-none font-medium truncate"
                />
                {headerDestQuery ? (
                  <button
                    type="button"
                    onClick={() => {
                      setHeaderDestQuery("");
                      setSearchFocused(null);
                    }}
                    className="text-slate-400 hover:text-slate-700"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                ) : selectedDestination ? (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedDestination(null);
                      setHeaderDestQuery("");
                    }}
                    title="Clear destination"
                    className="text-slate-400 hover:text-rose-500 p-0.5"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                ) : (
                  selectedOrigin && (
                    <button
                      type="button"
                      onClick={() => {
                        const prevOrigin = selectedOrigin;
                        setSelectedOrigin(selectedDestination);
                        setSelectedDestination(prevOrigin);
                        toast.success("Swapped start & destination ⇄");
                      }}
                      title="Swap start and destination"
                      className="text-slate-400 hover:text-sky-600 shrink-0 p-0.5"
                    >
                      <ArrowUpDown className="w-3.5 h-3.5" />
                    </button>
                  )
                )}
              </div>

              {/* Destination Dropdown Suggestions */}
              {searchFocused === "header-destination" && headerDestQuery.trim() && (
                <div className="absolute top-full left-0 right-0 z-50 mt-1.5 bg-white/98 border border-sky-100 rounded-2xl max-h-64 overflow-y-auto shadow-2xl p-2 backdrop-blur-2xl space-y-1 custom-scrollbar no-scrollbar [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden pointer-events-auto">
                  {searchEntities(headerDestQuery).length === 0 ? (
                    <div className="p-3 text-xs text-slate-400 text-center">No destination found matching '{headerDestQuery}'</div>
                  ) : (
                    searchEntities(headerDestQuery).map((item) => {
                      const targetPlace: ExplorerPlace | null = item.place || (item.area ? {
                        id: item.area.id,
                        canonicalName: item.area.name,
                        name: item.area.name,
                        slug: item.area.slug,
                        district: item.area.district,
                        state: "Tamil Nadu",
                        country: "India",
                        latitude: item.area.latitude,
                        longitude: item.area.longitude,
                        categories: ["all"],
                        primaryCategory: "all",
                        verified: true,
                      } : null);

                      if (!targetPlace) return null;

                      return (
                        <button
                          type="button"
                          key={item.id}
                          data-testid="header-destination-option"
                          onClick={() => {
                            setSelectedDestination(targetPlace);
                            setHeaderDestQuery("");
                            setSearchFocused(null);
                            toast.success(`Destination set to ${targetPlace.canonicalName || targetPlace.name} 🎯 Route calculated!`);
                          }}
                          className="w-full text-left p-2 rounded-xl hover:bg-sky-50 text-xs text-slate-800 flex items-center justify-between gap-2 transition border border-transparent hover:border-sky-200 cursor-pointer pointer-events-auto"
                        >
                          <div className="flex items-center gap-2 truncate">
                            <span className="text-sm">🎯</span>
                            <span className="font-bold truncate text-[11px] text-slate-900">{item.name}</span>
                            <span className="text-[10px] text-slate-400 truncate">{item.sublabel}</span>
                          </div>
                          <span className="text-[9px] text-sky-600 font-bold shrink-0">+ Set Destination</span>
                        </button>
                      );
                    })
                  )}
                </div>
              )}
            </div>
          </div>
        </motion.div>

        {/* Travel Mode Selector (Drive, Train, Bus, Flight, Bike) - Draggable */}
        <motion.div
          drag
          dragMomentum={false}
          className="flex items-center gap-1 bg-white/95 backdrop-blur-2xl border border-sky-100 p-1 rounded-full pointer-events-auto shadow-xl touch-none cursor-grab active:cursor-grabbing"
        >
          {[
            { id: "driving", label: "Drive", icon: Car },
            { id: "train", label: "Train", icon: Train },
            { id: "bus", label: "Bus", icon: Bus },
            { id: "flight", label: "Flight", icon: Plane },
            { id: "motorcycle", label: "Bike", icon: Bike },
          ].map((mode) => {
            const Icon = mode.icon;
            const isActive = travelMode === mode.id;
            return (
              <button
                key={mode.id}
                type="button"
                onClick={() => {
                  setTravelMode(mode.id as ExtendedTravelMode);
                  if (multiModalData) {
                    const match = multiModalData.options.find((opt) => opt.mode === mode.id);
                    if (match) setSelectedTransitOptionId(match.id);
                  }
                  toast.info(`Switched transit corridor view to ${mode.label} 🧭`);
                }}
                className={`px-3 py-1.5 rounded-full text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                  isActive ? "bg-sky-600 text-white shadow-sm" : "text-slate-600 hover:text-slate-900 hover:bg-sky-50"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{mode.label}</span>
              </button>
            );
          })}
        </motion.div>
      </header>

      {/* Animated Focus Mode Origin Prompt Overlay */}
      <AnimatePresence>
        {isDirectionsFocusMode && selectedDestination && (
          <motion.div
            initial={{ opacity: 0, y: -20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.95 }}
            transition={{ type: "spring", stiffness: 350, damping: 25 }}
            className="absolute top-20 left-4 z-50 w-80 sm:w-96 bg-[#121821]/95 backdrop-blur-2xl border border-emerald-500/50 rounded-3xl p-5 shadow-[0_20px_60px_rgba(0,0,0,0.85)] text-white space-y-4 pointer-events-auto"
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2 text-emerald-400 font-bold text-xs uppercase tracking-widest min-w-0">
                <Navigation className="w-4 h-4 animate-pulse shrink-0" />
                <span className="truncate">Directions: {selectedDestination.canonicalName || selectedDestination.name}</span>
              </div>
              <button
                type="button"
                onClick={() => setIsDirectionsFocusMode(false)}
                className="size-7 grid place-items-center rounded-full bg-white/10 text-slate-300 hover:text-white hover:bg-white/20 transition cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs font-semibold text-slate-200">Where are you starting your trip from?</p>

            {/* Live Search Input for Starting Origin */}
            <div className="relative space-y-1.5">
              <div className="flex items-center gap-2 bg-white/5 border border-white/20 focus-within:border-emerald-400 px-3 py-2 rounded-xl transition">
                <Search className="w-4 h-4 text-emerald-400 shrink-0" />
                <input
                  type="text"
                  placeholder="Type starting city, district or POI..."
                  value={focusOriginQuery}
                  onChange={(e) => setFocusOriginQuery(e.target.value)}
                  className="w-full bg-transparent text-xs text-white placeholder-slate-400 focus:outline-none font-medium"
                  autoFocus
                />
                {focusOriginQuery && (
                  <button
                    type="button"
                    onClick={() => setFocusOriginQuery("")}
                    className="text-slate-400 hover:text-white"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Live Search Suggestions Dropdown */}
              {focusOriginQuery.trim() && (
                <div className="bg-[#121821] border border-white/20 rounded-2xl max-h-48 overflow-y-auto p-1.5 shadow-2xl space-y-1 custom-scrollbar no-scrollbar [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
                  {searchEntities(focusOriginQuery).length === 0 ? (
                    <div className="p-2.5 text-xs text-slate-400 text-center">No origin matching '{focusOriginQuery}'</div>
                  ) : (
                    searchEntities(focusOriginQuery).map((item) => {
                      const targetPlace: ExplorerPlace | null = item.place || (item.area ? {
                        id: item.area.id,
                        canonicalName: item.area.name,
                        name: item.area.name,
                        slug: item.area.slug,
                        district: item.area.district,
                        state: "Tamil Nadu",
                        country: "India",
                        latitude: item.area.latitude,
                        longitude: item.area.longitude,
                        categories: ["all"],
                        primaryCategory: "all",
                        verified: true,
                      } : null);

                      if (!targetPlace) return null;

                      return (
                        <div
                          key={item.id}
                          onClick={() => {
                            setSelectedOrigin(targetPlace);
                            setFocusOriginQuery("");
                            setIsDirectionsFocusMode(false);
                            toast.success(`Set ${targetPlace.canonicalName || targetPlace.name} as Starting Origin 🚗`);
                          }}
                          className="p-2 rounded-xl hover:bg-emerald-500/20 text-xs text-white flex items-center justify-between gap-2 transition cursor-pointer border border-transparent hover:border-emerald-500/40"
                        >
                          <div className="flex items-center gap-2 truncate">
                            <span className="text-sm">{item.icon}</span>
                            <div className="truncate">
                              <span className="font-bold text-white block truncate">{item.name}</span>
                              <span className="text-[10px] text-slate-400 block">{item.sublabel}</span>
                            </div>
                          </div>
                          <span className="text-[10px] text-emerald-400 font-bold shrink-0">+ Set Origin</span>
                        </div>
                      );
                    })
                  )}
                </div>
              )}
            </div>

            {/* GPS Auto-Detect Option */}
            <button
              type="button"
              onClick={() => {
                handleUseCurrentLocation();
                setIsDirectionsFocusMode(false);
              }}
              className="w-full flex items-center justify-between p-3 rounded-2xl bg-emerald-500/15 border border-emerald-500/40 hover:bg-emerald-500/25 text-emerald-300 font-bold text-xs transition cursor-pointer active:scale-95"
            >
              <div className="flex items-center gap-2.5">
                <LocateFixed className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Use My Live GPS Location</span>
              </div>
              <span className="text-[10px] bg-emerald-500/30 text-emerald-200 px-2 py-0.5 rounded-full font-mono">GPS</span>
            </button>

            {/* Popular Origin Presets */}
            <div className="space-y-2 pt-1">
              <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block">Or select quick starting city:</span>
              <div className="flex flex-wrap gap-1.5">
                {[
                  { name: "Chennai", lat: 13.0827, lng: 80.2707 },
                  { name: "Madurai", lat: 9.9252, lng: 78.1198 },
                  { name: "Coimbatore", lat: 11.0168, lng: 76.9558 },
                  { name: "Salem", lat: 11.6643, lng: 78.1460 },
                  { name: "Tiruchirappalli", lat: 10.7905, lng: 78.7047 },
                ].map((city) => (
                  <button
                    key={city.name}
                    type="button"
                    onClick={() => {
                      const placeObj: ExplorerPlace = {
                        id: `geo-${city.name.toLowerCase()}`,
                        canonicalName: city.name,
                        name: city.name,
                        slug: city.name.toLowerCase(),
                        district: city.name,
                        state: "Tamil Nadu",
                        country: "India",
                        latitude: city.lat,
                        longitude: city.lng,
                        categories: ["all"],
                        primaryCategory: "all",
                        verified: true,
                      };
                      setSelectedOrigin(placeObj);
                      setIsDirectionsFocusMode(false);
                      toast.success(`Calculated route from ${city.name} to ${selectedDestination.canonicalName || selectedDestination.name} 🚗`);
                    }}
                    className="px-3 py-1.5 rounded-xl bg-white/5 hover:bg-emerald-500/20 hover:border-emerald-500/40 border border-white/10 text-xs font-semibold text-slate-200 transition cursor-pointer active:scale-95"
                  >
                    + {city.name}
                  </button>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Left Explorer Panel (Draggable) */}
      <motion.aside
        drag
        dragControls={dragControls}
        dragListener={false}
        dragMomentum={false}
        aria-labelledby="explorer-destinations-heading"
        onWheel={(e) => e.stopPropagation()}
        onTouchMove={(e) => e.stopPropagation()}
        className={`absolute z-40 transition-shadow duration-300 pointer-events-auto ${
          panelState === "hidden"
            ? "-left-96 top-20"
            : panelState === "compact"
            ? "left-4 top-20 w-84 sm:w-96 max-h-48"
            : "left-4 top-20 w-88 sm:w-[420px] h-[calc(100dvh-100px)] max-h-[calc(100dvh-100px)] max-sm:top-auto max-sm:bottom-4 max-sm:left-4 max-sm:right-4 max-sm:w-auto max-sm:h-[40vh] max-sm:max-h-[40vh]"
        }`}
      >
        {/* Polite Live Region for dynamic screen reader updates */}
        <div aria-live="polite" className="sr-only">
          {statusMessage}
        </div>

        <div className="w-full h-full bg-white border border-sky-200/80 rounded-3xl p-4.5 shadow-[0_12px_45px_rgba(15,23,42,0.18)] flex flex-col overflow-hidden text-slate-800 overscroll-contain">
          {/* Header Drag Handle & Collapse Button */}
          <div className="w-full flex items-center justify-between pb-1 shrink-0">
            {/* Visual Drag Indicator Handle */}
            <div
              onPointerDown={(e) => dragControls.start(e)}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-50 border border-slate-200 text-[9px] font-mono font-bold text-slate-500 cursor-grab active:cursor-grabbing hover:border-sky-400 hover:text-sky-600 transition select-none touch-none"
              title="Drag to move panel"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-sky-500 animate-pulse" />
              <span>DRAG PANEL</span>
            </div>

            <button
              type="button"
              aria-expanded={panelState === "expanded"}
              aria-controls="explorer-places-list"
              aria-label={panelState === "expanded" ? "Collapse destinations panel" : "Expand destinations panel"}
              onClick={() => {
                const next = panelState === "expanded" ? "compact" : "expanded";
                setPanelState(next);
                setStatusMessage(next === "expanded" ? "Destinations panel expanded" : "Destinations panel collapsed");
              }}
              className="text-[10px] text-slate-500 hover:text-slate-800 uppercase tracking-widest font-mono font-semibold cursor-pointer px-2 py-0.5 rounded hover:bg-slate-100 transition"
            >
              {panelState === "expanded" ? "Collapse" : "Expand"}
            </button>
          </div>

          {/* Panel Header & Breadcrumbs */}
          <div className="flex items-center justify-between border-b border-slate-100 pb-3 mt-1 shrink-0">
            <div>
              <nav aria-label="Breadcrumb" className="text-[10px] font-mono font-bold text-sky-600 uppercase tracking-widest flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setMapScope({ type: "ALL_TAMIL_NADU", areaName: "Tamil Nadu", selectedArea: GEOGRAPHIC_AREAS["tamil-nadu"] });
                    setStatusMessage("Reset scope to All Tamil Nadu");
                  }}
                  className="cursor-pointer hover:underline text-sky-600 font-bold focus-visible:ring-2 focus-visible:ring-sky-400 rounded px-1 py-0.5"
                >
                  Tamil Nadu
                </button>
                {mapScope.areaName !== "Tamil Nadu" && (
                  <>
                    <span aria-hidden="true" className="text-slate-300">/</span>
                    <span className="text-slate-900 font-extrabold">{mapScope.areaName}</span>
                  </>
                )}
                {mapScope.selectedPOI && (
                  <>
                    <span aria-hidden="true" className="text-slate-300">/</span>
                    <span className="text-sky-600 font-extrabold truncate max-w-[120px] inline-block">{mapScope.selectedPOI.canonicalName || mapScope.selectedPOI.name}</span>
                  </>
                )}
              </nav>
              <h2 id="explorer-destinations-heading" className="text-sm font-extrabold text-slate-900 uppercase tracking-wider mt-0.5">
                {mapScope.areaName.toUpperCase()} DESTINATIONS ({placesInScope.length})
              </h2>
            </div>
            <button
              type="button"
              aria-expanded={panelState === "expanded"}
              aria-controls="explorer-places-list"
              aria-label={panelState === "expanded" ? "Collapse destinations panel" : "Expand destinations panel"}
              onClick={() => {
                const next = panelState === "expanded" ? "compact" : "expanded";
                setPanelState(next);
                setStatusMessage(next === "expanded" ? "Destinations panel expanded" : "Destinations panel collapsed");
              }}
              className="p-1.5 min-w-[36px] min-h-[36px] grid place-items-center rounded-full text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition focus-visible:ring-2 focus-visible:ring-sky-400"
            >
              {panelState === "expanded" ? (
                <ChevronDown className="w-4 h-4" aria-hidden="true" />
              ) : (
                <ChevronUp className="w-4 h-4" aria-hidden="true" />
              )}
            </button>
          </div>

          {/* Category Filter Pills Bar */}
          <div className="flex flex-col gap-1.5 shrink-0 border-b border-slate-100 pb-2.5 pt-1.5">
            {/* Category pills row */}
            <div
              role="toolbar"
              aria-label="Filter destinations by category"
              className="flex items-center gap-1.5 overflow-x-auto pb-1.5 [scrollbar-width:thin] [&::-webkit-scrollbar]:h-[3px] [&::-webkit-scrollbar-thumb]:bg-sky-500/40 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-track]:bg-transparent"
            >
              {[
                { id: "all", label: "All" },
                { id: "temples", label: "🛕 Temples" },
                { id: "heritage", label: "🏛️ Heritage" },
                { id: "waterfalls", label: "💧 Falls" },
                { id: "hills", label: "⛰️ Hills" },
                { id: "beaches", label: "🏖️ Beaches" },
                { id: "food", label: "🍲 Food" },
                { id: "museums", label: "🏛 Museums" },
                { id: "trekking", label: "🥾 Trekking" },
              ].map((cat) => {
                const isSelected = activeCategoryFilter === cat.id && !selectedDistrict;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => {
                      setActiveCategoryFilter(cat.id as any);
                      setSelectedDistrict(null);
                      setStatusMessage(`Category filter set to ${cat.label}`);
                    }}
                    className={`px-3 py-1.5 min-h-[32px] rounded-full text-xs font-bold shrink-0 transition focus-visible:ring-2 focus-visible:ring-sky-400 ${
                      isSelected
                        ? "bg-sky-600 text-white shadow-sm font-extrabold"
                        : "bg-slate-50 border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                    }`}
                  >
                    {cat.label}
                  </button>
                );
              })}
            </div>

            {/* District selector row */}
            <div className="relative">
              <button
                type="button"
                id="district-filter-trigger"
                aria-haspopup="dialog"
                aria-expanded={showDistrictPicker}
                aria-controls="district-picker-dropdown"
                onClick={() => setShowDistrictPicker((v) => !v)}
                onKeyDown={(e) => {
                  if (e.key === "Escape" && showDistrictPicker) {
                    e.preventDefault();
                    setShowDistrictPicker(false);
                  }
                }}
                className={`flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-full text-xs font-bold shrink-0 transition w-full justify-between focus-visible:ring-2 focus-visible:ring-sky-400 ${
                  selectedDistrict
                    ? "bg-sky-500 text-white shadow-sm font-extrabold"
                    : "bg-slate-50 border border-slate-200 text-slate-700 hover:text-slate-900 hover:bg-slate-100"
                }`}
              >
                <span className="flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-sky-600" aria-hidden="true" />
                  {selectedDistrict ? `${selectedDistrict} District` : "📍 Filter by District"}
                </span>
                <span className="flex items-center gap-1">
                  {selectedDistrict && (
                    <span
                      role="button"
                      tabIndex={0}
                      aria-label={`Clear ${selectedDistrict} district filter`}
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedDistrict(null);
                        setShowDistrictPicker(false);
                        setStatusMessage("District filter cleared");
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          e.stopPropagation();
                          setSelectedDistrict(null);
                          setShowDistrictPicker(false);
                          setStatusMessage("District filter cleared");
                        }
                      }}
                      className="text-white/80 hover:text-white font-black text-sm leading-none p-1"
                    >
                      ×
                    </span>
                  )}
                  <ChevronDown className={`w-3.5 h-3.5 transition-transform ${showDistrictPicker ? "rotate-180" : ""}`} aria-hidden="true" />
                </span>
              </button>

              {/* District Dropdown Grid */}
              {showDistrictPicker && (
                <div
                  id="district-picker-dropdown"
                  role="dialog"
                  aria-label="Tamil Nadu Districts Filter"
                  className="absolute top-full left-0 right-0 z-50 mt-1.5 bg-white border border-slate-200 rounded-2xl p-3 shadow-[0_20px_50px_rgba(15,23,42,0.18)] max-h-64 overflow-y-auto custom-scrollbar no-scrollbar [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
                >
                  <p className="text-[10px] font-mono text-slate-500 uppercase tracking-widest mb-2 font-semibold">
                    Tamil Nadu Districts — Select to focus map
                  </p>
                  <div className="grid grid-cols-2 gap-1.5">
                    {TN_DISTRICTS.map((d) => (
                      <button
                        key={d.name}
                        type="button"
                        onClick={() => {
                          handleSelectDistrict(d);
                          setStatusMessage(`Filtered to ${d.name} District`);
                        }}
                        className={`px-2.5 py-2 min-h-[36px] rounded-xl text-xs font-semibold text-left transition cursor-pointer focus-visible:ring-2 focus-visible:ring-sky-400 ${
                          selectedDistrict === d.name
                            ? "bg-sky-500 text-white font-bold"
                            : "bg-slate-50 hover:bg-sky-50 hover:text-sky-700 text-slate-700 border border-slate-200 hover:border-sky-300"
                        }`}
                      >
                        {d.name}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Active district badge */}
            {selectedDistrict && (
              <div className="flex items-center gap-1.5 px-2.5 py-1.5 bg-sky-50 border border-sky-200 rounded-xl text-[11px] text-sky-800 font-semibold">
                <MapPin className="w-3.5 h-3.5 text-sky-600 shrink-0" aria-hidden="true" />
                <span>Showing <strong className="text-slate-900">{selectedDistrict}</strong> District · {placesInScope.length} spots</span>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedDistrict(null);
                    setStatusMessage("District filter cleared");
                  }}
                  className="ml-auto text-sky-600 hover:text-sky-800 font-bold text-xs underline p-1 focus-visible:ring-2 focus-visible:ring-sky-400 rounded"
                >
                  Clear
                </button>
              </div>
            )}
          </div>

          {/* Active Route Calculation Metrics & Intermediate Waypoint Addition */}
          {(selectedOrigin || selectedDestination) && (
            <div className="p-3.5 bg-sky-50/70 border border-sky-200 rounded-2xl my-2 shrink-0 space-y-3 shadow-sm max-h-[45vh] overflow-y-auto [scrollbar-width:thin] [&::-webkit-scrollbar]:w-[3px] [&::-webkit-scrollbar-thumb]:bg-sky-400/50 [&::-webkit-scrollbar-thumb]:rounded-full">
              <div className="flex items-center justify-between border-b border-sky-100 pb-2">
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => setIsCorridorCollapsed((prev) => !prev)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setIsCorridorCollapsed((prev) => !prev);
                    }
                  }}
                  className="cursor-pointer select-none group flex flex-col"
                  title="Click to toggle route details"
                >
                  <div className="text-[10px] font-mono font-bold text-sky-700 uppercase tracking-widest flex items-center gap-1.5 group-hover:text-sky-800">
                    <Navigation className="w-3.5 h-3.5 text-sky-600 animate-pulse" />
                    <span>Active Route Corridor</span>
                    <span className="text-[9px] text-slate-500 font-normal">
                      ({isCorridorCollapsed ? "Show details ▼" : "Collapse ▲"})
                    </span>
                  </div>
                  <h4 className="text-xs font-extrabold text-slate-900 truncate max-w-[210px] mt-0.5">
                    {selectedOrigin ? selectedOrigin.name : "Select Origin"} → {selectedDestination ? selectedDestination.name : "Select Destination"}
                  </h4>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setIsCorridorCollapsed((prev) => !prev)}
                    className="p-1 rounded-lg hover:bg-sky-100 text-slate-500 hover:text-slate-900 transition"
                    title={isCorridorCollapsed ? "Expand route details" : "Collapse route details"}
                    aria-label={isCorridorCollapsed ? "Expand route details" : "Collapse route details"}
                  >
                    {isCorridorCollapsed ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedOrigin(null);
                      setSelectedDestination(null);
                      setWaypoints([]);
                      setIsDirectionsFocusMode(false);
                    }}
                    className="px-2 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-[9px] font-bold transition active:scale-95 cursor-pointer"
                  >
                    Clear Route
                  </button>
                </div>
              </div>

              {!isCorridorCollapsed && (
                <>
              {/* Calculated Stats (Distance, Time, Stops) */}
              <div className="grid grid-cols-3 gap-1.5 bg-white border border-sky-100 rounded-xl p-2.5 text-center shadow-xs">
                <div>
                  <span className="text-[9px] font-mono text-slate-500 uppercase block font-medium">Distance</span>
                  <span className="text-xs font-black text-sky-700">{totalDistanceKm > 0 ? `${totalDistanceKm} km` : "..."}</span>
                </div>
                <div>
                  <span className="text-[9px] font-mono text-slate-500 uppercase block font-medium">Est. Time</span>
                  <span className="text-xs font-black text-sky-600">{totalDurationMins > 0 ? durationString : "..."}</span>
                </div>
                <div>
                  <span className="text-[9px] font-mono text-slate-500 uppercase block font-medium">Total Stops</span>
                  <span className="text-xs font-black text-amber-700">{stops.length} Stops</span>
                </div>
              </div>

              {/* Start trip: opens live GPS turn-by-turn navigation in a new window */}
              {selectedOrigin && selectedDestination && (
                <button
                  type="button"
                  data-testid="start-trip"
                  onClick={() =>
                    openLiveDrive(
                      stops.map((p) => ({ name: p.canonicalName || p.name, lat: p.latitude, lng: p.longitude })),
                      ["driving", "motorcycle", "cycling", "walking"].includes(travelMode) ? travelMode : "driving",
                    )
                  }
                  className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-sm shadow-lg shadow-emerald-600/25 transition active:scale-[0.98] cursor-pointer"
                >
                  <Navigation className="w-4 h-4" />
                  Start trip
                  <span className="text-[10px] font-semibold opacity-80">· live GPS</span>
                </button>
              )}

              {/* Multi-Modal Transit Comparison (Flight, Train, Bus, Drive) */}
              {multiModalData && multiModalData.options.length > 0 && (
                <div className="space-y-1.5 pt-1 border-t border-sky-100">
                  <div className="flex items-center justify-between text-[10px] font-mono font-bold text-slate-700 uppercase">
                    <span>Multi-Modal Transit Options</span>
                    <span className="text-sky-600 font-bold">Rome2Rio Style</span>
                  </div>

                  <div className="grid grid-cols-2 gap-1.5">
                    {multiModalData.options.map((opt) => {
                      const isSelected = activeTransitOption?.id === opt.id;
                      const ModeIcon =
                        opt.mode === "flight" ? Plane : opt.mode === "train" ? Train : opt.mode === "bus" ? Bus : Car;
                      const modeBadgeColor =
                        opt.badge === "FASTEST"
                          ? "bg-sky-100 text-sky-800 border-sky-200"
                          : opt.badge === "CHEAPEST"
                          ? "bg-emerald-100 text-emerald-800 border-emerald-200"
                          : opt.badge === "SCENIC"
                          ? "bg-purple-100 text-purple-800 border-purple-200"
                          : "bg-amber-100 text-amber-800 border-amber-200";

                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            setSelectedTransitOptionId(opt.id);
                            setTravelMode(opt.mode as ExtendedTravelMode);
                            toast.success(`Selected ${opt.title} (${opt.totalDurationText})`);
                          }}
                          className={`p-2 rounded-xl text-left transition border cursor-pointer relative overflow-hidden flex flex-col justify-between ${
                            isSelected
                              ? "bg-white border-sky-500 shadow-sm ring-2 ring-sky-500/20"
                              : "bg-white/80 border-slate-200/80 hover:bg-white hover:border-sky-300"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <div className="flex items-center gap-1.5 font-bold text-xs text-slate-900 truncate">
                              <ModeIcon className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                              <span className="capitalize">{opt.mode}</span>
                            </div>
                            {opt.badge && (
                              <span className={`text-[8px] font-black px-1.5 py-0.5 rounded-full border ${modeBadgeColor}`}>
                                {opt.badge}
                              </span>
                            )}
                          </div>

                          <div className="mt-1 flex items-baseline justify-between gap-1">
                            <span className="text-xs font-black text-sky-700">{opt.totalDurationText}</span>
                            <span className="text-[10px] font-semibold text-slate-500 truncate">{opt.totalCostEstimate}</span>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Selected Transit Mode Itinerary / Steps Breakdown */}
                  {activeTransitOption && (
                    <div className="p-3 rounded-xl bg-white border border-sky-100 space-y-2 mt-2 shadow-xs">
                      <div className="flex items-center justify-between text-[10px] font-mono text-slate-500">
                        <span className="font-bold text-slate-900 uppercase">{activeTransitOption.title}</span>
                        <span className="font-semibold text-slate-600">{activeTransitOption.distanceKm} km · {activeTransitOption.totalCostEstimate}</span>
                      </div>

                      <div className="space-y-1.5 border-l-2 border-sky-400 ml-1 pl-2.5 py-0.5">
                        {activeTransitOption.steps.map((st, sIdx) => (
                          <div key={sIdx} className="text-[11px] leading-tight space-y-0.5">
                            <div className="flex items-center justify-between gap-2">
                              <strong className="text-slate-900 font-bold">{st.title}</strong>
                              <span className="text-[9px] font-mono text-sky-600 font-bold shrink-0">{st.durationText}</span>
                            </div>
                            <p className="text-[10px] text-slate-500">{st.details}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* En-Route Corridor Discovery: Places that cover the route to reach destination */}
              {multiModalData?.corridorPlaces && multiModalData.corridorPlaces.length > 0 && (
                <div className="space-y-1.5 pt-2 border-t border-sky-100">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono font-bold text-amber-800 uppercase tracking-wider flex items-center gap-1">
                      <Sparkles className="w-3 h-3 text-amber-600" />
                      Places Covering Route ({multiModalData.corridorPlaces.length})
                    </span>
                    <span className="text-[9px] text-slate-500 font-mono">Sequential Stops</span>
                  </div>

                  <div className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:thin] [&::-webkit-scrollbar]:h-[3px] [&::-webkit-scrollbar-thumb]:bg-amber-400/50 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-track]:bg-transparent">
                    {multiModalData.corridorPlaces.map((poi) => {
                      const isAdded = waypoints.some((w) => w.id === poi.id);
                      const isHovered = hoveredPlaceId === poi.id;
                      return (
                        <div
                          key={poi.id}
                          data-testid="corridor-place-card"
                          onClick={() => handleFocusCorridorPlace(poi)}
                          onMouseEnter={() => handleSidebarHover(poi)}
                          onMouseLeave={() => handleSidebarHover(null)}
                          className={`w-48 shrink-0 p-2.5 rounded-xl border transition-all cursor-pointer flex flex-col justify-between space-y-1.5 group select-none bg-white ${
                            isHovered
                              ? "border-amber-400 scale-[1.02] shadow-md ring-1 ring-amber-400"
                              : "border-slate-200 hover:border-amber-300 hover:shadow-xs"
                          }`}
                        >
                          <div>
                            <div className="flex items-center justify-between gap-1">
                              <span className="text-xs group-hover:scale-110 transition-transform">
                                {poi.primaryCategory === "temples"
                                  ? "🛕"
                                  : poi.primaryCategory === "waterfalls"
                                  ? "💧"
                                  : poi.primaryCategory === "hills"
                                  ? "⛰️"
                                  : "📍"}
                              </span>
                              <span className="text-[8px] font-mono font-bold px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200">
                                +{poi.detourKm}km detour
                              </span>
                            </div>
                            <h5 className="font-bold text-slate-900 text-[11px] truncate mt-0.5 group-hover:text-amber-700 transition-colors">
                              {poi.canonicalName || poi.name}
                            </h5>
                            <span className="text-[9px] text-slate-500 block truncate">{poi.district} · {poi.highwayNear}</span>
                            <span className="text-[8px] text-amber-600 mt-0.5 flex items-center gap-0.5">
                              <span>👆 Click to view on map</span>
                            </span>
                          </div>

                          <div className="flex items-center gap-1 pt-1" onClick={(e) => e.stopPropagation()}>
                            <button
                              type="button"
                              onClick={() => handleFocusCorridorPlace(poi)}
                              className="flex-1 py-1 rounded bg-slate-100 hover:bg-slate-200 text-[9px] font-bold text-slate-700 transition text-center"
                            >
                              View Pin
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                if (!isAdded) {
                                  setWaypoints((prev) => [...prev, poi]);
                                  toast.success(`Added ${poi.name} to route stops 📍`);
                                } else {
                                  handleRemoveRecommendedStop(poi.id);
                                }
                              }}
                              className={`flex-1 py-1 rounded text-[9px] font-bold transition text-center ${
                                isAdded
                                  ? "bg-sky-100 text-sky-800 border border-sky-300"
                                  : "bg-sky-500 hover:bg-sky-600 text-white font-bold"
                              }`}
                            >
                              {isAdded ? "✓ Added" : "+ Add Stop"}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Waypoint Addition Input */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[10px] font-mono text-slate-700 uppercase font-bold">
                  <span>+ Add Extra Place In-Between:</span>
                  {waypoints.length > 0 && <span className="text-sky-600">{waypoints.length} Waypoints</span>}
                </div>

                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-sky-600 absolute left-2.5 top-2" />
                  <input
                    type="text"
                    placeholder="Search place to add as waypoint stop..."
                    value={waypointQuery}
                    onChange={(e) => setWaypointQuery(e.target.value)}
                    className="w-full bg-white border border-slate-200 focus:border-sky-500 rounded-xl pl-7 pr-3 py-1.5 text-[11px] text-slate-900 placeholder-slate-400 focus:outline-none shadow-xs"
                  />

                  {waypointQuery.trim() && (
                    <div className="absolute top-full left-0 right-0 z-50 mt-1 bg-white border border-slate-200 rounded-2xl max-h-40 overflow-y-auto p-1.5 shadow-xl space-y-1 custom-scrollbar no-scrollbar [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
                      {searchEntities(waypointQuery).map((item) => {
                        const placeObj = item.place || (item.area ? {
                          id: item.area.id,
                          canonicalName: item.area.name,
                          name: item.area.name,
                          slug: item.area.slug,
                          district: item.area.district,
                          state: "Tamil Nadu",
                          country: "India",
                          latitude: item.area.latitude,
                          longitude: item.area.longitude,
                          categories: ["all"],
                          primaryCategory: "all",
                          verified: true,
                        } : null);

                        if (!placeObj || stops.some(s => s.id === placeObj.id)) return null;

                        return (
                          <div
                            key={item.id}
                            onClick={() => {
                              setWaypoints(prev => [...prev, placeObj as ExplorerPlace]);
                              setWaypointQuery("");
                              toast.success(`Added ${placeObj.name} as waypoint stop 📍`);
                            }}
                            className="p-1.5 rounded-xl hover:bg-sky-50 text-xs text-slate-800 flex items-center justify-between gap-2 cursor-pointer"
                          >
                            <span className="font-bold truncate text-[11px]">{item.name}</span>
                            <span className="text-[9px] text-sky-600 font-bold shrink-0">+ Add Stop</span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              {/* Stops Summary Timeline */}
              {stops.length > 0 && (
                <div className="space-y-1">
                  {stops.map((stop, idx) => {
                    const isStart = idx === 0;
                    const isEnd = idx === stops.length - 1;
                    const isWaypoint = !isStart && !isEnd;

                    return (
                      <div
                        key={stop.id}
                        className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 flex items-center justify-between gap-2 text-[11px] shadow-xs"
                      >
                        <div className="flex items-center gap-1.5 truncate">
                          <span className={`w-4 h-4 rounded-full flex items-center justify-center font-bold text-[9px] shrink-0 ${
                            isStart ? "bg-sky-500 text-white" : isEnd ? "bg-slate-900 text-white" : "bg-amber-500 text-white"
                          }`}>
                            {isStart ? "S" : isEnd ? "E" : idx}
                          </span>
                          <span className="font-bold text-slate-800 truncate">{stop.canonicalName || stop.name}</span>
                        </div>

                        {isWaypoint && (
                          <button
                            type="button"
                            onClick={() => handleRemoveRecommendedStop(stop.id)}
                            className="text-slate-400 hover:text-rose-600 p-0.5"
                            title="Remove stop"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
                </>
              )}
            </div>
          )}

          {/* Places List for Selected Scope */}
          {panelState === "expanded" && (
            <div
              id="explorer-places-list"
              className="flex-1 min-h-0 overflow-y-auto overscroll-contain py-2 space-y-2 pr-1 [scrollbar-width:thin] [&::-webkit-scrollbar]:w-[3px] [&::-webkit-scrollbar-thumb]:bg-sky-500/40 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-track]:bg-transparent"
            >
              {placesInScope.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-500 bg-slate-50 border border-slate-200 rounded-2xl my-2 space-y-2">
                  <p>No verified tourist places found in {mapScope.areaName} for this category filter.</p>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveCategoryFilter("all");
                      setMapScope({ type: "ALL_TAMIL_NADU", areaName: "Tamil Nadu", selectedArea: GEOGRAPHIC_AREAS["tamil-nadu"] });
                      setStatusMessage("Reset to All Tamil Nadu Destinations");
                    }}
                    className="text-sky-600 font-bold underline cursor-pointer block mx-auto text-xs py-1 min-h-[36px]"
                  >
                    Reset to All Tamil Nadu Destinations
                  </button>
                </div>
              ) : (
                placesInScope.map((place) => {
                  const isSelected = mapScope.selectedPOI?.id === place.id;
                  const isSaved = savedPlaceIds.has(place.id);
                  const categoryIcon = place.primaryCategory === "temples" ? "🛕" : place.primaryCategory === "heritage" ? "🏛️" : place.primaryCategory === "waterfalls" ? "💧" : "📍";

                  return (
                    <article
                      key={place.id}
                      onMouseEnter={() => handleSidebarHover(place)}
                      onMouseLeave={() => handleSidebarHover(null)}
                      className={`group p-3 rounded-2xl border transition-all flex flex-col gap-2.5 ${
                        isSelected
                          ? "bg-sky-50 border-sky-500 shadow-sm ring-1 ring-sky-500"
                          : hoveredPlaceId === place.id
                          ? "bg-sky-50/50 border-sky-300 shadow-sm"
                          : "bg-white border-slate-200 hover:border-sky-300 hover:bg-slate-50"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <button
                          type="button"
                          onClick={() => {
                            setMapScope({ type: "POI", areaName: place.district, selectedPOI: place });
                            if (leafletMapRef.current) {
                              leafletMapRef.current.flyTo([place.latitude, place.longitude], 14, { animate: true });
                            }
                            setStatusMessage(`Focused map on ${place.canonicalName || place.name}`);
                          }}
                          className="space-y-1 min-w-0 flex-1 text-left cursor-pointer rounded-lg p-0.5 focus-visible:ring-2 focus-visible:ring-sky-400"
                          aria-label={`Focus map on ${place.canonicalName || place.name}, ${place.district} District`}
                        >
                          <div className="flex items-center gap-1.5">
                            <span className="text-sm" aria-hidden="true">{categoryIcon}</span>
                            <h4 className="font-bold text-slate-900 text-xs truncate group-hover:text-sky-600 transition-colors">
                              {place.canonicalName || place.name}
                            </h4>
                          </div>
                          <p className="text-[11px] text-slate-500 line-clamp-1 leading-snug">
                            {place.tagline || place.description}
                          </p>
                          <div className="flex items-center gap-2 text-[10px] text-slate-400 font-mono pt-0.5">
                            <span className="text-sky-600 font-bold uppercase">{place.primaryCategory}</span>
                            <span aria-hidden="true">•</span>
                            <span>{place.district} District</span>
                            <span aria-hidden="true">•</span>
                            <span>{place.rating ? `★ ${place.rating}` : "No reviews yet"}</span>
                          </div>
                        </button>
                      </div>

                      {/* Action Buttons Row — Directions, Save, +Origin, +Dest */}
                      <div className="flex items-center justify-between gap-1.5 pt-1.5 border-t border-slate-100">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleGetDirections(place)}
                            className="px-2.5 py-1.5 min-h-[32px] rounded-lg bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200 text-[11px] font-bold flex items-center gap-1 transition active:scale-95 cursor-pointer focus-visible:ring-2 focus-visible:ring-sky-400"
                            aria-label={`Get directions to ${place.canonicalName || place.name}`}
                          >
                            <Navigation className="w-3.5 h-3.5" aria-hidden="true" />
                            Directions
                          </button>

                          <button
                            type="button"
                            aria-pressed={isSaved}
                            onClick={() => {
                              toggleSavePlace(place);
                              setStatusMessage(isSaved ? `Removed ${place.name} from saved places` : `Saved ${place.name} to collection`);
                            }}
                            className={`px-2.5 py-1.5 min-h-[32px] rounded-lg text-[11px] font-bold flex items-center gap-1 transition active:scale-95 cursor-pointer border focus-visible:ring-2 focus-visible:ring-sky-400 ${
                              isSaved
                                ? "bg-sky-100 text-sky-700 border-sky-300"
                                : "bg-slate-50 hover:bg-slate-100 text-slate-600 border-slate-200"
                            }`}
                            aria-label={isSaved ? `Remove ${place.name} from saved places` : `Save ${place.name}`}
                          >
                            <Bookmark className={`w-3.5 h-3.5 ${isSaved ? "fill-sky-500 text-sky-600" : ""}`} aria-hidden="true" />
                            {isSaved ? "Saved" : "Save"}
                          </button>
                        </div>

                        <div className="flex items-center gap-1">
                          {selectedOrigin && selectedDestination && (
                            <button
                              type="button"
                              onClick={() => {
                                if (!waypoints.some((w) => w.id === place.id)) {
                                  setWaypoints((prev) => [...prev, place]);
                                  toast.success(`Added ${place.canonicalName || place.name} as En-Route Stop 📍`);
                                  setStatusMessage(`Added ${place.canonicalName || place.name} as stop`);
                                } else {
                                  handleRemoveRecommendedStop(place.id);
                                  toast.info(`Removed ${place.canonicalName || place.name} from stops`);
                                }
                              }}
                              className={`px-2 py-1.5 min-h-[32px] rounded-lg border text-[10px] font-bold transition active:scale-95 cursor-pointer focus-visible:ring-2 focus-visible:ring-amber-400 ${
                                waypoints.some((w) => w.id === place.id)
                                  ? "bg-amber-100 text-amber-800 border-amber-300"
                                  : "bg-amber-50 hover:bg-amber-100 text-amber-700 border-amber-200"
                              }`}
                              aria-label={`Add ${place.name} as en-route stop`}
                              title="Add as intermediate stop along your route"
                            >
                              {waypoints.some((w) => w.id === place.id) ? "✓ Stop" : "+ Stop"}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedOrigin(place);
                              toast.success(`Set ${place.canonicalName || place.name} as Route Origin ✓`);
                              setStatusMessage(`Set ${place.canonicalName || place.name} as Route Origin`);
                            }}
                            className="px-2 py-1.5 min-h-[32px] rounded-lg bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200 text-[10px] font-bold transition active:scale-95 cursor-pointer focus-visible:ring-2 focus-visible:ring-sky-400"
                            aria-label={`Set ${place.name} as Route Origin`}
                          >
                            + Origin
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedDestination(place);
                              toast.success(`Set ${place.canonicalName || place.name} as Route Destination ✓`);
                              setStatusMessage(`Set ${place.canonicalName || place.name} as Route Destination`);
                            }}
                            className="px-2 py-1.5 min-h-[32px] rounded-lg bg-sky-600 hover:bg-sky-700 text-white border border-sky-600 text-[10px] font-bold transition active:scale-95 cursor-pointer focus-visible:ring-2 focus-visible:ring-sky-400 shadow-sm"
                            aria-label={`Set ${place.name} as Route Destination`}
                          >
                            + Dest
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })
              )}
            </div>
          )}
        </div>
      </motion.aside>

      {/* Bottom Right Hovered Place Details Preview Card */}
      <AnimatePresence>
        {hoveredPlace && (
          <motion.div
            initial={{ opacity: 0, y: 15, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.95 }}
            transition={{ duration: 0.18, ease: "easeOut" }}
            className="absolute right-20 bottom-6 z-40 w-80 max-w-[calc(100vw-6rem)] p-3.5 rounded-2xl bg-[#0f172a]/95 backdrop-blur-xl border border-amber-500/40 shadow-2xl shadow-black/80 text-white pointer-events-auto"
          >
            <div className="flex items-start justify-between gap-2 mb-1.5">
              <div className="flex items-center gap-1.5 min-w-0">
                <span className="text-base shrink-0">
                  {hoveredPlace.primaryCategory === "temples"
                    ? "🛕"
                    : hoveredPlace.primaryCategory === "waterfalls"
                    ? "💧"
                    : hoveredPlace.primaryCategory === "beaches"
                    ? "🏖️"
                    : hoveredPlace.primaryCategory === "heritage"
                    ? "🏛️"
                    : hoveredPlace.primaryCategory === "hills"
                    ? "⛰️"
                    : hoveredPlace.primaryCategory === "food"
                    ? "🍲"
                    : "📍"}
                </span>
                <div className="min-w-0">
                  <h4 className="font-bold text-sm text-amber-300 truncate leading-tight">
                    {hoveredPlace.canonicalName || hoveredPlace.name}
                  </h4>
                  <span className="text-[10px] text-slate-400 block truncate">
                    {hoveredPlace.district} District
                    {"detourKm" in hoveredPlace && (hoveredPlace as any).detourKm !== undefined
                      ? ` · +${(hoveredPlace as any).detourKm}km detour`
                      : ""}
                  </span>
                </div>
              </div>

              {"detourKm" in hoveredPlace && (hoveredPlace as any).detourKm !== undefined && (
                <span className="text-[9px] font-mono font-bold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40 shrink-0">
                  +{(hoveredPlace as any).detourKm} km
                </span>
              )}
            </div>

            <p className="text-xs text-slate-300 line-clamp-2 leading-relaxed mb-3">
              {hoveredPlace.tagline || hoveredPlace.description}
            </p>

            <div className="flex items-center gap-2 pt-2 border-t border-white/10">
              <button
                type="button"
                onClick={() => handleFocusCorridorPlace(hoveredPlace)}
                className="flex-1 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-slate-200 text-xs font-bold transition flex items-center justify-center gap-1"
              >
                <span>🔍 Zoom to Pin</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!waypoints.some((w) => w.id === hoveredPlace.id)) {
                    setWaypoints((prev) => [...prev, hoveredPlace]);
                    toast.success(`Added ${hoveredPlace.name} to route stops 📍`);
                  } else {
                    handleRemoveRecommendedStop(hoveredPlace.id);
                  }
                }}
                className={`flex-1 py-1.5 rounded-xl text-xs font-extrabold transition flex items-center justify-center gap-1 ${
                  waypoints.some((w) => w.id === hoveredPlace.id)
                    ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
                    : "bg-emerald-500 hover:bg-emerald-400 text-black shadow-md shadow-emerald-500/25"
                }`}
              >
                {waypoints.some((w) => w.id === hoveredPlace.id) ? "✓ Added" : "+ Add Stop"}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Controls (Zoom & Location) - Draggable */}
      <motion.div
        drag
        dragMomentum={false}
        className="absolute right-4 bottom-6 z-50 flex flex-col gap-2 pointer-events-auto touch-none cursor-grab active:cursor-grabbing"
      >
        <button
          type="button"
          onClick={handleUseCurrentLocation}
          title="Center on My Location"
          className="p-3 bg-[#121821]/90 backdrop-blur-2xl border border-white/15 text-white rounded-full shadow-2xl hover:bg-emerald-500 hover:text-black transition cursor-pointer"
        >
          <LocateFixed className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => leafletMapRef.current?.zoomIn()}
          title="Zoom In"
          className="p-3 bg-[#121821]/90 backdrop-blur-2xl border border-white/15 text-white rounded-full shadow-2xl hover:bg-white/20 transition cursor-pointer font-extrabold text-sm"
        >
          +
        </button>
        <button
          type="button"
          onClick={() => leafletMapRef.current?.zoomOut()}
          title="Zoom Out"
          className="p-3 bg-[#121821]/90 backdrop-blur-2xl border border-white/15 text-white rounded-full shadow-2xl hover:bg-white/20 transition cursor-pointer font-extrabold text-sm"
        >
          −
        </button>
      </motion.div>
    </div>
  );
}
