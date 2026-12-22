import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { AppShell } from "@/components/site/app-shell";
import { PlaceCard } from "@/components/site/place-card";
import { TownExplorer } from "@/components/site/town-explorer";
import { SafeImage } from "@/components/ui/safe-image";
import { places } from "@/data/places";
import {
  eventDateLabel,
  eventPlace,
  EXPLORE_TN_EVENTS,
  hasEnded,
  isYearly,
  soonestFirst,
} from "@/lib/data/events-data";

export const Route = createFileRoute("/")({
  validateSearch: (search: Record<string, unknown>): { town?: string } => {
    const town = String(search.town ?? "")
      .trim()
      .slice(0, 80);
    return town ? { town } : {};
  },
  head: () => ({
    meta: [
      { title: "ExploreTN — Discover Tamil Nadu Trails, Temples & Ghats" },
      {
        name: "description",
        content:
          "ExploreTN helps you find temples, hill stations, waterfalls and beaches in all 38 districts of Tamil Nadu, and plan the trip.",
      },
      { name: "robots", content: "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1, ai-content" },
      { property: "og:site_name", content: "ExploreTN" },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://explore-tn-ochre.vercel.app/" },
      { property: "og:title", content: "ExploreTN — Discover Tamil Nadu Trails, Temples & Ghats" },
      {
        property: "og:description",
        content:
          "ExploreTN helps you find temples, hill stations, waterfalls and beaches in all 38 districts of Tamil Nadu, and plan the trip.",
      },
      { property: "og:image", content: "https://upload.wikimedia.org/wikipedia/commons/thumb/8/81/Thanjavur_2.jpg/1280px-Thanjavur_2.jpg" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:site", content: "@ExploreTN" },
      { name: "twitter:creator", content: "@ExploreTN" },
      { name: "twitter:title", content: "ExploreTN — Discover Tamil Nadu Trails, Temples & Ghats" },
      {
        name: "twitter:description",
        content:
          "ExploreTN helps you find temples, hill stations, waterfalls and beaches in all 38 districts of Tamil Nadu, and plan the trip.",
      },
      { name: "twitter:image", content: "https://upload.wikimedia.org/wikipedia/commons/thumb/8/81/Thanjavur_2.jpg/1280px-Thanjavur_2.jpg" },
    ],
    links: [
      { rel: "canonical", href: "https://explore-tn-ochre.vercel.app/" },
      { rel: "alternate", type: "application/rss+xml", href: "/feed.xml" },
    ],
  }),
  component: Index,
});

const DISTRICTS = [
  {
    name: "Madurai",
    text: "Meenakshi temple, palace and street food",
    slug: "madurai",
    image: "https://upload.wikimedia.org/wikipedia/commons/thumb/f/f4/Meenakshi_Amman_West_Tower.jpg/1280px-Meenakshi_Amman_West_Tower.jpg",
  },
  {
    name: "Kodaikanal",
    text: "Lake, pine forest and viewpoints",
    slug: "dindigul",
    image: "https://upload.wikimedia.org/wikipedia/commons/thumb/d/da/Boating_in_Kodaikanal_Lake_with_Mist.jpg/1280px-Boating_in_Kodaikanal_Lake_with_Mist.jpg",
  },
  {
    name: "Theni",
    text: "Dams, waterfalls and cardamom hills",
    slug: "theni",
    image: "https://upload.wikimedia.org/wikipedia/commons/thumb/0/08/Vaigai_Dam%2C_Theni_district%2C_Tamil_Nadu%2C_India.jpg/1280px-Vaigai_Dam%2C_Theni_district%2C_Tamil_Nadu%2C_India.jpg",
  },
  {
    name: "Nilgiris (Ooty)",
    text: "Tea gardens and the mountain railway",
    slug: "the-nilgiris",
    image: "https://upload.wikimedia.org/wikipedia/commons/thumb/3/34/Telescope_House_in_Doddabetta_Peak_-_Ooty%2CTamil_Nadu.JPG/1280px-Telescope_House_in_Doddabetta_Peak_-_Ooty%2CTamil_Nadu.JPG",
  },
  {
    name: "Thanjavur",
    text: "The Chola Big Temple and the delta",
    slug: "thanjavur",
    image: "https://upload.wikimedia.org/wikipedia/commons/thumb/8/81/Thanjavur_2.jpg/1280px-Thanjavur_2.jpg",
  },
  {
    name: "Kanyakumari",
    text: "Where three seas meet",
    slug: "kanniyakumari",
    image: "https://upload.wikimedia.org/wikipedia/commons/thumb/5/5b/Vivekananda_Rock_Memorial%2C_Kanyakumari.jpg/1280px-Vivekananda_Rock_Memorial%2C_Kanyakumari.jpg",
  },
];

const TOP_PLACES = [
  "meenakshi-amman-temple",
  "mahabalipuram",
  "kodaikanal",
  "brihadeeswarar-temple",
  "ooty",
  "rameswaram-ramanathaswamy-temple",
].flatMap((slug) => places.find((p) => p.slug === slug) ?? []);

const ROUTES = [
  { to: "/trails/arupadai-veedu", name: "Arupadai Veedu", text: "The six homes of Murugan" },
  { to: "/trails/pancha-bhoota", name: "Pancha Bhoota", text: "Five Shiva temples, five elements" },
  { slug: "western-ghats-70-hairpin", name: "Kolli Hills bends", text: "Ghat road trip" },
  { slug: "coromandel-coastal", name: "Coromandel coast", text: "Beaches and sea temples" },
  { slug: "nilgiri-mountain-railway", name: "Nilgiri train", text: "Mettupalayam to Ooty" },
  { slug: "pamban-ocean-rail-corridor", name: "Pamban by rail", text: "Madurai to Rameswaram" },
] as const;

const CARD =
  "rounded-2xl border border-sky-100 bg-white transition-colors hover:border-[#0670B8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0670B8]";

function Heading({ title, to, more }: { title: string; to: "/places" | "/districts" | "/events"; more: string }) {
  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-x-6">
      <h2 className="text-h2 font-bold text-[#0B1B33]">{title}</h2>
      <Link
        to={to}
        className="inline-flex min-h-11 items-center gap-1.5 text-sm font-bold text-[#0670B8] hover:underline"
      >
        {more} <ArrowRight className="size-4" aria-hidden />
      </Link>
    </div>
  );
}

