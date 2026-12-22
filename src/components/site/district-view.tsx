import { useEffect, useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowUpRight, ChevronDown, MapPin } from "lucide-react";
import { DistrictExplorerMap } from "@/components/site/district-explorer-map";
import { BulletList, FOCUS, LINK, mapsSearch, RowList } from "@/components/site/guide-parts";
import { getPlace } from "@/data/places";
import type { DistrictCategoryKey, DistrictData, DistrictSpot } from "@/lib/data/districts";
import type { DistrictGuide } from "@/lib/data/place-guides";
import { hasRealPhoto, photoUrl, samePlace } from "@/lib/place-photos";
import { fetchDistrictSpotsFromSupabase } from "@/lib/supabase-places-service";

export type DistrictTab = "places" | "food" | "stay" | "map";

const TABS: [DistrictTab, string][] = [
  ["places", "Places"],
  ["food", "Food"],
  ["stay", "Stay"],
  ["map", "Map"],
];

const FILTERS: [DistrictCategoryKey, string][] = [
  ["all", "All"],
  ["tourist-spots", "Sights"],
  ["temples", "Temples"],
  ["hills", "Hills and views"],
  ["falls", "Waterfalls"],
  ["beaches", "Beaches"],
  ["thrift-streets", "Shopping"],
];

const PAGE = 12;

