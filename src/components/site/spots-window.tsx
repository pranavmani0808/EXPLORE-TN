import { useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { ArrowRight, ChevronLeft, ChevronRight, Search, X } from "lucide-react";
import { ExploreSpotCard } from "@/components/site/explore-spot-card";
import { ThingsToDoSection } from "@/components/site/things-to-do-section";
import { Button } from "@/components/ui/button";
import { useLang, useT } from "@/hooks/use-lang";
import { areasOf, filterSpots, useExploreSpots, type ExploreSpot } from "@/lib/explore-spots";
import { INTERESTS } from "@/lib/interests";
import { cn } from "@/lib/utils";

const PAGE = 24;
const IN_ROW = 15;
const ROUND =
  "grid size-11 shrink-0 cursor-pointer place-items-center rounded-full border border-slate-200 bg-white text-slate-700 hover:border-sky-300 hover:text-sky-700";

/** Full-screen window with every place, in rows by theme. Opened from Destinations. */
export default function SpotsWindow({ onClose }: { onClose: () => void }) {
  const t = useT();
  const { lang } = useLang();
  const { spots, isError, refetch } = useExploreSpots();
  const [byTown, setByTown] = useState(false);
  const [interest, setInterest] = useState("");
  const [text, setText] = useState("");
  const [area, setArea] = useState("");
  const [shown, setShown] = useState(PAGE);

  const found = spots && filterSpots(spots, { interest, text, area });
  const rows = !interest && !text.trim() && !area;
  const choose = (key: string) => {
    setInterest(key);
    setShown(PAGE);
  };

  return (
    <DialogPrimitive.Root open onOpenChange={(open) => !open && onClose()}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Content
          // Any link inside leads to another page: close the window with it.
          onClick={(e) => (e.target as Element).closest("a") && onClose()}
          className="fixed inset-0 z-[100] flex flex-col bg-white font-sans text-slate-800 outline-none duration-200 animate-in fade-in motion-reduce:animate-none"
        >
          <div className="shrink-0 border-b border-sky-100 px-4 py-3 sm:px-8">
            <div className="mx-auto flex max-w-[1500px] flex-wrap items-center gap-3">
              <div className="mr-auto min-w-0 pr-12 lg:pr-0">
                <DialogPrimitive.Title className="flex flex-wrap items-center gap-2 font-display text-lg font-extrabold tracking-tight text-slate-900 sm:text-2xl">
                  {t("Explore places and famous spots")}
                  {found && !byTown && (
                    <span className="rounded-full bg-sky-100 px-2.5 py-0.5 font-sans text-xs font-bold text-sky-800">
                      {t("{n} places", { n: found.length.toLocaleString("en-IN") })}
                    </span>
                  )}
                </DialogPrimitive.Title>
                <DialogPrimitive.Description className="text-sm text-slate-600 max-sm:sr-only">
                  {t("Temples, waterfalls, hills and heritage places in and around Tamil Nadu.")}
                </DialogPrimitive.Description>
              </div>
              <div className="flex rounded-full border border-slate-200 bg-slate-100 p-1">
                {[false, true].map((towns) => (
                  <button
                    key={String(towns)}
                    type="button"
                    aria-pressed={byTown === towns}
                    onClick={() => setByTown(towns)}
                    className="min-h-10 cursor-pointer rounded-full px-4 text-sm font-bold text-slate-700 aria-pressed:bg-primary aria-pressed:text-primary-foreground"
                  >
                    {towns ? t("By town") : t("All places")}
                  </button>
                ))}
              </div>
              {!byTown && (
                <>
                  <div className="relative min-w-40 flex-1 lg:max-w-64">
                    <Search
                      className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-500"
                      aria-hidden
                    />
                    <input
                      type="search"
                      value={text}
                      onChange={(e) => {
                        setText(e.target.value);
                        setShown(PAGE);
                      }}
                      aria-label={t("Place or district")}
                      placeholder={t("Place or district")}
                      className="h-11 w-full rounded-full border border-slate-300 bg-white pl-10 pr-3 text-base text-slate-900 sm:text-sm"
                    />
                  </div>
                  <select
                    value={area}
                    onChange={(e) => {
                      setArea(e.target.value);
                      setShown(PAGE);
                    }}
                    aria-label={t("District")}
                    className="h-11 max-w-44 cursor-pointer rounded-full border border-slate-300 bg-white px-4 text-sm font-semibold"
                  >
                    <option value="">{t("All districts")}</option>
                    {areasOf(spots ?? []).map((a) => (
                      <option key={a}>{a}</option>
                    ))}
                  </select>
                </>
              )}
              <DialogPrimitive.Close
                aria-label={t("Close")}
                className={cn(ROUND, "max-lg:absolute max-lg:right-4 max-lg:top-3")}
              >
                <X className="size-5" aria-hidden />
              </DialogPrimitive.Close>
            </div>
            {!byTown && (
              <div className="mx-auto mt-3 flex max-w-[1500px] gap-2 overflow-x-auto pb-1">
                {[{ key: "", en: "All places", ta: t("All places") }, ...INTERESTS].map((i) => (
                  <button
                    key={i.key}
                    type="button"
                    aria-pressed={interest === i.key}
                    onClick={() => choose(i.key)}
                    className="min-h-11 shrink-0 cursor-pointer rounded-full border border-slate-200 bg-slate-50 px-4 text-sm font-bold text-slate-700 hover:border-sky-300 aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground"
                  >
                    {i[lang]}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="flex-1 overflow-y-auto bg-slate-50 px-4 py-6 sm:px-8">
            <div className="mx-auto max-w-[1500px]">
              {byTown ? (
                <ThingsToDoSection />
              ) : isError ? (
                <div role="alert" className="py-16 text-center">
                  <p>{t("The places could not be loaded.")}</p>
                  <Button variant="outline" className="mt-4 rounded-full" onClick={() => refetch()}>
                    {t("Try again")}
                  </Button>
                </div>
              ) : !found ? (
                <p role="status" className="py-16 text-center">
                  {t("Loading places...")}
                </p>
              ) : rows ? (
                INTERESTS.map((i) => (
                  <SpotRow
                    key={i.key}
                    title={i[lang]}
                    spots={filterSpots(found, { interest: i.key })}
                    onAll={() => choose(i.key)}
                  />
                ))
              ) : found.length ? (
                <>
                  <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                    {found.slice(0, shown).map((s) => (
                      <li key={s.slug}>
                        <RouteCard spot={s} />
                      </li>
                    ))}
                  </ul>
                  {found.length > shown && (
                    <div className="mt-6 text-center">
                      <Button
                        variant="outline"
                        className="min-h-11 rounded-full px-6"
                        onClick={() => setShown(shown + PAGE)}
                      >
                        {t("Show more ({n} left)", { n: found.length - shown })}
                      </Button>
                    </div>
                  )}
                </>
              ) : (
                <p className="py-16 text-center">
                  {t("No place matches. Try another word or district.")}
                </p>
              )}
            </div>
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

function RouteCard({ spot }: { spot: ExploreSpot }) {
  const t = useT();
  return (
    <ExploreSpotCard spot={spot}>
      <Link
        to="/map"
        search={{ place: spot.slug }}
        aria-label={t("Plan a route to {name}", { name: spot.name })}
        className="flex min-h-11 flex-1 items-center justify-between text-sm font-bold text-sky-700 hover:text-sky-900"
      >
        {t("Plan route")} <ArrowRight className="size-4" aria-hidden />
      </Link>
    </ExploreSpotCard>
  );
}

function SpotRow({
  title,
  spots,
  onAll,
}: {
  title: string;
  spots: ExploreSpot[];
  onAll: () => void;
}) {
  const t = useT();
  const strip = useRef<HTMLUListElement>(null);
  const scroll = (by: number) =>
    strip.current?.scrollBy({ left: by * strip.current.clientWidth * 0.8, behavior: "smooth" });
  if (!spots.length) return null;
  return (
    <section aria-label={title} className="mb-10">
      <div className="mb-3 flex items-center gap-2">
        <h3 className="font-display text-xl font-extrabold text-slate-900">{title}</h3>
        <button
          type="button"
          onClick={onAll}
          className="mr-auto min-h-11 cursor-pointer px-2 text-sm font-bold text-sky-700 hover:underline"
        >
          {t("See all {n}", { n: spots.length })}
        </button>
        <button
          type="button"
          onClick={() => scroll(-1)}
          aria-label={`${title}: ${t("Previous")}`}
          className={ROUND}
        >
          <ChevronLeft className="size-5" aria-hidden />
        </button>
        <button
          type="button"
          onClick={() => scroll(1)}
          aria-label={`${title}: ${t("Next")}`}
          className={ROUND}
        >
          <ChevronRight className="size-5" aria-hidden />
        </button>
      </div>
      <ul ref={strip} className="flex snap-x gap-4 overflow-x-auto pb-3">
        {spots.slice(0, IN_ROW).map((s) => (
          <li key={s.slug} className="w-72 shrink-0 snap-start">
            <RouteCard spot={s} />
          </li>
        ))}
      </ul>
    </section>
  );
}
