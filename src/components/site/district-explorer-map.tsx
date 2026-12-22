import { useEffect, useRef, useState } from "react";
import type L from "leaflet";
import { DistrictSpot, DistrictCategoryKey } from "@/lib/data/districts";
import { getGoogleTileUrl, loadGoogleMapsScript } from "@/lib/google-maps-loader";
import { getStoredUserLocation } from "@/lib/user-location-manager";
import { Badge } from "@/components/ui/badge";
import { MapPin, Star, Clock, X, Layers } from "lucide-react";
import { escapeHtml } from "@/lib/html-escape";

interface DistrictExplorerMapProps {
  spots: DistrictSpot[];
  centerCoords: [number, number];
  defaultZoom: number;
  selectedCategory: DistrictCategoryKey;
  activeSpotId: string | null;
  onSelectSpot: (spot: DistrictSpot | null) => void;
  facilityFilters?: Record<string, boolean>;
  className?: string;
}

export type MapTileStyle = "google-roadmap" | "google-satellite" | "google-terrain" | "osm";

const CATEGORY_COLORS: Record<string, { bg: string; border: string; text: string; pinBg: string }> = {
  temples: { bg: "#f59e0b", border: "#d97706", text: "#78350f", pinBg: "#f59e0b" },
  "tourist-spots": { bg: "#0EA5E9", border: "#0284C7", text: "#0C4A6E", pinBg: "#0EA5E9" },
  "food-spots": { bg: "#f97316", border: "#ea580c", text: "#7c2d12", pinBg: "#f97316" },
  "thrift-streets": { bg: "#a855f7", border: "#9333ea", text: "#581c87", pinBg: "#a855f7" },
};

function getCategoryIconSymbol(cat: string): string {
  const c = cat.toLowerCase();
  if (c.includes("lake") || c.includes("water") || c.includes("reservoir") || c.includes("dam")) return "🌊";
  if (c.includes("waterfall") || c.includes("falls") || c.includes("stream")) return "💦";
  if (c.includes("viewpoint") || c.includes("peak") || c.includes("cliff") || c.includes("rock")) return "🌄";
  if (c.includes("park") || c.includes("garden")) return "🌳";
  if (c.includes("cave") || c.includes("geological")) return "🪨";
  if (c.includes("forest") || c.includes("nature") || c.includes("sanctuary")) return "🌲";
  if (c.includes("temple") || c.includes("spiritual") || c.includes("shrine")) return "🛕";
  if (c.includes("food") || c.includes("culinary") || c.includes("mess")) return "🍱";
  if (c.includes("thrift") || c.includes("shopping") || c.includes("craft")) return "🛍️";
  if (c.includes("trek") || c.includes("trail") || c.includes("walk")) return "🥾";
  if (c.includes("village") || c.includes("countryside")) return "🏘️";
  if (c.includes("beach") || c.includes("coast")) return "🌊";
  if (c.includes("heritage") || c.includes("museum") || c.includes("fort")) return "🏛️";
  return "📍";
}

function getTileLayerUrl(style: MapTileStyle): string {
  switch (style) {
    case "google-roadmap":
      return getGoogleTileUrl("roadmap");
    case "google-satellite":
      return getGoogleTileUrl("hybrid"); // High-res Satellite + Road Labels
    case "google-terrain":
      return "https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png"; // Topographic Elevation Contours & Mountain Relief
    case "osm":
      return "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"; // Dark Mode Mapcn
    default:
      return getGoogleTileUrl("roadmap");
  }
}

function computeDistrictBounds(LModule: typeof L, centerCoords: [number, number], spots: DistrictSpot[]) {
  const points: [number, number][] = [[centerCoords[0], centerCoords[1]]];
  spots.forEach((s) => {
    if (typeof s.latitude === "number" && typeof s.longitude === "number") {
      points.push([s.latitude, s.longitude]);
    }
  });

  let minLat = points[0][0];
  let maxLat = points[0][0];
  let minLng = points[0][1];
  let maxLng = points[0][1];

  points.forEach(([lat, lng]) => {
    if (lat < minLat) minLat = lat;
    if (lat > maxLat) maxLat = lat;
    if (lng < minLng) minLng = lng;
    if (lng > maxLng) maxLng = lng;
  });

  const padLat = Math.max(0.35, (maxLat - minLat) * 0.4);
  const padLng = Math.max(0.35, (maxLng - minLng) * 0.4);

  return LModule.latLngBounds(
    [minLat - padLat, minLng - padLng],
    [maxLat + padLat, maxLng + padLng]
  );
}

