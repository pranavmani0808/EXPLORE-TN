import { useState, useMemo, useRef, useEffect } from "react";
import { Link } from "@tanstack/react-router";
import { motion, AnimatePresence } from "motion/react";
import {
  X,
  Search,
  MapPin,
  Sparkles,
  Mountain,
  Landmark,
  Waves,
  Trees,
  Compass,
  ArrowRight,
  ArrowUpRight,
  Filter,
  SlidersHorizontal,
  Star,
  Building2,
  ChevronDown,
  RotateCcw,
  Check,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { getAllDistrictsDetailed } from "@/lib/data/districts";
import { CANONICAL_PLACES } from "@/lib/data/canonical-places";
import { cn } from "@/lib/utils";
import { RegionalTravelDiscovery } from "./regional-travel-discovery";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

interface DistrictsMegaModalProps {
  isOpen: boolean;
  onClose: () => void;
  lang?: "en" | "ta";
}

type CategoryFilter =
  | "all"
  | "trending"
  | "october"
  | "hills"
  | "temples"
  | "beaches"
  | "shopping"
  | "ghats"
  | "heritage";
type ViewMode = "spots" | "regional";
type SortOption = "rating" | "name" | "district";

// Category rows for the spots list, in display order; anything unmatched goes to "More places".
const SPOT_ROWS: { title: string; cats: string[] }[] = [
  { title: "Temples", cats: ["temples"] },
  { title: "Hills & Mountains", cats: ["hills", "mountains", "trekking"] },
  { title: "Waterfalls, Rivers & Dams", cats: ["waterfalls", "rivers", "dams"] },
  { title: "Beaches & Coast", cats: ["beaches", "coastal"] },
  { title: "Heritage & Museums", cats: ["heritage", "museums"] },
  { title: "Wildlife & Nature", cats: ["wildlife", "nature"] },
  { title: "Adventure & Off-road", cats: ["adventure", "offroad"] },
  { title: "Shopping & Food", cats: ["shopping", "thrift-streets", "food", "food-spots"] },
];

const DEFAULT_FALLBACK_IMAGE =
  "https://images.unsplash.com/photo-1544735716-392fe2489ffa?auto=format&fit=crop&w=1000&q=80";

export function DistrictsMegaModal({ isOpen, onClose, lang = "en" }: DistrictsMegaModalProps) {
  const modalRef = useRef<HTMLDivElement>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState<CategoryFilter>("all");
  const [selectedDistrict, setSelectedDistrict] = useState<string>("all");
  const [sortBy, setSortBy] = useState<SortOption>("rating");
  const [minRating, setMinRating] = useState<number>(0);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [isDistrictDropdownOpen, setIsDistrictDropdownOpen] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>("spots");

  const searchInputRef = useRef<HTMLInputElement>(null);
  const filterPopoverRef = useRef<HTMLDivElement>(null);
  const filterButtonRef = useRef<HTMLButtonElement>(null);
  const districtDropdownRef = useRef<HTMLDivElement>(null);
  const previouslyFocusedElementRef = useRef<HTMLElement | null>(null);

  // Close filter popover on click outside
  useEffect(() => {
    if (!showAdvanced) return;
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        filterPopoverRef.current &&
        !filterPopoverRef.current.contains(target) &&
        filterButtonRef.current &&
        !filterButtonRef.current.contains(target)
      ) {
        setShowAdvanced(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [showAdvanced]);

  // Trap focus & handle Escape key for accessibility (WCAG 2.1.1, 2.1.2, 2.4.3)
  useEffect(() => {
    if (!isOpen) return;

    previouslyFocusedElementRef.current = document.activeElement as HTMLElement | null;
    const timer = setTimeout(() => {
      if (searchInputRef.current) {
        searchInputRef.current.focus();
      } else if (modalRef.current) {
        modalRef.current.focus();
      }
    }, 50);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        return;
      }

      if (e.key === "Tab" && modalRef.current) {
        const focusableElements = modalRef.current.querySelectorAll<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
        );
        const visibleFocusable = Array.from(focusableElements).filter(
          (el) => !el.hasAttribute("disabled") && el.offsetParent !== null,
        );

        if (visibleFocusable.length === 0) return;

        const firstElement = visibleFocusable[0];
        const lastElement = visibleFocusable[visibleFocusable.length - 1];

        if (e.shiftKey) {
          if (document.activeElement === firstElement) {
            e.preventDefault();
            lastElement.focus();
          }
        } else {
          if (document.activeElement === lastElement) {
            e.preventDefault();
            firstElement.focus();
          }
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("keydown", handleKeyDown);
      if (
        previouslyFocusedElementRef.current &&
        typeof previouslyFocusedElementRef.current.focus === "function"
      ) {
        previouslyFocusedElementRef.current.focus();
      }
    };
  }, [isOpen, onClose]);

  useGSAP(
    () => {
      if (!isOpen || !modalRef.current) return;
      const cards = modalRef.current.querySelectorAll(".gsap-district-card");
      if (!cards || cards.length === 0) return;
      gsap.set(cards, { opacity: 1, y: 0, scale: 1 });
    },
    {
      scope: modalRef,
      dependencies: [isOpen, activeCategory, searchQuery, selectedDistrict, sortBy, viewMode],
    },
  );

  // Strictly deduplicated list of all spots across Tamil Nadu
  const allSpots = useMemo(() => {
    const seenSlugs = new Set<string>();
    const uniqueSpots: any[] = [];

    for (const p of CANONICAL_PLACES) {
      const uniqueKey = (p.slug || p.id || p.canonicalName || "").toLowerCase().trim();
      if (!uniqueKey || seenSlugs.has(uniqueKey)) continue;
      seenSlugs.add(uniqueKey);

      uniqueSpots.push({
        id: p.id || p.slug,
        name: p.canonicalName || p.name,
        district: p.district || "Tamil Nadu",
        category: (p.primaryCategory || "attraction").toUpperCase(),
        primaryCategory: (p.primaryCategory || "attraction").toLowerCase(),
        tagline: p.tagline || `Famous destination spot in ${p.district}`,
        image: p.image || DEFAULT_FALLBACK_IMAGE,
        rating: p.rating || 4.7,
        tags: p.tags || [],
        slug: p.slug,
      });
    }
    return uniqueSpots;
  }, []);

  // Extract list of unique districts for the district filter dropdown
  const availableDistricts = useMemo(() => {
    const set = new Set<string>();
    allSpots.forEach((s) => {
      if (s.district) set.add(s.district);
    });
    return Array.from(set).sort();
  }, [allSpots]);

  // Filter and sort spots
  const filteredSpots = useMemo(() => {
    let result = allSpots.filter((s) => {
      // Search query filter
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        s.name.toLowerCase().includes(q) ||
        s.district.toLowerCase().includes(q) ||
        s.tagline.toLowerCase().includes(q) ||
        s.tags.some((t: string) => t.toLowerCase().includes(q));

      if (!matchesSearch) return false;

      // District filter
      if (
        selectedDistrict !== "all" &&
        s.district.toLowerCase() !== selectedDistrict.toLowerCase()
      ) {
        return false;
      }

      // Minimum Rating filter
      if (minRating > 0 && s.rating < minRating) {
        return false;
      }

      // Category filter
      if (activeCategory === "trending") {
        return (
          s.slug.includes("falls") ||
          s.slug.includes("ooty") ||
          s.slug.includes("kodai") ||
          s.slug.includes("meenakshi") ||
          s.slug.includes("hogenakkal") ||
          // 4.7 is the default rating for unrated places, so it would match almost everything.
          s.rating >= 4.8
        );
      }

      if (activeCategory === "october") {
        return (
          s.primaryCategory.includes("waterfall") ||
          s.primaryCategory.includes("hill") ||
          s.slug.includes("falls") ||
          s.slug.includes("ooty") ||
          s.slug.includes("kodai") ||
          s.slug.includes("pykara")
        );
      }

      if (activeCategory === "hills") {
        return (
          s.primaryCategory.includes("hill") ||
          s.primaryCategory.includes("mountain") ||
          s.tags.includes("peak") ||
          s.slug.includes("ooty") ||
          s.slug.includes("kodai")
        );
      }

      if (activeCategory === "temples") {
        return (
          s.primaryCategory.includes("temple") ||
          s.primaryCategory.includes("heritage") ||
          s.tags.includes("temple")
        );
      }

      if (activeCategory === "beaches") {
        return (
          s.primaryCategory.includes("beach") ||
          s.primaryCategory.includes("coastal") ||
          s.tags.includes("beach")
        );
      }

      if (activeCategory === "shopping") {
        return (
          s.primaryCategory.includes("shopping") ||
          s.tags.includes("shopping") ||
          s.tags.includes("street-shopping")
        );
      }

      if (activeCategory === "ghats") {
        return (
          s.district.toLowerCase().includes("nilgiris") ||
          s.district.toLowerCase().includes("dindigul") ||
          s.district.toLowerCase().includes("coimbatore") ||
          s.district.toLowerCase().includes("tenkasi") ||
          s.district.toLowerCase().includes("theni")
        );
      }

      if (activeCategory === "heritage") {
        return (
          s.primaryCategory.includes("heritage") ||
          s.slug.includes("fort") ||
          s.slug.includes("palace")
        );
      }

      return true;
    });

    // Sorting
    // Places with a real photo come first so the first screen never looks unfinished.
    const noPhoto = (sp: any) => (!sp.image || sp.image.includes("photo-coming-soon") ? 1 : 0);
    result.sort((a, b) => {
      if (noPhoto(a) !== noPhoto(b)) return noPhoto(a) - noPhoto(b);
      if (sortBy === "rating") return b.rating - a.rating;
      if (sortBy === "district") return a.district.localeCompare(b.district);
      return a.name.localeCompare(b.name);
    });

    return result;
  }, [allSpots, searchQuery, activeCategory, selectedDistrict, sortBy, minRating]);

  // Show spots in pages of 12 and add more as the list is scrolled, so the grid isn't a wall of cards.
  const PAGE_SIZE = 12;
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const scrollBoxRef = useRef<HTMLDivElement>(null);
  const loadMoreRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
    scrollBoxRef.current?.scrollTo({ top: 0 });
  }, [filteredSpots]);
  useEffect(() => {
    const sentinel = loadMoreRef.current;
    if (!sentinel) return;
    const io = new IntersectionObserver(
      ([entry]) => entry.isIntersecting && setVisibleCount((n) => n + PAGE_SIZE),
      { root: scrollBoxRef.current, rootMargin: "300px" },
    );
    io.observe(sentinel);
    return () => io.disconnect();
  }, [filteredSpots, visibleCount, isOpen, viewMode]);

  // Group the filtered spots into category rows (each row scrolls left to right).
  const spotRows = useMemo(() => {
    const known = new Set(SPOT_ROWS.flatMap((r) => r.cats));
    const rows = SPOT_ROWS.map((r) => ({
      title: r.title,
      spots: filteredSpots.filter((sp) => r.cats.includes(sp.primaryCategory)),
    }));
    rows.push({
      title: "More places",
      spots: filteredSpots.filter((sp) => !known.has(sp.primaryCategory)),
    });
    return rows.filter((r) => r.spots.length > 0);
  }, [filteredSpots]);
  // Category rows only for the full list (or a search across it); a chip like Trending shows its own grid.
  const showRows = activeCategory === "all" && spotRows.length >= 2;

  // The row crossing the middle of the list stays sharp; the others blur.
  const [focusedRow, setFocusedRow] = useState<string | null>(null);
  useEffect(() => {
    const box = scrollBoxRef.current;
    if (!showRows || !box) return;
    const io = new IntersectionObserver(
      (entries) => {
        const hit = entries.find((e) => e.isIntersecting);
        if (hit) setFocusedRow((hit.target as HTMLElement).dataset.row || null);
      },
      { root: box, rootMargin: "-45% 0px -45% 0px" },
    );
    box.querySelectorAll("[data-row]").forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [spotRows, showRows, isOpen, viewMode]);
  const reduceMotion =
    typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        ref={modalRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="districts-modal-title"
        tabIndex={-1}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[100] flex flex-col bg-white/98 backdrop-blur-2xl text-slate-800 overflow-hidden font-sans outline-none"
      >
        {/* Top Header Controls - Compact & Modern */}
        <div className="shrink-0 border-b border-sky-100 bg-white/95 px-4 py-3 sm:px-8">
          <div className="mx-auto flex max-w-[1500px] flex-col gap-3 md:flex-row md:items-center md:justify-between">
            {/* Title & Badge */}
            <div className="flex items-center gap-3">
              <span className="grid size-9 place-items-center rounded-xl bg-sky-50 border border-sky-200 text-sky-600 shadow-sm">
                <Compass className="size-5 text-sky-600" aria-hidden="true" />
              </span>
              <div>
                <div className="flex items-center gap-2">
                  <h2
                    id="districts-modal-title"
                    className="font-display text-lg sm:text-xl font-extrabold text-slate-900 tracking-tight"
                  >
                    {lang === "ta" ? "தமிழ்நாடு சுற்றுலா இடங்கள்" : "Explore Places & Famous Spots"}
                  </h2>
                  <span className="rounded-full bg-sky-100 border border-sky-200 px-2.5 py-0.5 text-xs font-mono font-bold text-sky-700">
                    {filteredSpots.length} {lang === "ta" ? "இடங்கள்" : "Spots"}
                  </span>
                </div>
                <p className="text-xs text-slate-500">
                  {lang === "ta"
                    ? "குற்றாலம், சுருளி, மீனாட்சி அம்மன் கோவில் போன்ற தமிழ்நாட்டின் சிறந்த தலங்கள்."
                    : "Discover tourist spots, waterfalls, hill stations, and heritage places across Tamil Nadu."}
                </p>
              </div>
            </div>

            {/* Action Bar & Controls */}
            <div className="flex flex-wrap items-center gap-2 sm:gap-3">
              {/* Mode Switcher */}
              <div
                className="flex items-center gap-1 bg-slate-100 border border-slate-200 p-1 rounded-xl"
                role="group"
                aria-label="View mode"
              >
                <button
                  type="button"
                  aria-pressed={viewMode === "spots"}
                  onClick={() => setViewMode("spots")}
                  className={cn(
                    "px-3 py-1.5 min-h-[36px] rounded-lg text-xs font-bold transition flex items-center gap-1.5 cursor-pointer focus-visible:ring-2 focus-visible:ring-sky-400",
                    viewMode === "spots"
                      ? "bg-primary text-primary-foreground font-black shadow-sm"
                      : "text-slate-600 hover:text-slate-900",
                  )}
                >
                  <Compass className="size-3.5" aria-hidden="true" />
                  <span>All Spots</span>
                </button>
                <button
                  type="button"
                  aria-pressed={viewMode === "regional"}
                  onClick={() => setViewMode("regional")}
                  className={cn(
                    "px-3 py-1.5 min-h-[36px] rounded-lg text-xs font-bold transition flex items-center gap-1.5 cursor-pointer focus-visible:ring-2 focus-visible:ring-sky-400",
                    viewMode === "regional"
                      ? "bg-primary text-primary-foreground font-black shadow-sm"
                      : "text-slate-600 hover:text-slate-900",
                  )}
                >
                  <Compass className="size-3.5" aria-hidden="true" />
                  <span>Regional Travel Hubs</span>
                </button>
              </div>

              {/* Search Bar */}
              {viewMode === "spots" && (
                <div className="relative flex-1 md:w-64">
                  <label htmlFor="spot-search-input" className="sr-only">
                    {lang === "ta" ? "இடங்களைத் தேடுக" : "Search spots"}
                  </label>
                  <Search
                    className="absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  />
                  <input
                    ref={searchInputRef}
                    id="spot-search-input"
                    type="search"
                    aria-label={lang === "ta" ? "இடங்களைத் தேடுக" : "Search spots"}
                    placeholder={
                      lang === "ta" ? "இடங்களைத் தேடுக..." : "Search spot, district, tags..."
                    }
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full rounded-full border border-slate-200 bg-slate-50 pl-9 pr-7 py-1.5 min-h-[36px] text-xs text-slate-900 placeholder-slate-400 focus:border-sky-500 focus:bg-white focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-sky-500 transition shadow-inner"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery("")}
                      aria-label="Clear spot search"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1"
                    >
                      <X className="size-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>
              )}

              {/* Filter Options Toggle Button & Popover */}
              {viewMode === "spots" && (
                <div className="relative">
                  <button
                    ref={filterButtonRef}
                    type="button"
                    aria-expanded={showAdvanced}
                    aria-label={lang === "ta" ? "மேம்பட்ட வடிகட்டி" : "Filter options"}
                    title={lang === "ta" ? "மேம்பட்ட வடிகட்டி" : "Filter options"}
                    onClick={() => setShowAdvanced((prev) => !prev)}
                    className={cn(
                      "relative grid size-9 sm:size-10 min-w-[36px] min-h-[36px] place-items-center rounded-xl border transition cursor-pointer focus-visible:ring-2 focus-visible:ring-sky-400",
                      showAdvanced ||
                        selectedDistrict !== "all" ||
                        sortBy !== "rating" ||
                        minRating > 0 ||
                        activeCategory !== "all"
                        ? "bg-sky-50 text-sky-700 border-sky-300 shadow-sm"
                        : "bg-white text-slate-700 border-slate-200 hover:border-slate-300 hover:bg-slate-50",
                    )}
                  >
                    <Filter className="size-4 text-sky-600" aria-hidden="true" />
                    {(selectedDistrict !== "all" ||
                      sortBy !== "rating" ||
                      minRating > 0 ||
                      activeCategory !== "all") && (
                      <span
                        className="absolute top-1.5 right-1.5 size-2 rounded-full bg-sky-500 ring-2 ring-white"
                        aria-hidden="true"
                      />
                    )}
                  </button>

                  {/* Clean White & Light-Blue Popover Card */}
                  <AnimatePresence>
                    {showAdvanced && (
                      <motion.div
                        ref={filterPopoverRef}
                        initial={{ opacity: 0, y: 10, scale: 0.96 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 8, scale: 0.96 }}
                        transition={{ duration: 0.18, ease: "easeOut" }}
                        className="absolute right-0 top-full mt-2.5 w-[320px] sm:w-[350px] z-50 rounded-3xl bg-white text-slate-800 p-5 shadow-2xl border border-sky-100 ring-1 ring-slate-900/10"
                      >
                        {/* Header: Title + Reset all button */}
                        <div className="flex items-start justify-between pb-4 border-b border-slate-100">
                          <div>
                            <h3 className="font-extrabold text-lg text-slate-900 tracking-tight">
                              {lang === "ta" ? "மேம்பட்ட வடிகட்டிகள்" : "Advanced Filters"}
                            </h3>
                            <p className="text-xs text-slate-500 mt-0.5">
                              {lang === "ta" ? "விருப்பங்களை தேர்வு செய்க" : "Filter by attributes"}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedDistrict("all");
                              setSortBy("rating");
                              setMinRating(0);
                              setActiveCategory("all");
                              setIsDistrictDropdownOpen(false);
                            }}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-sky-50 hover:bg-sky-100 text-sky-700 text-xs font-bold border border-sky-200 transition cursor-pointer"
                          >
                            <RotateCcw className="size-3" />
                            <span>{lang === "ta" ? "மீட்டமை" : "Reset all"}</span>
                          </button>
                        </div>

                        {/* Filter category section with radio/checkbox style */}
                        <div className="py-4 border-b border-slate-100">
                          <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">
                            {lang === "ta" ? "வகை வடிகட்டி" : "Filter category"}
                          </h4>
                          <div className="space-y-1.5">
                            {[
                              { key: "all", label: "All Spots" },
                              { key: "hills", label: "Hill Stations" },
                              { key: "temples", label: "Heritage Temples" },
                              { key: "beaches", label: "Beaches & Coastal" },
                              { key: "trending", label: "Popular & Trending" },
                            ].map((cat) => {
                              const isSelected = activeCategory === cat.key;
                              return (
                                <button
                                  key={cat.key}
                                  type="button"
                                  onClick={() => setActiveCategory(cat.key as CategoryFilter)}
                                  className={cn(
                                    "w-full flex items-center gap-3 py-2 px-2.5 rounded-xl text-left transition cursor-pointer group",
                                    isSelected ? "bg-sky-50/80" : "hover:bg-slate-50",
                                  )}
                                >
                                  <div
                                    className={cn(
                                      "size-5 rounded-full flex items-center justify-center border transition-all shrink-0",
                                      isSelected
                                        ? "bg-primary border-sky-500 text-primary-foreground shadow-sm"
                                        : "border-slate-300 group-hover:border-sky-400 bg-white",
                                    )}
                                  >
                                    {isSelected && <Check className="size-3.5 stroke-[3]" />}
                                  </div>
                                  <span
                                    className={cn(
                                      "text-xs font-semibold",
                                      isSelected ? "text-sky-900 font-bold" : "text-slate-700",
                                    )}
                                  >
                                    {cat.label}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        {/* Custom White & Light-Blue District Dropdown */}
                        <div
                          className="py-4 border-b border-slate-100 relative"
                          ref={districtDropdownRef}
                        >
                          <div className="flex items-center justify-between mb-2">
                            <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block">
                              {lang === "ta" ? "மாவட்டம்" : "District"}
                            </label>
                            {selectedDistrict !== "all" && (
                              <button
                                type="button"
                                onClick={() => setSelectedDistrict("all")}
                                className="text-xs font-bold text-sky-600 hover:underline"
                              >
                                Clear
                              </button>
                            )}
                          </div>

                          {/* District Trigger Button */}
                          <button
                            type="button"
                            onClick={() => setIsDistrictDropdownOpen((prev) => !prev)}
                            className={cn(
                              "w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl border text-xs font-bold transition text-left cursor-pointer shadow-sm",
                              selectedDistrict !== "all"
                                ? "bg-sky-50 border-sky-300 text-sky-900"
                                : "bg-white border-slate-200 hover:border-sky-300 text-slate-800",
                            )}
                          >
                            <span className="truncate">
                              {selectedDistrict === "all"
                                ? "📍 All 38 Districts"
                                : `📍 ${selectedDistrict} District`}
                            </span>
                            <ChevronDown
                              className={cn(
                                "size-4 text-sky-600 shrink-0 transition-transform duration-200",
                                isDistrictDropdownOpen && "rotate-180",
                              )}
                            />
                          </button>

                          {/* Custom Styled Dropdown List with white & light blue theme */}
                          {isDistrictDropdownOpen && (
                            <div className="absolute left-0 right-0 top-full mt-1.5 max-h-52 overflow-y-auto rounded-2xl border border-sky-100 bg-white p-1.5 shadow-xl ring-1 ring-slate-900/5 z-50">
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedDistrict("all");
                                  setIsDistrictDropdownOpen(false);
                                }}
                                className={cn(
                                  "w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold text-left transition cursor-pointer",
                                  selectedDistrict === "all"
                                    ? "bg-primary text-primary-foreground font-bold shadow-sm"
                                    : "text-slate-700 hover:bg-sky-50 hover:text-sky-900",
                                )}
                              >
                                <span>📍 All 38 Districts</span>
                                {selectedDistrict === "all" && (
                                  <Check className="size-3.5 stroke-[3]" />
                                )}
                              </button>
                              {availableDistricts.map((d) => {
                                const isDistSelected =
                                  selectedDistrict.toLowerCase() === d.toLowerCase();
                                return (
                                  <button
                                    key={d}
                                    type="button"
                                    onClick={() => {
                                      setSelectedDistrict(d);
                                      setIsDistrictDropdownOpen(false);
                                    }}
                                    className={cn(
                                      "w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold text-left transition cursor-pointer",
                                      isDistSelected
                                        ? "bg-primary text-primary-foreground font-bold shadow-sm"
                                        : "text-slate-700 hover:bg-sky-50 hover:text-sky-900",
                                    )}
                                  >
                                    <span>{d} District</span>
                                    {isDistSelected && <Check className="size-3.5 stroke-[3]" />}
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </div>

                        {/* Rating filter with range slider / highlight */}
                        <div className="pt-4">
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                              {lang === "ta" ? "குறைந்தபட்ச மதிப்பீடு" : "Rating range"}
                            </span>
                            <span className="text-xs font-bold text-sky-700 bg-sky-50 px-2 py-0.5 rounded-full border border-sky-200 flex items-center gap-1">
                              <Star className="size-3 fill-amber-400 text-amber-400" />
                              {minRating > 0 ? `${minRating.toFixed(1)}+ Stars` : "All Ratings"}
                            </span>
                          </div>

                          <input
                            type="range"
                            min="0"
                            max="4.8"
                            step="0.1"
                            value={minRating}
                            onChange={(e) => setMinRating(parseFloat(e.target.value))}
                            className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-sky-500"
                          />
                          <div className="flex justify-between text-xs font-mono text-slate-400 mt-1">
                            <span>0 ★</span>
                            <span>4.5 ★</span>
                            <span>4.8+ ★</span>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              )}

              {/* Close Button */}
              <button
                type="button"
                onClick={onClose}
                className="grid size-9 sm:size-10 min-w-[36px] min-h-[36px] place-items-center rounded-xl border border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300 hover:bg-slate-100 hover:text-slate-900 transition cursor-pointer focus-visible:ring-2 focus-visible:ring-sky-400"
                aria-label="Close spots modal"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Category Filter Chips Bar */}
          {viewMode === "spots" && (
            <div
              role="toolbar"
              aria-label="Spot category filters"
              className="mx-auto mt-3 flex max-w-[1500px] items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none"
            >
              {[
                {
                  key: "all",
                  label: lang === "ta" ? "அனைத்து இடங்கள்" : "All Famous Spots",
                  icon: Compass,
                },
                {
                  key: "trending",
                  label: lang === "ta" ? "🔥 பிரபலமானவை" : "🔥 Trending Spots",
                  icon: Sparkles,
                },
                {
                  key: "october",
                  label: lang === "ta" ? "📅 அக்டோபர் உலா" : "📅 Best for October",
                  icon: Sparkles,
                },
                {
                  key: "hills",
                  label: lang === "ta" ? "மலைவாசல் ⛰️" : "Hill Stations ⛰️",
                  icon: Mountain,
                },
                {
                  key: "temples",
                  label: lang === "ta" ? "கோவில்கள் 🛕" : "Heritage Temples 🛕",
                  icon: Landmark,
                },
                {
                  key: "beaches",
                  label: lang === "ta" ? "கடற்கரைகள் 🏖️" : "Beaches & Coast 🏖️",
                  icon: Waves,
                },
                {
                  key: "shopping",
                  label: lang === "ta" ? "வாங்குமிடம் 🛍️" : "Shopping & Bazaars 🛍️",
                  icon: Sparkles,
                },
                {
                  key: "ghats",
                  label: lang === "ta" ? "மேற்குத் தொடர்ச்சி 🌲" : "Western Ghats 🌲",
                  icon: Trees,
                },
                {
                  key: "heritage",
                  label: lang === "ta" ? "பாரம்பரியம் 🏰" : "Palaces & Forts 🏰",
                  icon: Sparkles,
                },
              ].map((cat) => {
                const Icon = cat.icon;
                const isActive = activeCategory === cat.key;
                return (
                  <button
                    key={cat.key}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => setActiveCategory(cat.key as CategoryFilter)}
                    className={cn(
                      "flex items-center gap-1.5 rounded-lg px-3 py-1.5 min-h-[36px] text-xs font-bold shrink-0 transition border cursor-pointer focus-visible:ring-2 focus-visible:ring-sky-400",
                      isActive
                        ? "bg-primary text-primary-foreground border-sky-600 font-extrabold shadow-sm"
                        : "bg-slate-50 text-slate-600 border-slate-200 hover:border-sky-300 hover:bg-white hover:text-slate-900",
                    )}
                  >
                    <Icon
                      className={cn("size-3.5", isActive ? "text-white" : "text-sky-600")}
                      aria-hidden="true"
                    />
                    <span>{cat.label}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Modal Main Body */}
        <div className="relative flex-1 overflow-hidden p-4 sm:p-6 bg-slate-50/60">
          {viewMode === "regional" ? (
            <div className="h-full overflow-y-auto pr-1">
              <RegionalTravelDiscovery
                onSelectPlaceForPlanner={(place, origin) => {
                  onClose();
                  if (typeof window !== "undefined") {
                    window.location.href = `/routes?destination=${encodeURIComponent(place.canonicalName)}&origin=${encodeURIComponent(origin.name)}`;
                  }
                }}
              />
            </div>
          ) : filteredSpots.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center p-12">
              <Search className="size-10 text-slate-300 mb-3" />
              <h3 className="text-base font-bold text-slate-800 mb-1">No matching spots found</h3>
              <p className="text-xs text-slate-500 max-w-sm">
                We couldn't find any spot matching your criteria. Try adjusting your district or
                search keywords.
              </p>
              <button
                onClick={() => {
                  setSearchQuery("");
                  setSelectedDistrict("all");
                  setActiveCategory("all");
                }}
                className="mt-4 rounded-xl bg-primary px-4 py-1.5 text-xs font-bold text-primary-foreground hover:bg-primary/90 transition shadow-sm"
              >
                Clear All Filters
              </button>
            </div>
          ) : (
            /* Compact Modern Spot Grid View */
            <div
              ref={scrollBoxRef}
              className="districts-scroll-container h-full overflow-y-auto pr-2"
            >
              {showRows ? (
                <div className="mx-auto max-w-[1500px] space-y-8 pb-[40vh] pt-2">
                  {spotRows.map((row) => (
                    <SpotRow
                      key={row.title}
                      title={row.title}
                      spots={row.spots}
                      onClose={onClose}
                      blurred={!reduceMotion && focusedRow !== null && focusedRow !== row.title}
                    />
                  ))}
                </div>
              ) : (
                <>
                  <div className="mx-auto max-w-[1500px] grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 pb-6">
                    {filteredSpots.slice(0, visibleCount).map((spot, i) => (
                      <motion.div
                        key={spot.id}
                        initial={{ opacity: 0, y: 14 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{
                          duration: 0.35,
                          ease: "easeOut",
                          delay: (i % PAGE_SIZE) * 0.04,
                        }}
                        className="flex"
                      >
                        <SpotGridCard spot={spot} onClose={onClose} />
                      </motion.div>
                    ))}
                  </div>
                  {visibleCount < filteredSpots.length ? (
                    <div
                      ref={loadMoreRef}
                      className="pb-10 text-center text-xs font-semibold text-slate-400"
                    >
                      Showing {visibleCount} of {filteredSpots.length} · scroll for more
                    </div>
                  ) : (
                    <div className="pb-10 text-center text-xs font-semibold text-slate-400">
                      All {filteredSpots.length} spots shown
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </div>

        {/* Compact Footer Bar */}
        <div className="shrink-0 border-t border-slate-200 bg-white px-6 py-2.5 flex items-center justify-between text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <span className="inline-block size-2 rounded-full bg-sky-500 animate-pulse" />
            <span className="font-medium text-slate-600 text-xs sm:text-xs">
              Click any spot card to open its trip planning & route details
            </span>
          </div>
          <div className="hidden sm:flex items-center gap-4 font-mono text-xs text-slate-500">
            <span>ExploreTN Spatial GIS</span>
            <span className="text-sky-700 font-bold">{filteredSpots.length} Spots Available</span>
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}

// One category row: title + count, cards scroll sideways, arrow buttons for mouse users.
function SpotRow({
  title,
  spots,
  onClose,
  blurred,
}: {
  title: string;
  spots: any[];
  onClose: () => void;
  blurred: boolean;
}) {
  const stripRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const scrollBy = (dir: number) =>
    stripRef.current?.scrollBy({
      left: dir * stripRef.current.clientWidth * 0.8,
      behavior: "smooth",
    });

  return (
    <section
      data-row={title}
      aria-label={title}
      className="transition-[filter] duration-500 ease-out"
      style={{ filter: blurred ? "blur(4px) opacity(0.45)" : "none" }}
    >
      <div className="mb-3 flex items-center justify-between px-1">
        <h3 className="font-display text-lg font-extrabold text-slate-900">
          {title}{" "}
          <span className="ml-1 text-xs font-mono font-bold text-sky-600">{spots.length}</span>
        </h3>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => scrollBy(-1)}
            aria-label={`Scroll ${title} left`}
            className="grid size-8 place-items-center rounded-full border border-slate-200 bg-white text-slate-600 hover:border-sky-300 hover:text-sky-600"
          >
            <ChevronLeft className="size-4" />
          </button>
          <button
            type="button"
            onClick={() => scrollBy(1)}
            aria-label={`Scroll ${title} right`}
            className="grid size-8 place-items-center rounded-full border border-slate-200 bg-white text-slate-600 hover:border-sky-300 hover:text-sky-600"
          >
            <ChevronRight className="size-4" />
          </button>
        </div>
      </div>
      <div
        ref={stripRef}
        className="flex gap-3 overflow-x-auto pb-3 [scrollbar-width:thin]"
      >
        {spots.map((spot, i) => (
          <SpotSlide
            key={spot.id}
            spot={spot}
            index={i}
            active={i === active}
            onActivate={() => setActive(i)}
            onClose={onClose}
          />
        ))}
      </div>
    </section>
  );
}

// Expanding slide card: tall photo strip that widens when hovered, focused or tapped.
// The open card shows the tagline, rating and the "plan route" arrow. On touch screens
// the first tap opens a card and a second tap plans the route.
function SpotSlide({
  spot,
  index,
  active,
  onActivate,
  onClose,
}: {
  spot: any;
  index: number;
  active: boolean;
  onActivate: () => void;
  onClose: () => void;
}) {
  const [imgSrc, setImgSrc] = useState<string>(spot.image || DEFAULT_FALLBACK_IMAGE);
  // Was this card already open when the tap started? Focus fires before click, so
  // without this a first tap on a closed card would jump straight to the route page.
  const openAtPress = useRef<boolean | null>(null);

  return (
    <Link
      to="/routes"
      search={{ destination: spot.name }}
      onMouseEnter={onActivate}
      onFocus={onActivate}
      onPointerDown={() => {
        openAtPress.current = active;
      }}
      onClick={(e) => {
        const wasOpen = openAtPress.current ?? active;
        openAtPress.current = null;
        if (!wasOpen) {
          e.preventDefault();
          onActivate();
          return;
        }
        onClose();
      }}
      aria-label={`${spot.name}, ${spot.district} District — Plan Route to Spot`}
      className={`gsap-district-card group relative h-[360px] shrink-0 overflow-hidden rounded-3xl bg-slate-200 shadow-sm transition-[width] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2 sm:h-[400px] ${
        active ? "w-[290px] sm:w-[460px]" : "w-[120px] sm:w-[150px]"
      }`}
    >
      <img
        src={imgSrc}
        alt={spot.name ? `${spot.name} in ${spot.district}` : "Destination thumbnail"}
        onError={() => setImgSrc(DEFAULT_FALLBACK_IMAGE)}
        className={`absolute inset-0 size-full object-cover transition-transform duration-700 ease-out motion-reduce:transition-none ${
          active ? "scale-100" : "scale-110"
        }`}
        loading="lazy"
      />
      <div
        className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/30 to-transparent"
        aria-hidden="true"
      />

      {/* Plan-route arrow on the open card */}
      <span
        aria-hidden="true"
        className={`absolute right-4 top-4 grid size-11 place-items-center rounded-full bg-orange-500 text-white shadow-lg transition-all duration-500 ${
          active ? "scale-100 opacity-100" : "scale-50 opacity-0"
        }`}
      >
        <ArrowUpRight className="size-5" />
      </span>

      <div className="absolute inset-x-0 bottom-0 p-4 sm:p-5">
        <span className="text-sm font-bold text-orange-400">
          {String(index + 1).padStart(2, "0")}
        </span>
        <h4
          className={`font-display mt-1 font-extrabold leading-tight text-white ${
            active ? "line-clamp-2 text-xl sm:text-2xl" : "line-clamp-4 text-sm sm:text-base"
          }`}
        >
          {spot.name}
        </h4>
        {active && (
          <div className="animate-in fade-in slide-in-from-bottom-2 duration-500">
            {spot.tagline && (
              <p className="mt-2 line-clamp-2 text-sm leading-snug text-white/80">{spot.tagline}</p>
            )}
            <div className="mt-3 flex flex-wrap items-center gap-3 text-xs font-bold uppercase tracking-wide text-orange-300">
              <span className="flex items-center gap-1">
                <MapPin className="size-3.5" aria-hidden="true" />
                {spot.district}
              </span>
              {spot.rating ? (
                <span className="flex items-center gap-1 text-amber-300">
                  <Star className="size-3.5 fill-amber-300" aria-hidden="true" />
                  {spot.rating}
                </span>
              ) : null}
              <span className="text-white/80 normal-case">Plan route to spot</span>
            </div>
          </div>
        )}
      </div>
    </Link>
  );
}

// Single Compact Spot Card with Fallback Image Handler
function SpotGridCard({ spot, onClose }: { spot: any; onClose: () => void }) {
  const [imgSrc, setImgSrc] = useState<string>(spot.image || DEFAULT_FALLBACK_IMAGE);

  return (
    <Link
      to="/routes"
      search={{ destination: spot.name }}
      onClick={onClose}
      aria-label={`${spot.name}, ${spot.district} District — Plan Route to Spot`}
      className="gsap-district-card group relative flex w-full flex-col rounded-2xl border border-slate-200 bg-white p-3.5 transition-all duration-300 hover:border-sky-400 hover:shadow-md hover:-translate-y-0.5 cursor-pointer min-h-[44px] min-w-[44px] focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2"
    >
      <div className="relative h-36 w-full overflow-hidden rounded-xl bg-slate-100 shrink-0">
        <img
          src={imgSrc}
          alt={spot.name ? `${spot.name} in ${spot.district}` : "Destination thumbnail"}
          onError={() => setImgSrc(DEFAULT_FALLBACK_IMAGE)}
          className="size-full object-cover transition-transform duration-500 group-hover:scale-105"
          loading="lazy"
        />
        <div
          className="absolute inset-0 bg-gradient-to-t from-slate-900/40 via-transparent to-transparent opacity-80"
          aria-hidden="true"
        />

        {/* Category Badge */}
        <span className="absolute top-2.5 left-2.5 rounded-md bg-white/95 backdrop-blur-md border border-slate-200 px-2 py-0.5 text-xs font-extrabold text-sky-700 uppercase tracking-wider shadow-sm">
          {spot.category || "ATTRACTION"}
        </span>

        {/* District Badge */}
        <span className="absolute top-2.5 right-2.5 flex items-center gap-1 rounded-md bg-primary font-black px-2 py-0.5 text-xs text-primary-foreground shadow-sm">
          <MapPin className="size-3 fill-white" aria-hidden="true" />
          {spot.district}
        </span>
      </div>

      <div className="mt-3 flex flex-1 flex-col justify-between">
        <div>
          <h3 className="font-display text-sm font-extrabold text-slate-900 group-hover:text-sky-600 transition-colors tracking-tight line-clamp-1 group-focus-within:line-clamp-none">
            {spot.name}
          </h3>
          <p className="text-xs text-slate-500 line-clamp-2 group-focus-within:line-clamp-none mt-1 leading-snug">
            {spot.tagline}
          </p>

          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-1 text-xs">
            <span className="rounded-md bg-slate-50 border border-slate-200 px-2 py-0.5 font-semibold text-slate-600">
              <span className="sr-only">Location: </span>📍 {spot.district}
            </span>
            <span className="rounded-md bg-sky-50 border border-sky-100 px-2 py-0.5 font-bold text-sky-700 flex items-center gap-0.5">
              <Star className="size-3 fill-amber-400 text-amber-500" aria-hidden="true" />
              <span className="sr-only">Rating: </span>
              {spot.rating}
            </span>
          </div>
        </div>

        <div className="mt-3.5 flex items-center justify-between text-xs font-bold text-sky-600 pt-2.5 border-t border-slate-100 group-hover:text-sky-700">
          <span>Plan Route to Spot</span>
          <ArrowRight
            className="size-3.5 group-hover:translate-x-1 transition-transform"
            aria-hidden="true"
          />
        </div>
      </div>
    </Link>
  );
}
