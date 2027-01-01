import { getDistrictBySlug } from "@/lib/data/districts";
import { CardGridSkeleton } from "@/components/ui/loading-states";
import {
  Suspense,
  lazy,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type FormEvent,
  type ReactNode,
} from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Bookmark, BookmarkCheck, Check, LocateFixed, MapPin, Navigation, Plus, Search } from "lucide-react";
import { getSavedPlaces, toggleSavedPlace } from "@/lib/explorer-gamification";
import { toast } from "sonner";
import { StateTag } from "@/components/site/state-tag";
import { WorshipChips } from "@/components/site/worship-chips";
import { AppShell } from "@/components/site/app-shell";
import { PhotoNote } from "@/components/ui/photo-note";
import { SafeImage } from "@/components/ui/safe-image";
import { Button } from "@/components/ui/button";
import type { DistrictSpot } from "@/lib/data/districts";
import thanjavurImg from "@/assets/thanjavur-temple-gateway.jpg";
import {
  PLACE_GROUPS,
  byDistance,
  byQuality,
  groupByCategory,
  placesForDestination,
  type Centre,
} from "@/lib/destination-places";
import {
  findDestination,
  findExactDestination,
  titleCase,
  type Destination,
} from "@/lib/find-destination";
import { useLang, useT } from "@/hooks/use-lang";
import { INTERESTS, findInterest, type InterestKey } from "@/lib/interests";
import { placesCatalogue } from "@/lib/supabase-places-service";
import { findCategoryPage } from "@/lib/category-pages";
import { fillClass, nearbyFill } from "@/lib/row-fill";
import { foldName } from "@/lib/tn-places";
import { WORSHIP, findWorship, type WorshipKey } from "@/lib/worship";
import { matchTown, withPages, type SpotWithPage } from "@/lib/town-places";
import {
  addStopToTrip,
  clearActiveTrip,
  createNewTrip,
  getActiveTrip,
  removeStopFromTrip,
} from "@/lib/trip-store";
import {
  DEFAULT_USER_LOCATION,
  detectBrowserGPSLocation,
  getStoredUserLocation,
  getUserHomeLocation,
} from "@/lib/user-location-manager";

// Its data (guides, district boundaries) is large, and only a page about one town needs it.
const TownOverview = lazy(() =>
  import("@/components/site/town-overview").then((m) => ({ default: m.TownOverview })),
);

export const Route = createFileRoute("/places")({
  validateSearch: (
    search: Record<string, unknown>,
  ): { q?: string; interest?: InterestKey; worship?: WorshipKey | undefined } => {
    const q = String(search["q"] ?? "")
      .trim()
      .slice(0, 80);
    const interest = findInterest(String(search["interest"] ?? ""))?.key;
    const worship =
      interest === "temples" ? findWorship(String(search["worship"] ?? ""))?.key : undefined;
    return { ...(q && { q }), ...(interest && { interest }), ...(worship && { worship }) };
  },
  head: ({ match }) => {
    const q = match.search.q;
    const interest = findInterest(match.search.interest);
    const title = q
      ? `Places to visit in ${titleCase(q)} — ExploreTN`
      : interest
        ? `${interest.en} in and around Tamil Nadu — ExploreTN`
        : "Explore places by destination — ExploreTN";
    const description = q
      ? `Waterfalls, viewpoints, lakes and more around ${titleCase(q)}, grouped by category.`
      : "Type a destination and see its waterfalls, viewpoints, lakes, temples and more, grouped by category.";
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
      ],
    };
  },
  component: PlacesPage,
});

// Wikimedia Commons photos the site already uses for these places (see the place data files).
const commons = (path: string, width = 1280) =>
  // Commons only serves standard widths (960, 1280...).
  `https://upload.wikimedia.org/wikipedia/commons/thumb/${path}/${width}px-${path.split("/").pop()}`;

const HERO_SLIDES = [
  { src: thanjavurImg, caption: "Brihadeeswarar Temple, Thanjavur" },
  {
    src: commons("d/da/Boating_in_Kodaikanal_Lake_with_Mist.jpg"),
    caption: "Kodaikanal Lake in the morning mist",
  },
  {
    src: commons("2/2a/Mist_Mountains_Courtallam_TN_Jan22_R16_05490.jpg"),
    caption: "Western Ghats above Courtallam",
  },
  {
    src: commons("5/5b/Vivekananda_Rock_Memorial%2C_Kanyakumari.jpg"),
    caption: "Vivekananda Rock, Kanyakumari",
  },
];

