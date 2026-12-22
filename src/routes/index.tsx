import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Route as RouteIcon } from "lucide-react";
import { EventDiscoveryCard } from "@/components/events/event-discovery-card";
import { AppShell } from "@/components/site/app-shell";
import { FaqSection } from "@/components/site/faq-section";
import { TownExplorer } from "@/components/site/town-explorer";
import { SafeImage } from "@/components/ui/safe-image";
import { getPlace } from "@/data/places";
import { useLang, useT } from "@/hooks/use-lang";
import { getUpcomingEvents } from "@/lib/data/events-data";
import { getTrail, type RoadTrail } from "@/lib/data/trails";
import { INTERESTS } from "@/lib/interests";
import { useSiteCounts } from "@/lib/site-counts";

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

const FEATURED_TRAILS = ["pancha-bhoota", "arupadai-veedu", "kolli-hills-70-hairpins"].map(
  (slug) => getTrail(slug) as RoadTrail,
);

const SECTION = "mx-auto max-w-7xl px-4 py-10 sm:px-6";
const HEADING = "font-display text-h2 font-bold text-foreground";

function Index() {
  const { town } = Route.useSearch();
  return (
    <AppShell>
      <TownExplorer town={town} />
      <Interests />
      <FeaturedTrails />
      <UpcomingEvents />
      <FaqSection />
    </AppShell>
  );
}

function Interests() {
  const { lang } = useLang();
  const t = useT();
  const counts = useSiteCounts()?.interests;
  return (
    <section aria-labelledby="interests-title" className={SECTION}>
      <h2 id="interests-title" className={HEADING}>
        {t("Explore by interest")}
      </h2>
      <ul className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {INTERESTS.map((i) => (
          <li key={i.key}>
            <Link
              to="/places"
              search={{ interest: i.key }}
              className="flex min-h-20 flex-col justify-center rounded-2xl border border-border bg-white p-4 transition-colors hover:border-primary"
            >
              <span className="font-display text-lg font-bold text-foreground">{i[lang]}</span>
              <span className="min-h-5 text-sm text-muted-foreground">
                {counts &&
                  t(i.key === "beaches" ? "{n} beaches" : "{n} places", { n: counts[i.key] })}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

function FeaturedTrails() {
  const t = useT();
  return (
    <section aria-labelledby="trails-title" className={SECTION}>
      <h2 id="trails-title" className={HEADING}>
        {t("Featured trails")}
      </h2>
      <ul className="mt-5 grid gap-5 md:grid-cols-3">
        {FEATURED_TRAILS.map((trail) => (
          <li key={trail.slug}>
            <Link
              to="/trails/$slug"
              params={{ slug: trail.slug }}
              className="group flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-white transition-colors hover:border-primary"
            >
              <SafeImage
                src={trail.stops.map((s) => getPlace(s.slug)?.image).find(Boolean)}
                category="temples"
                alt=""
                className="aspect-[16/10] w-full object-cover"
              />
              <span className="flex flex-1 flex-col p-5">
                <span className="flex items-center gap-1.5 text-sm font-semibold text-primary">
                  <RouteIcon className="size-4" aria-hidden />
                  {t(trail.badge)} · {t("{n} stops", { n: trail.stops.length })}
                </span>
                <span className="mt-1 font-display text-lg font-bold text-foreground">
                  {t(trail.title)}
                </span>
                <span className="mt-2 text-sm text-foreground/80">{t(trail.description)}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

function UpcomingEvents() {
  const t = useT();
  const events = getUpcomingEvents().slice(0, 3);
  if (!events.length) return null;
  return (
    <section aria-labelledby="events-title" className={SECTION}>
      <div className="flex flex-wrap items-center justify-between gap-x-6">
        <h2 id="events-title" className={HEADING}>
          {t("Upcoming events")}
        </h2>
        <Link
          to="/events"
          className="inline-flex min-h-11 items-center gap-1.5 text-sm font-bold text-primary hover:underline"
        >
          {t("See all events")}
          <ArrowRight className="size-4" aria-hidden />
        </Link>
      </div>
      <div className="mt-5 grid gap-5 md:grid-cols-3">
        {events.map((e) => (
          <EventDiscoveryCard key={e.id} event={e} />
        ))}
      </div>
    </section>
  );
}
