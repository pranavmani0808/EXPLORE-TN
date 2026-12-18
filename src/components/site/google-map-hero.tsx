import React, { useState, useEffect, useRef } from "react";
import { places, Place } from "@/data/places";
import { MapPin, Star, ShieldCheck, ExternalLink } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { getGoogleTileUrl } from "@/lib/google-maps-loader";
import { escapeHtml } from "@/lib/html-escape";

export function GoogleMapHero({ apiKey }: { apiKey?: string }) {
  const [selectedPlace, setSelectedPlace] = useState<Place | null>(places[0]);
  const [activeCategory, setActiveCategory] = useState<string>("all");
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const leafletMapRef = useRef<any>(null);
  const markersRef = useRef<{ [key: string]: any }>({});
  const leafletModuleRef = useRef<any>(null);

  const filteredPlaces = activeCategory === "all"
    ? places
    : places.filter((p) => p.category === activeCategory);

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
        zoomControl: true,
        attributionControl: false,
        // Page preview: the mouse wheel scrolls the page; zoom with the +/- buttons or pinch.
        scrollWheelZoom: false,
      });

      // Add High-Clarity Google Maps / OpenStreetMap Tile Layer
      L.tileLayer(getGoogleTileUrl("roadmap", apiKey), {
        maxZoom: 19,
        subdomains: "abcd",
      }).addTo(map);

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
          <div role="button" tabindex="0" aria-label="${escapeHtml(place.name)} map pin" title="${escapeHtml(place.name)}" style="position: relative; min-width: 24px; min-height: 24px; display: flex; align-items: center; justify-content: center; cursor: pointer; touch-action: manipulation; padding: 4px;">
            ${isSelected ? '<span style="position: absolute; width: 32px; height: 32px; border-radius: 50%; background: rgba(16,185,129,0.35); animation: ping 1.5s infinite;"></span>' : ''}
            <div style="
              background: ${isSelected ? '#10b981' : '#0f172a'};
              color: ${isSelected ? '#000000' : '#ffffff'};
              border: 2px solid ${isSelected ? '#6ee7b7' : '#38bdf8'};
              width: ${isSelected ? '24px' : '20px'};
              height: ${isSelected ? '24px' : '20px'};
              border-radius: 50%;
              display: flex;
              align-items: center;
              justify-content: center;
              box-shadow: 0 4px 14px rgba(0,0,0,0.5);
              transition: all 0.2s ease;
            ">
              <span style="width: 6px; height: 6px; border-radius: 50%; background: ${isSelected ? '#000000' : '#38bdf8'};"></span>
              <span style="position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0,0,0,0); white-space: nowrap; border: 0;">${escapeHtml(place.name)}</span>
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

      marker.bindTooltip(place.name, {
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
  }, [filteredPlaces, selectedPlace]);

  return (
    <div className="relative w-full overflow-hidden rounded-4xl border border-white/15 bg-[#0B0F14] p-4 sm:p-6 shadow-2xl">
      {/* Top Header Bar inside Map */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4 z-20 relative">
        <div className="flex items-center gap-2">
          <span className="grid size-8 place-items-center rounded-xl bg-zinc-900 border border-emerald-500/40 text-emerald-400 font-black text-xs shadow-md">
            TN
          </span>
          <div>
            <h3 className="font-display text-base font-extrabold text-white tracking-tight leading-none">Tamil Nadu Live Spatial Map</h3>
            <p className="text-xs text-emerald-400 font-mono mt-0.5">Real Geographic Map Tiles • CartoDB Dark Engine</p>
          </div>
        </div>

        {/* Category Pills */}
        <div className="flex flex-wrap gap-1.5 text-xs">
          {["all", "waterfalls", "temples", "hills", "food", "beaches", "offroad"].map((cat) => {
            const isActive = activeCategory === cat;
            return (
              <button
                key={cat}
                onClick={() => setActiveCategory(cat)}
                aria-pressed={isActive}
                className={`px-3 py-1 rounded-full text-xs font-bold capitalize transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                  isActive
                    ? "bg-emerald-500 text-black shadow-md ring-2 ring-emerald-400/80"
                    : "bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white border border-white/10"
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Map Container with Real Leaflet CartoDB Map Tiles */}
      <div className="relative h-[480px] sm:h-[560px] w-full rounded-3xl overflow-hidden border border-white/10 shadow-2xl">
        <div ref={mapContainerRef} className="absolute inset-0 w-full h-full z-10" />

        {/* Selected Place Overlay Card inside Map (Apple Maps Style) */}
        {selectedPlace && (
          <div className="absolute bottom-4 left-4 right-4 sm:left-6 sm:right-auto sm:max-w-md z-30 pointer-events-auto">
            <div className="bg-[#121821]/95 border border-white/15 rounded-3xl p-4 shadow-2xl backdrop-blur-2xl text-white">
              <div className="flex gap-3">
                <img
                  src={selectedPlace.image}
                  alt={selectedPlace.name}
                  className="w-20 h-20 rounded-2xl object-cover shrink-0"
                />
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold px-2 py-0.5 bg-emerald-500/20 text-emerald-400 rounded-full uppercase">
                      {selectedPlace.category}
                    </span>
                    <span className="text-xs text-amber-400 font-bold flex items-center gap-1">
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" /> {selectedPlace.rating}
                    </span>
                  </div>
                  <h4 className="text-sm font-bold text-white mt-1">{selectedPlace.name}</h4>
                  <p className="text-[11px] text-slate-400 flex items-center gap-1 mt-0.5">
                    <MapPin className="w-3 h-3 text-emerald-400" /> {selectedPlace.district} • {selectedPlace.weather}
                  </p>
                  <div className="mt-2.5 flex items-center gap-2">
                    <Link
                      to="/place/$slug"
                      params={{ slug: selectedPlace.slug }}
                      className="px-3 py-1.5 bg-emerald-500 hover:bg-emerald-600 font-bold text-black text-xs rounded-xl transition flex items-center gap-1"
                    >
                      Explore Place <ExternalLink className="w-3 h-3" />
                    </Link>
                    <span className="text-[10px] font-mono text-slate-400 flex items-center gap-1">
                      <ShieldCheck className="w-3 h-3 text-emerald-400" /> Verified
                    </span>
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
