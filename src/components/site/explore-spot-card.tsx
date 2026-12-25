import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { MapPin } from "lucide-react";
import { StateTag } from "@/components/site/state-tag";
import { PhotoNote } from "@/components/ui/photo-note";
import { SafeImage } from "@/components/ui/safe-image";
import { useLang, useT } from "@/hooks/use-lang";
import { getKindLabel } from "@/lib/categoryLabels";
import type { ExploreSpot } from "@/lib/explore-spots";
import { cn } from "@/lib/utils";

/** `children` is the row of actions under the text. */
export function ExploreSpotCard({
  spot,
  active = false,
  children,
}: {
  spot: ExploreSpot;
  active?: boolean;
  children: ReactNode;
}) {
  const t = useT();
  const { lang } = useLang();
  return (
    <article
      className={cn(
        "group flex h-full w-full flex-col overflow-hidden rounded-3xl border bg-white p-3.5 shadow-sm transition-shadow hover:shadow-md",
        active ? "border-sky-500 ring-1 ring-sky-500" : "border-slate-200 hover:border-sky-300",
      )}
    >
      <Link to="/place/$slug" params={{ slug: spot.slug }} className="block rounded-2xl">
        <span className="relative block aspect-[16/9] overflow-hidden rounded-2xl bg-slate-100">
          <SafeImage
            src={spot.image}
            alt=""
            category={spot.category}
            className="size-full object-cover transition-transform duration-500 group-hover:scale-105 motion-reduce:transition-none"
          />
          <PhotoNote image={spot.image} />
          {spot.category && (
            <span className="absolute left-2.5 top-2.5 rounded-full bg-white/95 px-2.5 py-0.5 text-xs font-bold text-sky-800 shadow-sm">
              {getKindLabel(spot.category, lang)}
            </span>
          )}
        </span>
        <span className="mt-3 flex items-center gap-1 text-xs font-semibold text-sky-700">
          <MapPin className="size-3.5 shrink-0" aria-hidden /> {t(spot.area)}
        </span>
        <h3 className="mt-1 line-clamp-2 font-display text-base font-bold text-slate-900 group-hover:text-sky-700">
          {(lang === "ta" && spot.nameTa) || t(spot.name)}
        </h3>
      </Link>
      <StateTag state={spot.state} className="mt-1.5" />
      <p className="mb-3 mt-1 line-clamp-2 text-sm text-slate-600">{t(spot.text)}</p>
      <div className="mt-auto flex items-center gap-2 border-t border-slate-100 pt-3">
        {children}
      </div>
    </article>
  );
}
