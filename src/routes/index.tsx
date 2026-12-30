import { lazy, Suspense, type FormEvent, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link, redirect, useNavigate } from "@tanstack/react-router";
import {
  ArrowRight,
  CloudRain,
  Compass,
  Landmark,
  Map as MapIcon,
  Mountain,
  Navigation,
  Search,
  Trees,
  Utensils,
  Waves,
} from "lucide-react";
import heroImg from "@/assets/thanjavur-temple-gateway.jpg";
import { AnimatedGroup } from "@/components/motion-primitives/animated-group";
import { AppShell } from "@/components/site/app-shell";
import { ExpandableTrailCard } from "@/components/site/expandable-interest-cards";
import { FaqSection } from "@/components/site/faq-section";
import { HeroParticles } from "@/components/site/hero-particles";
const HomeMap = lazy(() =>
  import("@/components/site/home-map").then((m) => ({ default: m.HomeMap })),
);
import { PeakTravelGuide } from "@/components/site/peak-travel-guide";
import {
  AttractionsYouCantMissSection,
  ThingsToDoSection,
} from "@/components/site/things-to-do-section";
import { SafeImage } from "@/components/ui/safe-image";
import { useLang, useT } from "@/hooks/use-lang";
import { DISTRICT_HQS } from "@/lib/data/district-hqs";
import { getRoadTrail, type RoadTrail } from "@/lib/data/road-trails";
import { encodeStops } from "@/lib/live-navigation";
import { findInterest, type InterestKey } from "@/lib/interests";
import { FAQS } from "@/lib/faqs";
import { ldJson } from "@/lib/structured-data";
import { useSiteCounts } from "@/lib/site-counts";
import { normalizeDistrictSlug, placesCatalogue } from "@/lib/supabase-places-service";

const TITLE = "Explore TN: Places to Visit in Tamil Nadu, Town by Town | ExploreTN";
const DESCRIPTION =
  "Type a town and see the areas worth visiting there: temples, waterfalls, hills and beaches across Tamil Nadu. Free to use, no packages, no booking charges.";

export const Route = createFileRoute("/")({
  validateSearch: (search: Record<string, unknown>): { town?: string } => {
    const town = String(search["town"] ?? "")
      .trim()
      .slice(0, 80);
    return town ? { town } : {};
  },
  // The town search used to live here: its links now open the same search on /places.
  beforeLoad: ({ search }) => {
    if (search.town) throw redirect({ to: "/places", search: { q: search.town }, statusCode: 301 });
  },
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:site_name", content: "ExploreTN" },
      { property: "og:type", content: "website" },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      ldJson({
        "@type": "FAQPage",
        mainEntity: FAQS.map((f) => ({
          "@type": "Question",
          name: f.question,
          acceptedAnswer: { "@type": "Answer", text: f.answer },
        })),
      }),
    ],
  }),
  component: Index,
});

const INTEREST_CARDS: {
  key: InterestKey;
  icon: typeof Landmark;
  look: string;
  iconLook: string;
}[] = [
  {
    key: "temples",
    icon: Landmark,
    look: "from-sky-50 border-sky-100",
    iconLook: "border-sky-100 text-sky-600",
  },
  {
    key: "hills",
    icon: Mountain,
    look: "from-blue-50 border-sky-100",
    iconLook: "border-sky-100 text-sky-600",
  },
  {
    key: "falls",
    icon: CloudRain,
    look: "from-sky-100/60 border-sky-200",
    iconLook: "border-sky-200 text-sky-600",
  },
  {
    key: "beaches",
    icon: Waves,
    look: "from-cyan-50 border-cyan-100",
    iconLook: "border-cyan-100 text-cyan-600",
  },
  {
    key: "food",
    icon: Utensils,
    look: "from-amber-50 border-amber-100",
    iconLook: "border-amber-100 text-amber-600",
  },
  {
    key: "nature",
    icon: Trees,
    look: "from-sky-50 border-sky-100",
    iconLook: "border-sky-100 text-sky-600",
  },
];

