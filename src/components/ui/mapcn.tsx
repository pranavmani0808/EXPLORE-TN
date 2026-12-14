import React, {
  createContext,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Compass,
  Layers,
  Maximize2,
  Minus,
  Navigation,
  Plus,
  RotateCcw,
  Sparkles,
  Star,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { getGoogleTileUrl, loadGoogleMapsScript } from "@/lib/google-maps-loader";

// Types & Interfaces
export interface LatLng {
  latitude: number;
  longitude: number;
}

export type MapStyle = "dark" | "outdoors" | "satellite";

export interface MapContextType {
  center: [number, number];
  zoom: number;
  setZoom: (zoom: number | ((prev: number) => number)) => void;
  setCenter: (center: [number, number]) => void;
  style: MapStyle;
  setStyle: (style: MapStyle) => void;
  selectedMarkerId: string | null;
  setSelectedMarkerId: (id: string | null) => void;
  hoveredMarkerId: string | null;
  setHoveredMarkerId: (id: string | null) => void;
  isLoaded: boolean;
  leafletMap: any;
  /** Fits the view to the map's fitPoints, or resets to Tamil Nadu when there are none. */
  resetView: () => void;
}

const MapContext = createContext<MapContextType | null>(null);

export function useMap() {
  const context = useContext(MapContext);
  if (!context) {
    throw new Error("Map components must be rendered within a <Map> container.");
  }
  return context;
}

interface MarkerContextType {
  latitude: number;
  longitude: number;
  markerId: string;
  isSelected: boolean;
  isHovered: boolean;
}

const MarkerContext = createContext<MarkerContextType | null>(null);

export function useMarker() {
  const context = useContext(MarkerContext);
  if (!context) {
    throw new Error("Marker child components must be rendered within a <MapMarker>.");
  }
  return context;
}

// 1. Root <Map> Component
export interface MapProps {
  center?: [number, number];
  zoom?: number;
  style?: MapStyle;
  className?: string;
  children?: ReactNode;
  interactive?: boolean;
  /** Points ([lat, lng]) the map zooms to fit on load and on reset, e.g. a route's stops. */
  fitPoints?: Array<[number, number]>;
  /** Closest zoom when fitting; raise it for stops inside one town. */
  fitMaxZoom?: number;
  /** Change this number to re-fit the view to fitPoints. */
  fitKey?: number;
}

export function Map({
  center: initialCenter = [10.5, 78.5], // Default Tamil Nadu center
  zoom: initialZoom = 7,
  style: initialStyle = "dark",
  className,
  children,
  interactive = true,
  fitPoints,
  fitMaxZoom = 11,
  fitKey = 0,
}: MapProps) {
  const fitPointsRef = useRef(fitPoints);
  fitPointsRef.current = fitPoints;
  const [center, setCenter] = useState<[number, number]>(initialCenter);
  const [zoom, setZoom] = useState<number>(initialZoom);
  const [style, setStyle] = useState<MapStyle>(initialStyle);
  const [selectedMarkerId, setSelectedMarkerId] = useState<string | null>(null);
  const [hoveredMarkerId, setHoveredMarkerId] = useState<string | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);

  const mapContainerRef = useRef<HTMLDivElement>(null);
  const leafletMapRef = useRef<any>(null);
  const tileLayerRef = useRef<any>(null);
  const leafletModuleRef = useRef<any>(null);

  // Initialize Leaflet Map Base Layer
  useEffect(() => {
    if (typeof window === "undefined") return;
    let isMounted = true;

    async function initLeaflet() {
      try {
        const L = await import("leaflet");
        await import("leaflet/dist/leaflet.css");

        if (!isMounted || !mapContainerRef.current || leafletMapRef.current) return;

        leafletModuleRef.current = L;

        const map = L.map(mapContainerRef.current, {
          center: initialCenter,
          zoom: initialZoom,
          zoomControl: false,
          attributionControl: false,
          dragging: interactive,
          scrollWheelZoom: interactive,
          touchZoom: interactive,
          doubleClickZoom: interactive,
        });

        const getTileUrl = (s: MapStyle) => {
          if (s === "satellite") {
            return getGoogleTileUrl("satellite");
          }
          if (s === "outdoors") {
            return getGoogleTileUrl("terrain");
          }
          return getGoogleTileUrl("roadmap");
        };

        loadGoogleMapsScript().catch(() => {});

        const tileLayer = L.tileLayer(getTileUrl(initialStyle), {
          maxZoom: 19,
          subdomains: "abcd",
        }).addTo(map);

        tileLayerRef.current = tileLayer;
        leafletMapRef.current = map;

        // Synchronize map pan & zoom state
        const handleMapMove = () => {
          if (!map) return;
          const c = map.getCenter();
          setCenter([c.lat, c.lng]);
          setZoom(map.getZoom());
        };

        // Overlay markers are positioned from this state, so keep it in step with every view change.
        map.on("move zoom zoomend moveend resize viewreset", handleMapMove);

        fitView(map, L, false);
        // Force Leaflet viewport recalculation after mount, then re-fit to the final size
        setTimeout(() => {
          if (map && leafletMapRef.current === map) {
            map.invalidateSize();
            fitView(map, L, false);
            handleMapMove();
          }
        }, 150);

        setIsLoaded(true);
      } catch (err) {
        console.error("Leaflet Mapcn initialization fallback", err);
        setIsLoaded(true);
      }
    }

    initLeaflet();

    const handleResize = () => {
      if (leafletMapRef.current) {
        leafletMapRef.current.invalidateSize();
      }
    };
    window.addEventListener("resize", handleResize);

    return () => {
      isMounted = false;
      window.removeEventListener("resize", handleResize);
      if (leafletMapRef.current) {
        leafletMapRef.current.remove();
        leafletMapRef.current = null;
      }
    };
  }, []);

  function fitView(map: any, L: any, animate = true) {
    const pts = fitPointsRef.current;
    if (pts && pts.length > 1) {
      map.fitBounds(L.latLngBounds(pts), { padding: [56, 56], maxZoom: fitMaxZoom, animate });
    } else if (pts && pts.length === 1) {
      map.setView(pts[0], fitMaxZoom, { animate });
    } else {
      map.setView(initialCenter, initialZoom, { animate });
    }
  }

  const resetView = () => {
    const map = leafletMapRef.current;
    const L = leafletModuleRef.current;
    if (map && L) fitView(map, L);
  };

  // Follow center/zoom prop changes (e.g. "Focus on map" for a stop)
  const firstPropSync = useRef(true);
  useEffect(() => {
    if (firstPropSync.current) {
      firstPropSync.current = false;
      return;
    }
    leafletMapRef.current?.flyTo(initialCenter, initialZoom, { duration: 0.8 });
  }, [initialCenter[0], initialCenter[1], initialZoom]);

  // Re-fit when the caller bumps fitKey (e.g. a "Reset view" button)
  const firstFitSync = useRef(true);
  useEffect(() => {
    if (firstFitSync.current) {
      firstFitSync.current = false;
      return;
    }
    resetView();
  }, [fitKey]);

  // Update Leaflet Tile Layer on Style Switch
  useEffect(() => {
    const map = leafletMapRef.current;
    const L = leafletModuleRef.current;
    if (!map || !L) return;

    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
    }

    const tileUrl =
      style === "satellite"
        ? getGoogleTileUrl("satellite")
        : style === "outdoors"
        ? getGoogleTileUrl("terrain")
        : getGoogleTileUrl("roadmap");

    const newTiles = L.tileLayer(tileUrl, { maxZoom: 19, subdomains: "abcd" });
    newTiles.addTo(map);
    tileLayerRef.current = newTiles;
  }, [style]);

  // Synchronize programmatic center/zoom updates
  const handleSetCenter = (newCenter: [number, number]) => {
    setCenter(newCenter);
    if (leafletMapRef.current) {
      leafletMapRef.current.setView(newCenter, zoom);
    }
  };

  const handleSetZoom = (newZoom: number | ((prev: number) => number)) => {
    setZoom((prev) => {
      const nextZoom = typeof newZoom === "function" ? newZoom(prev) : newZoom;
      if (leafletMapRef.current) {
        leafletMapRef.current.setZoom(nextZoom);
      }
      return nextZoom;
    });
  };

  return (
    <MapContext.Provider
      value={{
        center,
        zoom,
        setZoom: handleSetZoom,
        setCenter: handleSetCenter,
        style,
        setStyle,
        selectedMarkerId,
        setSelectedMarkerId,
        hoveredMarkerId,
        setHoveredMarkerId,
        isLoaded,
        leafletMap: leafletMapRef.current,
        resetView,
      }}
    >
      <div
        className={cn(
          "relative overflow-hidden rounded-3xl border border-border bg-card text-card-foreground shadow-elevate select-none",
          style === "dark" && "bg-slate-950 text-slate-100",
          style === "satellite" && "bg-slate-900 text-slate-50",
          style === "outdoors" && "bg-slate-100 text-slate-900",
          className,
        )}
      >
        {/* Leaflet Real Tile Map Container */}
        <div ref={mapContainerRef} className="absolute inset-0 size-full z-0" />

        {/* Fallback Background Grid */}
        <div className="absolute inset-0 pointer-events-none opacity-10 bg-[radial-gradient(#10b981_1px,transparent_1px)] [background-size:16px_16px] z-1" />

        {/* Child Layers & Map Elements */}
        {children}
      </div>
    </MapContext.Provider>
  );
}