const DESTINATIONS = [
  {
    name: "Ooty",
    tagline: "Lakes, tea and the toy train",
    image: commons("c/c8/Ooty_Lake_in_Tamil_Nadu_04.jpg", 960),
  },
  {
    name: "Kodaikanal",
    tagline: "Misty lake and pine forests",
    image: commons("d/da/Boating_in_Kodaikanal_Lake_with_Mist.jpg", 960),
  },
  {
    name: "Madurai",
    tagline: "The temple city",
    image: commons(
      "e/e9/An_aerial_view_of_Madurai_city_from_atop_of_Meenakshi_Amman_temple.jpg",
      960,
    ),
  },
  {
    name: "Kanyakumari",
    tagline: "Where three seas meet",
    image: commons("5/5b/Vivekananda_Rock_Memorial%2C_Kanyakumari.jpg", 960),
  },
  {
    name: "Mahabalipuram",
    tagline: "Shore temples and rock art",
    image: commons("7/74/Shore_Temple_-Mamallapuram_-Tamil_Nadu_-N-TN-C55.jpg", 960),
  },
  {
    name: "Valparai",
    tagline: "Hairpin bends and tea",
    image: commons("1/12/Tea_Estates_in_Valparai.jpg", 960),
  },
  {
    name: "Yercaud",
    tagline: "The jewel of the Shevaroys",
    image: commons("0/0e/Yercaud_lake.jpg", 960),
  },
  {
    name: "Thanjavur",
    tagline: "Big Temple and Thanjavur paintings",
    image: getDistrictBySlug("thanjavur")?.heroImage,
  },
  {
    name: "Rameswaram",
    tagline: "Island town by the Pamban Bridge",
    image: getDistrictBySlug("ramanathapuram")?.heroImage,
  },
  {
    name: "Chennai",
    tagline: "The capital, on the Bay of Bengal",
    image: getDistrictBySlug("chennai")?.heroImage,
  },
  {
    name: "Tiruvannamalai",
    tagline: "Arunachaleswarar Temple",
    image: getDistrictBySlug("tiruvannamalai")?.heroImage,
  },
  {
    name: "Kanchipuram",
    tagline: "Silk saris and old temples",
    image: getDistrictBySlug("kancheepuram")?.heroImage,
  },
  {
    name: "Chidambaram",
    tagline: "Nataraja Temple",
    image: getDistrictBySlug("cuddalore")?.heroImage,
  },
  {
    name: "Courtallam",
    tagline: "Waterfalls of the south",
    image: getDistrictBySlug("tenkasi")?.heroImage,
  },
  {
    name: "Hogenakkal",
    tagline: "Falls on the Kaveri",
    image: getDistrictBySlug("dharmapuri")?.heroImage,
  },
  {
    name: "Velankanni",
    tagline: "Basilica by the sea",
    image: getDistrictBySlug("nagapattinam")?.heroImage,
  },
  {
    name: "Karaikudi",
    tagline: "Chettinad houses",
    image: getDistrictBySlug("sivaganga")?.heroImage,
  },
  {
    name: "Yelagiri",
    tagline: "A quiet hill station",
    image: getDistrictBySlug("tirupathur")?.heroImage,
  },
  {
    name: "Vellore",
    tagline: "A 16th century fort",
    image: getDistrictBySlug("vellore")?.heroImage,
  },
  { name: "Gingee", tagline: "Hill forts", image: getDistrictBySlug("viluppuram")?.heroImage },
  {
    name: "Tirunelveli",
    tagline: "Nellaiappar Temple",
    image: getDistrictBySlug("tirunelveli")?.heroImage,
  },
  {
    name: "Thoothukudi",
    tagline: "Our Lady of Snows Basilica",
    image: getDistrictBySlug("thoothukudi")?.heroImage,
  },
  {
    name: "Srivilliputhur",
    tagline: "Andal Temple",
    image: getDistrictBySlug("virudhunagar")?.heroImage,
  },
  {
    name: "Mayiladuthurai",
    tagline: "Mayuranathaswami Temple",
    image: getDistrictBySlug("mayiladuthurai")?.heroImage,
  },
];

const PAGE_SIZE = 12;

/** Cards in a swipe row on a phone; the rest of the topic opens with "See all". */
const ROW_LIMIT = 10;

const PHONE = "(max-width: 639px)";

/** Below Tailwind's `sm`, where topics become swipe rows. */
function useIsPhone() {
  return useSyncExternalStore(
    (changed) => {
      const query = window.matchMedia(PHONE);
      query.addEventListener("change", changed);
      return () => query.removeEventListener("change", changed);
    },
    () => window.matchMedia(PHONE).matches,
    () => false,
  );
}

const GROUP_LABEL = new Map(PLACE_GROUPS);

