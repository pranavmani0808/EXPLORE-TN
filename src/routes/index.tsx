import type { ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  CloudRain,
  Landmark,
  Map as MapIcon,
  Mountain,
  Navigation,
  Trees,
  Utensils,
  Waves,
} from "lucide-react";
import { AnimatedGroup } from "@/components/motion-primitives/animated-group";
import { AppShell } from "@/components/site/app-shell";
import { ExpandableTrailCard } from "@/components/site/expandable-interest-cards";
import { FaqSection } from "@/components/site/faq-section";
import { HomeMap } from "@/components/site/home-map";
import { PeakTravelGuide } from "@/components/site/peak-travel-guide";
import {
  AttractionsYouCantMissSection,
  ThingsToDoSection,
} from "@/components/site/things-to-do-section";
import { TownExplorer } from "@/components/site/town-explorer";
import { SafeImage } from "@/components/ui/safe-image";
import { getPlace } from "@/data/places";
import { useLang, useT } from "@/hooks/use-lang";
import { getTrail, type RoadTrail } from "@/lib/data/trails";
import { findInterest, type InterestKey } from "@/lib/interests";
import { useSiteCounts } from "@/lib/site-counts";
import { getDistrictTableName, placesCatalogue } from "@/lib/supabase-places-service";

const TITLE = "ExploreTN — Places to visit in Tamil Nadu, town by town";
const DESCRIPTION =
  "Type a town and see the areas worth visiting there: temples, waterfalls, hills and beaches across Tamil Nadu. Free to use, no packages, no booking charges.";
const URL = "https://explore-tn-ochre.vercel.app/";

export const Route = createFileRoute("/")({
  validateSearch: (search: Record<string, unknown>): { town?: string } => {
    const town = String(search.town ?? "")
      .trim()
      .slice(0, 80);
    return town ? { town } : {};
  },
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:site_name", content: "ExploreTN" },
      { property: "og:type", content: "website" },
      { property: "og:url", content: URL },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { name: "twitter:card", content: "summary" },
      { name: "twitter:title", content: TITLE },
      { name: "twitter:description", content: DESCRIPTION },
    ],
    links: [
      { rel: "canonical", href: URL },
      { rel: "alternate", type: "application/rss+xml", href: "/feed.xml" },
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
    name: "Meenakshi Amman Temple",
    area: "Madurai",
    kind: "Temples",
    size: "md:col-span-8 md:row-span-2 min-h-[460px]",
  },
  {
    slug: "kodaikanal-lake",
    name: "Kodaikanal Lake",
    area: "Dindigul",
    kind: "Hills",
    size: "md:col-span-4 min-h-[220px]",
  },
  {
    slug: "hogenakkal-falls",
    name: "Hogenakkal Falls",
    area: "Dharmapuri",
    kind: "Waterfalls",
    size: "md:col-span-4 min-h-[220px]",
  },
  {
    slug: "brihadisvara-temple",
    name: "Brihadisvara Temple",
    area: "Thanjavur",
    kind: "Temples",
    size: "md:col-span-5 min-h-[260px]",
    image:
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/dd/Brihadisvara_Temple_during_Maha_Shivaratri-WUS03611_%28edit%29.jpg/1280px-Brihadisvara_Temple_during_Maha_Shivaratri-WUS03611_%28edit%29.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail",
  },
  {
    slug: "mahabalipuram",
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
    image:
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f4/Meenakshi_Amman_West_Tower.jpg/1280px-Meenakshi_Amman_West_Tower.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail",
  },
  {
    name: "Dindigul (Kodaikanal)",
    slug: "dindigul",
    image:
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/da/Boating_in_Kodaikanal_Lake_with_Mist.jpg/1280px-Boating_in_Kodaikanal_Lake_with_Mist.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail",
  },
  {
    name: "Theni",
    slug: "theni",
    image:
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/08/Vaigai_Dam%2C_Theni_district%2C_Tamil_Nadu%2C_India.jpg/1280px-Vaigai_Dam%2C_Theni_district%2C_Tamil_Nadu%2C_India.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail",
  },
  {
    name: "Nilgiris (Ooty)",
    slug: "the-nilgiris",
    image:
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/34/Telescope_House_in_Doddabetta_Peak_-_Ooty%2CTamil_Nadu.JPG/1280px-Telescope_House_in_Doddabetta_Peak_-_Ooty%2CTamil_Nadu.JPG?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail",
  },
  {
    name: "Thanjavur",
    slug: "thanjavur",
    image:
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/dd/Brihadisvara_Temple_during_Maha_Shivaratri-WUS03611_%28edit%29.jpg/1280px-Brihadisvara_Temple_during_Maha_Shivaratri-WUS03611_%28edit%29.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail",
  },
  {
    name: "Kanniyakumari",
    slug: "kanniyakumari",
    image:
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/5b/Vivekananda_Rock_Memorial%2C_Kanyakumari.jpg/1280px-Vivekananda_Rock_Memorial%2C_Kanyakumari.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail",
  },
];