// 2. <MapMarker> Component
export interface MapMarkerProps {
  latitude: number;
  longitude: number;
  id?: string;
  onClick?: () => void;
  children?: ReactNode;
  className?: string;
}

export function MapMarker({
  latitude,
  longitude,
  id: customId,
  onClick,
  children,
  className,
}: MapMarkerProps) {
  const generatedId = useId();
  const markerId = customId || generatedId;
  const { center, zoom, selectedMarkerId, setSelectedMarkerId, hoveredMarkerId, setHoveredMarkerId, leafletMap } =
    useMap();

  let leftPct = 50 + (longitude - center[1]) * 15 * Math.pow(2, zoom - 7);
  let topPct = 50 - (latitude - center[0]) * 25 * Math.pow(2, zoom - 7);

  // Precise Leaflet Point Conversion
  if (leafletMap) {
    try {
      const container = leafletMap.getContainer();
      const point = leafletMap.latLngToContainerPoint([latitude, longitude]);
      if (container && container.clientWidth && container.clientHeight) {
        leftPct = (point.x / container.clientWidth) * 100;
        topPct = (point.y / container.clientHeight) * 100;
      }
    } catch {
      // Fallback to haversine math calculation
    }
  }

  const isSelected = selectedMarkerId === markerId;
  const isHovered = hoveredMarkerId === markerId;

  // Don't render markers off-screen
  if (leftPct < -15 || leftPct > 115 || topPct < -15 || topPct > 115) {
    return null;
  }

  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedMarkerId(isSelected ? null : markerId);
    onClick?.();
  };

  return (
    <MarkerContext.Provider value={{ latitude, longitude, markerId, isSelected, isHovered }}>
      <div
        style={{ left: `${leftPct}%`, top: `${topPct}%` }}
        className={cn("absolute -translate-x-1/2 -translate-y-1/2 z-20 cursor-pointer", className)}
        onClick={handleClick}
        onMouseEnter={() => setHoveredMarkerId(markerId)}
        onMouseLeave={() => setHoveredMarkerId(null)}
      >
        {children}
      </div>
    </MarkerContext.Provider>
  );
}

