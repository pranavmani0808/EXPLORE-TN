import { Link } from "@tanstack/react-router";
import { MapPin, ArrowUpRight } from "lucide-react";
import type { Place } from "@/data/places";
import { cn } from "@/lib/utils";
import { getCategoryLabel } from "@/lib/categoryLabels";
import { SafeImage } from "@/components/ui/safe-image";

export function PlaceCard({
  place,
  size = "md",
  onAddToTrip,
  isAdded,
}: {
  place: Place;
  size?: "md" | "lg";
  onAddToTrip?: (slug: string) => void;
  isAdded?: boolean;
}) {
  const categoryLabel = getCategoryLabel(place.category);

  return (
    <article
      className="group relative overflow-hidden rounded-3xl border border-border bg-card shadow-elevate"
    >
      <Link to="/place/$slug" params={{ slug: place.slug }} className="block">
        <div className={cn("relative overflow-hidden", size === "lg" ? "h-80" : "h-56")}>
          <SafeImage
            src={place.image}
            category={place.category}
            alt={place.name}
            loading="lazy"
            className="size-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-background via-background/25 to-transparent" />
          <span className="glass absolute left-3 top-3 rounded-full px-3 py-1 text-xs font-medium">
            {categoryLabel}
          </span>
        </div>
        <div className="relative -mt-10 space-y-1.5 p-5">
          <h3 className="font-display text-lg font-semibold leading-tight text-slate-900 group-hover:text-sky-600 transition-colors">
            {place.name}
          </h3>
          <p className="flex items-center gap-1 text-xs text-slate-500">
            <MapPin className="size-3 shrink-0 text-sky-500" aria-hidden />
            <span>{place.district}</span>
          </p>
          <p className="line-clamp-2 pt-0.5 text-xs text-slate-500 leading-relaxed">{place.tagline}</p>
          <div className="flex items-center justify-end pt-2">
            <span className="inline-flex items-center gap-1 text-xs font-bold text-sky-600 group-hover:text-sky-700 transition-colors">
              Explore{" "}
              <ArrowUpRight
                className="size-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                aria-hidden
              />
            </span>
          </div>
        </div>
      </Link>
    </article>
  );
}
