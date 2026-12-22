import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowUpRight, Phone, TriangleAlert } from "lucide-react";
import {
  BulletList,
  FOCUS,
  GuideSection,
  LINK,
  mapsSearch,
  RowList,
} from "@/components/site/guide-parts";
import { PHOTOS } from "@/lib/data/place-guides/photos";
import type { HillCategory, HillGuide, HillSpot } from "@/lib/data/place-guides/types";
import { fetchAirQuality, fetchConditions } from "@/lib/place-conditions";

export const HILL_SECTIONS = [
  ["now", "Right now"],
  ["best-time", "Best time"],
  ["things-to-do", "Things to do"],
  ["traffic", "Traffic"],
  ["safety", "Women's safety"],
  ["getting-there", "Getting there"],
  ["tips", "Tips"],
] as const;

const CATEGORIES: [HillCategory, string][] = [
  ["waterfalls", "Waterfalls"],
  ["trekking", "Trekking"],
  ["viewpoints", "Viewpoints"],
  ["lakes", "Lakes and dams"],
  ["gardens", "Gardens and parks"],
  ["culture", "Culture and history"],
  ["wildlife", "Nature and wildlife"],
  ["food", "Food"],
  ["shopping", "Shopping"],
];

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

export function HillGuideSections({ guide }: { guide: HillGuide }) {
  return (
    <div className="space-y-10">
      <RightNow guide={guide} />
      <BestTime guide={guide} />
      <ThingsToDo guide={guide} />
      <GuideSection id="traffic" title="Traffic and roads">
        <BulletList items={guide.traffic} />
        <a
          href={`https://www.google.com/maps/@${guide.lat},${guide.lng},14z/data=!5m1!1e1`}
          target="_blank"
          rel="noreferrer"
          className={`mt-4 inline-flex min-h-11 items-center gap-1.5 text-button font-semibold ${LINK}`}
        >
          See live traffic on Google Maps <ArrowUpRight className="size-4" aria-hidden />
        </a>
      </GuideSection>
      <GuideSection id="safety" title="Women's safety">
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-14">
          <div>
            <BulletList items={guide.safety.local} />
            <h3 className="mt-6 text-h3 font-bold">General advice</h3>
            <p className="mt-1 text-sm text-slate-600">
              Common-sense tips, not from an official source.
            </p>
            <BulletList items={guide.safety.advice} />
          </div>
          <div>
            <h3 className="text-h3 font-bold">Numbers to save</h3>
            <ul className="mt-2 divide-y divide-sky-100">
              {guide.safety.contacts.map((c) => (
                <li key={c.phone}>
                  <a
                    href={`tel:${c.phone.replace(/[^\d+]/g, "")}`}
                    className={`flex min-h-12 items-center justify-between gap-4 rounded-lg text-body hover:bg-sky-50 ${FOCUS}`}
                  >
                    <span className="text-slate-700">{c.label}</span>
                    <span className="flex shrink-0 items-center gap-2 font-semibold text-[#0670B8]">
                      <Phone className="size-4" aria-hidden /> {c.phone}
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </GuideSection>
      <GuideSection id="getting-there" title="Getting there">
        <div className="max-w-2xl">
          <RowList rows={guide.gettingThere} />
        </div>
      </GuideSection>
      <GuideSection id="about" title={`About ${guide.name}`}>
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-14">
          <div className="max-w-[65ch] space-y-4 text-article text-slate-700">
            {guide.history.map((p) => (
              <p key={p}>{p}</p>
            ))}
          </div>
          <RowList rows={guide.facts} />
        </div>
      </GuideSection>
      <GuideSection id="tips" title="Tips for your visit">
        <BulletList items={guide.tips} />
      </GuideSection>
    </div>
  );
}

function RightNow({ guide }: { guide: HillGuide }) {
  const weather = useQuery({
    queryKey: ["guide-weather", guide.slug],
    queryFn: () => fetchConditions(guide.lat, guide.lng),
    staleTime: 10 * 60_000,
    retry: 1,
  });
  const air = useQuery({
    queryKey: ["guide-air", guide.slug],
    queryFn: () => fetchAirQuality(guide.lat, guide.lng),
    staleTime: 10 * 60_000,
    retry: 1,
  });
  const w = weather.data;

  return (
    <GuideSection id="now" title={`${guide.name} right now`}>
      <div className="grid gap-8 lg:grid-cols-2 lg:gap-14">
        <div aria-live="polite">
          <h3 className="text-h3 font-bold">Weather</h3>
          {w ? (
            <>
              <p className="mt-2 flex items-baseline gap-3">
                <span className="text-h1 font-extrabold">{w.now.temp}°C</span>
                <span className="text-body text-slate-700">{w.now.sky}</span>
              </p>
              <p className="mt-1 text-sm text-slate-600">
                Feels like {w.now.feels}°C. Humidity {w.now.humidity}%. Wind {w.now.wind} km/h.
              </p>
              <ul className="mt-5 grid grid-cols-5 gap-2 text-center">
                {w.days.map((d, i) => (
                  <li key={d.date} className="rounded-xl bg-sky-50 px-1 py-3">
                    <p className="text-caption text-slate-600">
                      {i === 0
                        ? "Today"
                        : new Date(`${d.date}T00:00:00Z`).toLocaleDateString("en-IN", {
                            weekday: "short",
                            timeZone: "UTC",
                          })}
                    </p>
                    <p className="mt-1 text-body font-bold">{d.max}°</p>
                    <p className="text-sm text-slate-600">{d.min}°</p>
                    {d.rainChance != null && (
                      <p className="mt-1 text-caption text-[#0670B8]">
                        {d.rainChance}%<span className="sr-only"> chance of rain</span>
                      </p>
                    )}
                  </li>
                ))}
              </ul>
              <p className="mt-2 text-caption text-slate-600">
                High, low and chance of rain. Open-Meteo, as of {w.at}.
              </p>
            </>
          ) : (
            <LoadState failed={weather.isError} retry={() => weather.refetch()} what="weather" />
          )}
        </div>
        <div aria-live="polite">
          <h3 className="text-h3 font-bold">Air quality</h3>
          {air.data ? (
            <>
              <p className="mt-2 flex items-baseline gap-3">
                <span className="text-h1 font-extrabold">{air.data.aqi}</span>
                <span className="text-body text-slate-700">{air.data.level}</span>
              </p>
              <p className="mt-1 text-sm text-slate-600">
                US AQI. Lower is cleaner, and under 50 is good. PM2.5 is {air.data.pm25} and PM10 is{" "}
                {air.data.pm10} µg/m³.
              </p>
              <p className="mt-3 text-body text-slate-700">{air.data.advice}</p>
            </>
          ) : (
            <LoadState failed={air.isError} retry={() => air.refetch()} what="air quality" />
          )}
          <p className="mt-3 text-caption text-slate-600">{guide.air}</p>
        </div>
      </div>

      {guide.notices.length > 0 && (
        <div className="mt-8 rounded-2xl bg-amber-50 p-5">
          <h3 className="flex items-center gap-2 text-h3 font-bold">
            <TriangleAlert className="size-5 text-amber-700" aria-hidden /> Before you leave home
          </h3>
          <dl className="mt-4 grid gap-x-10 gap-y-5 sm:grid-cols-2">
            {guide.notices.map((n) => (
              <div key={n.title}>
                <dt className="text-body font-semibold">{n.title}</dt>
                <dd className="mt-1 text-body text-slate-700">
                  {n.text}
                  {n.url && (
                    <a
                      href={n.url}
                      target="_blank"
                      rel="noreferrer"
                      className={`flex min-h-11 w-fit items-center gap-1 text-sm font-semibold ${LINK}`}
                    >
                      {n.title === "E-pass needed" ? "Get the e-pass" : "Read more"}
                      <ArrowUpRight className="size-3.5" aria-hidden />
                    </a>
                  )}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      )}
    </GuideSection>
  );
}

function LoadState({ failed, retry, what }: { failed: boolean; retry: () => void; what: string }) {
  if (!failed)
    return <p className="mt-2 min-h-40 text-body text-slate-600">Loading live {what}…</p>;
  return (
    <p className="mt-2 text-body text-slate-700">
      Live {what} did not load.{" "}
      <button
        type="button"
        onClick={retry}
        className={`min-h-11 cursor-pointer font-semibold ${LINK}`}
      >
        Try again
      </button>
    </p>
  );
}

function BestTime({ guide }: { guide: HillGuide }) {
  const { bestTime } = guide;
  return (
    <GuideSection id="best-time" title="Best time to visit" intro={bestTime.summary}>
      <div className={bestTime.rainMm ? "grid gap-10 lg:grid-cols-2 lg:gap-14" : ""}>
        {bestTime.rainMm ? (
          <RainChart rain={bestTime.rainMm} best={bestTime.months} name={guide.name} />
        ) : (
          <MonthStrip best={bestTime.months} />
        )}
        <div className={bestTime.rainMm ? "" : "mt-8"}>
          <dl className={`grid gap-x-10 gap-y-5 ${bestTime.rainMm ? "" : "sm:grid-cols-2"}`}>
            {bestTime.seasons.map((s) => (
              <div key={s.title}>
                <dt className="text-body font-semibold">{s.title}</dt>
                <dd className="mt-1 text-body text-slate-700">{s.text}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </GuideSection>
  );
}

function MonthStrip({ best }: { best: number[] }) {
  return (
    <ol className="grid grid-cols-6 gap-1.5 sm:grid-cols-12">
      {MONTHS.map((m, i) => {
        const good = best.includes(i + 1);
        return (
          <li
            key={m}
            className={`rounded-lg py-2 text-center text-sm ${good ? "bg-[#0670B8] font-semibold text-white" : "bg-sky-50 text-slate-600"}`}
          >
            {m.slice(0, 3)}
            <span className="sr-only">{good ? ", best month" : ""}</span>
          </li>
        );
      })}
    </ol>
  );
}

function RainChart({ rain, best, name }: { rain: number[]; best: number[]; name: string }) {
  const [active, setActive] = useState<number | null>(null);
  const max = Math.max(...rain);
  const wettest = rain.indexOf(max);
  const shown = active ?? wettest;
  return (
    <figure>
      <figcaption className="text-body font-semibold">
        Average rain by month
        <span className="block text-sm font-normal text-slate-600" aria-live="polite">
          {MONTHS[shown]}: {rain[shown]} mm{active === null ? ", the wettest month" : ""}
        </span>
      </figcaption>
      <ol className="mt-4 flex h-48 items-stretch gap-0.5" onPointerLeave={() => setActive(null)}>
        {rain.map((mm, i) => {
          const good = best.includes(i + 1);
          return (
            <li key={MONTHS[i]} className="min-w-0 flex-1">
              <button
                type="button"
                aria-label={`${MONTHS[i]}: ${mm} mm${good ? ", good month to visit" : ""}`}
                onPointerEnter={() => setActive(i)}
                onFocus={() => setActive(i)}
                onBlur={() => setActive(null)}
                onClick={() => setActive(i)}
                className={`flex size-full flex-col items-center rounded-md ${active === i ? "bg-sky-50" : ""} ${FOCUS}`}
              >
                <span className="flex w-full flex-1 items-end justify-center border-b border-slate-300">
                  <span
                    className={`w-full max-w-6 rounded-t ${good ? "bg-[#0670B8]" : "bg-[#8CC4EC]"}`}
                    style={{ height: `${Math.max((mm / max) * 100, 2)}%` }}
                  />
                </span>
                <span
                  className={`mt-1.5 text-caption ${good ? "font-bold text-[#0670B8]" : "text-slate-600"}`}
                >
                  <span className="sm:hidden">{MONTHS[i]?.charAt(0)}</span>
                  <span className="hidden sm:inline">{MONTHS[i]?.slice(0, 3)}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ol>
      <p className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-slate-600">
        <span className="flex items-center gap-2">
          <span className="size-3 rounded-sm bg-[#0670B8]" aria-hidden /> Good months for {name}
        </span>
        <span className="flex items-center gap-2">
          <span className="size-3 rounded-sm bg-[#8CC4EC]" aria-hidden /> Other months
        </span>
      </p>
    </figure>
  );
}

function ThingsToDo({ guide }: { guide: HillGuide }) {
  const groups = CATEGORIES.flatMap(([key, label]) => {
    const spots = guide.spots[key];
    return spots?.length ? [{ key, label, spots }] : [];
  });
  const [only, setOnly] = useState<HillCategory | null>(null);
  const visible = groups.filter((g) => !only || g.key === only);
  const chip = (on: boolean) =>
    `inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-4 text-button font-medium transition-colors ${FOCUS} ${
      on
        ? "border-[#0670B8] bg-[#0670B8] text-white"
        : "border-sky-200 bg-white text-[#0670B8] hover:bg-sky-50"
    }`;

  return (
    <GuideSection id="things-to-do" title={`Things to do in ${guide.name}`}>
      <div
        role="group"
        aria-label="Show a category"
        className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-2 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0"
      >
        <button
          type="button"
          aria-pressed={!only}
          onClick={() => setOnly(null)}
          className={chip(!only)}
        >
          All
        </button>
        {groups.map((g) => (
          <button
            key={g.key}
            type="button"
            aria-pressed={only === g.key}
            onClick={() => setOnly(g.key)}
            className={chip(only === g.key)}
          >
            {g.label} <span className="tabular-nums opacity-80">{g.spots.length}</span>
          </button>
        ))}
      </div>
      {guide.spots.trekking && (!only || only === "trekking") && (
        <p className="mt-4 max-w-[65ch] text-sm text-slate-600">
          Forest treks need a booking and an official guide. Check open trails and prices on{" "}
          <a href="https://trektamilnadu.com/" target="_blank" rel="noreferrer" className={LINK}>
            Trek Tamil Nadu
          </a>
          .
        </p>
      )}
      <div className="mt-6 space-y-10">
        {visible.map((g) => (
          <div key={g.key}>
            <h3 className="text-h3 font-bold">{g.label}</h3>
            <ul className="mt-4 grid gap-x-8 gap-y-7 sm:grid-cols-2 lg:grid-cols-3">
              {g.spots.map((s) => (
                <Spot
                  key={s.name}
                  spot={s}
                  town={guide.name}
                  linkable={g.key !== "food" && g.key !== "shopping"}
                />
              ))}
            </ul>
          </div>
        ))}
      </div>
    </GuideSection>
  );
}

function Spot({ spot, town, linkable }: { spot: HillSpot; town: string; linkable: boolean }) {
  const photo = spot.photo ? PHOTOS[spot.photo] : undefined;
  return (
    <li className={photo ? "grid grid-cols-[7rem_minmax(0,1fr)] gap-x-4 sm:block" : "min-w-0"}>
      {photo && (
        <img
          src={photo.url}
          alt={spot.name}
          width={640}
          height={427}
          loading="lazy"
          className="aspect-square w-full rounded-xl bg-sky-100 object-cover sm:mb-3 sm:aspect-[3/2]"
        />
      )}
      <div className="min-w-0">
        <h4 className="text-body font-semibold">{spot.name}</h4>
        <p className="mt-1 text-body text-slate-700">{spot.text}</p>
        {(spot.timings || spot.fee) && (
          <p className="mt-1.5 text-sm text-slate-600">
            {spot.timings && <span className="block">Open: {spot.timings}</span>}
            {spot.fee && <span className="block">Fee: {spot.fee}</span>}
          </p>
        )}
        {linkable && (
          <a
            href={mapsSearch(`${spot.name}, ${town}, Tamil Nadu`)}
            target="_blank"
            rel="noreferrer"
            aria-label={`${spot.name} on Google Maps`}
            className={`inline-flex min-h-11 items-center gap-1 text-sm font-semibold ${LINK}`}
          >
            Open in Maps <ArrowUpRight className="size-3.5" aria-hidden />
          </a>
        )}
        {photo && (
          <p className="truncate text-caption text-slate-600">
            Photo:{" "}
            <a href={photo.source} target="_blank" rel="noreferrer" className={LINK}>
              {photo.author}
            </a>
            , {photo.license}
          </p>
        )}
      </div>
    </li>
  );
}