// 3. <MarkerContent> Component
export interface MarkerContentProps {
  children?: ReactNode;
  className?: string;
}

export function MarkerContent({ children, className }: MarkerContentProps) {
  const { isSelected } = useMarker();

  return (
    <motion.div
      whileHover={{ scale: 1.15 }}
      animate={{ scale: isSelected ? 1.25 : 1 }}
      className={cn("relative flex items-center justify-center", className)}
    >
      {children || (
        <span className="relative flex size-4">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
          <span className="relative inline-flex size-4 rounded-full bg-emerald-500 ring-4 ring-emerald-500/30" />
        </span>
      )}
    </motion.div>
  );
}

// 4. <MarkerLabel> Component
export interface MarkerLabelProps {
  children: ReactNode;
  className?: string;
}

export function MarkerLabel({ children, className }: MarkerLabelProps) {
  return (
    <span
      className={cn(
        "mt-1 block whitespace-nowrap rounded-md border border-border/50 bg-background/80 px-2 py-0.5 font-display text-[11px] font-medium tracking-wide shadow-sm backdrop-blur-md",
        className,
      )}
    >
      {children}
    </span>
  );
}

// 5. <MarkerPopup> Component
export interface MarkerPopupProps {
  children?: ReactNode;
  title?: string;
  rating?: number;
  className?: string;
}