/** One list per district: our own places, then the ones from the database we do not have yet. */
function mergeSpots(own: DistrictSpot[], fromDb: DistrictSpot[]): DistrictSpot[] {
  const out: DistrictSpot[] = [];
  for (const spot of [...own, ...fromDb]) {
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
  tab,
  onTab,
}: {
  district: DistrictData;
  guides: DistrictGuide[];
  tab: DistrictTab;
  onTab: (tab: DistrictTab) => void;
}) {
  const db = useQuery({
    queryKey: ["district-spots", district.slug],
    queryFn: () => fetchDistrictSpotsFromSupabase(district.slug),
    staleTime: 10 * 60_000,
  });
  const spots = useMemo(() => mergeSpots(district.spots, db.data ?? []), [district.spots, db.data]);
  const [onMap, setOnMap] = useState<string | null>(null);

  const hill = guides.find((g) => g.kind === "hill");
  const hero = [district.heroImage, ...district.spots.map((s) => s.image)].find(hasRealPhoto);
  const name = district.name.replace(/ District/, "");

  const showOnMap = (spot: DistrictSpot) => {
    setOnMap(spot.id);
    onTab("map");
  };

  return (
    <article className="bg-white font-sans text-[#0B1B33]">
      <header className="bg-sky-50">
        <div className="mx-auto grid max-w-6xl items-center gap-8 px-4 pb-10 pt-24 sm:px-6 sm:pt-32 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
          <div>
            <p className="flex items-center gap-2 text-sm text-slate-600">
              <MapPin className="size-4 shrink-0 text-[#0670B8]" aria-hidden />
              {district.region}
            </p>
            <h1 className="mt-2 text-balance text-h1 font-extrabold tracking-tight">{name}</h1>
            <p className="mt-4 max-w-[60ch] text-article text-slate-700">{district.tagline}</p>
          </div>
          {hero && (
            <img
              src={photoUrl(hero)}
              alt={name}
              width={1280}
              height={853}
              fetchPriority="high"
              className="aspect-[16/9] w-full rounded-2xl bg-sky-100 object-cover sm:aspect-[3/2]"
            />
          )}
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-4 pt-8 sm:px-6">
        <div className="grid gap-x-10 gap-y-6 md:grid-cols-3">
          <section>
            <h2 className="text-h3 font-bold">What to see</h2>
            <div className="mt-2">
              <BulletList items={district.overview.famousFor} />
            </div>
          </section>
          <section>
            <h2 className="text-h3 font-bold">When to go</h2>
            <p className="mt-2 text-body text-slate-700">
              {hill?.bestTime ?? district.overview.bestTimeToVisit}
            </p>
          </section>
          <section>
            <h2 className="text-h3 font-bold">How to reach</h2>
            {hill?.gettingThere?.[0] && (
              <p className="mt-2 text-body text-slate-700">
                {hill.gettingThere[0].label}: {hill.gettingThere[0].value}
              </p>
            )}
            <a
              href={`https://www.google.com/maps/dir/?api=1&destination=${district.centerCoords.join(",")}`}
              target="_blank"
              rel="noreferrer"
              className={`mt-1 inline-flex min-h-11 items-center gap-1.5 text-body font-semibold ${LINK}`}
            >
              Directions from where you are <ArrowUpRight className="size-4" aria-hidden />
            </a>
          </section>
        </div>
      </div>

      <div className="sticky top-22 z-20 mt-8 border-y border-sky-100 bg-white">
        <div
          role="tablist"
          aria-label={`${name} guide`}
          className="mx-auto flex max-w-6xl px-2 sm:px-4"
          onKeyDown={(e) => {
            const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
            if (!step) return;
            const at = TABS.findIndex(([key]) => key === tab);
            const next = TABS[(at + step + TABS.length) % TABS.length]![0];
            onTab(next);
            document.getElementById(`tab-${next}`)?.focus();
          }}
        >
          {TABS.map(([key, label]) => (
            <button
              key={key}
              id={`tab-${key}`}
              type="button"
              role="tab"
              aria-selected={tab === key}
              aria-controls="district-panel"
              tabIndex={tab === key ? 0 : -1}
              onClick={() => onTab(key)}
              className={`min-h-12 flex-1 border-b-2 px-3 text-body font-semibold sm:flex-none sm:px-6 ${FOCUS} ${
                tab === key
                  ? "border-[#0670B8] text-[#0670B8]"
                  : "border-transparent text-slate-600 hover:text-[#0670B8]"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div
        id="district-panel"
        role="tabpanel"
        aria-labelledby={`tab-${tab}`}
        className="mx-auto min-h-[24rem] max-w-6xl px-4 py-8 sm:px-6"
      >
        {tab === "places" && (
          <Places
            name={name}
            guides={guides}
            spots={spots}
            loading={db.isPending}
            onMap={showOnMap}
          />
        )}
        {tab === "food" && <Food name={name} spots={spots} guides={guides} />}
        {tab === "stay" && <Stay name={name} />}
        {tab === "map" && (
          <DistrictMap district={district} spots={spots} active={onMap} onActive={setOnMap} />
        )}
      </div>

      <div className="mx-auto max-w-6xl px-4 pb-16 sm:px-6">
        <details className="group border-t border-sky-100 pt-2">
          <summary
            className={`flex min-h-12 cursor-pointer items-center rounded-lg text-h3 font-bold ${FOCUS}`}
          >
            More about {name}
            <ChevronDown className="ml-2 size-5 text-[#0670B8] transition-transform group-open:rotate-180" aria-hidden />
          </summary>
          <div className="grid gap-8 pb-4 pt-2 lg:grid-cols-2">
            <div className="max-w-[65ch] space-y-4 text-body text-slate-700">
              <p>{district.overview.history}</p>
              <p>{district.overview.culture}</p>
            </div>
            {district.adminDetails && (
              <RowList
                rows={[
                  { label: "Headquarters", value: district.adminDetails.headquarters },
                  {
                    label: "Area",
                    value: `${district.adminDetails.areaKm2.toLocaleString("en-IN")} sq km`,
                  },
                  { label: "Taluks", value: district.adminDetails.taluks.join(", ") },
                ]}
              />
            )}
          </div>
        </details>
      </div>
    </article>
  );
}

function Places({
  name,
  guides,
  spots,
  loading,
  onMap,
}: {
  name: string;
  guides: DistrictGuide[];
  spots: DistrictSpot[];
  loading: boolean;
  onMap: (spot: DistrictSpot) => void;
}) {
  const [filter, setFilter] = useState<DistrictCategoryKey>("all");
  const [count, setCount] = useState(PAGE);
  // Food has its own tab.
  const places = spots.filter((s) => s.category !== "food-spots");
  const filters = FILTERS.filter(
    ([key]) => key === "all" || places.some((s) => s.category === key),
  );
  const shown = places.filter((s) => filter === "all" || s.category === filter);

  return (
    <>
      {guides.length > 0 && (
        <section aria-labelledby="full-guides">
          <h2 id="full-guides" className="text-h2 font-bold">
            Full guides
          </h2>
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

      <section aria-labelledby="all-places" className={guides.length > 0 ? "mt-10" : ""}>
        <h2 id="all-places" className="text-h2 font-bold">
          Places in {name}
        </h2>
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
                {label}
              </button>
            ))}
          </div>
        )}
        <ul className="mt-6 grid gap-x-6 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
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
            Show {Math.min(PAGE, shown.length - count)} more
          </button>
        )}
        <p aria-live="polite" className="mt-4 text-sm text-slate-600">
          {loading ? "Loading more places" : ""}
        </p>
      </section>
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
  const [failed, setFailed] = useState(false);
  // Many database places have no page of their own yet.
  const page = getPlace(spot.id) ?? getPlace(spot.name);
  return (
    <li>
      {hasRealPhoto(spot.image) && !failed ? (
        <img
          src={photoUrl(spot.image)}
          alt={spot.name}
          width={640}
          height={427}
          loading="lazy"
          onError={() => setFailed(true)}
          className="aspect-[3/2] w-full rounded-xl bg-sky-100 object-cover"
        />
      ) : (
        <span className="grid aspect-[3/2] w-full place-items-center rounded-xl bg-sky-100 text-sm text-slate-600">
          Photo coming soon
        </span>
      )}
      <h3 className="mt-3 text-body font-bold">
        {page ? (
          <Link to="/place/$slug" params={{ slug: page.slug }} className={LINK}>
            {spot.name}
          </Link>
        ) : (
          spot.name
        )}
      </h3>
      <p className="mt-1 line-clamp-2 text-sm text-slate-600">{spot.tagline}</p>
      <div className="flex gap-5">
        <button
          type="button"
          onClick={() => onMap(spot)}
          aria-label={`Show ${spot.name} on the map`}
          className={`min-h-11 text-sm font-semibold ${LINK}`}
        >
          On the map
        </button>
        <a
          href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${spot.name}, ${district}, Tamil Nadu`)}`}
          target="_blank"
          rel="noreferrer"
          aria-label={`Directions to ${spot.name}`}
          className={`inline-flex min-h-11 items-center text-sm font-semibold ${LINK}`}
        >
          Directions
        </a>
      </div>
    </li>
  );
}

function Food({
  name,
  spots,
  guides,
}: {
  name: string;
  spots: DistrictSpot[];
  guides: DistrictGuide[];
}) {
  const checked = guides.flatMap((g) => g.food ?? []);
  const list = [
    ...checked,
    ...spots
      .filter((s) => s.category === "food-spots" && !checked.some((c) => c.name === s.name))
      .map((s) => ({ name: s.name, text: s.tagline })),
  ];
  return (
    <section aria-labelledby="food">
      <h2 id="food" className="text-h2 font-bold">
        Food in {name}
      </h2>
      {list.length > 0 ? (
        <dl className="mt-5 grid gap-x-10 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((f) => (
            <div key={f.name}>
              <dt className="text-body font-semibold">{f.name}</dt>
              <dd className="mt-1 text-body text-slate-700">{f.text}</dd>
              <dd>
                <a
                  href={mapsSearch(`${f.name}, ${name}, Tamil Nadu`)}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={`Find ${f.name} on Google Maps`}
                  className={`inline-flex min-h-11 items-center text-sm font-semibold ${LINK}`}
                >
                  Find it
                </a>
              </dd>
            </div>
          ))}
        </dl>
      ) : (
        <p className="mt-3 text-body text-slate-700">We have not listed any food places here yet.</p>
      )}
      <MapsLink query={`restaurants in ${name}, Tamil Nadu`} label="All restaurants nearby" />
    </section>
  );
}

function Stay({ name }: { name: string }) {
  return (
    <section aria-labelledby="stay">
      <h2 id="stay" className="text-h2 font-bold">
        Where to stay in {name}
      </h2>
      <p className="mt-3 max-w-[60ch] text-body text-slate-700">
        We have not checked any hotels ourselves yet, so we do not list them. Google Maps shows
        prices, photos and reviews for the dates you choose.
      </p>
      {[
        ["hotels", "Hotels"],
        ["homestays", "Homestays"],
        ["resorts", "Resorts"],
      ].map(([query, label]) => (
        <MapsLink key={query} query={`${query} in ${name}, Tamil Nadu`} label={label!} />
      ))}
    </section>
  );
}

function MapsLink({ query, label }: { query: string; label: string }) {
  return (
    <a
      href={mapsSearch(query)}
      target="_blank"
      rel="noreferrer"
      className={`mr-3 mt-6 inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-sky-200 px-5 text-button font-semibold text-[#0670B8] hover:bg-sky-50 ${FOCUS}`}
    >
      {label} <ArrowUpRight className="size-4" aria-hidden />
      <span className="sr-only">on Google Maps</span>
    </a>
  );
}

function DistrictMap({
  district,
  spots,
  active,
  onActive,
}: {
  district: DistrictData;
  spots: DistrictSpot[];
  active: string | null;
  onActive: (id: string | null) => void;
}) {
  // The map library needs the browser, so nothing is drawn on the server.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const select = useMemo(() => (spot: DistrictSpot | null) => spot && onActive(spot.id), [onActive]);
  return (
    <div className="isolate h-[70vh] min-h-96 overflow-hidden rounded-2xl border border-sky-100 bg-sky-50">
      {mounted && (
        <DistrictExplorerMap
          spots={spots}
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