function Index() {
  const { town } = Route.useSearch();
  const next = soonestFirst(EXPLORE_TN_EVENTS.filter((e) => !hasEnded(e) && !isYearly(e))).slice(0, 3);
  const section = "mx-auto max-w-7xl px-4 pb-14 sm:px-6";

  return (
    <AppShell>
      <TownExplorer town={town} />

      <section className={section}>
        <Heading title="Top places" to="/places" more="All places" />
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {TOP_PLACES.map((p) => (
            <PlaceCard key={p.slug} place={p} />
          ))}
        </div>
      </section>

      <section className={section}>
        <Heading title="Districts" to="/districts" more="All 38 districts" />
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {DISTRICTS.map((d) => (
            <li key={d.slug}>
              <Link
                to="/districts/$districtSlug"
                params={{ districtSlug: d.slug }}
                className={`flex items-center gap-4 p-3 ${CARD}`}
              >
                <SafeImage
                  src={d.image}
                  alt=""
                  loading="lazy"
                  className="size-20 shrink-0 rounded-xl object-cover"
                />
                <span>
                  <span className="block text-h3 font-bold text-[#0B1B33]">{d.name}</span>
                  <span className="mt-0.5 block text-sm text-slate-600">{d.text}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {next.length > 0 && (
        <section className={section}>
          <Heading title="Coming up" to="/events" more="All events" />
          <ul className="grid gap-4 lg:grid-cols-3">
            {next.map((e) => (
              <li key={e.id}>
                <Link to="/events/$slug" params={{ slug: e.slug }} className={`block h-full p-5 ${CARD}`}>
                  <span className="block text-sm font-semibold text-[#0670B8]">{eventDateLabel(e)}</span>
                  <span className="mt-1 block text-h3 font-bold text-[#0B1B33]">{e.title}</span>
                  <span className="mt-1 block text-sm text-slate-600">{eventPlace(e)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="mx-auto max-w-7xl px-4 pb-24 sm:px-6">
        <h2 className="mb-5 text-h2 font-bold text-[#0B1B33]">Routes to follow</h2>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {ROUTES.map((r) => {
            const inside = (
              <>
                <span className="block text-body font-bold text-[#0B1B33]">{r.name}</span>
                <span className="block text-sm text-slate-600">{r.text}</span>
              </>
            );
            return (
              <li key={r.name}>
                {"to" in r ? (
                  <Link to={r.to} className={`block p-4 ${CARD}`}>
                    {inside}
                  </Link>
                ) : (
                  <Link to="/trails/$slug" params={{ slug: r.slug }} className={`block p-4 ${CARD}`}>
                    {inside}
                  </Link>
                )}
              </li>
            );
          })}
        </ul>
      </section>
    </AppShell>
  );
}