/** `size` is the tile's place in the uneven grid. */
const FEATURED = [
  {
    slug: "meenakshi-amman-temple",
    text: "The temple of Goddess Meenakshi and Lord Sundareswarar at the centre of Madurai. The old city grew around it.",
    name: "Meenakshi Amman Temple",
    image:
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e9/An_aerial_view_of_Madurai_city_from_atop_of_Meenakshi_Amman_temple.jpg/1280px-An_aerial_view_of_Madurai_city_from_atop_of_Meenakshi_Amman_temple.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail",
    area: "Madurai",
    kind: "Temples",
    size: "md:col-span-8 md:row-span-2 min-h-[460px]",
  },
  {
    slug: "kodaikanal-lake",
    text: "Star-shaped artificial lake with shola forest around it.",
    name: "Kodaikanal Lake",
    image:
      "https://upload.wikimedia.org/wikipedia/commons/c/c4/Kodaikanal_lake.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail_unscaled",
    area: "Dindigul",
    kind: "Hills",
    size: "md:col-span-4 min-h-[220px]",
  },
  {
    slug: "hogenakkal-falls",
    text: "Kaveri river waterfalls on the Karnataka border, known for coracle boat rides.",
    name: "Hogenakkal Falls",
    image:
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/52/Hogenakkal_Falls_Close.jpg/1280px-Hogenakkal_Falls_Close.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail",
    area: "Dharmapuri",
    kind: "Waterfalls",
    size: "md:col-span-4 min-h-[220px]",
  },
  {
    slug: "brihadisvara-temple",
    text: "Built by Rajaraja Chola I and finished in 1010. A UNESCO World Heritage Site.",
    name: "Brihadisvara Temple",
    area: "Thanjavur",
    kind: "Temples",
    size: "md:col-span-5 min-h-[260px]",
    image:
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/dd/Brihadisvara_Temple_during_Maha_Shivaratri-WUS03611_%28edit%29.jpg/1280px-Brihadisvara_Temple_during_Maha_Shivaratri-WUS03611_%28edit%29.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail",
  },
  {
    slug: "mahabalipuram",
    text: "Pallava rock carvings, cave temples and stone chariots by the sea. A UNESCO World Heritage Site.",
    name: "Shore Temple, Mahabalipuram",
    image:
      "https://upload.wikimedia.org/wikipedia/commons/thumb/7/74/Shore_Temple_-Mamallapuram_-Tamil_Nadu_-N-TN-C55.jpg/1280px-Shore_Temple_-Mamallapuram_-Tamil_Nadu_-N-TN-C55.jpg",
    area: "Chengalpattu",
    kind: "Heritage",
    size: "md:col-span-7 min-h-[260px]",
  },
];

const DISTRICTS = [
  {
    name: "Madurai",
    slug: "madurai",
    text: "Meenakshi Amman Temple and Nayakkar Mahal",
    image:
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f4/Meenakshi_Amman_West_Tower.jpg/1280px-Meenakshi_Amman_West_Tower.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail",
  },
  {
    name: "Dindigul (Kodaikanal)",
    slug: "dindigul",
    text: "Kodaikanal Lake and Palani Murugan Temple",
    image:
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/da/Boating_in_Kodaikanal_Lake_with_Mist.jpg/1280px-Boating_in_Kodaikanal_Lake_with_Mist.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail",
  },
  {
    name: "Theni",
    slug: "theni",
    text: "Suruli Waterfalls and Meghamalai",
    image:
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/08/Vaigai_Dam%2C_Theni_district%2C_Tamil_Nadu%2C_India.jpg/1280px-Vaigai_Dam%2C_Theni_district%2C_Tamil_Nadu%2C_India.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail",
  },
  {
    name: "Nilgiris (Ooty)",
    slug: "the-nilgiris",
    text: "Ooty Lake and Doddabetta Peak",
    image:
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/34/Telescope_House_in_Doddabetta_Peak_-_Ooty%2CTamil_Nadu.JPG/1280px-Telescope_House_in_Doddabetta_Peak_-_Ooty%2CTamil_Nadu.JPG?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail",
  },
  {
    name: "Thanjavur",
    slug: "thanjavur",
    text: "Brihadisvara Temple and the Maratha Palace",
    image:
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/dd/Brihadisvara_Temple_during_Maha_Shivaratri-WUS03611_%28edit%29.jpg/1280px-Brihadisvara_Temple_during_Maha_Shivaratri-WUS03611_%28edit%29.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail",
  },
  {
    name: "Kanniyakumari",
    slug: "kanniyakumari",
    text: "Vivekananda Rock and Thiruvalluvar Statue",
    image:
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/5b/Vivekananda_Rock_Memorial%2C_Kanyakumari.jpg/1280px-Vivekananda_Rock_Memorial%2C_Kanyakumari.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail",
  },
];

