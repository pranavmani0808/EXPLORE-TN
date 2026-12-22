import { Link } from "@tanstack/react-router";
import { motion, AnimatePresence } from "motion/react";
import {
  X,
  MapPin,
  Map,
  Plus,
  Check,
  Navigation,
  ExternalLink,
  Compass,
} from "lucide-react";
import type { Place } from "@/data/places";
import { getGeospatialAroundPlace } from "@/lib/data/travel-intelligence";
import { getCategoryLabel } from "@/lib/categoryLabels";
import { Button } from "@/components/ui/button";

export interface PlaceQuickDetailsModalProps {
  place: Place | null;
  isOpen: boolean;
  onClose: () => void;
  onToggleTrip?: (place: Place) => void;
  isAddedToTrip?: boolean;
  onSelectPlace?: (place: Place) => void;
  layoutId?: string;
  nearbySuggestions?: {
    name: string;
    slug?: string;
    category?: string;
    image?: string;
    distance?: string;
    description?: string;
  }[];
}

export function PlaceQuickDetailsModal({
  place,
  isOpen,
  onClose,
  onToggleTrip,
  isAddedToTrip = false,
  onSelectPlace,
  layoutId,
  nearbySuggestions,
}: PlaceQuickDetailsModalProps) {
  if (!place || !isOpen) return null;

  const cardLayoutId = layoutId || `expandable-event-card-${place.slug || place.name}`;
  // Compute nearby spots either from provided nearbySuggestions or travel intelligence geospatial data
  const computedNearby = nearbySuggestions && nearbySuggestions.length > 0
    ? nearbySuggestions
    : (() => {
        try {
          const geo = getGeospatialAroundPlace(place.slug);
          // Unknown places fall back to Madurai there, so only trust a real match.
          if (geo.targetPlace.slug !== place.slug) return [];
          return geo.allNearby.slice(0, 4).map((s) => ({
            name: s.name,
            slug: s.slug,
            category: s.category,
            image: s.image,
            distance: s.distanceFormatted,
            description: s.tagline,
          }));
        } catch {
          return [];
        }
      })();

  // Format Location String cleanly (e.g. "Kodaikanal, Dindigul District")
  const locationString = place.name.toLowerCase().includes(place.district.toLowerCase())
    ? `${place.name}, Tamil Nadu`
    : `${place.name}, ${place.district} District`;

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-md"
          />

          {/* Modal Container */}
          <motion.div
            layoutId={cardLayoutId}
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ type: "spring", damping: 25, stiffness: 300 }}
            className="relative z-10 w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl bg-white border border-sky-100 shadow-2xl text-slate-800 font-sans"
          >
            {/* Header Hero Image */}
            <motion.div
              layoutId={`image-container-${cardLayoutId}`}
              className="relative aspect-[16/9] w-full overflow-hidden bg-slate-100 shrink-0"
            >
              <motion.img
                layoutId={`image-${cardLayoutId}`}
                src={place.image}
                alt={place.name}
                className="size-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-900/80 via-slate-900/30 to-transparent" />

              {/* Close Button */}
              <button
                type="button"
                onClick={onClose}
                className="absolute top-3 right-3 grid size-9 place-items-center rounded-full bg-white/90 text-slate-700 hover:text-slate-900 hover:bg-white border border-slate-200 shadow-sm transition cursor-pointer"
              >
                <X className="size-5" />
              </button>

              {/* Top Badges */}
              <div className="absolute top-3 left-3 flex flex-wrap items-center gap-2">
                <span className="text-xs font-mono font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-primary text-primary-foreground shadow-sm backdrop-blur-md">
                  {getCategoryLabel(place.category)}
                </span>
              </div>

              {/* Title & Location Header inside Image bottom */}
              <div className="absolute bottom-4 left-4 right-4 space-y-1">
                <p className="flex items-center gap-1.5 text-xs font-bold text-sky-300 font-mono">
                  <MapPin className="size-3.5 text-sky-300 shrink-0" />
                  <span>{locationString}</span>
                </p>
                <h2 className="text-2xl sm:text-3xl font-extrabold font-serif text-white tracking-tight leading-tight">
                  {place.name}
                </h2>
              </div>
            </motion.div>

            {/* Modal Body Content */}
            <div className="p-5 sm:p-7 space-y-6">
              {/* Tagline / Story */}
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed bg-slate-50 p-4 rounded-2xl border border-slate-200">
                {place.tagline || place.story}
              </p>

              <p className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">
                Timings, entry fee and parking are not verified yet. Please check before you travel.
              </p>

              {/* 🗺️ NEARBY PLACE SUGGESTIONS & CONNECTED STOPS */}
              {computedNearby && computedNearby.length > 0 && (
                <div className="space-y-3 pt-1 border-t border-slate-100">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-sky-700 flex items-center gap-1.5">
                      <Compass className="size-4 text-sky-600" /> Nearby Places & Suggested Stops
                    </h3>
                    <span className="text-xs text-slate-500 font-mono">
                      Within 10 km
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {computedNearby.map((item, idx) => (
                      <div
                        key={idx}
                        className="group flex items-center gap-3 p-2.5 rounded-2xl bg-slate-50 border border-slate-200 hover:border-sky-300 hover:bg-white transition-all text-left shadow-sm"
                      >
                        {item.image && (
                          <img
                            src={item.image}
                            alt={item.name}
                            className="size-12 rounded-xl object-cover shrink-0 border border-slate-200 group-hover:scale-105 transition-transform"
                            loading="lazy"
                          />
                        )}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-1">
                            <p className="text-xs font-bold text-slate-900 group-hover:text-sky-600 transition-colors truncate">
                              {item.name}
                            </p>
                            {item.distance && (
                              <span className="text-xs font-mono font-semibold text-sky-700 bg-sky-100 px-1.5 py-0.5 rounded border border-sky-200 shrink-0">
                                {item.distance}
                              </span>
                            )}
                          </div>
                          {item.description && (
                            <p className="text-xs text-slate-500 truncate mt-0.5">
                              {item.description}
                            </p>
                          )}
                          {item.slug && (
                            <Link
                              to="/place/$slug"
                              params={{ slug: item.slug }}
                              onClick={onClose}
                              className="inline-flex items-center gap-1 text-xs font-bold text-sky-600 hover:underline mt-1"
                            >
                              <span>Explore Spot</span>
                              <ExternalLink className="size-2.5" />
                            </Link>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* FOOTER ACTIONS ROW */}
              <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row items-center gap-3">
                {onToggleTrip && (
                  <Button
                    onClick={() => onToggleTrip(place)}
                    className={`w-full sm:w-auto flex-1 h-11 rounded-2xl font-black text-xs transition cursor-pointer ${
                      isAddedToTrip
                        ? "bg-primary text-primary-foreground hover:bg-primary/90 shadow-md shadow-sky-600/20"
                        : "bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200"
                    }`}
                  >
                    {isAddedToTrip ? (
                      <>
                        <Check className="size-4 mr-1.5 stroke-[3]" /> Added to Map Trip
                      </>
                    ) : (
                      <>
                        <Plus className="size-4 mr-1.5 stroke-[3]" /> Add to Map Trip
                      </>
                    )}
                  </Button>
                )}

                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${place.name} ${place.district}`)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="w-full sm:w-auto h-11 px-4 rounded-2xl bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 text-xs font-bold inline-flex items-center justify-center gap-2 transition shadow-sm"
                >
                  <Navigation className="size-3.5 text-sky-600" />
                  <span>Navigate</span>
                </a>

                <Link
                  to="/place/$slug"
                  params={{ slug: place.slug }}
                  className="w-full sm:w-auto h-11 px-5 rounded-2xl bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-extrabold inline-flex items-center justify-center gap-2 transition shadow-md shadow-sky-600/20"
                >
                  <span>Open Full Guide</span>
                  <ExternalLink className="size-3.5" />
                </Link>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
