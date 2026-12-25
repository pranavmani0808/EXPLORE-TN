import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowUpRight, ChevronDown, Sparkles } from "lucide-react";
import { SafeImage } from "@/components/ui/safe-image";
import { getPlace } from "@/data/places";
import { useT } from "@/hooks/use-lang";
import { titleCase } from "@/lib/find-destination";
import { isUsablePhoto } from "@/lib/place-photos";
import type { RoadTrail, TrailStop } from "@/lib/data/trails";

const stopName = (s: TrailStop) => getPlace(s.slug)?.name ?? titleCase(s.slug.replace(/-/g, " "));

export function ExpandableTrailCard({ trail }: { trail: RoadTrail }) {
  const t = useT();
  const [isExpanded, setIsExpanded] = useState(false);

  return (
    <div
      className="group relative flex flex-col justify-between w-full bg-white dark:bg-slate-900 rounded-[28px] p-3 shadow-md hover:shadow-xl border border-sky-100 dark:border-slate-800 transition-all duration-300 ease-out"
      style={{
        boxShadow: isExpanded
          ? "0 20px 35px -10px rgba(14, 165, 233, 0.15), 0 4px 12px rgba(0, 0, 0, 0.05)"
          : "0 6px 20px -4px rgba(0, 0, 0, 0.06), 0 2px 6px rgba(0, 0, 0, 0.02)",
      }}
    >
      {/* Top Image Card */}
      <div className="relative w-full aspect-[16/11] rounded-[20px] overflow-hidden bg-slate-900 shadow-sm">
        <SafeImage
          src={trail.stops.map((s) => getPlace(s.slug)?.image).find((url) => isUsablePhoto(url))}
          alt={t(trail.title)}
          category="routes"
          className="size-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
        />

        {/* Ambient Dark Gradient */}
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/30 to-black/20 pointer-events-none" />

        {/* Top Badges */}
        <div className="absolute top-2.5 inset-x-2.5 flex items-center justify-between z-10">
          <span className="inline-flex items-center gap-1 rounded-full bg-white/95 dark:bg-slate-900/90 backdrop-blur-md px-2.5 py-0.5 text-xs font-mono font-bold text-slate-800 dark:text-slate-200 border border-slate-200/80 shadow-sm">
            <Sparkles className="size-2.5 text-sky-600 dark:text-sky-400" />
            {t(trail.badge)}
          </span>
        </div>

        {/* Bottom Title & Action Over Image */}
        <div className="absolute inset-x-0 bottom-0 p-3 flex items-end justify-between gap-2 z-10">
          <div className="min-w-0 pr-1">
            <h3 className="text-white text-base font-bold tracking-tight drop-shadow-md font-display line-clamp-2">
              {t(trail.title)}
            </h3>
            <p className="text-white/80 text-xs font-mono mt-0.5 line-clamp-1">
              {t("{n} stops", { n: trail.stops.length })}
            </p>
          </div>

          <Link
            to="/trails/$slug"
            params={{ slug: trail.slug }}
            className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-white text-xs font-semibold border border-white/30 backdrop-blur-md bg-white/20 hover:bg-white/35 transition-all shadow-sm"
          >
            <span>{t("View trail")}</span>
            <ArrowUpRight className="size-3" />
          </Link>
        </div>
      </div>

      {trail.road && (
        <dl className="mt-2.5 grid grid-cols-2 gap-2 rounded-2xl border border-sky-100 bg-sky-50/70 p-3 text-xs">
          {[
            ["Stops", String(trail.stops.length)],
            ["Distance", t("{n} km", { n: trail.road.km.toLocaleString("en-IN") })],
            ["Start and end", t("Chennai")],
            ["Driving time", t("About {n} hours", { n: trail.road.hours })],
          ].map(([label, value]) => (
            <div key={label}>
              <dt className="font-semibold text-sky-700">{t(label!)}</dt>
              <dd className="font-bold text-slate-900">{value}</dd>
            </div>
          ))}
        </dl>
      )}

      {/* Clear Small Description */}
      <div className="mt-2.5 px-1">
        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-2">
          {t(trail.description)}
        </p>
      </div>

      {/* Expandable Tray for Highlights & Detailed Overview */}
      <div
        className="overflow-hidden transition-all duration-400 ease-[cubic-bezier(0.16,1,0.3,1)]"
        style={{
          maxHeight: isExpanded ? "260px" : "0px",
          opacity: isExpanded ? 1 : 0,
          transform: isExpanded ? "translateY(0)" : "translateY(6px)",
          pointerEvents: isExpanded ? "auto" : "none",
        }}
      >
        <div className="pt-2 pb-1 px-1 border-t border-slate-100 dark:border-slate-800 mt-2.5">
          {/* Key Stops / Highlights */}
          <div className="flex items-center gap-1.5 mb-2 flex-wrap">
            {trail.stops.map(stopName).map((tag) => (
              <span
                key={tag}
                className="px-2 py-0.5 rounded-md bg-sky-50 dark:bg-sky-950/50 text-sky-800 dark:text-sky-300 text-xs font-semibold border border-sky-100 dark:border-sky-800/40"
              >
                {t(tag)}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Expand / Collapse Chevron Toggle Button */}
      <div className="pt-1.5 flex items-center justify-between px-1 border-t border-slate-100 dark:border-slate-800 mt-2">
        <button
          type="button"
          onClick={() => setIsExpanded(!isExpanded)}
          aria-expanded={isExpanded}
          className="text-xs font-semibold text-slate-500 hover:text-sky-600 transition flex items-center gap-1 cursor-pointer"
        >
          <span>{isExpanded ? t("Hide stops") : t("Show stops")}</span>
          <ChevronDown
            className={`size-3.5 text-slate-500 transition-transform duration-300 ${
              isExpanded ? "rotate-180 text-sky-600" : "rotate-0"
            }`}
          />
        </button>
        <Link
          to="/trails/$slug"
          params={{ slug: trail.slug }}
          className="flex items-center gap-0.5 text-xs font-bold text-sky-700 hover:text-sky-800"
        >
          {t("Explore trail")} <ArrowUpRight className="size-3" aria-hidden />
        </Link>
      </div>
    </div>
  );
}