const HOME_TRAILS = [
  "arupadai-veedu",
  "pancha-bhoota",
  "kolli-hills-70-hairpins",
  "coromandel-coastal",
].map((slug) => getRoadTrail(slug) as RoadTrail);

const SECTION = "mx-auto max-w-6xl px-4 py-8 sm:px-6";
/** Phones: one row to swipe, with the next card showing at the edge. Each list sets its own grid above that. */
const SWIPE_ROW =
  "-mx-4 flex snap-x scroll-px-4 gap-4 overflow-x-auto px-4 pb-4 [&>*]:w-[80%] [&>*]:shrink-0 [&>*]:snap-start";
const MORE =
  "inline-flex min-h-11 items-center gap-1 text-sm font-bold text-sky-700 hover:text-sky-800";

function Index() {
  return (
    <AppShell className="bg-gradient-to-b from-sky-100/60 via-white to-slate-50">
      <Hero />
      {/* The section in the middle of the screen stays sharp; the ones around it blur. */}
      {[
        ThingsToDoSection,
        AttractionsYouCantMissSection,
        Interests,
        Featured,
        Districts,
        Trails,
        MapPreview,
        PlannerSpotlight,
        TravelTimes,
        FaqSection,
      ].map((Section, i) => (
        <div key={i} className="gsap-pop">
          <Section />
        </div>
      ))}
    </AppShell>
  );
}

function TravelTimes() {
  return (
    <div className={SECTION}>
      <PeakTravelGuide />
    </div>
  );
}

function Hero() {
  const t = useT();
  const navigate = useNavigate();
  const places = useSiteCounts()?.places;
  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const q = String(new FormData(e.currentTarget).get("q") ?? "").trim();
    navigate({ to: "/places", search: q ? { q } : {} });
  };
  return (
    <section className="relative overflow-hidden pt-20 sm:pt-28 lg:min-h-[46rem]">
      {/* The photo's sky runs into the page's light blue on the left and white at the bottom. */}
      <div className="absolute inset-0 bg-gradient-to-b from-sky-200/80 via-sky-100/60 to-transparent" />
      <img
        src={heroImg}
        alt=""
        width={1600}
        height={1200}
        fetchPriority="high"
        className="absolute right-0 top-14 h-[calc(100%-3.5rem)] w-full object-cover object-top [mask-composite:intersect] [mask-image:linear-gradient(to_bottom,transparent,rgb(0_0_0/0.25)_12%,transparent)] lg:w-[60%] lg:[mask-image:linear-gradient(to_right,transparent_10%,rgb(0_0_0/0.25)_35%,black_65%),linear-gradient(to_bottom,transparent,black_18%,black_60%,transparent_95%)]"
      />
      <HeroParticles className="absolute inset-0" />
      <div className="relative mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-14">
        <div className="max-w-3xl">
          <p className="inline-flex items-center gap-2 rounded-full border border-sky-200 bg-white/90 px-4 py-1.5 text-sm font-bold text-sky-800 shadow-sm">
            <Compass className="size-4 text-sky-600" aria-hidden />
            {places
              ? t("{n} places · 38 districts", { n: places.toLocaleString("en-IN") })
              : t("38 districts")}
          </p>
          <h1 className="mt-6 font-display text-5xl font-extrabold leading-[1.05] tracking-tight text-slate-900 sm:text-6xl xl:text-7xl">
            {t("Explore Tamil Nadu.")}
            <br />
            <span className="text-sky-600">{t("Beyond the usual.")}</span>
          </h1>
          <p className="mt-5 max-w-xl text-lg leading-relaxed text-slate-800 xl:max-w-2xl">
            {t(
              "Find temples, waterfalls, beaches and hill views across Tamil Nadu, and plan your trip with real road distances. Free to use. No packages, no booking charges.",
            )}
          </p>
          <form
            role="search"
            onSubmit={onSubmit}
            className="mt-8 flex max-w-xl items-center gap-2 rounded-full border border-sky-100 bg-white p-2 shadow-xl focus-within:ring-2 focus-within:ring-sky-500"
          >
            <Search className="ml-3 size-5 shrink-0 text-sky-500" aria-hidden />
            <input
              type="search"
              name="q"
              list="hero-towns"
              autoComplete="off"
              maxLength={80}
              aria-label={t("Search a town or place")}
              placeholder={t("Town or place")}
              className="h-11 w-full min-w-0 bg-transparent px-2 text-base text-slate-900 placeholder:text-slate-500 focus:outline-none"
            />
            <datalist id="hero-towns">
              {DISTRICT_HQS.map((hq) => (
                <option key={hq} value={t(hq)} />
              ))}
            </datalist>
            <button
              type="submit"
              className="h-11 shrink-0 cursor-pointer rounded-full bg-primary px-6 text-sm font-bold text-primary-foreground shadow-md shadow-sky-500/20 hover:bg-primary/90"
            >
              {t("Search")}
            </button>
          </form>
          <div className="mt-8 flex flex-wrap items-center gap-4">
            <Link
              to="/map"
              className="inline-flex min-h-12 items-center gap-2 rounded-full bg-primary px-7 text-sm font-extrabold text-primary-foreground shadow-lg shadow-sky-500/20 hover:bg-primary/90"
            >
              <Navigation className="size-4 fill-white" aria-hidden /> {t("Plan route")}
              <ArrowRight className="size-4" aria-hidden />
            </Link>
            <Link
              to="/places"
              className="inline-flex min-h-12 items-center rounded-full border border-sky-200 bg-white px-7 text-sm font-bold text-slate-700 shadow-sm hover:border-sky-300 hover:bg-sky-50 hover:text-sky-700"
            >
              {t("Browse places")}
            </Link>
          </div>
        </div>
        <Link
          to="/legal/photo-credits"
          className="mt-8 block text-xs text-slate-700 hover:text-sky-700 lg:absolute lg:bottom-3 lg:right-6 lg:mt-0"
        >
          {t("Thanjavur Big Temple, around 1010 CE · Photo: Sarath1989, CC BY-SA 4.0")}
        </Link>
      </div>
    </section>
  );
}

