import { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  Check,
  CloudRain,
  Compass,
  Flame,
  Landmark,
  Map as MapIcon,
  Mountain,
  Plus,
  Route as RouteIcon,
  Search,
  Sparkles,
  Trees,
  Utensils,
  Waves,
  type LucideIcon,
} from "lucide-react";
import { AppShell } from "@/components/site/app-shell";
import { ExploreSpotCard } from "@/components/site/explore-spot-card";
import { ExploreTripPanel } from "@/components/site/explore-trip-panel";
import { Button } from "@/components/ui/button";
import { useLang, useT } from "@/hooks/use-lang";
import { getRoadTrail, type RoadTrail } from "@/lib/data/road-trails";
import { areasOf, filterSpots, useExploreSpots, type ExploreSpot } from "@/lib/explore-spots";
import { exploreTarget, INTERESTS, type InterestKey } from "@/lib/interests";
import { encodeStops } from "@/lib/live-navigation";
import { cn } from "@/lib/utils";

const TRAILS = ["arupadai-veedu", "pancha-bhoota"] as const;
type Category = (typeof TRAILS)[number] | InterestKey;

const ICONS: Record<Category, LucideIcon> = {
  "arupadai-veedu": Flame,
  "pancha-bhoota": Sparkles,
  temples: Landmark,
  heritage: Landmark,
  hills: Mountain,
  falls: CloudRain,
  beaches: Waves,
  nature: Trees,
  food: Utensils,
};

const PAGE = 18;
/** The map page and the free routing service both get slow with more. */
const MAX_TRIP = 12;

/** Old links used other names for the categories ("waterfall", "arupadai"). */
function readCategory(raw: unknown): Category | undefined {
  const target = exploreTarget(String(raw ?? ""));
  if (target.to !== "/places") return target.to.replace("/trails/", "") as Category;
  return (
    TRAILS.find((slug) => slug === raw) ??
    ("interest" in target.search ? target.search.interest : undefined)
  );
}

export const Route = createFileRoute("/explore/")({
  validateSearch: (search: Record<string, unknown>): { category?: Category; trip?: string } => {
    const category = readCategory(search["category"]);
    const trip = String(search["trip"] ?? "")
      .split(",")
      .filter((s) => /^[\w()-]+$/.test(s))
      .slice(0, MAX_TRIP)
      .join(",");
    return { ...(category && { category }), ...(trip && { trip }) };
  },
  loader: async () => {
    const [{ getRoadTrail }, { loadTrailStops }] = await Promise.all([
      import("@/lib/data/road-trails"),
      import("@/lib/trail-stops"),
    ]);
    return {
      trails: await Promise.all(
        TRAILS.map(async (slug) => {
          const stops = await loadTrailStops(getRoadTrail(slug) as RoadTrail);
          return stops.map((s): ExploreSpot => ({
            slug: s.slug,
            name: s.name,
            nameTa: s.nameTa,
            text: s.tagline ?? "",
            image: s.image,
            latitude: s.latitude,
            longitude: s.longitude,
            area: s.district,
            state: s.state,
            category: "temple",
          }));
        }),
      ),
    };
  },
  staleTime: 10 * 60_000,
  head: () => {
    const title = "Map Explorer: Tamil Nadu places by theme — ExploreTN";
    const description =
      "Pick a theme, add places to your trip and see the road between them: temples, waterfalls, hills, beaches, forests and markets.";
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
      ],
    };
  },
  component: MapExplorerPage,
});