export function DistrictExplorerMap({
  spots,
  centerCoords,
  defaultZoom,
  selectedCategory,
  activeSpotId,
  onSelectSpot,
  className = "h-[540px] w-full rounded-3xl overflow-hidden shadow-2xl border border-zinc-800",
}: DistrictExplorerMapProps) {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const leafletRef = useRef<typeof L | null>(null);
  const markersRef = useRef<Map<string, L.Marker>>(new Map());

  const [mapStyle, setMapStyle] = useState<MapTileStyle>("google-roadmap");
  const [hoveredSpot, setHoveredSpot] = useState<DistrictSpot | null>(null);
  const [isPopupDismissed, setIsPopupDismissed] = useState(false);

  const filteredSpots = spots.filter((s) => selectedCategory === "all" || s.category === selectedCategory);

  // Load Google Maps JS SDK in background
  useEffect(() => {
    loadGoogleMapsScript().catch(() => {});
  }, []);

  // Initialize Map with Google Maps Tiles & Dynamic District Bounds
  useEffect(() => {
    if (typeof window === "undefined" || !mapContainerRef.current) return;
    let isCancelled = false;

    (async () => {
      const LModule = await import("leaflet");
      await import("leaflet/dist/leaflet.css");
      if (isCancelled || !mapContainerRef.current) return;

      leafletRef.current = LModule;
      const bounds = computeDistrictBounds(LModule, centerCoords, spots);

      if (!mapInstanceRef.current) {
        const map = LModule.map(mapContainerRef.current, {
          center: centerCoords,
          zoom: defaultZoom,
          minZoom: 9,
          maxZoom: 18,
          maxBounds: bounds,
          maxBoundsViscosity: 0.8,
          zoomControl: true,
          scrollWheelZoom: false,
        });

        // Google Maps Roadmap Tile Layer
        const tileLayer = LModule.tileLayer(getTileLayerUrl("google-roadmap"), {
          attribution: '&copy; <a href="https://maps.google.com">Google Maps Engine</a>',
          subdomains: ["mt0", "mt1", "mt2", "mt3"],
          maxZoom: 19,
        }).addTo(map);

        tileLayerRef.current = tileLayer;
        mapInstanceRef.current = map;
      } else {
        mapInstanceRef.current.setMaxBounds(bounds);
        mapInstanceRef.current.setView(centerCoords, defaultZoom);
      }
    })();

    return () => {
      isCancelled = true;
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, [centerCoords[0], centerCoords[1], defaultZoom, spots]);

  // Update Map Style (Google Roadmap / Satellite Hybrid / Topographic Terrain / Dark Mapcn)
  useEffect(() => {
    const map = mapInstanceRef.current;
    const LModule = leafletRef.current;
    if (!map || !LModule) return;

    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
    }

    const subdomains =
      mapStyle === "google-terrain"
        ? ["a", "b", "c"]
        : mapStyle === "osm"
        ? ["a", "b", "c", "d"]
        : ["mt0", "mt1", "mt2", "mt3"];

    const attribution =
      mapStyle === "google-terrain"
        ? '&copy; <a href="https://opentopomap.org">OpenTopoMap</a>'
        : mapStyle === "osm"
        ? '&copy; <a href="https://carto.com">CARTO Dark</a>'
        : '&copy; <a href="https://maps.google.com">Google Maps Engine</a>';

    const newTileLayer = LModule.tileLayer(getTileLayerUrl(mapStyle), {
      attribution,
      subdomains,
      maxZoom: 19,
    }).addTo(map);

    tileLayerRef.current = newTileLayer;
  }, [mapStyle]);

  // Update Markers
  useEffect(() => {
    const map = mapInstanceRef.current;
    const LModule = leafletRef.current;
    if (!map || !LModule) return;

    // Clear old markers
    markersRef.current.forEach((marker) => marker.remove());
    markersRef.current.clear();

    // Plot user current location marker if enabled
    const userLoc = getStoredUserLocation();
    if (userLoc.enabled && userLoc.coords) {
      const userIcon = LModule.divIcon({
        className: "custom-user-location-marker",
        html: `
          <div style="
            display: flex;
            align-items: center;
            justify-content: center;
            width: 32px;
            height: 32px;
            border-radius: 50%;
            background-color: #3b82f6;
            border: 3px solid white;
            box-shadow: 0 0 12px rgba(59, 130, 246, 0.8);
            color: white;
            font-size: 14px;
            font-weight: bold;
          ">
            📍
          </div>
        `,
        iconSize: [32, 32],
        iconAnchor: [16, 16],
      });

      const userMarker = LModule.marker([userLoc.coords.lat, userLoc.coords.lng], { icon: userIcon }).addTo(map);
      userMarker.bindTooltip(`Your Current Location (${escapeHtml(userLoc.city)})`, { direction: "top", offset: [0, -10] });
      markersRef.current.set("user-current-location", userMarker);
    }

    filteredSpots.forEach((spot) => {
      const colorScheme = CATEGORY_COLORS[spot.category] || CATEGORY_COLORS.temples;
      const emoji = getCategoryIconSymbol(spot.category);

      const customIcon = LModule.divIcon({
        className: "custom-district-marker",
        html: `
          <div style="
            position: relative;
            display: flex;
            align-items: center;
            justify-content: center;
            width: 38px;
            height: 38px;
            border-radius: 50%;
            background-color: ${colorScheme.pinBg};
            border: 2px solid white;
            box-shadow: 0 4px 14px rgba(0,0,0,0.4);
            font-size: 18px;
            cursor: pointer;
            transition: transform 0.2s ease;
          ">
            <span>${emoji}</span>
          </div>
        `,
        iconSize: [38, 38],
        iconAnchor: [19, 19],
      });

      const marker = LModule.marker([spot.latitude, spot.longitude], { icon: customIcon }).addTo(map);

      marker.on("click", () => {
        onSelectSpot(spot);
        setIsPopupDismissed(false);
        map.flyTo([spot.latitude, spot.longitude], 15, { duration: 1 });
      });

      marker.on("mouseover", () => {
        if (typeof window !== "undefined" && window.matchMedia("(pointer: fine)").matches) {
          setHoveredSpot(spot);
          setIsPopupDismissed(false);
        }
      });

      marker.on("mouseout", () => {
        setHoveredSpot(null);
      });

      markersRef.current.set(spot.id, marker);
    });
  }, [filteredSpots, onSelectSpot]);

  // Handle activeSpotId changes (flying to marker from place card click)
  useEffect(() => {
    if (!activeSpotId || !mapInstanceRef.current) return;
    const targetSpot = spots.find((s) => s.id === activeSpotId);
    if (targetSpot) {
      setIsPopupDismissed(false);
      mapInstanceRef.current.flyTo([targetSpot.latitude, targetSpot.longitude], 15, { duration: 1.2 });
    }
  }, [activeSpotId, spots]);

  const activeOrHoveredSpot = hoveredSpot || spots.find((s) => s.id === activeSpotId);

  return (
    <div className="relative size-full transform-gpu">
      <div ref={mapContainerRef} className={className} />

      {/* Google Maps / Mapcn Engine Indicator */}
      <div className="pointer-events-none absolute top-3 left-3 z-[900] flex items-center gap-2 rounded-xl border border-sky-100 bg-white/95 px-3 py-1.5 backdrop-blur-md text-xs text-sky-700 font-mono shadow-md">
        <span className="size-2 rounded-full bg-sky-500 animate-pulse" />
        <span className="font-bold">
          {mapStyle === "google-roadmap"
            ? "GOOGLE MAPS ROADMAP"
            : mapStyle === "google-satellite"
            ? "GOOGLE SATELLITE HYBRID"
            : mapStyle === "google-terrain"
            ? "TOPOGRAPHIC ELEVATION TERRAIN"
            : "LIGHT MAP MODE"}{" "}
          · BOUNDARY LOCKED
        </span>
      </div>

      {/* Map Style Selector Controls (Google Roadmap / Satellite / Terrain / Light Map) */}
      <div className="absolute top-3 right-3 z-[900] flex items-center gap-1 rounded-xl border border-slate-200/90 bg-white/95 p-1 backdrop-blur-md text-xs shadow-md">
        <button
          onClick={() => setMapStyle("google-roadmap")}
          className={`px-2.5 py-1 rounded-lg font-bold transition cursor-pointer ${
            mapStyle === "google-roadmap" ? "bg-primary text-primary-foreground shadow-sm" : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
          }`}
        >
          🗺️ Google Map
        </button>
        <button
          onClick={() => setMapStyle("google-satellite")}
          className={`px-2.5 py-1 rounded-lg font-bold transition cursor-pointer ${
            mapStyle === "google-satellite" ? "bg-primary text-primary-foreground shadow-sm" : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
          }`}
        >
          🛰️ Satellite
        </button>
        <button
          onClick={() => setMapStyle("google-terrain")}
          className={`px-2.5 py-1 rounded-lg font-bold transition cursor-pointer ${
            mapStyle === "google-terrain" ? "bg-primary text-primary-foreground shadow-sm" : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
          }`}
        >
          ⛰️ Topo Terrain
        </button>
        <button
          onClick={() => setMapStyle("osm")}
          className={`px-2.5 py-1 rounded-lg font-bold transition cursor-pointer ${
            mapStyle === "osm" ? "bg-primary text-primary-foreground shadow-sm" : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
          }`}
        >
          🌙 Night Map
        </button>
      </div>

      {/* Compact Floating Map Card Popup (Sleek & Non-Intrusive) */}
      {activeOrHoveredSpot && !isPopupDismissed && (
        <div className="absolute bottom-4 left-4 z-[1000] w-72 md:w-80 rounded-2xl border border-sky-100 bg-white/95 p-3.5 text-slate-800 shadow-xl backdrop-blur-md animate-in fade-in slide-in-from-bottom-2">
          <div className="flex items-start justify-between gap-2">
            <Badge variant="outline" className="border-sky-200 bg-sky-50 text-sky-700 text-xs uppercase tracking-wider font-bold">
              {getCategoryIconSymbol(activeOrHoveredSpot.category)} {activeOrHoveredSpot.categoryLabel}
            </Badge>

            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1 text-xs font-bold text-amber-500">
                <Star className="size-3.5 fill-amber-400 text-amber-500" />
                <span>{activeOrHoveredSpot.rating}</span>
              </div>
              <button
                onClick={() => setIsPopupDismissed(true)}
                className="rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition cursor-pointer"
                title="Dismiss overlay"
              >
                <X className="size-3.5" />
              </button>
            </div>
          </div>

          <h4 className="mt-1.5 font-display text-sm font-bold text-slate-900 line-clamp-1">{activeOrHoveredSpot.name}</h4>
          <p className="mt-0.5 text-xs text-slate-600 line-clamp-2 leading-tight">{activeOrHoveredSpot.tagline}</p>

          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 pt-1.5 border-t border-slate-100">
            <span className="flex items-center gap-1">
              <MapPin className="size-3 text-sky-600" />
              {activeOrHoveredSpot.address.split(",")[0]}
            </span>
            <span className="flex items-center gap-1">
              <Clock className="size-3 text-sky-600" />
              {activeOrHoveredSpot.timings}
            </span>
          </div>

          {activeOrHoveredSpot.mustTry && (
            <div className="mt-1.5 flex flex-wrap gap-1">
              {activeOrHoveredSpot.mustTry.slice(0, 2).map((item, idx) => (
                <span key={idx} className="rounded bg-sky-50 px-1.5 py-0.5 text-xs font-medium text-sky-700 border border-sky-100">
                  • {item}
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Floating Map Category Legend */}
      <div className="absolute bottom-4 right-4 z-[900] flex items-center gap-3 rounded-xl border border-slate-200 bg-white/90 px-3 py-1.5 backdrop-blur-md text-xs shadow-sm">
        <div className="flex items-center gap-1.5 text-amber-600">
          <span>🛕</span> <span className="font-bold text-slate-700">Temples</span>
        </div>
        <div className="flex items-center gap-1.5 text-sky-600">
          <span>🏛️</span> <span className="font-bold text-slate-700">Tourist</span>
        </div>
        <div className="flex items-center gap-1.5 text-orange-600">
          <span>🍲</span> <span className="font-bold text-slate-700">Food</span>
        </div>
        <div className="flex items-center gap-1.5 text-purple-600">
          <span>🛍️</span> <span className="font-bold text-slate-700">Thrift Streets</span>
        </div>
      </div>
    </div>
  );
}