function SectionHead({ title, text, more }: { title: string; text: string; more: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h2 className="font-display text-2xl font-bold text-slate-900 sm:text-3xl">{title}</h2>
        <p className="mt-1 text-sm text-slate-600">{text}</p>
      </div>
      {more}
    </div>
  );
}

function Interests() {
  const { lang } = useLang();
  const t = useT();
  const counts = useSiteCounts()?.interests;
  return (
    <section className={SECTION}>
      <SectionHead
        title={t("Explore by interest")}
        text={t("Pick what you like to see.")}
        more={
          <Link to="/places" className={MORE}>
            {t("All places")} <ArrowRight className="size-3.5" aria-hidden />
          </Link>
        }
      />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {INTEREST_CARDS.map(({ key, icon: Icon, look, iconLook }) => (
          <Link
            key={key}
            to="/places"
            search={{ interest: key }}
            className={`group flex flex-col justify-between card-depth rounded-2xl border bg-gradient-to-br to-white p-4 ${look}`}
          >
            <span
              className={`grid size-10 place-items-center rounded-xl border bg-white/90 shadow-sm ${iconLook}`}
            >
              <Icon className="size-5" aria-hidden />
            </span>
            <span className="mt-6 text-sm font-bold text-slate-900 group-hover:text-sky-700">
              {findInterest(key)![lang]}
            </span>
            <span className="mt-0.5 min-h-4 text-xs text-slate-600">
              {counts && t(key === "beaches" ? "{n} beaches" : "{n} places", { n: counts[key] })}
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}

function Featured() {
  const t = useT();
  return (
    <section className={SECTION}>
      <SectionHead
        title={t("Featured destinations")}
        text={t("Temples, hills, falls and the coast.")}
        more={
          <Link to="/places" className={MORE}>
            {t("All places")} <ArrowRight className="size-3.5" aria-hidden />
          </Link>
        }
      />
      <div className={`${SWIPE_ROW} sm:-mx-6 sm:scroll-px-6 sm:px-6 sm:[&>*]:w-[45%] md:mx-0 md:grid md:auto-rows-[minmax(190px,auto)] md:grid-cols-12 md:gap-5 md:overflow-visible md:p-0 md:[&>*]:w-auto`}>
        {FEATURED.map((f) => (
          <Link
            key={f.slug}
            to="/place/$slug"
            params={{ slug: f.slug }}
            className={`group relative flex flex-col justify-between card-depth overflow-hidden max-md:min-h-72 rounded-3xl border border-slate-700/60 p-6 text-white hover:border-sky-400/80 ${f.size}`}
          >
            <SafeImage
              src={f.image}
              alt=""
              width={1280}
              height={800}
              category={f.kind}
              className="absolute inset-0 size-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/50 to-slate-900/20" />
            <span className="relative self-start rounded-full border border-white/20 bg-slate-950/70 px-3 py-1 text-xs font-bold">
              {t(f.kind)} · {t(f.area)}
            </span>
            <span className="relative flex items-end justify-between gap-4 pt-6">
              <span>
                <span className="block font-display text-xl font-bold drop-shadow-md sm:text-2xl">
                  {t(f.name)}
                </span>
                <span className="mt-1.5 block max-w-xl text-sm text-slate-200">{t(f.text)}</span>
              </span>
              <span className="grid size-10 shrink-0 place-items-center rounded-full border border-white/20 bg-white/10 group-hover:bg-sky-400 group-hover:text-slate-950">
                <ArrowRight className="size-4" aria-hidden />
              </span>
            </span>
          </Link>
        ))}
      </div>
      <Link
        to="/legal/photo-credits"
        className="mt-3 inline-block text-xs text-slate-600 underline"
      >
        {t("Photo credits")}
      </Link>
    </section>
  );
}

function Districts() {
  const t = useT();
  const { data: places } = useQuery(placesCatalogue);
  const countOf = (slug: string) =>
    places?.filter(
      (p) => p.district && normalizeDistrictSlug(p.district) === normalizeDistrictSlug(slug),
    ).length;
  return (
    <section className={SECTION}>
      <SectionHead
        title={t("Discover by district")}
        text={t("All the places we have in a district, on one page.")}
        more={
          <Link to="/districts" className={MORE}>
            {t("All districts")} <ArrowRight className="size-3.5" aria-hidden />
          </Link>
        }
      />
      <AnimatedGroup
        preset="blur-slide"
        className={`${SWIPE_ROW} sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-5 sm:overflow-visible sm:p-0 sm:[&>*]:w-auto lg:grid-cols-3`}
      >
        {DISTRICTS.map((d) => (
          <Link
            key={d.slug}
            to="/districts/$districtSlug"
            params={{ districtSlug: d.slug }}
            className="card-depth group relative flex h-72 items-end overflow-hidden rounded-3xl bg-slate-900 text-white"
          >
            <SafeImage
              src={d.image}
              alt=""
              category="heritage"
              className="absolute inset-0 size-full object-cover transition-transform duration-700 group-hover:scale-105"
            />
            <span className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/30 to-transparent" />
            <span className="relative flex w-full items-end justify-between gap-3 p-5">
              <span>
                <span className="block text-lg font-bold">{t(d.name)}</span>
                <span className="mt-1 block text-sm text-white/90">{t(d.text)}</span>
              </span>
              {!!countOf(d.slug) && (
                <span className="shrink-0 rounded-full border border-white/30 bg-slate-950/60 px-2.5 py-0.5 text-xs font-bold">
                  {t("{n} places", { n: countOf(d.slug) ?? 0 })}
                </span>
              )}
            </span>
          </Link>
        ))}
      </AnimatedGroup>
    </section>
  );
}

function Trails() {
  const t = useT();
  return (
    <section className={SECTION}>
      <SectionHead
        title={t("Signature travel trails")}
        text={t("Road trips with the stops in driving order.")}
        more={null}
      />
      <div className="grid grid-cols-1 items-start gap-5 sm:grid-cols-2 sm:gap-6 lg:grid-cols-4">
        {HOME_TRAILS.map((trail) => (
          <ExpandableTrailCard key={trail.slug} trail={trail} />
        ))}
      </div>
      <p className="mt-3 text-xs text-slate-600">
        {t(
          "Road distances from OpenStreetMap, measured on 23 December 2026. Driving time is without stops.",
        )}
      </p>
    </section>
  );
}

function MapPreview() {
  const t = useT();
  return (
    <section className={SECTION}>
      <SectionHead
        title={t("See it on the map")}
        text={t("Tap a pin to see the place.")}
        more={
          <Link
            to="/map"
            className="inline-flex min-h-11 items-center gap-2 rounded-full bg-primary px-5 text-sm font-bold text-primary-foreground hover:bg-primary/90"
          >
            <MapIcon className="size-4" aria-hidden /> {t("Open the map")}
          </Link>
        }
      />
      <Suspense
        fallback={
          <div
            className="h-[580px] sm:h-[660px] w-full rounded-4xl border border-slate-800 bg-slate-950"
            aria-hidden
          />
        }
      >
        <HomeMap />
      </Suspense>
    </section>
  );
}

/** One way from Chennai through the four stops. OSRM on OpenStreetMap roads, 23 Dec 2026. */
const SAMPLE_TRIP = {
  km: 505,
  hours: 8,
  days: [
    {
      title: "Shore Temple and Puducherry",
      text: "Mahabalipuram, then the beach road at Puducherry",
    },
    { title: "Big Temple, Thanjavur", text: "Brihadisvara Temple and the Maratha Palace" },
    { title: "Meenakshi Temple, Madurai", text: "The temple, then jigarthanda in the old city" },
  ],
  stops: encodeStops([
    { name: "Chennai", lat: 13.0827, lng: 80.2757 },
    { name: "Shore Temple, Mahabalipuram", lat: 12.6163, lng: 80.1994 },
    { name: "Puducherry", lat: 11.934, lng: 79.8306 },
    { name: "Brihadisvara Temple, Thanjavur", lat: 10.7828, lng: 79.1318 },
    { name: "Meenakshi Amman Temple, Madurai", lat: 9.9195, lng: 78.1193 },
  ]),
};

function PlannerSpotlight() {
  const t = useT();
  return (
    <section className={SECTION}>
      <div className="grid gap-8 rounded-3xl border border-sky-100 bg-white p-6 shadow-xl sm:p-8 md:p-12 lg:grid-cols-[minmax(0,1fr)_24rem]">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-200 bg-sky-50 px-3.5 py-1 text-xs font-bold text-sky-700">
            <Navigation className="size-3.5" aria-hidden /> {t("Trip planner")}
          </span>
          <h2 className="mt-4 font-display text-3xl font-bold text-slate-900 sm:text-4xl">
            {t("Plan your own trip")}
          </h2>
          <p className="mt-3 max-w-xl text-base text-slate-600">
            {t(
              "Tell us where you start, how many days you have and what you like. You get a plan for each day. No sign-in needed.",
            )}
          </p>
          <p className="mt-6 rounded-2xl border border-sky-100 bg-sky-50/70 p-3.5 text-sm text-slate-700">
            <strong className="text-sky-700">{t("What we ask:")}</strong>{" "}
            {t("Starting point · Number of days · What you like")}
          </p>
          <Link
            to="/planner"
            className="mt-8 inline-flex min-h-12 items-center gap-2 rounded-full bg-primary px-8 text-sm font-extrabold text-primary-foreground shadow-xl shadow-sky-500/20 hover:bg-primary/90"
          >
            {t("Try the trip planner")} <ArrowRight className="size-4" aria-hidden />
          </Link>
        </div>

        <div className="space-y-4 rounded-2xl border border-sky-200 bg-sky-50/50 p-5">
          <div className="flex items-center justify-between border-b border-sky-100 pb-3">
            <span className="rounded-full border border-sky-200 bg-sky-100 px-2.5 py-1 text-xs font-bold text-sky-800">
              {t("Sample trip")}
            </span>
            <span className="text-sm font-bold text-amber-700">
              {t("{n} days", { n: SAMPLE_TRIP.days.length })}
            </span>
          </div>
          <h3 className="font-display text-lg font-bold text-slate-900">
            {t("Chennai to Madurai")}
          </h3>
          <ol className="space-y-3">
            {SAMPLE_TRIP.days.map((d, i) => (
              <li key={d.title} className="flex gap-3">
                <span className="grid size-7 shrink-0 place-items-center rounded bg-sky-200 text-xs font-bold text-sky-900">
                  {i + 1}
                </span>
                <span className="text-sm">
                  <span className="block font-bold text-slate-900">{t(d.title)}</span>
                  <span className="text-slate-600">{t(d.text)}</span>
                </span>
              </li>
            ))}
          </ol>
          <p className="border-t border-sky-100 pt-3 text-sm font-semibold text-slate-700">
            {t("{n} km", { n: SAMPLE_TRIP.km })} · {t("About {n} hours", { n: SAMPLE_TRIP.hours })}{" "}
            {t("of driving, one way")}
          </p>
          <Link to="/map" search={{ stops: SAMPLE_TRIP.stops }} className={MORE}>
            {t("See this trip on the map")} <ArrowRight className="size-3.5" aria-hidden />
          </Link>
        </div>
      </div>
    </section>
  );
}