function MapExplorerPage() {
  const t = useT();
  const { lang } = useLang();
  const { trails } = Route.useLoaderData();
  const { category = "arupadai-veedu", trip = "" } = Route.useSearch();
  const navigate = Route.useNavigate();
  const { spots, isError, refetch } = useExploreSpots();
  const [text, setText] = useState("");
  const [area, setArea] = useState("");
  const [shown, setShown] = useState(PAGE);

  const trailIndex = TRAILS.findIndex((slug) => slug === category);
  const trail = trailIndex >= 0 ? getRoadTrail(category) : undefined;
  const inCategory = useMemo(
    () =>
      trailIndex >= 0 ? trails[trailIndex] : spots && filterSpots(spots, { interest: category }),
    [trailIndex, trails, spots, category],
  );
  const matching = inCategory && filterSpots(inCategory, { text, area });

  const stops = useMemo(
    () =>
      trip.split(",").flatMap((slug) => {
        const s = [...trails.flat(), ...(spots ?? [])].find((x) => x.slug === slug);
        return s ? [s] : [];
      }),
    [trip, trails, spots],
  );
  const setStops = (next: ExploreSpot[]) =>
    navigate({
      search: (old) => {
        const { trip: _, ...rest } = old;
        return next.length ? { ...rest, trip: next.map((s) => s.slug).join(",") } : rest;
      },
      replace: true,
      resetScroll: false,
    });

  const pick = (key: Category) => {
    setText("");
    setArea("");
    setShown(PAGE);
    navigate({ search: (old) => ({ ...old, category: key }), resetScroll: false });
  };

  const tiles: { key: Category; title: string; count: number | undefined }[] = [
    ...TRAILS.map((slug, i) => ({
      key: slug,
      title: t(slug === "arupadai-veedu" ? "Arupadai Veedu (six abodes)" : "Pancha Bhoota temples"),
      count: trails[i]?.length,
    })),
    ...INTERESTS.map((i) => ({
      key: i.key,
      title: i[lang],
      count: spots && filterSpots(spots, { interest: i.key }).length,
    })),
  ];
  const title = tiles.find((x) => x.key === category)!.title;

  return (
    <AppShell className="bg-slate-50">
      <header className="border-b border-sky-100 bg-white pb-8 pt-28">
        <div className="mx-auto flex max-w-[1720px] flex-wrap items-end justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div>
            <p className="inline-flex items-center gap-1.5 rounded-full border border-sky-200 bg-sky-50 px-3 py-1 text-xs font-bold text-sky-700">
              <Compass className="size-3.5" aria-hidden /> {t("Explore Tamil Nadu by theme")}
            </p>
            <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
              {t("Map Explorer")}
            </h1>
            <p className="mt-1 max-w-3xl text-base text-slate-600">
              {t("Pick a theme and add places to your trip. The map shows the road between them.")}
            </p>
          </div>
          <Link
            to="/map"
            className="inline-flex min-h-11 items-center gap-2 rounded-full bg-primary px-5 text-sm font-bold text-primary-foreground hover:bg-primary/90"
          >
            <RouteIcon className="size-4" aria-hidden /> {t("Plan route")}
          </Link>
        </div>
      </header>

      <div
        className={cn(
          "mx-auto grid max-w-[1720px] items-start gap-6 px-4 py-8 sm:px-6 lg:grid-cols-[17rem_minmax(0,1fr)] lg:px-8",
          stops.length > 0 && "xl:grid-cols-[17rem_minmax(0,1fr)_24rem]",
        )}
      >
        <nav
          aria-label={t("Themes")}
          className="min-w-0 rounded-3xl border border-sky-100 bg-white p-3 shadow-sm lg:sticky lg:top-24"
        >
          <ul className="flex gap-2 overflow-x-auto lg:flex-col lg:overflow-visible">
            {tiles.map(({ key, title: name, count }) => {
              const Icon = ICONS[key];
              const on = key === category;
              return (
                <li key={key} className="shrink-0">
                  <button
                    type="button"
                    aria-pressed={on}
                    onClick={() => pick(key)}
                    className={cn(
                      "flex min-h-12 w-full cursor-pointer items-center gap-3 rounded-2xl border p-2.5 text-left text-sm font-bold transition-colors",
                      on
                        ? "border-sky-300 bg-sky-50 text-sky-900"
                        : "border-slate-100 bg-slate-50/60 text-slate-800 hover:border-sky-200 hover:bg-sky-50/50",
                    )}
                  >
                    <span
                      className={cn(
                        "grid size-8 shrink-0 place-items-center rounded-full",
                        on ? "bg-sky-500 text-white" : "bg-slate-100 text-slate-600",
                      )}
                    >
                      <Icon className="size-4" aria-hidden />
                    </span>
                    <span className="flex-1">{name}</span>
                    {count !== undefined && (
                      <span className="rounded-full bg-sky-100 px-2 py-0.5 text-xs text-sky-800">
                        {count}
                      </span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>

        <section
          aria-labelledby="theme-title"
          className="min-w-0 space-y-5 rounded-3xl border border-sky-100 bg-white p-4 shadow-sm sm:p-6"
        >
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-100 pb-5">
            <div>
              <h2
                id="theme-title"
                className="font-display text-2xl font-extrabold tracking-tight text-slate-900"
              >
                {title}
              </h2>
              <p role="status" className="mt-1 text-sm text-slate-600">
                {matching ? t("{n} places", { n: matching.length }) : t("Loading places...")}
              </p>
            </div>
            <div className="flex w-full flex-wrap gap-3 sm:w-auto">
              <div className="relative flex-1 sm:w-56">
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
                  aria-label={t("Search in this theme")}
                  placeholder={t("Search in this theme")}
                  className="h-11 w-full rounded-full border border-slate-200 bg-slate-50 pl-10 pr-4 text-base text-slate-900 sm:text-sm"
                />
              </div>
              <select
                value={area}
                onChange={(e) => {
                  setArea(e.target.value);
                  setShown(PAGE);
                }}
                aria-label={t("District")}
                className="h-11 cursor-pointer rounded-full border border-slate-200 bg-slate-50 px-4 text-sm font-semibold text-slate-800"
              >
                <option value="">{t("All districts")}</option>
                {areasOf(inCategory ?? []).map((a) => (
                  <option key={a} value={a}>
                    {t(a)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {trail && matching && matching.length > 1 && (
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-amber-200 bg-amber-50 p-4">
              <p className="max-w-xl flex-1 basis-60 text-sm text-slate-700">
                {t(trail.description)}
              </p>
              <div className="flex flex-wrap gap-2">
                <Link
                  to="/map"
                  search={{
                    stops: encodeStops(
                      matching.map((s) => ({ name: s.name, lat: s.latitude, lng: s.longitude })),
                    ),
                  }}
                  className="inline-flex min-h-11 items-center gap-2 rounded-full bg-primary px-4 text-sm font-bold text-primary-foreground hover:bg-primary/90"
                >
                  <RouteIcon className="size-4" aria-hidden />
                  {t("Route through all {n} places", { n: matching.length })}
                </Link>
                <Link
                  to="/trails/$slug"
                  params={{ slug: trail.slug }}
                  className="inline-flex min-h-11 items-center gap-2 rounded-full bg-amber-500 px-4 text-sm font-bold text-slate-950 hover:bg-amber-400"
                >
                  <MapIcon className="size-4" aria-hidden /> {t("Open the trail map")}
                  <ArrowRight className="size-4" aria-hidden />
                </Link>
              </div>
            </div>
          )}

          {isError && !trail ? (
            <div role="alert" className="py-12 text-center text-slate-700">
              <p>{t("The places could not be loaded.")}</p>
              <Button variant="outline" className="mt-4 rounded-full" onClick={() => refetch()}>
                {t("Try again")}
              </Button>
            </div>
          ) : matching?.length === 0 ? (
            <p className="py-12 text-center text-slate-700">
              {t("No place matches. Try another word or district.")}
            </p>
          ) : (
            <ul
              className={cn(
                "grid gap-5 sm:grid-cols-2",
                stops.length > 0 ? "2xl:grid-cols-3" : "xl:grid-cols-3 2xl:grid-cols-4",
              )}
            >
              {matching?.slice(0, shown).map((s) => {
                const added = stops.some((x) => x.slug === s.slug);
                return (
                  <li key={s.slug}>
                    <ExploreSpotCard spot={s} active={added}>
                      <button
                        type="button"
                        aria-pressed={added}
                        aria-label={t("Add {name} to the map", { name: s.name })}
                        disabled={!added && stops.length >= MAX_TRIP}
                        onClick={() =>
                          setStops(added ? stops.filter((x) => x.slug !== s.slug) : [...stops, s])
                        }
                        className={cn(
                          "flex min-h-11 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-full border px-3 text-sm font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-50",
                          added
                            ? "border-sky-700 bg-sky-700 text-white"
                            : "border-sky-200 bg-sky-50 text-sky-800 hover:bg-sky-100",
                        )}
                      >
                        {added ? (
                          <Check className="size-4" aria-hidden />
                        ) : (
                          <Plus className="size-4" aria-hidden />
                        )}
                        {added ? t("Added") : t("Add to map")}
                      </button>
                      <Link
                        to="/place/$slug"
                        params={{ slug: s.slug }}
                        aria-label={t("View {name}", { name: s.name })}
                        className="inline-flex min-h-11 items-center rounded-full border border-slate-200 px-4 text-sm font-bold text-slate-700 hover:border-sky-300 hover:text-sky-700"
                      >
                        {t("Details")}
                      </Link>
                    </ExploreSpotCard>
                  </li>
                );
              })}
            </ul>
          )}
          {matching && matching.length > shown && (
            <div className="text-center">
              <Button
                variant="outline"
                className="min-h-11 rounded-full px-6"
                onClick={() => setShown(shown + PAGE)}
              >
                {t("Show more ({n} left)", { n: matching.length - shown })}
              </Button>
            </div>
          )}
        </section>

        {stops.length > 0 && (
          <aside
            id="your-trip"
            aria-label={t("Your trip")}
            className="min-w-0 scroll-mt-24 lg:col-start-2 xl:sticky xl:top-24 xl:col-start-3 xl:max-h-[calc(100dvh-7rem)] xl:overflow-y-auto"
          >
            <ExploreTripPanel stops={stops} onChange={setStops} />
          </aside>
        )}
      </div>

      {stops.length > 0 && (
        <a
          href="#your-trip"
          className="fixed bottom-24 right-4 z-40 inline-flex min-h-12 items-center gap-2 rounded-full bg-primary px-5 text-sm font-bold text-primary-foreground shadow-xl lg:bottom-6 xl:hidden"
        >
          <MapIcon className="size-4" aria-hidden /> {t("Your trip")} · {stops.length}
        </a>
      )}
    </AppShell>
  );
}
