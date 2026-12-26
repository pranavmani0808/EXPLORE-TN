import { useT } from "@/hooks/use-lang";
import { useState, useEffect, useMemo } from "react";
import { SafeImage } from "@/components/ui/safe-image";
import { createFileRoute, Link } from "@tanstack/react-router";
import { motion, AnimatePresence } from "motion/react";
import {
  Bookmark,
  Trash2,
  Compass,
  MapPin,
  Route as RouteIcon,
  Navigation,
  Sparkles,
  ExternalLink,
  Search,
  Filter,
  ArrowRight,
  Share2,
  Check,
  Calendar,
  Mountain,
  Landmark,
  Waves,
  Trees,
  Utensils,
  Layers,
} from "lucide-react";
import { AppShell } from "@/components/site/app-shell";
import { Button } from "@/components/ui/button";
import {
  getSavedPlaces,
  placeHrefSlug,
  removeSavedPlace,
  getSavedRoutes,
  removeSavedRoute,
  SavedPlaceItem,
  SavedRouteItem,
} from "@/lib/explorer-gamification";
import { getSavedEventIds } from "@/lib/events-state-manager";
import { getEventsList } from "@/lib/data/events-data";
import { EventDiscoveryCard } from "@/components/events/event-discovery-card";
import { toast } from "sonner";
import {
  driveHref,
  getSavedDrives,
  removeSavedDrive,
  SAVED_DRIVES_EVENT,
  type SavedDrive,
} from "@/lib/saved-drives";

export const Route = createFileRoute("/saved")({
  head: () => ({
    meta: [
      { title: "Saved Places & Collections — ExploreTN" },
      {
        name: "description",
        content:
          "Manage and view all your saved destinations, hill stations, temples, waterfalls, and custom expedition routes across Tamil Nadu.",
      },
      { property: "og:title", content: "Saved Places & Collections — ExploreTN" },
      {
        property: "og:description",
        content: "View your bookmarked places and saved travel itineraries across Tamil Nadu.",
      },
    ],
  }),
  component: SavedPlacesPage,
});

const CATEGORY_TABS = [
  { id: "all", label: "All Places", icon: Layers },
  { id: "hills", label: "Hills & Mountains", icon: Mountain },
  { id: "temples", label: "Temples & Spiritual", icon: Landmark },
  { id: "waterfalls", label: "Waterfalls", icon: Waves },
  { id: "beaches", label: "Beaches & Coastal", icon: Trees },
  { id: "food", label: "Food Trails", icon: Utensils },
];

