import React from "react";
import { SafeImage } from "@/components/ui/safe-image";
import { Link } from "@tanstack/react-router";
import { ExploreTNEvent } from "@/lib/types/events";
import {
  CalendarDays,
  MapPin,
  Bookmark,
  Share2,
  ArrowRight,
} from "lucide-react";
import { getSavedEventIds, saveEventToUser, removeSavedEvent } from "@/lib/events-state-manager";
import { useLang, useT } from "@/hooks/use-lang";
import { eventDateLabel } from "@/lib/data/events-data";
import { toast } from "sonner";

interface EventDiscoveryCardProps {
  event: ExploreTNEvent;
  onSelect?: (event: ExploreTNEvent) => void;
  className?: string;
}

export const EventDiscoveryCard: React.FC<EventDiscoveryCardProps> = ({
  event,
  className = ""
}) => {
  const { lang } = useLang();
  const t = useT();
  const [isSaved, setIsSaved] = React.useState(false);

  React.useEffect(() => {
    const saved = getSavedEventIds();
    setIsSaved(saved.includes(event.id));

    const handleUpdate = () => {
      setIsSaved(getSavedEventIds().includes(event.id));
    };
    window.addEventListener("etn_saved_events_updated", handleUpdate);
    return () => window.removeEventListener("etn_saved_events_updated", handleUpdate);
  }, [event.id]);

  const handleToggleSave = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (isSaved) {
      removeSavedEvent(event.id);
      toast.success(t("Removed \"{title}\" from saved events", { title: event.title }));
    } else {
      saveEventToUser(event.id);
      toast.success(t("Saved \"{title}\" to your ExploreTN bucket list! 🎫", { title: event.title }));
    }
  };

  const handleShare = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const url = `${window.location.origin}/events/${event.slug}`;
    if (navigator.clipboard) {
      await navigator.clipboard.writeText(url);
      toast.success(t("Event link copied to clipboard!"));
    }
  };

  return (
    <Link
      to="/events/$slug"
      params={{ slug: event.slug }}
      className={`group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-sky-100 bg-white hover:border-sky-300 transition-all duration-300 hover:shadow-xl hover:-translate-y-1 ${className}`}
    >
      <div>
        {/* Cover Image Container */}
        <div className="relative aspect-[16/10] w-full overflow-hidden bg-slate-100">
          <SafeImage
            src={event.coverImage}
            category={event.category}
            alt={t(event.title)}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            loading="lazy"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-slate-950/20 to-transparent" />

          {/* Top Bar Badges */}
          <div className="absolute top-3 inset-x-3 flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/90 border border-slate-200 px-2.5 py-1 text-xs font-semibold text-sky-800 backdrop-blur-md shadow-sm">
              <span>{event.categoryIcon}</span>
              <span>{t(event.categoryLabel)}</span>
            </span>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleShare}
                className="size-8 rounded-full bg-white/90 border border-slate-200 flex items-center justify-center text-slate-600 hover:text-slate-900 hover:bg-white backdrop-blur-md transition cursor-pointer shadow-sm"
                aria-label={t("Share event")}
              >
                <Share2 className="size-3.5" />
              </button>
              <button
                type="button"
                onClick={handleToggleSave}
                className={`size-8 rounded-full border flex items-center justify-center backdrop-blur-md transition cursor-pointer shadow-sm ${
                  isSaved
                    ? "bg-primary text-primary-foreground border-sky-400 shadow-md shadow-sky-500/30"
                    : "bg-white/90 text-slate-600 border-slate-200 hover:text-slate-900 hover:bg-white"
                }`}
                aria-label={isSaved ? t("Saved") : t("Save this event")}
                aria-pressed={isSaved}
              >
                <Bookmark className={`size-3.5 ${isSaved ? "fill-current" : ""}`} />
              </button>
            </div>
          </div>

          {/* Bottom Overlay Badges */}
          <div className="absolute bottom-3 inset-x-3 flex items-center justify-between gap-2 text-xs">
            <span className="font-mono text-xs font-bold text-white bg-slate-950/80 border border-white/20 px-2.5 py-1 rounded-lg backdrop-blur-md">
              {t(event.priceDisplay)}
            </span>
          </div>
        </div>

        {/* Content Body */}
        <div className="p-4 sm:p-5 space-y-3">
          {/* Title and verification */}
          <div>
            <div className="flex items-center gap-1.5 mb-1 text-xs text-slate-500">
              <MapPin className="size-3.5 text-sky-600 shrink-0" />
              <span className="font-semibold text-slate-800">{t(event.locationName)}</span>
              {event.district && (
                <>
                  <span>•</span>
                  <span className="text-slate-500">
                    {t("{district} District", { district: t(event.district) })}
                  </span>
                </>
              )}
            </div>

            <h3 className="font-display font-bold text-base sm:text-lg text-slate-900 group-hover:text-sky-600 transition-colors line-clamp-1">
              {t(event.title)}
            </h3>
          </div>

          {/* Short description */}
          <p className="text-xs text-slate-500 leading-relaxed line-clamp-2">
            {t(event.shortDescription)}
          </p>

          {/* Route or timing info */}
          <div className="flex flex-wrap items-center gap-3 pt-1 text-xs text-slate-600 font-mono">
            <div className="flex items-center gap-1.5">
              <CalendarDays className="size-3.5 text-sky-600" />
              <span>{eventDateLabel(event, lang)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Card Footer: Organizer & Action CTA */}
      <div className="p-4 sm:p-5 pt-0 border-t border-slate-100 mt-2 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0">
          {event.organizer && (
            <p className="truncate text-xs font-semibold text-slate-700">{event.organizer.name}</p>
          )}
        </div>

        <span className="flex shrink-0 items-center gap-1.5 rounded-xl bg-primary px-3.5 py-1.5 text-xs font-bold text-primary-foreground">
          {t("View details")} <ArrowRight className="size-3.5" aria-hidden />
        </span>
      </div>
    </Link>
  );
};
