import React, { useState, useEffect, useRef } from "react";
import { places, Place } from "@/data/places";
import { ArrowRight, MapPin } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { SafeImage } from "@/components/ui/safe-image";
import { useT } from "@/hooks/use-lang";
import { getCategoryLabel } from "@/lib/categoryLabels";
import { mapTiles } from "@/lib/map-tiles";
import { escapeHtml } from "@/lib/html-escape";

export function HomeMap() {
  const t = useT();
  const [selectedPlace, setSelectedPlace] = useState<Place | null>(places[0] ?? null);
  const [activeCategory, setActiveCategory] = useState<string>("all");
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const leafletMapRef = useRef<any>(null);
  const markersRef = useRef<{ [key: string]: any }>({});
  const leafletModuleRef = useRef<any>(null);

  const filteredPlaces =
    activeCategory === "all" ? places : places.filter((p) => p.category === activeCategory);

  // Initialize Leaflet Map safely on Client side only (SSR Safe)
  useEffect(() => {
    if (typeof window === "undefined" || !mapContainerRef.current || leafletMapRef.current) return;

    let isMounted = true;

    async function initLeaflet() {
      // Dynamic import Leaflet & CSS on client side only
      const L = await import("leaflet");
      await import("leaflet/dist/leaflet.css");

      if (!isMounted || !mapContainerRef.current || leafletMapRef.current) return;

      leafletModuleRef.current = L;

      // Center on Tamil Nadu (approx 11.1085° N, 78.3379° E)
      const map = L.map(mapContainerRef.current, {
        center: [11.1085, 78.3379],
        zoom: 7.5,
        zoomControl: false,
        // Page preview: the mouse wheel scrolls the page; zoom with the +/- buttons or pinch.
        scrollWheelZoom: false,
      });

      L.control.zoom({ zoomInTitle: t("Zoom in"), zoomOutTitle: t("Zoom out") }).addTo(map);
      L.tileLayer(...mapTiles()).addTo(map);

      leafletMapRef.current = map;
      renderMarkers();
    }

    initLeaflet();

    return () => {
      isMounted = false;
      if (leafletMapRef.current) {
        leafletMapRef.current.remove();
        leafletMapRef.current = null;
      }
    };
  }, []);

  // Update Leaflet Markers when places or selection changes
  const renderMarkers = () => {
    const map = leafletMapRef.current;
    const L = leafletModuleRef.current;
    if (!map || !L) return;

    Object.values(markersRef.current).forEach((m: any) => m.remove());
    markersRef.current = {};

    filteredPlaces.forEach((place) => {
      const lat = place.latitude;
      const lng = place.longitude;

      const isSelected = selectedPlace?.slug === place.slug;

      const customIcon = L.divIcon({
        className: `custom-hero-pin-${place.slug}`,
        html: `
          <div role="button" tabindex="0" aria-label="${escapeHtml(t(place.name))} ${t("map pin")}" title="${escapeHtml(t(place.name))}" style="position: relative; min-width: 24px; min-height: 24px; display: flex; align-items: center; justify-content: center; cursor: pointer; touch-action: manipulation; padding: 4px;">
            ${isSelected ? '<span style="position: absolute; width: 32px; height: 32px; border-radius: 50%; background: rgba(14,165,233,0.35); animation: ping 1.5s infinite;" class="map-ping"></span>' : ""}
            <div style="
              background: ${isSelected ? "#34D399" : "#0B1B33"};
              color: ${isSelected ? "#0B1B33" : "#FFFFFF"};
              border: 2px solid ${isSelected ? "#7DD3FC" : "#38bdf8"};
              width: ${isSelected ? "24px" : "20px"};
              height: ${isSelected ? "24px" : "20px"};
              border-radius: 50%;
              display: flex;
              align-items: center;
              justify-content: center;
              box-shadow: 0 4px 14px rgba(0,0,0,0.5);
              transition: all 0.2s ease;
            ">
              <span style="width: 6px; height: 6px; border-radius: 50%; background: ${isSelected ? "#FFFFFF" : "#0670B8"};"></span>
              <span style="position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0,0,0,0); white-space: nowrap; border: 0;">${escapeHtml(t(place.name))}</span>
            </div>
          </div>
        `,
        iconSize: [28, 28],
        iconAnchor: [14, 14],
      });

      const marker = L.marker([lat, lng], {
        icon: customIcon,
        zIndexOffset: isSelected ? 1000 : 100,
      }).addTo(map);

      marker.bindTooltip(t(place.name), {
        permanent: isSelected,
        direction: "auto",
        offset: [0, -12],
        className: "custom-decluttered-map-tooltip",
      });

      marker.on("click", () => {
        setSelectedPlace(place);
        map.panTo([lat, lng], { animate: true });
      });

      markersRef.current[place.slug] = marker;
    });
  };

  useEffect(() => {
    renderMarkers();
  }, [filteredPlaces, selectedPlace, t]);

  return (
    <div className="relative w-full overflow-hidden rounded-4xl border border-slate-800 bg-slate-950 p-4 sm:p-6 shadow-2xl">
      {/* Top Header Bar inside Map */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4 z-20 relative">
        <div className="flex items-center gap-2">
          <span className="grid size-8 place-items-center rounded-xl bg-slate-900 border border-emerald-500/50 text-emerald-400 font-black text-xs shadow-md">
            {t("TN")}
          </span>
          <div>
            <h3 className="font-display text-base font-extrabold text-white tracking-tight leading-none">
              {t("Places on the map")}
            </h3>
          </div>
        </div>

        {/* Category Pills */}
        <div className="flex flex-wrap gap-1.5 text-xs">
          {["all", "waterfalls", "temples", "hills", "food", "beaches"].map((cat) => {
            const isActive = activeCategory === cat;
            return (
              <button
                key={cat}
                onClick={() => setActiveCategory(cat)}
                aria-pressed={isActive}
                className={`px-3 py-1 rounded-full text-xs font-bold capitalize transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                  isActive
                    ? "bg-emerald-400 text-slate-950 shadow-md"
                    : "bg-slate-900 text-slate-200 hover:bg-slate-800 hover:text-white border border-slate-700"
                }`}
              >
                {cat === "all" ? t("All") : t(getCategoryLabel(cat))}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Map Container */}
      <div className="relative h-[480px] sm:h-[560px] w-full rounded-3xl overflow-hidden border border-slate-800">
        <div ref={mapContainerRef} className="absolute inset-0 w-full h-full z-10" />

        {/* Selected Place Overlay Card inside Map (Apple Maps Style) */}
        {selectedPlace && (
          <div className="absolute bottom-4 left-4 right-4 sm:left-6 sm:right-auto sm:max-w-md z-30 pointer-events-auto">
            <div className="bg-slate-900 border border-slate-700 rounded-3xl p-4 shadow-2xl text-white">
              <div className="flex gap-3">
                <SafeImage
                  src={selectedPlace.image}
                  alt=""
                  category={getCategoryLabel(selectedPlace.category)}
                  className="w-20 h-20 rounded-2xl object-cover shrink-0"
                />
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold px-2 py-0.5 bg-emerald-500/20 text-emerald-300 rounded-full uppercase">
                      {t(getCategoryLabel(selectedPlace.category))}
                    </span>
                  </div>
                  <h4 className="text-sm font-bold text-white mt-1">{t(selectedPlace.name)}</h4>
                  <p className="text-xs text-slate-300 flex items-center gap-1 mt-0.5">
                    <MapPin className="w-3 h-3 text-emerald-400" /> {t(selectedPlace.district)}
                  </p>
                  <div className="mt-2.5 flex items-center gap-2">
                    <Link
                      to="/place/$slug"
                      params={{ slug: selectedPlace.slug }}
                      className="px-3 py-1.5 bg-emerald-400 hover:bg-emerald-300 font-bold text-slate-950 text-xs rounded-xl transition flex items-center gap-1"
                    >
                      {t("View place")} <ArrowRight className="size-3" aria-hidden />
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
