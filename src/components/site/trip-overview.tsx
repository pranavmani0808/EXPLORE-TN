import { useQuery } from "@tanstack/react-query";
import { addDays, format } from "date-fns";
import { Droplets, Navigation, Wind } from "lucide-react";
import type { Plan } from "@/components/site/trip-chat-planner";
import { TAMIL_NADU_DISTRICTS, type DistrictSpot } from "@/lib/data/districts";
import { realHours } from "@/lib/day-plan";
import { fetchAbout, fetchForecast } from "@/lib/trip-overview";

const HEADING = "font-display text-xl font-bold text-slate-900";

/** About the place, counts, weather and one featured attraction and restaurant. Parts without real data are left out. */
export function TripOverview({ plan, firstDay }: { plan: Plan; firstDay: Date | null }) {
  const { destination, days, restaurants, markets } = plan;
  const stops = days.flat();
  // A state has no centre, so use the weather where the trip starts.
  const at = destination.centre ?? { lat: stops[0].latitude, lng: stops[0].longitude };

  const about = useQuery({
    queryKey: ["about-destination", destination.name],
    queryFn: () => fetchAbout(destination),
    staleTime: Infinity,
  });
  const forecast = useQuery({
    queryKey: ["trip-forecast", at.lat, at.lng],
    queryFn: () => fetchForecast(at.lat, at.lng),
    staleTime: 60 * 60_000,
  });
  const dates = days.map((_, i) => format(addDays(firstDay ?? new Date(), i), "yyyy-MM-dd"));
  const weather = forecast.data?.filter((w) => dates.includes(w.date));

  const local = destination.district
    ? TAMIL_NADU_DISTRICTS[destination.district]?.overview
    : undefined;
  const attraction = best(stops);
  const restaurant = best(restaurants);
  const counts = [
    [stops.length, "Attractions"],
    [days.length, days.length === 1 ? "Day" : "Days"],
    [restaurants.length, "Restaurants nearby"],
    [markets.length, "Markets nearby"],
  ] as const;

  return (
    <div className="@container mb-10 space-y-8">
      {(about.data || local) && (
        <section>
          <h3 className={HEADING}>About {destination.name}</h3>
          {about.data && (
            <p className="mt-2 text-sm leading-relaxed text-slate-700">
              {about.data.text}{" "}
              <a
                href={about.data.url}
                target="_blank"
                rel="noreferrer"
                className="font-semibold text-sky-700 hover:underline"
              >
                From Wikipedia
              </a>
            </p>
          )}
          {local && (
            <dl className="mt-3 space-y-1.5 text-sm text-slate-700">
              {(
                [
                  ["Famous for", local.famousFor.join(", ")],
                  ["Culture", local.culture],
                  ["Best time to visit", local.bestTimeToVisit],
                ] as const
              ).map(([label, value]) => (
                <div key={label}>
                  <dt className="inline font-semibold text-slate-900">{label}: </dt>
                  <dd className="inline">{value}</dd>
                </div>
              ))}
            </dl>
          )}
        </section>
      )}

      <section>
        <h3 className={HEADING}>Trip summary</h3>
        <dl className="mt-3 grid grid-cols-2 gap-2 @lg:grid-cols-4">
          {counts
            .filter(([n]) => n > 0)
            .map(([n, label]) => (
              <div
                key={label}
                className="flex flex-col-reverse rounded-2xl bg-sky-50 p-3 text-center"
              >
                <dt className="text-xs font-semibold text-slate-700">{label}</dt>
                <dd className="font-display text-2xl font-black text-sky-800">{n}</dd>
              </div>
            ))}
        </dl>
      </section>

      <section>
        <h3 className={HEADING}>Weather outlook</h3>
        {!firstDay && (
          <p className="mt-1 text-sm text-slate-600">
            From today. Set a start date to see the weather for your trip.
          </p>
        )}
        {forecast.isPending ? (
          <p className="mt-2 text-sm text-slate-600">Loading the forecast...</p>
        ) : !weather ? (
          <p className="mt-2 text-sm text-slate-600">The forecast could not be loaded.</p>
        ) : (
          <>
            {weather.length > 0 && (
              <ul className="mt-3 grid grid-cols-2 gap-2 @lg:grid-cols-4">
                {weather.map((w) => (
                  <li
                    key={w.date}
                    className="rounded-2xl border border-slate-200 p-3 text-sm text-slate-700"
                  >
                    <p className="font-bold text-slate-900">
                      {format(new Date(`${w.date}T00:00`), "EEE d MMM")}
                    </p>
                    <p className="font-semibold">
                      {w.min}°C to {w.max}°C
                    </p>
                    <p>{w.sky}</p>
                    <p className="mt-1 flex items-center gap-1 text-xs">
                      <Droplets className="size-3.5 text-sky-600" aria-hidden />
                      <span className="sr-only">Humidity</span> {w.humidity}%
                    </p>
                    <p className="flex items-center gap-1 text-xs">
                      <Wind className="size-3.5 text-sky-600" aria-hidden />
                      <span className="sr-only">Wind</span> {w.wind} km/h
                    </p>
                  </li>
                ))}
              </ul>
            )}
            {weather.length < days.length && (
              <p className="mt-2 text-sm text-slate-600">
                {weather.length ? "The other days have" : "These dates have"} no forecast yet. It
                covers only the next 16 days.
              </p>
            )}
          </>
        )}
      </section>

      <div className="grid gap-3 @lg:grid-cols-2">
        {attraction && <Featured title="Featured attraction" place={attraction} />}
        {restaurant && <Featured title="Featured restaurant" place={restaurant} food />}
      </div>
    </div>
  );
}

/** Highest rated among places with checked hours; the rest carry a default rating. */
const best = (places: DistrictSpot[]) =>
  [...places].sort(
    (a, b) => Number(!!realHours(b)) - Number(!!realHours(a)) || b.rating - a.rating,
  )[0] as DistrictSpot | undefined;

function Featured({
  title,
  place,
  food = false,
}: {
  title: string;
  place: DistrictSpot;
  food?: boolean;
}) {
  const hours = realHours(place);
  return (
    <section className="break-inside-avoid rounded-2xl border border-slate-200 p-4 text-sm text-slate-700">
      <h3 className="font-bold text-sky-800">{title}</h3>
      <p className="mt-1 font-display text-lg font-bold text-slate-900">{place.name}</p>
      <p className="mt-1">{place.description}</p>
      {food && hours && (
        <>
          <p className="mt-2">
            <span className="font-semibold text-slate-900">Cuisine:</span> {place.categoryLabel}
          </p>
          <p>
            <span className="font-semibold text-slate-900">Specialty:</span>{" "}
            {place.highlights.join(", ")}
          </p>
        </>
      )}
      {hours && (
        <p className="mt-1">
          <span className="font-semibold text-slate-900">Hours:</span> {hours}
        </p>
      )}
      <a
        href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${place.name}, ${place.address}`)}`}
        target="_blank"
        rel="noreferrer"
        aria-label={`View ${place.name} on Maps`}
        className="mt-2 flex w-fit items-center gap-1.5 font-semibold text-sky-700 hover:underline print:hidden"
      >
        <Navigation className="size-4" aria-hidden /> View on Maps
      </a>
    </section>
  );
}
