import { useState, type Ref } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight, MapPin } from "lucide-react";
import { SafeImage } from "@/components/ui/safe-image";
import { useLang, useT } from "@/hooks/use-lang";
import type { ExploreSpot } from "@/lib/explore-spots";
import { cn } from "@/lib/utils";

/** A row of photos: the one you point at, tap or tab to opens wide and the rest shrink. */
export function ExpandingSpots({
  spots,
  ref,
}: {
  spots: ExploreSpot[];
  ref?: Ref<HTMLUListElement>;
}) {
  const t = useT();
  const { lang } = useLang();
  const [open, setOpen] = useState(0);
  return (
    <ul ref={ref} className="flex gap-2 overflow-x-auto pb-3 sm:gap-3">
      {spots.map((s, i) => {
        const name = (lang === "ta" && s.nameTa) || t(s.name);
        const active = i === open;
        return (
          <li
            key={s.slug}
            onPointerEnter={(e) => e.pointerType === "mouse" && setOpen(i)}
            className={cn(
              "relative h-80 shrink-0 overflow-hidden rounded-3xl bg-slate-900 transition-[width] duration-500 ease-out motion-reduce:transition-none",
              active ? "w-72 sm:w-[26rem]" : "w-16 sm:w-24",
            )}
          >
            <SafeImage
              src={s.image}
              alt=""
              category={s.category}
              className="absolute inset-0 size-full object-cover"
            />
            <span
              aria-hidden
              className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/30 to-slate-950/10"
            />
            {active ? (
              <div className="absolute bottom-0 left-0 w-72 p-5 text-white sm:w-[26rem]">
                <p className="flex items-center gap-1 text-sm">
                  <MapPin className="size-4 shrink-0" aria-hidden /> {t(s.area)}
                </p>
                <h4 className="mt-1 line-clamp-2 text-lg font-bold">{t(name)}</h4>
                <p className="mt-1 line-clamp-2 text-sm text-white/90">{t(s.text)}</p>
                <div className="mt-3 flex gap-2">
                  <Link
                    to="/place/$slug"
                    params={{ slug: s.slug }}
                    aria-label={`${t("View place")}: ${t(name)}`}
                    className="inline-flex min-h-11 items-center rounded-full bg-white px-4 text-sm font-bold text-slate-900 hover:bg-sky-100"
                  >
                    {t("View place")}
                  </Link>
                  <Link
                    to="/map"
                    search={{ place: s.slug }}
                    aria-label={t("Plan a route to {name}", { name })}
                    className="inline-flex min-h-11 items-center gap-1 rounded-full border border-white/50 px-4 text-sm font-bold hover:bg-white/15"
                  >
                    {t("Plan route")} <ArrowRight className="size-4" aria-hidden />
                  </Link>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setOpen(i)}
                aria-label={t(name)}
                className="absolute inset-0 flex cursor-pointer items-end justify-center pb-5"
              >
                <span
                  aria-hidden
                  className="max-h-64 truncate text-sm font-bold text-white [writing-mode:vertical-rl]"
                >
                  {t(name)}
                </span>
              </button>
            )}
          </li>
        );
      })}
    </ul>
  );
}