export function MarkerPopup({ children, title, rating, className }: MarkerPopupProps) {
  const { isSelected } = useMarker();
  const { setSelectedMarkerId } = useMap();

  if (!isSelected) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: 10, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 8, scale: 0.95 }}
        className={cn(
          "absolute bottom-full left-1/2 mb-3 -translate-x-1/2 z-30 w-56 rounded-2xl border border-border bg-card/95 p-3.5 shadow-elevate backdrop-blur-xl",
          className,
        )}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={() => setSelectedMarkerId(null)}
          className="absolute right-2.5 top-2.5 rounded-full p-1 text-muted-foreground hover:bg-accent hover:text-foreground"
          aria-label="Close popup"
        >
          <X className="size-3.5" />
        </button>

        {title && (
          <div className="mb-1.5 flex items-center justify-between pr-4">
            <h4 className="font-display text-xs font-semibold text-foreground">{title}</h4>
            {rating && (
              <span className="flex items-center gap-1 text-[11px] font-semibold text-amber-500">
                <Star className="size-3 fill-amber-500" /> {rating}
              </span>
            )}
          </div>
        )}

        {children}
      </motion.div>
    </AnimatePresence>
  );
}

// 6. <MarkerTooltip> Component
export interface MarkerTooltipProps {
  children: ReactNode;
  className?: string;
}

export function MarkerTooltip({ children, className }: MarkerTooltipProps) {
  const { isHovered, isSelected } = useMarker();

  if (!isHovered || isSelected) return null;

  return (
    <div
      className={cn(
        "pointer-events-none absolute bottom-full left-1/2 mb-2 -translate-x-1/2 whitespace-nowrap rounded-lg border border-border bg-popover/90 px-2.5 py-1 text-xs font-medium text-popover-foreground shadow-md backdrop-blur-md z-30",
        className,
      )}
    >
      {children}
    </div>
  );
}

// 7. Standalone <MapPopup> Component
export interface MapPopupProps {
  latitude: number;
  longitude: number;
  onClose?: () => void;
  closeButton?: boolean;
  focusAfterOpen?: boolean;
  closeOnClick?: boolean;
  children: ReactNode;
  className?: string;
}

export function MapPopup({
  latitude,
  longitude,
  onClose,
  closeButton = false,
  children,
  className,
}: MapPopupProps) {
  const { center, zoom, leafletMap } = useMap();
  let leftPct = 50 + (longitude - center[1]) * 15 * Math.pow(2, zoom - 7);
  let topPct = 50 - (latitude - center[0]) * 25 * Math.pow(2, zoom - 7);

  if (leafletMap) {
    try {
      const container = leafletMap.getContainer();
      const point = leafletMap.latLngToContainerPoint([latitude, longitude]);
      if (container && container.clientWidth && container.clientHeight) {
        leftPct = (point.x / container.clientWidth) * 100;
        topPct = (point.y / container.clientHeight) * 100;
      }
    } catch {}
  }

  if (leftPct < -10 || leftPct > 110 || topPct < -10 || topPct > 110) {
    return null;
  }

  return (
    <div
      style={{ left: `${leftPct}%`, top: `${topPct}%` }}
      className={cn(
        "absolute -translate-x-1/2 -translate-y-full z-30 mb-2 min-w-56 rounded-2xl border border-slate-700 bg-slate-900/95 p-4 text-white shadow-2xl backdrop-blur-xl",
        className,
      )}
      onClick={(e) => e.stopPropagation()}
    >
      {closeButton && onClose && (
        <button
          type="button"
          onClick={onClose}
          className="absolute right-2.5 top-2.5 rounded-full p-1 text-slate-400 hover:bg-white/10 hover:text-white transition cursor-pointer"
          aria-label="Close popup"
        >
          <X className="size-3.5" />
        </button>
      )}
      {children}
    </div>
  );
}

// 8. <MapControls> Component
export interface MapControlsProps {
  position?: "top-right" | "top-left" | "bottom-right" | "bottom-left";
  className?: string;
}

