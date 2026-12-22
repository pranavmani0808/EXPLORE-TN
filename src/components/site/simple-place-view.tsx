import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, ArrowUpRight, Check, MapPin, Navigation } from "lucide-react";
import { BulletList, FOCUS, GuideSection, LINK, mapsSearch } from "@/components/site/guide-parts";
import { PlaceReviews } from "@/components/site/place-reviews";
import { places, type Place } from "@/data/places";
import { useAuthGuard } from "@/lib/auth-guard-context";
import { getCategoryLabel } from "@/lib/categoryLabels";
import { getDistrictBySlug } from "@/lib/data/districts";
import { getUserVisits, recordPlaceVisit } from "@/lib/explorer-activity";
import { haversine } from "@/lib/live-navigation";
import { fetchConditions } from "@/lib/place-conditions";
import { hasRealPhoto, photoUrl } from "@/lib/place-photos";

/**
 * The page of a place that has no detailed guide yet. It shows what we know (what it is, where it
 * is, what is close by, the weather from Open-Meteo) and says so where nothing has been checked.
 */
export function SimplePlaceView({ place }: { place: Place }) {
  const [photoFailed, setPhotoFailed] = useState(false);
  const photo = hasRealPhoto(place.image) && !photoFailed ? photoUrl(place.image) : null;
  const mapsQuery = `${place.name}, ${place.district}, Tamil Nadu`;
  const districtSlug = place.district.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  const near = `${place.latitude},${place.longitude}`;

  return (
    <article className="bg-white font-sans text-[#0B1B33]">
      <header className="bg-sky-50">
        <div className="mx-auto max-w-6xl px-4 pb-10 pt-24 sm:px-6 sm:pt-32">
          <Link
            to="/places"
            className={`inline-flex min-h-11 items-center gap-2 text-sm font-medium ${LINK}`}
          >
            <ArrowLeft className="size-4" aria-hidden /> All places
          </Link>
          <div className="mt-3 grid items-center gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
            <div>
              <p className="flex items-start gap-2 text-sm text-slate-600">
                <MapPin className="mt-0.5 size-4 shrink-0 text-[#0670B8]" aria-hidden />
                <span>
                  {getCategoryLabel(place.category)} in{" "}
                  {getDistrictBySlug(districtSlug) ? (
                    <Link to="/districts/$districtSlug" params={{ districtSlug }} className={LINK}>
                      {place.district} district
                    </Link>
                  ) : (
                    place.district
                  )}
                </span>
              </p>
              <h1 className="mt-2 text-balance text-h1 font-extrabold tracking-tight">
                {place.name}
              </h1>
              <p className="mt-4 max-w-[60ch] text-article text-slate-700">{place.tagline}</p>
              <div className="mt-6 flex flex-wrap gap-3">
                <a
                  href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(mapsQuery)}`}
                  target="_blank"
                  rel="noreferrer"
                  className={`inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#FFB84D] px-5 text-button font-semibold text-[#0B1B33] transition-colors hover:bg-[#FFA929] ${FOCUS}`}
                >
                  <Navigation className="size-4" aria-hidden /> Get directions
                </a>
                <Link
                  to="/map"
                  search={{ place: place.slug }}
                  className={`inline-flex min-h-11 items-center rounded-xl border border-sky-200 bg-white px-5 text-button font-semibold text-[#0670B8] transition-colors hover:bg-sky-100 ${FOCUS}`}
                >
                  See it on the map
                </Link>
                <Link
                  to="/planner"
                  search={{ destination: place.name }}
                  className={`inline-flex min-h-11 items-center rounded-xl border border-sky-200 bg-white px-5 text-button font-semibold text-[#0670B8] transition-colors hover:bg-sky-100 ${FOCUS}`}
                >
                  Plan a trip here
                </Link>
              </div>
            </div>
            {photo ? (
              <figure>
                <img
                  src={photo}
                  alt={place.name}
                  width={1280}
                  height={853}
                  fetchPriority="high"
                  onError={() => setPhotoFailed(true)}
                  className="aspect-[4/3] w-full rounded-2xl bg-sky-100 object-cover sm:aspect-[3/2]"
                />
                <figcaption className="mt-2 text-caption text-slate-600">
                  <Link to="/legal/photo-credits" className={LINK}>
                    Photo credits
                  </Link>
                </figcaption>
              </figure>
            ) : (
              <p className="grid aspect-[3/2] w-full place-items-center rounded-2xl bg-sky-100 text-body text-slate-600">
                Photo coming soon
              </p>
            )}
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-6xl gap-10 px-4 pb-16 pt-10 sm:px-6 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-14">
        <aside aria-label="Visiting details" className="space-y-8 lg:order-2">
          <div className="rounded-2xl bg-sky-50 p-5">
            <h2 className="text-h3 font-bold">Before you go</h2>
            <dl className="mt-3 divide-y divide-sky-200">
              {["Timings", "Entry fee", "Parking"].map((label) => (
                <div key={label} className="flex justify-between gap-4 py-2.5 text-body">
                  <dt className="text-slate-600">{label}</dt>
                  <dd className="font-semibold">Not verified yet</dd>
                </div>
              ))}
            </dl>
            <a
              href={mapsSearch(mapsQuery)}
              target="_blank"
              rel="noreferrer"
              className={`mt-2 inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold ${LINK}`}
            >
              Check on Google Maps <ArrowUpRight className="size-4" aria-hidden />
            </a>
          </div>
          <WeatherNow place={place} />
          <div>
            <h2 className="text-h3 font-bold">Close by</h2>
            <ul className="mt-1">
              {[
                ["Restaurants", "restaurants"],
                ["Petrol bunks", "petrol bunk"],
                ["Toilets", "public toilet"],
                ["Hospitals", "hospital"],
              ].map(([label, query]) => (
                <li key={query}>
                  <a
                    href={`https://www.google.com/maps/search/${encodeURIComponent(`${query} near ${near}`)}`}
                    target="_blank"
                    rel="noreferrer"
                    className={`inline-flex min-h-11 items-center gap-1.5 text-body ${LINK}`}
                  >
                    {label} <ArrowUpRight className="size-4" aria-hidden />
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </aside>

        <div className="min-w-0 space-y-10 lg:order-1">
          {place.story && (
            <GuideSection id="about" title={`About ${place.name}`}>
              <p className="max-w-[65ch] text-article text-slate-700">{place.story}</p>
            </GuideSection>
          )}
          {place.tips.length > 0 && (
            <GuideSection id="highlights" title="What to see">
              <BulletList items={place.tips} />
            </GuideSection>
          )}
          <Nearby place={place} />
          <PlaceReviews slug={place.slug} name={place.name} />
          <Visited place={place} />
        </div>
      </div>
    </article>
  );
}

function WeatherNow({ place }: { place: Place }) {
  const weather = useQuery({
    queryKey: ["place-weather", place.slug],
    queryFn: () => fetchConditions(place.latitude, place.longitude),
    staleTime: 10 * 60_000,
    retry: 1,
  });
  const now = weather.data?.now;
  return (
    <div aria-live="polite">
      <h2 className="text-h3 font-bold">Weather now</h2>
      {now ? (
        <>
          <p className="mt-2 text-body">
            <span className="text-h2 font-bold">{now.temp}°C</span> {now.sky}
          </p>
          <p className="mt-1 text-sm text-slate-600">
            Humidity {now.humidity}%, wind {now.wind} km/h. From Open-Meteo.
          </p>
        </>
      ) : (
        <p className="mt-2 text-body text-slate-600">
          {weather.isError ? "Weather is not available right now." : "Loading the weather"}
        </p>
      )}
    </div>
  );
}

function Nearby({ place }: { place: Place }) {
  const near = places
    .filter((p) => p.slug !== place.slug && p.name !== place.name)
    .map((p) => ({
      ...p,
      km: haversine([place.latitude, place.longitude], [p.latitude, p.longitude]) / 1000,
    }))
    // Under 200 m apart is nearly always the same place listed twice.
    .filter((p) => p.km > 0.2 && p.km <= 30)
    // Places with a photo first, then nearest.
    .sort((a, b) => Number(hasRealPhoto(b.image)) - Number(hasRealPhoto(a.image)) || a.km - b.km)
    .slice(0, 6);
  if (!near.length) return null;
  return (
    <GuideSection
      id="nearby"
      title="Nearby places"
      intro="Distances are in a straight line. The road is longer."
    >
      <ul className="grid grid-cols-2 gap-x-4 gap-y-6 lg:grid-cols-3">
        {near.map((p) => (
          <li key={p.slug}>
            <Link
              to="/place/$slug"
              params={{ slug: p.slug }}
              className={`group block rounded-xl ${FOCUS}`}
            >
              {hasRealPhoto(p.image) ? (
                <img
                  src={photoUrl(p.image)}
                  alt=""
                  width={640}
                  height={427}
                  loading="lazy"
                  className="aspect-[3/2] w-full rounded-xl bg-sky-100 object-cover"
                />
              ) : (
                <span className="grid aspect-[3/2] w-full place-items-center rounded-xl bg-sky-100 px-2 text-center text-sm text-slate-600">
                  Photo coming soon
                </span>
              )}
              <span className="mt-2 block text-body font-semibold group-hover:text-[#0670B8]">
                {p.name}
              </span>
              <span className="block text-sm text-slate-600">
                {p.km < 1 ? "Less than 1 km" : `${Math.round(p.km)} km`}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </GuideSection>
  );
}

function Visited({ place }: { place: Place }) {
  const { requireAuth } = useAuthGuard();
  const [visited, setVisited] = useState(false);
  useEffect(
    () => setVisited(getUserVisits().some((v) => v.placeSlug === place.slug)),
    [place.slug],
  );
  return (
    <GuideSection
      id="been-here"
      title="Been here?"
      intro="Keep a list of the places you have visited. It is saved on this device."
    >
      <button
        type="button"
        disabled={visited}
        onClick={() =>
          requireAuth(() => {
            const res = recordPlaceVisit(place.slug, place.name, place.district);
            if (res.success || res.isDuplicate) setVisited(true);
          }, `Sign in to log your visit to ${place.name}.`)
        }
        className={`inline-flex min-h-11 items-center gap-2 rounded-xl border border-sky-200 px-5 text-button font-semibold text-[#0670B8] transition-colors enabled:hover:bg-sky-50 disabled:bg-sky-50 ${FOCUS}`}
      >
        {visited && <Check className="size-4" aria-hidden />}
        {visited ? "Visit logged" : "I have been here"}
      </button>
    </GuideSection>
  );
}