function PlacesPage() {
  const t = useT();
  const { lang } = useLang();
  const { q, interest: interestKey, worship } = Route.useSearch();
  const interest = findInterest(interestKey);
  const navigate = Route.useNavigate();
  const [text, setText] = useState(q ?? "");
  useEffect(() => setText(q ?? ""), [q]);

  const catalogue = useQuery(placesCatalogue);

  const spots = useMemo(() => catalogue.data && withPages(catalogue.data), [catalogue.data]);

  const exact = useMemo(() => (q ? findExactDestination(q) : null), [q]);
  const match = useQuery({
    queryKey: ["town", q?.toLowerCase()],
    queryFn: () => matchTown(q!),
    enabled: !!q && !exact,
    staleTime: Infinity,
  });
  const destination = useMemo((): Destination | null => {
    if (!q) return null;
    if (exact) return exact;
    // A place's own full name wins over typos and short names of towns.
    const place = spots?.find((s) => foldName(s.name) === foldName(q) && s.latitude);
    return place
      ? { name: place.name, centre: { lat: place.latitude, lng: place.longitude } }
      : (match.data?.town ?? { name: titleCase(q), centre: null });
  }, [q, exact, spots, match.data]);
  const groups = useMemo(
    () =>
      q && destination && spots
        ? groupByCategory(
            placesForDestination(spots, [q, destination.name], destination.centre),
          ).filter(
            (g) =>
              (!interest || (interest.cats as readonly string[]).includes(g.key)) &&
              (!worship || g.key === findWorship(worship)!.kind),
          )
        : [],
    [q, destination, spots, interest, worship],
  );
  const total = groups.reduce((n, g) => n + g.places.length, 0);

  const pickWorship = (key?: WorshipKey) =>
    navigate({
      search: (s) => ({ ...s, worship: key }),
      resetScroll: false,
    });
  const go = (place: string) => {
    navigate({ search: place.trim() ? { q: place.trim() } : {} });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const onSearch = (e: FormEvent) => {
    e.preventDefault();
    go(text);
  };

  // "Kanyakumari" is found as its district, "Kanniyakumari".
  const featured = destination
    ? DESTINATIONS.find((d) =>
        [destination.name, q].some((n) => n?.toLowerCase() === d.name.toLowerCase()),
      )
    : undefined;

  return (
    <AppShell>
      <Hero
        key={featured?.name ?? "all"}
        compact={!!destination || !!interest}
        image={featured?.image}
        eyebrow={destination ? t("Explore") : t("Explore Tamil Nadu")}
        title={
          destination
            ? interest
              ? t("{interest} around {town}", { interest: interest[lang], town: destination.name })
              : t("Explore {town}", { town: destination.name })
            : interest
              ? t("{interest} in and around Tamil Nadu", { interest: interest[lang] })
              : t("Where do you want to go?")
        }
        description={
          destination
            ? catalogue.data && !match.isLoading
              ? total
                ? t("{n} places, grouped by what you would like to see.", { n: total })
                : t("We have no places listed for {town} yet.", { town: destination.name })
              : t("Finding places...")
            : interest
              ? t("Type a town to see what is around it.")
              : t("Type a town, or pick one below, to see the places around it.")
        }
      >
        <form
          onSubmit={onSearch}
          role="search"
          className="flex gap-2 rounded-full bg-white/95 p-1.5 shadow-2xl shadow-black/30 ring-1 ring-white/60 backdrop-blur"
        >
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-slate-400"
              aria-hidden
            />
            <input
              type="search"
              value={text}
              onChange={(e) => setText(e.target.value)}
              maxLength={80}
              aria-label={t("Destination")}
              placeholder={t("Try Ooty, Madurai, Yercaud...")}
              className="h-12 w-full rounded-full bg-transparent pl-12 pr-3 text-body text-slate-900 outline-none placeholder:text-slate-400 focus-visible:ring-2 focus-visible:ring-sky-500"
            />
          </div>
          <Button
            type="submit"
            className="h-12 rounded-full bg-primary px-5 text-button font-bold text-primary-foreground hover:bg-primary/90 sm:px-7"
          >
            <span className="hidden sm:inline">{t("Explore")}</span>
            <span className="sr-only sm:hidden">{t("Explore")}</span>
            <ArrowRight className="size-4" aria-hidden />
          </Button>
        </form>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="text-caption font-semibold text-white/80">{t("Popular:")}</span>
          {DESTINATIONS.slice(0, 6).map((d) => (
            <button
              key={d.name}
              type="button"
              onClick={() => go(d.name)}
              className="rounded-full border border-white/40 bg-white/15 px-3 py-1 text-sm font-semibold text-white backdrop-blur-sm transition hover:bg-white hover:text-slate-900"
            >
              {t(d.name)}
            </button>
          ))}
        </div>
      </Hero>

      <div className="mx-auto max-w-7xl px-4 pb-20 sm:px-8">
        {catalogue.isPending || match.isLoading ? (
          <CardGridSkeleton label={t("Loading places...")} />
        ) : catalogue.isError ? (
          <div role="alert" className="py-16 text-center text-slate-600">
            <p>{t("The places could not be loaded.")}</p>
            <Button
              variant="outline"
              className="mt-4 rounded-full"
              onClick={() => catalogue.refetch()}
            >
              {t("Try again")}
            </Button>
          </div>
        ) : !destination ? (
          <>
            {interestKey === "temples" && (
              <Link
                to="/trails"
                className="mt-8 inline-flex min-h-11 items-center font-semibold text-sky-700 hover:underline"
              >
                {t("Temple trails: Navagraha, Arupadai Veedu, Pancha Bhoota")}
              </Link>
            )}
            {!interest && <Destinations onPick={go} />}
            <NearbySuggestions
              spots={spots!}
              mood={interestKey}
              onMood={(key, kind) =>
                navigate({
                  search: key ? { interest: key, ...(kind && { worship: kind }) } : {},
                  resetScroll: false,
                })
              }
              worship={worship}
              onWorship={pickWorship}
            />
          </>
        ) : (
          <>
            <h2 role="status" className="sr-only">
              {t("Places in {town}", { town: destination.name })}
            </h2>
            {interest && (
              <Link
                to="/places"
                search={q ? { q } : {}}
                className="mt-8 inline-flex min-h-11 items-center font-semibold text-sky-700 hover:underline"
              >
                {t("Show all kinds of places around {town}", { town: destination.name })}
              </Link>
            )}
            {interestKey === "temples" && (
              <WorshipChips value={worship} onChange={pickWorship} className="mt-4" />
            )}
            {destination.centre && !interest && (
              <Suspense
                fallback={
                  <div className="min-h-[60vh]">
                    <CardGridSkeleton label={t("Loading...")} count={3} />
                  </div>
                }
              >
                <TownOverview
                  key={destination.name}
                  name={featured?.name ?? destination.name}
                  typed={q ?? destination.name}
                  centre={destination.centre}
                  spots={spots!}
                />
              </Suspense>
            )}
            {groups.length > 1 && (
              <nav
                aria-label={t("Categories")}
                className="-mx-4 mt-8 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0"
              >
                {groups.map((g) => (
                  <a
                    key={g.key}
                    href={`#${g.key}`}
                    className="shrink-0 rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-sky-300 hover:bg-sky-50 hover:text-sky-800"
                  >
                    {t(g.label)} <span className="text-slate-500">{g.places.length}</span>
                  </a>
                ))}
              </nav>
            )}
            {groups.map((g) => (
              <TownTopic
                key={`${destination.name}-${g.key}`}
                group={g}
                asRow={groups.length > 1}
                spots={spots!}
                destination={destination}
              />
            ))}

            {!total && destination.centre && (
              <section className="pt-10">
                <h3 className="font-display text-h2 font-bold text-slate-900">
                  {t("Nearest places we have")}
                </h3>
                <PlaceGrid
                  places={byDistance(spots!, destination.centre).slice(0, 6)}
                  headingLevel="h4"
                  from={destination.name}
                  to={{ name: destination.name, centre: destination.centre }}
                />
              </section>
            )}

            {!total && <Destinations onPick={go} title={t("Or try one of these")} />}
          </>
        )}
      </div>
      <PlanBar />
    </AppShell>
  );
}

/** Full-bleed photo header; without a fixed image it slowly cycles through HERO_SLIDES. */
function Hero({
  compact,
  image,
  caption,
  eyebrow,
  title,
  description,
  children,
}: {
  compact: boolean;
  image?: string | undefined;
  caption?: string | undefined;
  eyebrow: string;
  title: string;
  description: string;
  children: ReactNode;
}) {
  const t = useT();
  const [firstFailed, setFirstFailed] = useState(false);
  const all =
    image && !firstFailed
      ? [{ src: image, caption: caption ?? "" }]
      : image
        ? [HERO_SLIDES[0]!]
        : HERO_SLIDES;
  // Only rotate to a photo once it has loaded, so a slow or blocked one never leaves a blank hero.
  const [ready, setReady] = useState<string[]>([]);
  const slides = all.filter((s, i) => i === 0 || ready.includes(s.src));
  const [index, setIndex] = useState(0);
  useEffect(() => {
    if (slides.length < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = window.setInterval(() => setIndex((i) => i + 1), 6500);
    return () => window.clearInterval(t);
  }, [slides.length]);
  const active = slides[index % Math.max(1, slides.length)];

  return (
    <div className="mx-auto max-w-7xl px-4 pt-24 sm:px-8 sm:pt-28">
      <header
        className={`relative isolate flex overflow-hidden rounded-[2rem] bg-slate-900 shadow-2xl shadow-slate-900/20 ${
          compact ? "min-h-[400px] sm:min-h-[440px]" : "min-h-[560px] sm:min-h-[min(78vh,680px)]"
        }`}
      >
        {all.map((s, i) => (
          <img
            key={s.src}
            src={s.src}
            alt=""
            aria-hidden
            onLoad={() => setReady((r) => (r.includes(s.src) ? r : [...r, s.src]))}
            onError={() => i === 0 && image && setFirstFailed(true)}
            fetchPriority={i === 0 ? "high" : "low"}
            style={{ transition: "opacity 1.2s ease, transform 8s ease-out" }}
            className={`absolute inset-0 -z-10 size-full object-cover motion-reduce:!transition-none ${
              s === active ? "scale-105 opacity-100" : "scale-100 opacity-0"
            }`}
          />
        ))}
        <div
          aria-hidden
          className="absolute inset-0 -z-10 bg-gradient-to-t from-slate-950/90 via-slate-950/35 to-slate-950/10"
        />
        <div
          aria-hidden
          className="absolute inset-0 -z-10 bg-gradient-to-r from-slate-950/60 via-transparent to-transparent"
        />
        <div className="flex w-full flex-col justify-end px-5 pb-10 pt-16 sm:px-12 sm:pb-14">
          <p className="text-caption font-bold uppercase tracking-[0.25em] text-amber-300">
            {eyebrow}
          </p>
          <h1 className="mt-3 max-w-3xl font-display text-h1 font-extrabold tracking-tight text-white">
            {title}
          </h1>
          <p className="mt-4 max-w-2xl text-body text-white/85 sm:text-lg">{description}</p>
          <div className="mt-8 max-w-3xl">{children}</div>
        </div>
        {active?.caption && (
          <Link
            to="/legal/photo-credits"
            className="absolute bottom-4 right-6 hidden items-center gap-1 text-caption text-white/85 hover:underline lg:flex"
          >
            <MapPin className="size-3.5" aria-hidden /> {t(active.caption)} · {t("Photo credits")}
          </Link>
        )}
        {slides.length > 1 && (
          <div className="absolute right-6 top-6 hidden gap-1.5 sm:flex" aria-hidden>
            {slides.map((s) => (
              <span
                key={s.src}
                className={`h-1.5 rounded-full bg-white transition-all duration-500 ${
                  s === active ? "w-6 opacity-100" : "w-1.5 opacity-50"
                }`}
              />
            ))}
          </div>
        )}
      </header>
    </div>
  );
}

function Destinations({
  onPick,
  title = "Popular destinations",
}: {
  onPick: (name: string) => void;
  title?: string;
}) {
  const t = useT();
  return (
    <section aria-labelledby="destinations-title" className="pt-14">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h2 id="destinations-title" className="font-display text-h2 font-bold text-slate-900">
            {t(title)}
          </h2>
          <p className="mt-1 text-body text-slate-600">
            {t("Tap a town to see the places around it.")}
          </p>
        </div>
      </div>
      <ul className="-mx-4 mt-6 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-4 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 lg:grid-cols-4">
        {DESTINATIONS.map((d) => (
          <li key={d.name} className="w-[70%] shrink-0 snap-start sm:w-auto">
            <button
              type="button"
              onClick={() => onPick(d.name)}
              className="group relative block aspect-[3/4] w-full overflow-hidden card-depth rounded-3xl bg-slate-200 text-left outline-none ring-sky-500 focus-visible:ring-4 sm:aspect-[4/5]"
            >
              <SafeImage
                src={d.image}
                alt=""
                category="hills"
                loading="lazy"
                className="absolute inset-0 size-full object-cover transition duration-700 group-hover:scale-110"
              />
              <span
                aria-hidden
                className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/10 to-transparent"
              />
              <span className="absolute inset-x-0 bottom-0 p-5">
                <span className="block font-display text-h3 font-bold text-white">{t(d.name)}</span>
                <span className="mt-1 block text-sm text-white/80">{t(d.tagline)}</span>
                <span className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-amber-300 opacity-0 transition group-hover:opacity-100 group-focus-visible:opacity-100">
                  {t("Explore")} <ArrowRight className="size-4" aria-hidden />
                </span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** One real Tamil Nadu photo per mood tile. Credits are in photo-credits-dec23.ts. */
const MOOD_PHOTOS: Record<InterestKey, string> = {
  temples: commons(
    "a/a0/Darasuram%2C_Airavatesvara_Temple%2C_Mandapa_at_night_4%2C_India.jpg",
    500,
  ),
  heritage: commons("5/54/Thirumayam_Fort_in_Pudukkottai_District%2C_Tamil_Nadu%2C_India.jpg", 500),
  hills: commons("3/35/Pic_from_Lamb%27s_Rock.jpg", 500),
  falls:
    "https://upload.wikimedia.org/wikipedia/commons/thumb/5/55/Thirparappufalls.JPG/500px-Thirparappufalls.JPG",
  beaches: commons("2/24/Silver_Beach_New.jpg", 500),
  nature: commons("7/76/Elephant_Female_and_Calf_Mudumalai_Mar21_DSC01384.jpg", 500),
  food: commons("5/5f/Meal_BananaLeaf.JPG", 500),
};

/** One swipe row each on a phone: every interest, with worship split into temples, churches and mosques. */
interface Topic {
  key: string;
  en: string;
  ta: string;
  cats: readonly string[];
  interest: InterestKey;
  worship?: WorshipKey;
}
const TOPICS = INTERESTS.flatMap<Topic>((i) =>
  i.key === "temples"
    ? WORSHIP.map(({ key, kind, en, ta }) => ({
        key,
        en,
        ta,
        cats: [kind],
        interest: i.key,
        worship: key,
      }))
    : [{ ...i, interest: i.key }],
);

const nearbyTopics = (places: (SpotWithPage & { distanceKm: number })[]) =>
  TOPICS.map((topic) => ({
    ...topic,
    places: places.filter((p) => topic.cats.includes(p.dbCategory ?? "")).slice(0, ROW_LIMIT),
  })).filter((topic) => topic.places.length);

/** Suggestions near the saved GPS location, else the home town from settings, else Chennai. */
function NearbySuggestions({
  spots,
  mood,
  onMood,
  worship,
  onWorship,
}: {
  spots: SpotWithPage[];
  mood?: InterestKey | undefined;
  onMood: (key?: InterestKey, worship?: WorshipKey) => void;
  worship?: WorshipKey | undefined;
  onWorship: (key?: WorshipKey) => void;
}) {
  const t = useT();
  const { lang } = useLang();
  const [near, setNear] = useState<{ name: string; centre: Centre }>({
    name: "Chennai",
    centre: DEFAULT_USER_LOCATION.coords!,
  });
  const [locating, setLocating] = useState(false);
  const [shown, setShown] = useState(PAGE_SIZE);
  useEffect(() => setShown(PAGE_SIZE), [mood, worship]);

  useEffect(() => {
    const stored = getStoredUserLocation();
    const home = getUserHomeLocation();
    if (stored.coords && stored.city !== DEFAULT_USER_LOCATION.city) {
      setNear({ name: "you", centre: stored.coords });
    } else if (home.isConfigured) {
      const firstTownWord = (home.name.split(",")[0] ?? "").trim();
      const found = findDestination(firstTownWord);
      if (found.centre) setNear({ name: found.name, centre: found.centre });
    }
  }, []);

  const locate = async () => {
    setLocating(true);
    try {
      setNear({ name: "you", centre: (await detectBrowserGPSLocation()).coords });
    } catch {
      toast.error(t("Could not get your location. Allow location access and try again."));
    } finally {
      setLocating(false);
    }
  };

  const picked = findInterest(mood);
  const places = useMemo(
    () =>
      byQuality(
        picked
          ? spots.filter((s) => {
              const w = worship ? findWorship(worship)?.kind : undefined;
              return w ? s.dbCategory === w : (picked.cats as readonly string[]).includes(s.dbCategory ?? "");
            })
          : spots,
        near.centre,
      ),
    [spots, picked, worship, near.centre],
  );

  const isPhone = useIsPhone();
  const topics = useMemo(
    () => (isPhone && !picked ? nearbyTopics(places) : []),
    [isPhone, picked, places],
  );

  const pickMood = (key: InterestKey, kind?: WorshipKey) => {
    onMood(mood === key ? undefined : key, kind);
    document.getElementById("suggestions")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const moods = (
    <section aria-labelledby="moods-title" className="pt-14">
      <h2 id="moods-title" className="font-display text-h2 font-bold text-slate-900">
        {t("What are you in the mood for?")}
      </h2>
      <ul className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
        {INTERESTS.map((m) => (
          <li key={m.key}>
            <button
              type="button"
              onClick={() => pickMood(m.key)}
              aria-pressed={mood === m.key}
              className={`group relative block aspect-[4/3] w-full overflow-hidden rounded-2xl text-left shadow-sm outline-none ring-offset-2 transition hover:shadow-lg focus-visible:ring-4 focus-visible:ring-sky-500 lg:aspect-square ${
                mood === m.key ? "ring-4 ring-sky-500" : ""
              }`}
            >
              <SafeImage
                src={MOOD_PHOTOS[m.key]}
                category={m.cats[0]}
                width={500}
                height={375}
                className="absolute inset-0 size-full object-cover transition duration-500 motion-safe:group-hover:scale-105"
              />
              <span
                className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/30 to-transparent"
                aria-hidden
              />
              <span className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-2 p-3">
                <span className="text-base font-bold text-white">{m[lang]}</span>
                {mood === m.key && (
                  <Check
                    className="size-5 rounded-full bg-primary p-0.5 text-primary-foreground"
                    aria-hidden
                  />
                )}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
  const list = (
    <section id="suggestions" className="scroll-mt-28 pt-14" aria-labelledby="suggestions-title">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="suggestions-title" className="font-display text-h2 font-bold text-slate-900">
            {picked
              ? t("{interest} near {town}", { interest: picked[lang], town: t(near.name) })
              : t("Close to {town}", { town: t(near.name) })}
          </h2>
          <p className="mt-1 text-body text-slate-500">
            {picked ? (
              <>
                <button
                  type="button"
                  onClick={() => onMood(undefined)}
                  className="font-semibold text-sky-700 hover:underline"
                >
                  {t("Show all kinds of places")}
                </button>
                <Link
                  to="/category/$slug"
                  params={{ slug: findCategoryPage(picked.key)?.slug ?? "worship" }}
                  className="ml-5 font-semibold text-sky-700 hover:underline"
                >
                  {t("See them by region")}
                </Link>
              </>
            ) : (
              t(
                "Nearby places first. Those with a photo and a full description come before the rest.",
              )
            )}
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          onClick={locate}
          disabled={locating}
          className="rounded-full"
        >
          <LocateFixed className="size-4" aria-hidden />{" "}
          {locating ? t("Finding you...") : t("Use my location")}
        </Button>
      </div>
      {mood === "temples" && <WorshipChips value={worship} onChange={onWorship} className="mt-5" />}
      {topics.length ? (
        topics.map((g) => {
          const label = g[lang];
          return (
            <section key={g.key} aria-labelledby={`near-${g.key}`} className="pt-8">
              <TopicHeading
                id={`near-${g.key}`}
                label={label}
                action={{
                  text: t("See all"),
                  name: t("See all: {topic}", { topic: label }),
                  onClick: () => pickMood(g.interest, g.worship),
                }}
              />
              <PlaceGrid
                places={g.places}
                headingLevel="h4"
                row
                from={near.name}
                to={near.name === "you" ? undefined : near}
              />
            </section>
          );
        })
      ) : places.length ? (
        <>
          <PlaceGrid
            places={places.slice(0, shown)}
            from={near.name}
            to={near.name === "you" ? undefined : near}
          />
          {places.length > shown && (
            <div className="mt-8 text-center">
              <Button
                type="button"
                variant="outline"
                onClick={() => setShown((n) => n + PAGE_SIZE)}
                className="h-11 rounded-full px-6 font-semibold"
              >
                {t("Show more places")}
              </Button>
            </div>
          )}
        </>
      ) : (
        <p className="py-12 text-center text-slate-500">{t("No places of this kind yet.")}</p>
      )}
    </section>
  );

  // Someone who came for an interest sees its places first.
  return picked ? (
    <>
      {list}
      {moods}
    </>
  ) : (
    <>
      {moods}
      {list}
    </>
  );
}

/** Topic heading with, on phones, a button that opens the whole topic. */
function TopicHeading({
  id,
  label,
  action,
}: {
  id: string;
  label: string;
  action?: { text: string; name: string; expanded?: boolean; onClick: () => void } | undefined;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <h3 id={id} className="font-display text-h2 font-bold text-slate-900">
        {label}
      </h3>
      {action && (
        <button
          type="button"
          onClick={action.onClick}
          aria-label={action.name}
          aria-expanded={action.expanded}
          className="min-h-11 shrink-0 rounded-full px-2 text-sm font-semibold text-sky-700 hover:underline focus-visible:outline-2 focus-visible:outline-sky-700 sm:hidden"
        >
          {action.text}
        </button>
      )}
    </div>
  );
}

/** One kind of place around a town: a swipe row on phones, a grid on wider screens. */
function TownTopic({
  group,
  asRow,
  spots,
  destination,
}: {
  group: { key: string; label: string; places: (SpotWithPage & { distanceKm: number })[] };
  asRow: boolean;
  spots: SpotWithPage[];
  destination: Destination;
}) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const { key, places } = group;
  const { name, centre } = destination;
  const label = t(group.label);
  return (
    <section id={key} aria-labelledby={`${key}-title`} className="scroll-mt-28 pt-10">
      <TopicHeading
        id={`${key}-title`}
        label={label}
        action={
          asRow && places.length > 1
            ? {
                text: open ? t("Show fewer") : t("See all {n}", { n: places.length }),
                name: open
                  ? t("Show fewer: {topic}", { topic: label })
                  : t("See all {n}: {topic}", { n: places.length, topic: label }),
                expanded: open,
                onClick: () => setOpen(!open),
              }
            : undefined
        }
      />
      <PlaceGrid
        places={places}
        headingLevel="h4"
        row={asRow && !open}
        fill={byDistance(
          nearbyFill(
            places,
            spots,
            (p) => p.pageSlug,
            (p) => p.dbCategory ?? "other",
          ),
          centre ?? { lat: places[0]!.latitude, lng: places[0]!.longitude },
        )}
        from={centre ? name : undefined}
        to={centre ? { name, centre } : undefined}
      />
    </section>
  );
}

/** The trip plan kept in this browser; the trip planner page opens the same one. */
function usePlan() {
  const [plan, setPlan] = useState<ReturnType<typeof getActiveTrip>>(null);
  useEffect(() => {
    const read = () => setPlan(getActiveTrip());
    read();
    window.addEventListener("etn_trip_updated", read);
    window.addEventListener("storage", read);
    return () => {
      window.removeEventListener("etn_trip_updated", read);
      window.removeEventListener("storage", read);
    };
  }, []);
  return plan;
}

const stopId = (p: DistrictSpot) => `${p.district}-${p.id}`;

/** Adds the place, starting a plan from the home town (when set) to `to` if there is none yet. */
function addToPlan(p: DistrictSpot, to?: { name: string; centre: Centre }) {
  if (!getActiveTrip()) {
    const home = getUserHomeLocation();
    const firstTownWord = (home.name.split(",")[0] ?? "").trim();
    const origin = home.isConfigured ? findDestination(firstTownWord) : null;
    createNewTrip({
      originName: origin?.centre ? origin.name : "",
      originLat: origin?.centre?.lat ?? 0,
      originLng: origin?.centre?.lng ?? 0,
      destinationName: to?.name ?? "",
      destinationLat: to?.centre.lat ?? 0,
      destinationLng: to?.centre.lng ?? 0,
    });
  }
  addStopToTrip({
    id: stopId(p),
    name: p.name,
    latitude: p.latitude,
    longitude: p.longitude,
    ...(p.district ? { district: p.district } : {}),
    category: p.category,
    addedAt: new Date().toISOString(),
  });
  // Private browsing or full storage: the store swallows the write error.
  if (!getActiveTrip()?.stops.some((s) => s.id === stopId(p)))
    toast.error("Could not save your plan in this browser.");
}

function PlanBar() {
  const t = useT();
  const count = usePlan()?.stops.length ?? 0;
  return (
    <div
      role="status"
      className="pointer-events-none fixed inset-x-3 bottom-24 z-40 flex justify-center lg:bottom-6"
    >
      {count > 0 && (
        <div className="pointer-events-auto flex items-center gap-2 rounded-full border border-sky-100 bg-white py-2 pl-5 pr-2 shadow-xl">
          <span className="text-sm font-bold text-slate-900">
            {t("{n} places in your plan", { n: count })}
          </span>
          <Button
            type="button"
            variant="ghost"
            onClick={clearActiveTrip}
            className="rounded-full px-3 text-slate-600"
          >
            {t("Clear")}
          </Button>
          <Button
            asChild
            className="rounded-full bg-primary font-bold text-primary-foreground hover:bg-primary/90"
          >
            <Link to="/map" search={{ plan: true }}>
              {t("View plan")}
            </Link>
          </Button>
        </div>
      )}
    </div>
  );
}

function PlaceGrid({
  places,
  fill = [],
  from,
  to,
  headingLevel = "h3",
  row = false,
}: {
  places: (SpotWithPage & { distanceKm: number })[];
  /** Places further out that complete a short row on wide screens. */
  fill?: (SpotWithPage & { distanceKm: number })[] | undefined;
  from?: string | undefined;
  /** Destination for a plan started from this list. */
  to?: { name: string; centre: Centre } | undefined;
  headingLevel?: "h3" | "h4";
  /** On phones, one row to swipe with at most ROW_LIMIT cards. Wider screens keep the grid. */
  row?: boolean;
}) {
  const t = useT();
  const { lang } = useLang();
  const planned = new Set(usePlan()?.stops.map((s) => s.id));
  const [savedSlugs, setSavedSlugs] = useState<Set<string>>(() => new Set());
  useEffect(() => {
    const refresh = () =>
      setSavedSlugs(
        new Set(
          getSavedPlaces().map((p) => (p.slug || p.id).toLowerCase())
        )
      );
    refresh();
    window.addEventListener("etn-saved-places-updated", refresh);
    window.addEventListener("etn_auth_updated", refresh);
    return () => {
      window.removeEventListener("etn-saved-places-updated", refresh);
      window.removeEventListener("etn_auth_updated", refresh);
    };
  }, []);
  const CardHeading = headingLevel;
  return (
    <ul
      className={
        row
          ? "-mx-4 mt-4 flex snap-x scroll-px-4 gap-4 overflow-x-auto px-4 pb-4 sm:mx-0 sm:mt-6 sm:grid sm:grid-cols-2 sm:gap-6 sm:overflow-visible sm:p-0 lg:grid-cols-3"
          : "mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3"
      }
    >
      {[...places, ...fill].map((p, i) => {
        const extra = i >= places.length;
        const label = GROUP_LABEL.get(p.dbCategory ?? "") ?? p.categoryLabel;
        return (
          <li
            key={`${p.district}-${p.id}`}
            className={`group relative ${extra ? fillClass(i) : row && i >= ROW_LIMIT ? "hidden sm:flex" : "flex"} ${
              row ? (places.length > 1 ? "w-[82%] shrink-0 snap-start sm:w-auto" : "w-full sm:w-auto") : ""
            } flex-col overflow-hidden rounded-3xl border border-slate-200/70 bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-xl`}
          >
            <div
              className={`relative overflow-hidden bg-slate-100 ${row ? "aspect-[16/10] sm:aspect-[4/3]" : "aspect-[4/3]"}`}
            >
              <SafeImage
                src={p.image}
                alt=""
                category={p.dbCategory ?? p.category}
                loading="lazy"
                className="size-full object-cover transition duration-700 group-hover:scale-105"
              />
              <span
                aria-hidden
                className="absolute inset-0 bg-gradient-to-t from-slate-950/55 via-transparent to-transparent"
              />
              <PhotoNote image={p.image} className="bottom-auto right-3 top-12" />
              {label && label !== "More places" && (
                <span className="absolute left-3 top-3 rounded-full bg-white/90 px-3 py-1 text-xs font-bold text-slate-800 shadow-sm backdrop-blur">
                  {t(label)}
                </span>
              )}
              {extra && (
                <span className="absolute right-3 top-3 rounded-full bg-sky-800 px-3 py-1 text-xs font-bold text-white shadow-sm">
                  {t("Nearby")}
                </span>
              )}
              {from && (
                <span className="absolute bottom-3 left-3 flex items-center gap-1 rounded-full bg-slate-950/55 px-3 py-1 text-xs font-semibold text-white backdrop-blur">
                  <MapPin className="size-3.5" aria-hidden />
                  {t("{km} km from {town}", { km: Math.max(1, p.distanceKm), town: t(from) })}
                </span>
              )}
            </div>
            <div className="flex flex-1 flex-col p-5">
              <CardHeading className="font-display text-lg font-bold leading-snug text-slate-900">
                <Link
                  to="/place/$slug"
                  params={{ slug: p.pageSlug }}
                  // The link covers the whole card.
                  className="after:absolute after:inset-0 after:rounded-3xl hover:text-primary"
                >
                  {(lang === "ta" && p.nameTa) || t(p.name)}
                </Link>
              </CardHeading>
              <StateTag state={p.state} className="mt-2" />
              {p.description && (
                <p className="mt-2 line-clamp-2 text-sm text-slate-600">
                  {(lang === "ta" && p.descriptionTa) || t(p.description)}
                </p>
              )}
              <div className="relative z-10 mt-auto flex w-full items-center justify-between gap-2 pt-4">
                <a
                  href={`https://www.google.com/maps/dir/?api=1&destination=${
                    p.latitude && p.longitude
                      ? `${p.latitude},${p.longitude}`
                      : encodeURIComponent(`${p.name}, ${p.district}, Tamil Nadu`)
                  }`}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={t("Directions to {name} (opens Google Maps)", { name: p.name })}
                  className="flex size-9 shrink-0 items-center justify-center gap-1.5 rounded-full border border-slate-200 text-sm font-semibold text-slate-600 hover:text-sky-700 md:h-auto md:w-fit md:border-0"
                >
                  <Navigation className="size-4" aria-hidden />
                  <span className="hidden md:inline">{t("Directions")}</span>
                </a>
                <div className="flex items-center gap-2">
                  {(() => {
                    const isSaved = savedSlugs.has(p.pageSlug.toLowerCase());
                    return (
                      <button
                        type="button"
                        onClick={() => {
                          const nowSaved = toggleSavedPlace({
                            id: p.pageSlug,
                            slug: p.pageSlug,
                            name: p.name,
                            category: p.dbCategory ?? p.category,
                            district: p.district ?? "",
                            imageUrl: p.image,
                            savedAt: new Date().toISOString(),
                          });
                          toast.success(nowSaved ? t("Saved to your places") : t("Removed from saved places"));
                        }}
                        aria-pressed={isSaved}
                        aria-label={t(isSaved ? "Remove {name} from saved" : "Save {name}", { name: p.name })}
                        title={t(isSaved ? "Saved" : "Save")}
                        className={`grid size-9 place-items-center rounded-full border transition cursor-pointer ${
                          isSaved
                            ? "border-sky-300 bg-sky-50 text-sky-700"
                            : "border-slate-200 bg-white text-slate-500 hover:border-sky-300 hover:text-sky-700"
                        }`}
                      >
                        {isSaved ? <BookmarkCheck className="size-4" aria-hidden /> : <Bookmark className="size-4" aria-hidden />}
                      </button>
                    );
                  })()}
                  {planned.has(stopId(p)) ? (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => removeStopFromTrip(stopId(p))}
                      aria-label={t("Remove {name} from plan", { name: p.name })}
                      className="rounded-full border-sky-200 bg-sky-50 font-bold text-sky-800 hover:bg-sky-100"
                    >
                      <Check className="size-4" aria-hidden /> {t("In plan")}
                    </Button>
                  ) : (
                    <Button
                      type="button"
                      onClick={() => addToPlan(p, to)}
                      aria-label={t("Add {name} to plan", { name: p.name })}
                      className="rounded-full bg-primary font-bold text-primary-foreground hover:bg-primary/90"
                    >
                      <Plus className="size-4" aria-hidden /> {t("Add to plan")}
                    </Button>
                  )}
                </div>
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