export function MapControls({ position = "top-right", className }: MapControlsProps) {
  const { setZoom, style, setStyle, resetView } = useMap();

  const positionClasses = {
    "top-right": "top-4 right-4",
    "top-left": "top-4 left-4",
    "bottom-right": "bottom-4 right-4",
    "bottom-left": "bottom-4 left-4",
  };

  return (
    <div className={cn("absolute z-30 flex flex-col items-end gap-2", positionClasses[position], className)}>
      <div className="flex w-9 flex-col overflow-hidden rounded-xl border border-slate-200 bg-white/95 text-slate-700 shadow-md backdrop-blur-md">
        <button
          onClick={() => setZoom((z) => Math.min(z + 1, 18))}
          className="grid h-9 w-9 place-items-center hover:bg-sky-50 hover:text-sky-700 transition-colors"
          aria-label="Zoom in"
        >
          <Plus className="size-4" />
        </button>
        <div className="h-px bg-border" />
        <button
          onClick={() => setZoom((z) => Math.max(z - 1, 4))}
          className="grid h-9 w-9 place-items-center hover:bg-sky-50 hover:text-sky-700 transition-colors"
          aria-label="Zoom out"
        >
          <Minus className="size-4" />
        </button>
        <div className="h-px bg-border" />
        <button
          onClick={resetView}
          className="grid h-9 w-9 place-items-center hover:bg-sky-50 hover:text-sky-700 transition-colors"
          aria-label="Reset map view"
        >
          <RotateCcw className="size-3.5" />
        </button>
      </div>

      <div className="flex overflow-hidden rounded-xl border border-slate-200 bg-white/95 p-0.5 shadow-md backdrop-blur-md">
        {(["dark", "outdoors", "satellite"] as MapStyle[]).map((s) => (
          <button
            key={s}
            onClick={() => setStyle(s)}
            className={cn(
              "rounded-xl px-2 py-1 text-[10px] font-semibold capitalize transition-all",
              style === s
                ? "bg-sky-600 text-white shadow-sm"
                : "text-slate-600 hover:text-slate-900",
            )}
          >
            {s}
          </button>
        ))}
      </div>
    </div>
  );
}

// 9. <MapRoute> Component
export interface MapRouteProps {
  coordinates: Array<[number, number]>;
  color?: string;
  casingColor?: string;
  weight?: number;
  casingWeight?: number;
  animated?: boolean;
  opacity?: number;
  className?: string;
}

