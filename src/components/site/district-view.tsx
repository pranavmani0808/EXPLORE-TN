import { useEffect, useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { MapPin } from "lucide-react";
import {
  AtAGlance,
  DistrictSection,
  Festivals,
  PlanTrip,
  Season,
} from "@/components/site/district-about";
import { DistrictExplorerMap } from "@/components/site/district-explorer-map";
import { FOCUS, LINK, mapsSearch } from "@/components/site/guide-parts";
import { StateTag } from "@/components/site/state-tag";
import { PhotoNote } from "@/components/ui/photo-note";
import { SafeImage } from "@/components/ui/safe-image";
import { useLang, useT } from "@/hooks/use-lang";
import type { DistrictFacts } from "@/lib/data/district-facts";
import {
  shortDistrictName,
  type DistrictCategoryKey,
  type DistrictData,
  type DistrictSpot,
} from "@/lib/data/districts";
import type { DistrictGuide } from "@/lib/data/place-guides";
import type { PagePhoto } from "@/lib/place-page";
import { hasRealPhoto, samePlace } from "@/lib/place-photos";
import { currentSlug } from "@/lib/place-redirects";

const SECTIONS: [string, string][] = [
  ["about", "About"],
  ["places", "Places"],
  ["glance", "At a glance"],
  ["map", "Map"],
  ["plan", "Plan"],
  ["season", "Season"],
  ["festivals", "Festivals"],
];

const FILTERS: [DistrictCategoryKey, string][] = [
  ["all", "All"],
  ["tourist-spots", "Sights"],
  ["temples", "Temples"],
  ["hills", "Hills and views"],
  ["falls", "Waterfalls"],
  ["beaches", "Beaches"],
  ["food-spots", "Food"],
  ["thrift-streets", "Shopping"],
];

const PAGE = 12;

/** Drops doubles and puts places with a photo first. */
function mergeSpots(all: DistrictSpot[]): DistrictSpot[] {
  const out: DistrictSpot[] = [];
  for (const spot of all) {
    if (!spot.latitude || !spot.longitude) continue;
    const twin = out.find((o) => samePlace(o, spot));
    if (!twin) out.push({ ...spot });
    // Keep the first entry, but take a real photo from the second when it has none.
    else if (!hasRealPhoto(twin.image) && hasRealPhoto(spot.image)) twin.image = spot.image;
  }
  return out.sort((a, b) => Number(hasRealPhoto(b.image)) - Number(hasRealPhoto(a.image)));
}

export function DistrictView({
  district,
  guides,
  facts,
  outline,
  photo,
  scrollTo,
}: {
  district: DistrictData;
  guides: DistrictGuide[];
  facts: DistrictFacts;
  outline: [number, number][][];
  photo?: PagePhoto | undefined;
  /** From old links such as ?tab=map. */
  scrollTo?: string | undefined;
}) {
  const t = useT();
  // The route loads the spots from the database.
  const spots = useMemo(() => mergeSpots(district.spots), [district.spots]);
  const [onMap, setOnMap] = useState<string | null>(null);
  const name = shortDistrictName(district.name);

  useEffect(() => {
    if (scrollTo) document.getElementById(scrollTo)?.scrollIntoView();
  }, [scrollTo]);

  const showOnMap = (spot: DistrictSpot) => {
    setOnMap(spot.id);
    document.getElementById("map")?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <article className="bg-white font-sans text-[#0B1B33]">
      <header className="relative isolate flex min-h-[26rem] items-end overflow-hidden bg-slate-900 text-white sm:min-h-[32rem]">
        {photo && (
          <img
            src={photo.url}
            alt=""
            width={1280}
            height={853}
            fetchPriority="high"
            className="absolute inset-0 -z-10 size-full object-cover"
          />
        )}
        <div
          aria-hidden
          className="absolute inset-0 -z-10 bg-gradient-to-t from-slate-950/90 via-slate-950/50 to-slate-950/20"
        />
        <div className="mx-auto w-full max-w-6xl px-4 pb-8 pt-28 sm:px-6 sm:pb-12">
          <p className="flex items-center gap-2 text-sm text-white/90">
            <MapPin className="size-4 shrink-0" aria-hidden />
            {district.region}
          </p>
          <h1 className="mt-2 text-balance font-display text-h1 font-extrabold tracking-tight">
            {t(name)}
          </h1>
          <h2 className="mt-4 text-sm font-semibold text-white/90">{t("Famous for")}</h2>
          <ul className="mt-2 flex flex-wrap gap-2">
            {facts.famousFor.map((f) => (
              <li
                key={f}
                className="rounded-full border border-white/30 bg-slate-950/50 px-3 py-1 text-sm font-semibold"
              >
                {f}
              </li>
            ))}
          </ul>
          {photo && (
            <a
              href={photo.source}
              target="_blank"
              rel="noreferrer"
              className="mt-5 inline-block text-caption text-white/85 hover:underline"
            >
              {t("Photo")}:{" "}
              {[photo.author, photo.license].filter(Boolean).join(", ") || "Wikimedia Commons"}
            </a>
          )}
        </div>
      </header>

      <nav
        aria-label={t("On this page")}
        className="sticky top-22 z-20 border-b border-sky-100 bg-white"
      >
        <ul className="mx-auto flex max-w-6xl overflow-x-auto px-2 [scrollbar-width:none] sm:px-4">
          {SECTIONS.map(([id, label]) => (
            <li key={id} className="shrink-0">
              <a
                href={`#${id}`}
                className={`flex min-h-12 items-center px-3 text-sm font-semibold text-slate-700 hover:text-[#0670B8] sm:px-4 ${FOCUS}`}
              >
                {t(label)}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <div id="district-panel" className="mx-auto max-w-6xl px-4 pb-16 sm:px-6">
        <DistrictSection id="about" title={t("History")}>
          <p className="max-w-[70ch] text-body text-slate-700">{facts.history}</p>
        </DistrictSection>

        <DistrictSection id="places" title={t("Places")}>
          <Places name={name} guides={guides} spots={spots} onMap={showOnMap} />
        </DistrictSection>

        <DistrictSection id="glance" title={t("At a glance")}>
          <AtAGlance slug={district.slug} facts={facts} places={spots.length} />
        </DistrictSection>

        <DistrictSection id="map" title={t("{district} district map", { district: t(name) })}>
          <DistrictMap
            district={district}
            spots={spots}
            outline={outline}
            active={onMap}
            onActive={setOnMap}
          />
        </DistrictSection>

        <DistrictSection id="plan" title={t("Plan your {district} trip", { district: t(name) })}>
          <PlanTrip name={name} centre={district.centerCoords} />
        </DistrictSection>

        {facts.climate && (
          <DistrictSection id="season" title={t("Season")}>
            <Season climate={facts.climate} heightM={facts.climateHeightM ?? 0} />
          </DistrictSection>
        )}

        <DistrictSection id="festivals" title={t("Festivals")}>
          <Festivals slug={district.slug} facts={facts} />
        </DistrictSection>
      </div>
    </article>
  );
}

function Places({
  name,
  guides,
  spots,
  onMap,
}: {
  name: string;
  guides: DistrictGuide[];
  spots: DistrictSpot[];
  onMap: (spot: DistrictSpot) => void;
}) {
  const t = useT();
  const [filter, setFilter] = useState<DistrictCategoryKey>("all");
  const [count, setCount] = useState(PAGE);
  const filters = FILTERS.filter(([key]) => key === "all" || spots.some((s) => s.category === key));
  const shown = spots.filter((s) => filter === "all" || s.category === filter);

  return (
    <>
      {guides.length > 0 && (
        <section aria-labelledby="full-guides">
          <h3 id="full-guides" className="text-h3 font-bold">
            {t("Full guides")}
          </h3>
          <ul className="mt-4 grid gap-x-8 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
            {guides.map((g) => (
              <li key={g.slug}>
                <Link
                  to="/place/$slug"
                  params={{ slug: g.slug }}
                  className={`group flex items-center gap-4 rounded-xl ${FOCUS}`}
                >
                  {g.photo && (
                    <img
                      src={g.photo}
                      alt=""
                      width={96}
                      height={96}
                      loading="lazy"
                      className="size-20 shrink-0 rounded-xl bg-sky-100 object-cover"
                    />
                  )}
                  <span className="min-w-0">
                    <span className="block text-body font-semibold text-[#0670B8] group-hover:underline">
                      {g.name}
                    </span>
                    <span className="line-clamp-2 text-sm text-slate-600">{g.summary}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className={guides.length > 0 ? "mt-10" : ""}>
        {filters.length > 2 && (
          <div
            role="group"
            aria-label="Kind of place"
            className="-mx-4 mt-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0"
          >
            {filters.map(([key, label]) => (
              <button
                key={key}
                type="button"
                aria-pressed={filter === key}
                onClick={() => {
                  setFilter(key);
                  setCount(PAGE);
                }}
                className={`min-h-11 shrink-0 rounded-full border px-4 text-sm font-semibold ${FOCUS} ${
                  filter === key
                    ? "border-[#0670B8] bg-[#0670B8] text-white"
                    : "border-sky-200 text-[#0670B8] hover:bg-sky-50"
                }`}
              >
                {t(label)}
              </button>
            ))}
          </div>
        )}
        <ul className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {shown.slice(0, count).map((s) => (
            <SpotCard key={s.id} spot={s} district={name} onMap={onMap} />
          ))}
        </ul>
        {shown.length > count && (
          <button
            type="button"
            onClick={() => setCount((n) => n + PAGE)}
            className={`mt-8 min-h-11 rounded-xl border border-sky-200 px-5 text-button font-semibold text-[#0670B8] hover:bg-sky-50 ${FOCUS}`}
          >
            {t("Show {n} more", { n: Math.min(PAGE, shown.length - count) })}
          </button>
        )}
      </div>
      <GuideFood name={name} guides={guides} />
    </>
  );
}

function SpotCard({
  spot,
  district,
  onMap,
}: {
  spot: DistrictSpot;
  district: string;
  onMap: (spot: DistrictSpot) => void;
}) {
  const t = useT();
  const { lang } = useLang();
  return (
    <li className="card-depth rounded-3xl border border-sky-100 bg-white p-3">
      <div className="relative">
        <SafeImage
          src={spot.image}
          alt=""
          category={spot.dbCategory}
          width={640}
          height={427}
          className="aspect-[3/2] w-full rounded-2xl bg-sky-100 object-cover"
        />
        <PhotoNote image={spot.image} />
      </div>
      <h3 className="mt-3 text-body font-bold">
        <Link to="/place/$slug" params={{ slug: currentSlug(spot.id) }} className={LINK}>
          {(lang === "ta" && spot.nameTa) || spot.name}
        </Link>
        <StateTag state={spot.state} />
      </h3>
      <p className="mt-1 line-clamp-2 text-sm text-slate-600">{spot.tagline}</p>
      <div className="flex gap-5">
        <button
          type="button"
          onClick={() => onMap(spot)}
          aria-label={`Show ${spot.name} on the map`}
          className={`min-h-11 text-sm font-semibold ${LINK}`}
        >
          {t("On the map")}
        </button>
        <a
          href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${spot.name}, ${district}, Tamil Nadu`)}`}
          target="_blank"
          rel="noreferrer"
          aria-label={`Directions to ${spot.name}`}
          className={`inline-flex min-h-11 items-center text-sm font-semibold ${LINK}`}
        >
          {t("Directions")}
        </a>
      </div>
    </li>
  );
}

/** Dishes and eating places our own guides checked. */
function GuideFood({ name, guides }: { name: string; guides: DistrictGuide[] }) {
  const t = useT();
  const list = guides.flatMap((g) => g.food ?? []);
  if (!list.length) return null;
  return (
    <section id="food" aria-labelledby="food-title" className="mt-10 scroll-mt-40">
      <h3 id="food-title" className="text-h3 font-bold">
        {t("What to eat")}
      </h3>
      <dl className="mt-4 grid gap-x-10 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
        {list.map((f) => (
          <div key={f.name}>
            <dt className="text-body font-semibold">{f.name}</dt>
            <dd className="mt-1 text-sm text-slate-700">{f.text}</dd>
            <dd>
              <a
                href={mapsSearch(`${f.name}, ${name}, Tamil Nadu`)}
                target="_blank"
                rel="noreferrer"
                aria-label={`Find ${f.name} on Google Maps`}
                className={`inline-flex min-h-11 items-center text-sm font-semibold ${LINK}`}
              >
                {t("Find it")}
              </a>
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function DistrictMap({
  district,
  spots,
  outline,
  active,
  onActive,
}: {
  district: DistrictData;
  spots: DistrictSpot[];
  outline: [number, number][][];
  active: string | null;
  onActive: (id: string | null) => void;
}) {
  // The map library needs the browser, so nothing is drawn on the server.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const select = useMemo(
    () => (spot: DistrictSpot | null) => spot && onActive(spot.id),
    [onActive],
  );
  return (
    <div className="isolate h-[70vh] min-h-96 overflow-hidden rounded-2xl border border-sky-100 bg-sky-50">
      {mounted && (
        <DistrictExplorerMap
          spots={spots}
          outline={outline}
          centerCoords={district.centerCoords}
          defaultZoom={district.defaultZoom}
          selectedCategory="all"
          activeSpotId={active}
          onSelectSpot={select}
          className="size-full"
        />
      )}
    </div>
  );
}