function SavedPlacesPage() {
  const t = useT();
  const [savedPlaces, setSavedPlaces] = useState<SavedPlaceItem[]>([]);
  const [savedRoutes, setSavedRoutes] = useState<SavedRouteItem[]>([]);
  const [savedEventIds, setSavedEventIds] = useState<string[]>([]);
  const [savedDrives, setSavedDrives] = useState<SavedDrive[]>([]);
  useEffect(() => {
    const load = () => setSavedDrives(getSavedDrives());
    load();
    window.addEventListener(SAVED_DRIVES_EVENT, load);
    return () => window.removeEventListener(SAVED_DRIVES_EVENT, load);
  }, []);
  const [activeTab, setActiveTab] = useState<"places" | "routes" | "events">("places");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedDistrict, setSelectedDistrict] = useState<string>("all");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const loadData = () => {
    setSavedPlaces(getSavedPlaces());
    setSavedRoutes(getSavedRoutes());
    setSavedEventIds(getSavedEventIds());
  };

  useEffect(() => {
    loadData();

    const handlePlacesUpdate = () => {
      setSavedPlaces(getSavedPlaces());
    };
    const handleRoutesUpdate = () => {
      setSavedRoutes(getSavedRoutes());
    };
    const handleEventsUpdate = () => {
      setSavedEventIds(getSavedEventIds());
    };

    window.addEventListener("etn-saved-places-updated", handlePlacesUpdate);
    window.addEventListener("etn_saved_routes_updated", handleRoutesUpdate);
    window.addEventListener("etn_saved_events_updated", handleEventsUpdate);
    window.addEventListener("etn_auth_updated", loadData);

    return () => {
      window.removeEventListener("etn-saved-places-updated", handlePlacesUpdate);
      window.removeEventListener("etn_saved_routes_updated", handleRoutesUpdate);
      window.removeEventListener("etn_saved_events_updated", handleEventsUpdate);
      window.removeEventListener("etn_auth_updated", loadData);
    };
  }, []);

  const handleRemovePlace = (place: SavedPlaceItem) => {
    removeSavedPlace(place.id);
    toast.success(t("Removed \"{name}\" from saved places", { name: place.name }));
  };

  const handleRemoveRoute = (route: SavedRouteItem) => {
    removeSavedRoute(route.id);
    toast.success(t("Removed \"{title}\" from saved trips", { title: route.title }));
  };

  const handleSharePlace = async (place: SavedPlaceItem) => {
    const slug = placeHrefSlug(place);
    const shareUrl = `${window.location.origin}/place/${slug}`;
    if (navigator.clipboard) {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedId(place.id);
      toast.success(t("Place link copied to clipboard!"));
      setTimeout(() => setCopiedId(null), 2500);
    }
  };

  // Distinct districts from saved places for filter dropdown
  const availableDistricts = useMemo(() => {
    const set = new Set<string>();
    savedPlaces.forEach((p) => {
      if (p.district) set.add(p.district.trim());
    });
    return Array.from(set).sort();
  }, [savedPlaces]);

  // Filtered places
  const filteredPlaces = useMemo(() => {
    return savedPlaces.filter((place) => {
      const matchesSearch =
        searchQuery === "" ||
        place.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        place.district.toLowerCase().includes(searchQuery.toLowerCase()) ||
        place.category.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesDistrict =
        selectedDistrict === "all" ||
        place.district.toLowerCase() === selectedDistrict.toLowerCase();

      let matchesCategory = true;
      if (selectedCategory !== "all") {
        const cat = place.category.toLowerCase();
        if (selectedCategory === "hills") {
          matchesCategory = cat.includes("hill") || cat.includes("mountain");
        } else if (selectedCategory === "temples") {
          matchesCategory = cat.includes("temple") || cat.includes("spiritual");
        } else if (selectedCategory === "waterfalls") {
          matchesCategory = cat.includes("waterfall") || cat.includes("fall");
        } else if (selectedCategory === "beaches") {
          matchesCategory = cat.includes("beach") || cat.includes("coast");
        } else if (selectedCategory === "food") {
          matchesCategory = cat.includes("food") || cat.includes("cuisine");
        } else {
          matchesCategory = cat.includes(selectedCategory);
        }
      }

      return matchesSearch && matchesDistrict && matchesCategory;
    });
  }, [savedPlaces, searchQuery, selectedDistrict, selectedCategory]);

  return (
    <AppShell className="bg-slate-50">
      <div className="mx-auto max-w-6xl px-4 pb-28 pt-28 sm:px-6 sm:pt-36 font-sans">
        {/* Header Hero Banner */}
        <div className="relative overflow-hidden rounded-[32px] border border-sky-100 bg-white p-6 sm:p-10 text-slate-900 shadow-xl mb-8">
          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-sky-200 bg-sky-50 px-3.5 py-1 text-xs font-mono font-bold text-sky-700 mb-3">
                <Bookmark className="size-3.5 fill-sky-500 text-sky-500" />
                <span>{t("SAVED COLLECTIONS")}</span>
              </div>
              <h1 className="text-2xl sm:text-4xl font-black tracking-tight text-slate-900">
                {t("Your Saved Places & Trails")}
              </h1>
              <h2 className="sr-only">{t("Saved collection overview")}</h2>
              <p className="mt-2 max-w-xl text-xs sm:text-sm text-slate-600 leading-relaxed font-sans">
                {t("Access your bookmarked Tamil Nadu destinations, hill viewpoints, temples, and custom road trip itineraries in one unified place.")}
              </p>
            </div>

            {/* Quick Action Buttons */}
            <div className="flex flex-wrap items-center gap-3">
              <Link to="/places">
                <Button
                  size="sm"
                  className="rounded-2xl bg-primary hover:bg-primary/90 text-primary-foreground font-black text-xs px-4 py-2.5 shadow-md shadow-sky-500/20 cursor-pointer"
                >
                  <Compass className="size-4 mr-1.5" />
                  {t("Explore More Places")}
                </Button>
              </Link>
              <Link to="/map">
                <Button
                  size="sm"
                  variant="outline"
                  className="rounded-2xl border-sky-200 bg-white hover:bg-sky-50 text-slate-700 hover:text-sky-700 font-bold text-xs px-4 py-2.5 shadow-sm cursor-pointer"
                >
                  <RouteIcon className="size-4 mr-1.5 text-sky-600" />
                  {t("Plan Route")}
                </Button>
              </Link>
            </div>
          </div>

          {/* Sub-Tabs: Saved Places vs Custom Routes */}
          <div className="relative z-10 flex items-center gap-2 mt-8 border-t border-slate-100 pt-4 flex-wrap">
            <button
              type="button"
              onClick={() => setActiveTab("places")}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                activeTab === "places"
                  ? "bg-primary text-primary-foreground shadow-md font-black"
                  : "bg-slate-50 text-slate-600 hover:bg-sky-50 hover:text-sky-700"
              }`}
            >
              <Bookmark className="size-4" />
              <span>{t("Saved Places")}</span>
              <span
                className={`ml-1 px-2 py-0.5 rounded-full text-xs font-mono font-bold ${
                  activeTab === "places"
                    ? "bg-white/20 text-white"
                    : "bg-slate-200 text-slate-700"
                }`}
              >
                {savedPlaces.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("routes")}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                activeTab === "routes"
                  ? "bg-primary text-primary-foreground shadow-md font-black"
                  : "bg-slate-50 text-slate-600 hover:bg-sky-50 hover:text-sky-700"
              }`}
            >
              <RouteIcon className="size-4" />
              <span>{t("Saved Routes & Trips")}</span>
              <span
                className={`ml-1 px-2 py-0.5 rounded-full text-xs font-mono font-bold ${
                  activeTab === "routes"
                    ? "bg-white/20 text-white"
                    : "bg-slate-200 text-slate-700"
                }`}
              >
                {savedRoutes.length + savedDrives.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("events")}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                activeTab === "events"
                  ? "bg-primary text-primary-foreground shadow-md font-black"
                  : "bg-slate-50 text-slate-600 hover:bg-sky-50 hover:text-sky-700"
              }`}
            >
              <Calendar className="size-4" />
              <span>{t("Saved Events & Festivals")}</span>
              <span
                className={`ml-1 px-2 py-0.5 rounded-full text-xs font-mono font-bold ${
                  activeTab === "events"
                    ? "bg-white/20 text-white"
                    : "bg-slate-200 text-slate-700"
                }`}
              >
                {savedEventIds.length}
              </span>
            </button>
          </div>
        </div>

        {/* TAB 1: SAVED PLACES */}
        {activeTab === "places" && (
          <div className="space-y-6">
            {/* Filter & Search Bar */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-4 rounded-3xl border border-sky-100 shadow-sm">
              <div className="relative flex-1">
                <Search className="absolute left-3.5 top-3 size-4 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t("Search saved destinations by name, district, or category...")}
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50 pl-10 pr-4 py-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:outline-none"
                />
              </div>

              {availableDistricts.length > 0 && (
                <div className="flex items-center gap-2 shrink-0">
                  <Filter className="size-3.5 text-slate-400" />
                  <select
                    value={selectedDistrict}
                    onChange={(e) => setSelectedDistrict(e.target.value)}
                    className="rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-bold text-slate-800 focus:border-sky-500 focus:outline-none cursor-pointer"
                  >
                    <option value="all">{t("All Districts (")}{availableDistricts.length})</option>
                    {availableDistricts.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            {/* Category Quick Pills */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
              {CATEGORY_TABS.map((cat) => {
                const Icon = cat.icon;
                const isSelected = selectedCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCategory(cat.id)}
                    className={`flex items-center gap-1.5 px-3.5 py-2 rounded-2xl text-xs font-bold transition shrink-0 cursor-pointer ${
                      isSelected
                        ? "bg-primary text-primary-foreground font-extrabold shadow-sm"
                        : "bg-white border border-slate-200 text-slate-600 hover:border-sky-300 hover:text-sky-600"
                    }`}
                  >
                    <Icon className="size-3.5" />
                    <span>{t(cat.label)}</span>
                  </button>
                );
              })}
            </div>

            {/* Results Grid / Empty State */}
            {filteredPlaces.length === 0 ? (
              <div className="rounded-3xl border border-sky-100 bg-white p-12 text-center shadow-sm space-y-4">
                <div className="inline-flex size-16 place-items-center rounded-3xl bg-sky-50 text-sky-600 border border-sky-100">
                  <Bookmark className="size-8" />
                </div>
                <div className="max-w-md mx-auto">
                  <h3 className="text-base font-black text-slate-900">
                    {savedPlaces.length === 0
                      ? t("No saved places yet")
                      : t("No destinations match your filter")}
                  </h3>
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                    {savedPlaces.length === 0
                      ? t("Bookmark your favorite hill stations, waterfalls, and temples across Tamil Nadu while exploring to curate your personal bucket list.")
                      : t("Try adjusting your search terms or clearing the district filter.")}
                  </p>
                </div>
                {savedPlaces.length === 0 ? (
                  <Link to="/places">
                    <Button className="rounded-2xl bg-primary hover:bg-primary/90 text-primary-foreground font-black text-xs px-5 py-2.5 shadow-md shadow-sky-500/20">
                      <Compass className="size-4 mr-2" />
                      {t("Explore Tamil Nadu Places")}
                    </Button>
                  </Link>
                ) : (
                  <Button
                    variant="outline"
                    onClick={() => {
                      setSearchQuery("");
                      setSelectedCategory("all");
                      setSelectedDistrict("all");
                    }}
                    className="rounded-2xl text-xs font-bold border-sky-200 text-slate-700 hover:bg-sky-50 hover:text-sky-700"
                  >
                    {t("Reset Filters")}
                  </Button>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {filteredPlaces.map((place) => {
                  const slug = placeHrefSlug(place);
                  return (
                    <motion.div
                      key={place.id}
                      layout
                      initial={{ opacity: 0, scale: 0.96 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.96 }}
                      className="group relative flex flex-col justify-between overflow-hidden rounded-3xl border border-sky-100 bg-white shadow-sm hover:shadow-xl transition-all duration-300 hover:border-sky-300"
                    >
                      {/* Image Thumbnail Header */}
                      <div className="relative h-44 w-full overflow-hidden bg-slate-100">
                        <SafeImage
                          src={place.imageUrl}
                          category={place.category}
                          alt={t(place.name)}
                          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                          loading="lazy"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />

                        {/* Category & District Tags */}
                        <div className="absolute top-3 left-3 flex items-center gap-1.5 flex-wrap">
                          <span className="rounded-full bg-sky-500/90 backdrop-blur-md px-2.5 py-1 text-xs font-mono font-black text-white uppercase shadow">
                            {t(place.category) || t("Place")}
                          </span>
                          <span className="rounded-full bg-black/60 backdrop-blur-md border border-white/20 px-2.5 py-1 text-xs font-mono font-bold text-white shadow">
                            {t(place.district)}
                          </span>
                        </div>

                        {/* Top Action Icons: Remove & Share */}
                        <div className="absolute top-3 right-3 flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleSharePlace(place)}
                            className="p-2 rounded-xl bg-black/60 backdrop-blur-md text-white hover:text-sky-300 hover:bg-black/80 transition cursor-pointer"
                            title={t("Share place link")}
                          >
                            {copiedId === place.id ? (
                              <Check className="size-3.5 text-sky-400" />
                            ) : (
                              <Share2 className="size-3.5" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemovePlace(place)}
                            className="p-2 rounded-xl bg-black/60 backdrop-blur-md text-slate-300 hover:text-rose-400 hover:bg-black/80 transition cursor-pointer"
                            title={t("Remove from saved")}
                          >
                            <Trash2 className="size-3.5" />
                          </button>
                        </div>

                        {/* Bottom Name inside image */}
                        <div className="absolute bottom-3 left-3 right-3">
                          <h3 className="text-base font-black text-white leading-tight drop-shadow-sm group-hover:text-sky-300 transition-colors">
                            {t(place.name)}
                          </h3>
                        </div>
                      </div>

                      {/* Card Content & CTAs */}
                      <div className="p-4 flex-1 flex flex-col justify-between space-y-3 bg-white">
                        <div className="flex items-center justify-between text-xs text-slate-500 font-mono">
                          <span className="flex items-center gap-1">
                            <MapPin className="size-3.5 text-sky-600" />
                            {t(place.district)}{t(", TN")}
                          </span>
                        </div>

                        {/* Action buttons */}
                        <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100 font-sans">
                          <Link to="/place/$slug" params={{ slug }}>
                            <Button
                              variant="outline"
                              size="sm"
                              className="w-full rounded-xl text-xs font-bold border-slate-200 hover:bg-slate-50 text-slate-700 cursor-pointer"
                            >
                              {t("Details")}
                              <ExternalLink className="size-3 ml-1.5 opacity-60" />
                            </Button>
                          </Link>

                          <Link
                            to="/map"
                            search={{ destination: place.name }}
                          >
                            <Button
                              size="sm"
                              className="w-full rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-extrabold text-xs shadow-sm cursor-pointer"
                            >
                              <Navigation className="size-3 mr-1" />
                              {t("Route")}
                            </Button>
                          </Link>
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: SAVED ROUTES & TRIPS */}
        {activeTab === "routes" && (
          <div className="space-y-6">
            {savedDrives.length > 0 && (
              <div className="space-y-3" data-testid="saved-drives">
                <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
                  <Navigation className="size-4 text-sky-600" /> {t("Saved drives")}
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {savedDrives.map((d) => (
                    <div
                      key={d.id}
                      className="p-4 rounded-3xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#121821] shadow-sm flex items-center gap-3"
                    >
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-black text-slate-900 dark:text-white truncate">
                          {t(d.title)}
                        </p>
                        <p className="text-xs text-slate-500 truncate">
                          {d.stops.map((s) => s.name).join(" → ")}
                        </p>
                      </div>
                      <a
                        href={driveHref(d)}
                        target="_blank"
                        rel="noreferrer"
                        className="shrink-0 px-3 py-2 rounded-2xl bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-black"
                      >
                        {t("Start drive")}
                      </a>
                      <button
                        type="button"
                        onClick={() => {
                          removeSavedDrive(d.id);
                          toast.success(t("Removed \"{title}\" from saved drives", { title: d.title }));
                        }}
                        className="shrink-0 p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                        aria-label={t("Delete saved drive {title}", { title: d.title })}
                      >
                        <Trash2 className="size-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
            {savedRoutes.length === 0 && savedDrives.length > 0 ? null : savedRoutes.length === 0 ? (
              <div className="rounded-3xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#121821] p-12 text-center shadow-sm space-y-4">
                <div className="inline-flex size-16 place-items-center rounded-3xl bg-sky-500/10 dark:bg-sky-500/20 text-sky-600 dark:text-sky-400">
                  <RouteIcon className="size-8" />
                </div>
                <div className="max-w-md mx-auto">
                  <h3 className="text-base font-black text-slate-900 dark:text-white">
                    {t("No saved routes or itineraries")}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                    {t("Build custom multi-stop road trips or generate full itineraries with AI Trip Planner to save them here for offline reference.")}
                  </p>
                </div>
                <div className="flex items-center justify-center gap-3">
                  <Link to="/map">
                    <Button className="rounded-2xl bg-primary hover:bg-primary/90 dark:bg-sky-500 dark:hover:bg-primary/90 text-primary-foreground dark:text-black font-black text-xs px-5 py-2.5">
                      <RouteIcon className="size-4 mr-2" />
                      {t("Plan Road Trip Route")}
                    </Button>
                  </Link>
                  <Link to="/planner">
                    <Button
                      variant="outline"
                      className="rounded-2xl border-slate-200 dark:border-white/15 text-xs font-bold px-4 py-2.5"
                    >
                      <Sparkles className="size-4 mr-1.5 text-sky-500" />
                      {t("AI Trip Planner")}
                    </Button>
                  </Link>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {savedRoutes.map((route) => (
                  <div
                    key={route.id}
                    className="p-5 rounded-3xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#121821] shadow-sm flex flex-col justify-between space-y-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-sky-500/10 text-sky-700 dark:text-sky-400 font-mono text-xs font-bold border border-sky-500/20 mb-2">
                          <RouteIcon className="size-3" />
                          <span>{t(route.status)}</span>
                        </div>
                        <h4 className="text-base font-bold text-slate-900 dark:text-white">
                          {t(route.title)}
                        </h4>
                        <p className="text-xs text-slate-500 dark:text-slate-400 font-mono mt-1 flex items-center gap-2">
                          <span>{route.stops} {t("Stops")}</span>
                          {route.district && <span>• {t(route.district)}</span>}
                          {route.date && <span>• {route.date}</span>}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleRemoveRoute(route)}
                        className="p-2 rounded-xl text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition"
                        title={t("Remove route")}
                      >
                        <Trash2 className="size-4" />
                      </button>
                    </div>

                    <div className="flex items-center gap-2 pt-2 border-t border-slate-100 dark:border-white/10">
                      <Link
                        to="/map"
                        search={{ destination: route.title }}
                        className="flex-1"
                      >
                        <Button
                          size="sm"
                          className="w-full rounded-xl bg-primary hover:bg-primary/90 dark:bg-sky-500 dark:hover:bg-primary/90 text-primary-foreground dark:text-black font-extrabold text-xs"
                        >
                          <Navigation className="size-3 mr-1.5" />
                          {t("Open in Fullscreen Map")}
                        </Button>
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: SAVED EVENTS & FESTIVALS */}
        {activeTab === "events" && (
          <div className="space-y-6">
            {savedEventIds.length === 0 ? (
              <div className="text-center py-20 bg-white dark:bg-[#121821] rounded-3xl border border-dashed border-slate-300 dark:border-white/10 p-8 space-y-4">
                <div className="size-16 rounded-full bg-sky-500/10 text-sky-500 flex items-center justify-center mx-auto">
                  <Calendar className="size-8" />
                </div>
                <h3 className="font-display font-bold text-lg text-slate-900 dark:text-white">
                  {t("No saved events or festivals yet")}
                </h3>
                <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                  {t("Explore group trips, music concerts, temple festivals, and marathons happening across Tamil Nadu and bookmark them to your personal schedule.")}
                </p>
                <Link to="/events">
                  <Button className="rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-bold px-6">
                    <Sparkles className="size-4 mr-2" />
                    {t("Discover Tamil Nadu Events →")}
                  </Button>
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {getEventsList()
                  .filter((e) => savedEventIds.includes(e.id))
                  .map((evt) => (
                    <EventDiscoveryCard key={evt.id} event={evt} />
                  ))}
              </div>
            )}
          </div>
        )}
      </div>
    </AppShell>
  );
}