export function MapRoute({
  coordinates,
  color = "#10b981",
  casingColor = "#0f172a",
  weight = 6,
  casingWeight = 10,
  animated = false,
  opacity = 0.95,
  className,
}: MapRouteProps) {
  const { leafletMap } = useMap();
  const polylineRef = useRef<any>(null);
  const casingRef = useRef<any>(null);

  useEffect(() => {
    if (!leafletMap || !coordinates || coordinates.length < 2) return;

    let active = true;

    async function renderLeafletPolyline() {
      const L = await import("leaflet");
      if (!active || !leafletMap) return;

      if (casingRef.current) {
        leafletMap.removeLayer(casingRef.current);
      }
      if (polylineRef.current) {
        leafletMap.removeLayer(polylineRef.current);
      }

      // 1. Outer Google Maps Style Road Casing (Border outline)
      const casing = L.polyline(coordinates, {
        color: casingColor,
        weight: casingWeight || weight + 4,
        opacity: 0.9,
        lineCap: "round",
        lineJoin: "round",
      }).addTo(leafletMap);

      // 2. Inner Google Maps Style Navigation Route Core
      const polyline = L.polyline(coordinates, {
        color: color,
        weight: weight,
        opacity: opacity,
        lineCap: "round",
        lineJoin: "round",
        dashArray: animated ? "8, 10" : undefined,
      }).addTo(leafletMap);

      casingRef.current = casing;
      polylineRef.current = polyline;
    }

    renderLeafletPolyline();

    return () => {
      active = false;
      if (leafletMap) {
        try {
          if (casingRef.current) leafletMap.removeLayer(casingRef.current);
          if (polylineRef.current) leafletMap.removeLayer(polylineRef.current);
        } catch {}
      }
    };
  }, [leafletMap, coordinates, color, casingColor, weight, casingWeight, animated, opacity]);

  // If Leaflet map is mounted, do not render duplicate SVG fallback overlay
  if (leafletMap) return null;

  // Fallback SVG polyline if Leaflet map is initializing
  const { center, zoom } = useMap();
  const scale = Math.pow(2, zoom - 7);

  if (!coordinates || coordinates.length < 2) return null;

  const pointsString = coordinates
    .map(([lat, lng]) => {
      const x = 50 + (lng - center[1]) * 15 * scale;
      const y = 50 - (lat - center[0]) * 25 * scale;
      return `${x},${y}`;
    })
    .join(" ");

  return (
    <svg className={cn("absolute inset-0 size-full pointer-events-none z-10", className)} viewBox="0 0 100 100" preserveAspectRatio="none">
      <polyline
        points={pointsString}
        fill="none"
        stroke={casingColor}
        strokeWidth={(casingWeight || weight + 4) * 0.2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <polyline
        points={pointsString}
        fill="none"
        stroke={color}
        strokeWidth={weight * 0.2}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray={animated ? "4 4" : undefined}
      />
    </svg>
  );
}

// 10. <MapArc> Component
export interface MapArcProps {
  data: Array<{ start: [number, number]; end: [number, number]; color?: string }>;
  className?: string;
}

export function MapArc({ data, className }: MapArcProps) {
  const { center, zoom } = useMap();
  const scale = Math.pow(2, zoom - 7);

  if (!data || data.length === 0) return null;

  return (
    <svg className={cn("absolute inset-0 size-full pointer-events-none z-10", className)} viewBox="0 0 100 100" preserveAspectRatio="none">
      {data.map((arc, i) => {
        const x1 = 50 + (arc.start[1] - center[1]) * 15 * scale;
        const y1 = 50 - (arc.start[0] - center[0]) * 25 * scale;
        const x2 = 50 + (arc.end[1] - center[1]) * 15 * scale;
        const y2 = 50 - (arc.end[0] - center[0]) * 25 * scale;

        const controlX = (x1 + x2) / 2;
        const controlY = Math.min(y1, y2) - 15;

        const pathD = `M ${x1} ${y1} Q ${controlX} ${controlY} ${x2} ${y2}`;

        return (
          <g key={i}>
            <path
              d={pathD}
              fill="none"
              stroke={arc.color || "#f59e0b"}
              strokeWidth="0.8"
              strokeDasharray="2 3"
            />
            <circle cx={x1} cy={y1} r="0.8" fill={arc.color || "#f59e0b"} />
            <circle cx={x2} cy={y2} r="0.8" fill={arc.color || "#f59e0b"} />
          </g>
        );
      })}
    </svg>
  );
}

// 11. <MapGeoJSON> Component
export interface MapGeoJSONProps {
  data: any;
  fillColor?: string;
  strokeColor?: string;
  className?: string;
}

export function MapGeoJSON({
  data,
  fillColor = "rgba(16, 185, 129, 0.12)",
  strokeColor = "#10b981",
  className,
}: MapGeoJSONProps) {
  return (
    <div className={cn("absolute inset-0 pointer-events-none z-5 opacity-80", className)}>
      {/* GeoJSON layer fallback container */}
    </div>
  );
}

// 12. <MapClusterLayer> Component
export interface MapClusterLayerProps {
  data: Array<{ latitude: number; longitude: number; [key: string]: any }>;
  radius?: number;
  className?: string;
}

export function MapClusterLayer({ data, radius = 40, className }: MapClusterLayerProps) {
  const { zoom } = useMap();

  if (!data || data.length === 0) return null;

  const isClustered = zoom < 7;

  if (!isClustered) {
    return (
      <>
        {data.map((item, idx) => (
          <MapMarker key={idx} latitude={item.latitude} longitude={item.longitude}>
            <MarkerContent>
              <span className="size-3 rounded-full bg-emerald-500" />
            </MarkerContent>
          </MapMarker>
        ))}
      </>
    );
  }

  return (
    <MapMarker latitude={data[0].latitude} longitude={data[0].longitude}>
      <MarkerContent>
        <div className="flex size-7 items-center justify-center rounded-full bg-emerald-600 font-display text-xs font-bold text-white shadow-lg ring-4 ring-emerald-500/30">
          {data.length}
        </div>
      </MarkerContent>
    </MapMarker>
  );
}