const HOME_TRAILS = [
  "arupadai-veedu",
  "pancha-bhoota",
  "kolli-hills-70-hairpins",
  "coromandel-coastal",
].map((slug) => getTrail(slug) as RoadTrail);

const SECTION = "mx-auto max-w-6xl px-4 py-8 sm:px-6";
const MORE =
  "inline-flex min-h-11 items-center gap-1 text-sm font-bold text-sky-700 hover:text-sky-800";

function Index() {
  const { town } = Route.useSearch();
  return (
    <AppShell>
      <TownExplorer town={town} />
      <ThingsToDoSection />
      <AttractionsYouCantMissSection />
      <Interests />
      <Featured />
      <Districts />
      <Trails />
      <MapPreview />
      <PlannerSpotlight />
      <div className={SECTION}>
        <PeakTravelGuide />
      </div>
      <FaqSection />
    </AppShell>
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
            className={`group flex flex-col justify-between rounded-2xl border bg-gradient-to-br to-white p-4 transition-all duration-300 hover:-translate-y-1 hover:shadow-xl ${look}`}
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
        title={t("Featured places")}
        text={t("Temples, hills, falls and the coast.")}
        more={
          <Link to="/places" className={MORE}>
            {t("All places")} <ArrowRight className="size-3.5" aria-hidden />
          </Link>
        }
      />
      <div className="grid auto-rows-[minmax(190px,auto)] grid-cols-1 gap-5 md:grid-cols-12">
        {FEATURED.map((f) => (
          <Link
            key={f.slug}
            to="/place/$slug"
            params={{ slug: f.slug }}
            className={`group relative flex flex-col justify-between overflow-hidden rounded-3xl border border-slate-700/60 p-6 text-white shadow-xl transition-all hover:border-sky-400/80 hover:shadow-2xl ${f.size}`}
          >
            <SafeImage
              src={f.image ?? getPlace(f.slug)?.image}
              alt=""
              width={1280}
              height={800}
              category={f.kind}
              className="absolute inset-0 size-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/50 to-slate-900/20" />
            <span className="relative self-start rounded-full border border-white/20 bg-slate-950/70 px-3 py-1 text-xs font-bold">
              {t(f.kind)} · {f.area}
            </span>
            <span className="relative flex items-end justify-between gap-4 pt-6">
              <span className="font-display text-xl font-bold drop-shadow-md sm:text-2xl">
                {f.name}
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
      (p) => p.district && getDistrictTableName(p.district) === getDistrictTableName(slug),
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
        className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3"
      >
        {DISTRICTS.map((d) => (
          <Link
            key={d.slug}
            to="/districts/$districtSlug"
            params={{ districtSlug: d.slug }}
            className="group block overflow-hidden rounded-3xl border border-sky-100 bg-white shadow-sm transition-all duration-300 hover:border-sky-300 hover:shadow-xl"
          >
            <span className="block h-48 w-full overflow-hidden">
              <SafeImage
                src={d.image}
                alt=""
                category="heritage"
                className="size-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
            </span>
            <span className="flex min-h-16 items-center justify-between gap-3 p-5">
              <span className="text-lg font-bold text-slate-900 group-hover:text-sky-700">
                {t(d.name)}
              </span>
              {!!countOf(d.slug) && (
                <span className="shrink-0 rounded-full border border-sky-200 bg-sky-50 px-2.5 py-0.5 text-xs font-bold text-sky-700">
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
        title={t("Featured trails")}
        text={t("Road trips with the stops in driving order.")}
        more={null}
      />
      <div className="grid grid-cols-1 items-start gap-5 sm:grid-cols-2 sm:gap-6 lg:grid-cols-4">
        {HOME_TRAILS.map((trail) => (
          <ExpandableTrailCard key={trail.slug} trail={trail} />
        ))}
      </div>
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
      <HomeMap />
    </section>
  );
}

function PlannerSpotlight() {
  const t = useT();
  return (
    <section className={SECTION}>
      <div className="rounded-3xl border border-sky-100 bg-white p-8 shadow-xl md:p-12">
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
        <Link
          to="/planner"
          className="mt-8 inline-flex min-h-12 items-center gap-2 rounded-full bg-primary px-8 text-sm font-extrabold text-primary-foreground shadow-xl shadow-sky-500/20 hover:bg-primary/90"
        >
          {t("Plan a trip")} <ArrowRight className="size-4" aria-hidden />
        </Link>
      </div>
    </section>
  );
}
