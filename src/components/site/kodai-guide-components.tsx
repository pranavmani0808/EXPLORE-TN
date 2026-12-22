import React, { useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  Sun,
  Cloud,
  Thermometer,
  Calendar,
  Utensils,
  Car,
  Compass,
  CheckCircle2,
  Clock,
  Sparkles,
  MapPin,
  ChevronRight,
  ShieldCheck,
  Plane,
  Train,
  Bus,
  Lightbulb,
  ExternalLink,
  Info
} from "lucide-react";
import {
  KODAI_SEASON_GUIDES,
  KODAI_OVERALL_BEST_WINDOW,
  KODAI_FOOD_SPOTS,
  KODAI_TRANSIT_OPTIONS,
  KODAI_MUST_VISIT_PLACES_SUMMARY,
  KodaiSeasonGuide,
  KodaiFoodSpot,
  KodaiTransitOption,
  KodaiMustVisitPlaceSummary
} from "@/lib/data/kodaikanal-guide-data";

export function KodaiFoodAndTravelGuide() {
  const [activeTab, setActiveTab] = useState<"must-visit" | "food" | "seasons" | "transit">("must-visit");

  return (
    <div className="w-full space-y-6 pt-8 border-t border-sky-100 text-slate-800">
      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-3xl border border-sky-500/30 bg-gradient-to-br from-sky-50 via-sky-50 to-sky-50 p-6 md:p-8 backdrop-blur-xl">
        <div className="absolute top-0 right-0 -mr-16 -mt-16 w-64 h-64 bg-sky-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-sky-500/20 text-sky-700 border border-sky-500/40 text-xs font-semibold uppercase tracking-wider">
              <span>☕</span> Princess of Hill Stations — Curated Attractions, Dining & Seasons
            </div>
            <h2 className="text-2xl md:text-3xl font-black text-slate-900 tracking-tight">
              Kodaikanal Complete Travel Directory
            </h2>
            <p className="text-sm text-slate-700 max-w-2xl leading-relaxed">
              Curated on-ground guide covering 27 top scenic spots (Coaker's Walk, Bryant Park, Pillar Rocks, Star Lake, Guna Caves, Silver Cascade, Moir Point, Pine Forest, Green Valley, Dolphin's Nose, Echo Point, Poondi, Kilavarai, Polur Falls, Mannavanur, Poombarai, Escape Route to Vattavada, Vilpatti, Pannaikadu, Chettiar Park, Perumalmalai, Pachamalai, Berijam, Kurinji & Kuzhanthai Velappar Temples, and Vattakanal Falls), plus dining & seasonal travel.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 bg-white border border-sky-100 p-3 rounded-2xl">
            <div className="flex items-center gap-2.5 px-2">
              <span className="text-2xl">🌟</span>
              <div>
                <p className="text-xs text-slate-600 uppercase tracking-widest font-mono">Best Window</p>
                <p className="text-xs font-bold text-amber-700">{KODAI_OVERALL_BEST_WINDOW.window}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex items-center gap-2 overflow-x-auto scrollbar-none mt-8 pt-4 border-t border-sky-100">
          <button
            onClick={() => setActiveTab("must-visit")}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all whitespace-nowrap ${
              activeTab === "must-visit"
                ? "bg-primary text-primary-foreground font-black shadow-lg shadow-sky-500/25"
                : "bg-white text-slate-600 hover:text-slate-900 hover:bg-sky-50"
            }`}
          >
            <span>⛰️</span> 27 Must-Visit Spots ({KODAI_MUST_VISIT_PLACES_SUMMARY.length})
          </button>

          <button
            onClick={() => setActiveTab("food")}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all whitespace-nowrap ${
              activeTab === "food"
                ? "bg-amber-500 text-white shadow-lg shadow-amber-500/25"
                : "bg-white text-slate-600 hover:text-slate-900 hover:bg-sky-50"
            }`}
          >
            <span>🍽️</span> 7 Top Food Spots & Cafes ({KODAI_FOOD_SPOTS.length})
          </button>

          <button
            onClick={() => setActiveTab("seasons")}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all whitespace-nowrap ${
              activeTab === "seasons"
                ? "bg-primary text-primary-foreground shadow-lg shadow-sky-500/25"
                : "bg-white text-slate-600 hover:text-slate-900 hover:bg-sky-50"
            }`}
          >
            <span>🌸</span> Best Time to Visit (3 Seasons)
          </button>

          <button
            onClick={() => setActiveTab("transit")}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all whitespace-nowrap ${
              activeTab === "transit"
                ? "bg-primary text-primary-foreground shadow-lg shadow-sky-500/25"
                : "bg-white text-slate-600 hover:text-slate-900 hover:bg-sky-50"
            }`}
          >
            <span>🚌</span> Public Transit (Air / Train / Bus)
          </button>
        </div>
      </div>

      {/* TAB 0: 27 MUST-VISIT PLACES */}
      {activeTab === "must-visit" && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                <span>🌟</span> 27 Must-Visit Attractions Across Kodaikanal
              </h3>
              <p className="text-xs text-slate-600 mt-1">
                Lakes, waterfalls, high summits, ancient megalithic dolmens, flower parks & historic escape routes
              </p>
            </div>
            <span className="text-xs text-sky-700 font-mono bg-sky-500/10 px-3 py-1 rounded-full border border-sky-500/20">
              {KODAI_MUST_VISIT_PLACES_SUMMARY.length} Verified Spots
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {KODAI_MUST_VISIT_PLACES_SUMMARY.map((place) => (
              <div
                key={place.slug}
                className="group relative flex flex-col justify-between p-4 rounded-2xl border border-sky-100 bg-white hover:border-sky-500/50 hover:bg-white transition-all duration-300"
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-mono font-bold text-amber-700 bg-amber-500/10 px-2 py-0.5 rounded-md border border-amber-500/20">
                      #{place.rank}
                    </span>
                    <span className="text-xs font-mono text-sky-700 bg-sky-500/10 px-2 py-0.5 rounded-md">
                      {place.elevation} MSL
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-xl">{place.icon}</span>
                    <h4 className="text-sm font-bold text-slate-900 group-hover:text-sky-700 transition-colors">
                      {place.name}
                    </h4>
                  </div>
                  <span className="text-xs text-slate-600 uppercase font-mono tracking-wider block mt-1">
                    {place.category}
                  </span>

                  <p className="text-xs text-slate-700 mt-2 line-clamp-2 leading-relaxed">
                    {place.tagline}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-sky-100 flex items-center justify-between text-xs text-slate-600">
                  <div className="flex items-center gap-1">
                    <Clock className="w-3 h-3 text-slate-600" />
                    <span>{place.timings}</span>
                  </div>
                  <span className="text-sky-700 font-semibold group-hover:translate-x-0.5 transition-transform">
                    Explore →
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 1: 7 FOOD SPOTS */}
      {activeTab === "food" && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                <span>🍽️</span> 7 Must-Try Dining Venues in Kodaikanal
              </h3>
              <p className="text-xs text-slate-600 mt-1">Colonial luxury, artisanal molten hot chocolates, scenic lakeview grills, and Pan-Asian bowls</p>
            </div>
            <span className="text-xs text-amber-700 font-mono bg-amber-500/10 px-3 py-1 rounded-full border border-amber-500/20">
              Verified Kodai Flavors
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {KODAI_FOOD_SPOTS.map((spot) => (
              <div
                key={spot.slug}
                className="group relative flex flex-col rounded-2xl border border-sky-100 bg-white hover:border-amber-500/40 hover:bg-white transition-all duration-300 overflow-hidden"
              >
                <div className="relative h-48 w-full overflow-hidden bg-sky-50">
                  <img
                    src={spot.image}
                    alt={spot.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    loading="lazy"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-transparent to-black/30" />
                  
                  <div className="absolute top-3 left-3 px-2.5 py-1 rounded-lg bg-black/60 backdrop-blur-md border border-white/10 text-white font-mono text-xs font-bold flex items-center gap-1.5">
                    <span className="text-amber-400">#{spot.rank}</span>
                    <span>{spot.typeIcon} {spot.category}</span>
                  </div>

                  <div className="absolute bottom-2 left-3 right-3 flex items-center justify-between text-xs text-white">
                    <span className="font-semibold text-amber-300">★ {spot.rating}</span>
                    <span className="text-slate-300 text-xs">Cost: {spot.approxCostForTwo}</span>
                  </div>
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                  <div>
                    <h4 className="text-lg font-bold text-slate-900 group-hover:text-amber-700 transition-colors">
                      {spot.name}
                    </h4>
                    <p className="text-xs text-amber-700 font-medium mt-0.5 line-clamp-1">
                      {spot.tagline}
                    </p>
                    <p className="text-xs text-slate-600 mt-2 line-clamp-2 leading-relaxed">
                      {spot.description}
                    </p>
                  </div>

                  {/* Specialties */}
                  <div className="space-y-1.5 pt-2 border-t border-sky-100">
                    <p className="text-xs uppercase font-mono tracking-wider text-slate-600">Signature Specialties:</p>
                    <div className="flex flex-wrap gap-1.5">
                      {spot.specialties.map((item, i) => (
                        <span key={i} className="text-xs px-2 py-0.5 rounded-md bg-amber-500/10 border border-amber-500/20 text-amber-700">
                          {item}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="pt-2 border-t border-sky-100 flex items-center justify-between text-xs text-slate-600">
                    <div className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-slate-600" />
                      <span>{spot.timings}</span>
                    </div>
                    <div className="flex items-center gap-1 text-slate-600">
                      <MapPin className="w-3.5 h-3.5 text-amber-700" />
                      <span className="truncate max-w-[120px]">{spot.location}</span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 2: SEASONS */}
      {activeTab === "seasons" && (
        <div className="space-y-6">
          <div className="p-6 rounded-2xl bg-white border border-sky-500/30">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <span className="text-xs font-mono text-sky-700 uppercase tracking-widest">Recommended Travel Window</span>
                <h3 className="text-2xl font-black text-slate-900 mt-1">
                  Overall Best: {KODAI_OVERALL_BEST_WINDOW.window}
                </h3>
                <p className="text-sm text-slate-700 mt-1">
                  {KODAI_OVERALL_BEST_WINDOW.tagline}
                </p>
              </div>
              <div className="px-4 py-3 rounded-xl bg-sky-500/10 border border-sky-500/20 text-xs text-sky-700">
                💡 <span className="font-semibold">{KODAI_OVERALL_BEST_WINDOW.recommendation}</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {KODAI_SEASON_GUIDES.map((season) => (
              <div
                key={season.seasonKey}
                className="rounded-2xl border border-sky-100 bg-white overflow-hidden flex flex-col"
              >
                <div className="relative h-44 w-full bg-sky-50">
                  <img
                    src={season.image}
                    alt={season.seasonTitle}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/40 to-transparent" />
                  <div className="absolute top-3 left-3">
                    <span className={`px-3 py-1 rounded-full text-xs font-bold border backdrop-blur-md ${season.badgeColor}`}>
                      {season.badge}
                    </span>
                  </div>
                  <div className="absolute bottom-3 left-4 right-4">
                    <h4 className="text-lg font-bold text-white">{season.seasonTitle}</h4>
                    <p className="text-xs text-slate-300 font-mono mt-0.5">{season.months} • {season.weather.temp}</p>
                  </div>
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                  <p className="text-xs text-slate-700 leading-relaxed">
                    {season.description}
                  </p>

                  <div className="space-y-2">
                    <p className="text-xs font-mono uppercase text-slate-600 tracking-wider">Top Activities & Experiences:</p>
                    <ul className="space-y-1.5">
                      {season.activities.map((act, i) => (
                        <li key={i} className="text-xs text-slate-700 flex items-start gap-2">
                          <span className="text-sky-700 mt-0.5">✦</span>
                          <span>{act}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="p-3 rounded-xl bg-sky-50 border border-sky-100 text-xs space-y-1">
                    <div className="flex items-center justify-between text-slate-600">
                      <span>Conditions:</span>
                      <span className="text-slate-800 font-medium">{season.weather.condition}</span>
                    </div>
                    <div className="flex items-center justify-between text-slate-600">
                      <span>What to Pack:</span>
                      <span className="text-amber-700 font-medium">{season.weather.clothing}</span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: TRANSIT */}
      {activeTab === "transit" && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="text-xl font-bold text-slate-900 flex items-center gap-2">
              <span>🚌</span> How to Reach Kodaikanal by Public Transit
            </h3>
            <span className="text-xs text-slate-600">Air via Madurai, Train via Kodai Road/Palani & Buses</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {KODAI_TRANSIT_OPTIONS.map((opt) => (
              <div
                key={opt.mode}
                className="rounded-2xl border border-sky-100 bg-white p-6 flex flex-col justify-between space-y-4"
              >
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <span className="text-3xl p-2.5 rounded-2xl bg-sky-500/10 border border-sky-500/30">
                      {opt.icon}
                    </span>
                    <div>
                      <h4 className="text-base font-bold text-slate-900">{opt.title}</h4>
                      <p className="text-xs text-sky-700 font-mono mt-0.5">Recommended transit</p>
                    </div>
                  </div>

                  <div className="p-2.5 rounded-xl bg-sky-50 border border-sky-100 text-xs font-mono text-slate-700">
                    🛣️ {opt.route}
                  </div>

                  <p className="text-xs text-slate-700 leading-relaxed">
                    {opt.description}
                  </p>
                </div>

                <div className="space-y-1.5 pt-3 border-t border-sky-100">
                  <p className="text-xs uppercase font-mono tracking-wider text-slate-600">Transit Tips:</p>
                  {opt.tips.map((tip, i) => (
                    <div key={i} className="text-xs text-slate-700 flex items-start gap-1.5">
                      <span className="text-sky-700 mt-0.5">ℹ️</span>
                      <span>{tip}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
