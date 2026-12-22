import { useQuery } from "@tanstack/react-query";
import { ArrowUpRight, TriangleAlert } from "lucide-react";
import { LINK } from "@/components/site/guide-parts";
import { useLang, useT } from "@/hooks/use-lang";
import type { HillGuide } from "@/lib/data/place-guides/types";
import { fetchAirQuality, fetchConditions } from "@/lib/place-conditions";

interface At {
  lat: number;
  lng: number;
}

/** Asks again every ten minutes while the page is open. */
const LIVE = { staleTime: 10 * 60_000, refetchInterval: 10 * 60_000, retry: 1 };

export function WeatherNow({ lat, lng }: At) {
  const t = useT();
  const { lang } = useLang();
  const weather = useQuery({
    queryKey: ["weather-now", lat, lng],
    queryFn: () => fetchConditions(lat, lng),
    ...LIVE,
  });
  const w = weather.data;
  return (
    <div aria-live="polite">
      <h3 className="text-h3 font-bold">{t("Weather")}</h3>
      {w ? (
        <>
          <p className="mt-2 flex items-baseline gap-3">
            <span className="text-h1 font-extrabold">{w.now.temp}°C</span>
            <span className="text-body text-slate-700">{t(w.now.sky)}</span>
          </p>
          <p className="mt-1 text-sm text-slate-600">
            {t("Feels like {feels}°C. Humidity {humidity}%. Wind {wind} km/h.", {
              feels: w.now.feels,
              humidity: w.now.humidity,
              wind: w.now.wind,
            })}
          </p>
          <ul className="mt-5 grid grid-cols-4 gap-2 text-center sm:grid-cols-7">
            {w.days.map((d, i) => (
              <li key={d.date} className="rounded-xl bg-sky-50 px-1 py-3">
                <p className="text-caption text-slate-600">
                  {i === 0
                    ? t("Today")
                    : new Date(`${d.date}T00:00:00Z`).toLocaleDateString(
                        lang === "ta" ? "ta-IN" : "en-IN",
                        { weekday: "short", timeZone: "UTC" },
                      )}
                </p>
                <p className="mt-1 text-body font-bold">{d.max}°</p>
                <p className="text-sm text-slate-600">{d.min}°</p>
                {d.rainChance != null && (
                  <p className="mt-1 text-caption text-[#0670B8]">
                    {d.rainChance}%<span className="sr-only"> {t("chance of rain")}</span>
                  </p>
                )}
              </li>
            ))}
          </ul>
          <p className="mt-2 text-caption text-slate-600">
            {t("High, low and chance of rain. Open-Meteo, as of {at}.", { at: w.at })}
          </p>
        </>
      ) : (
        <LoadState failed={weather.isError} retry={() => weather.refetch()} what="weather" />
      )}
    </div>
  );
}

export function AirNow({ lat, lng, note }: At & { note?: string }) {
  const t = useT();
  const air = useQuery({
    queryKey: ["air-now", lat, lng],
    queryFn: () => fetchAirQuality(lat, lng),
    ...LIVE,
  });
  return (
    <div aria-live="polite">
      <h3 className="text-h3 font-bold">{t("Air quality")}</h3>
      {air.data ? (
        <>
          <p className="mt-2 flex items-baseline gap-3">
            <span className="text-h1 font-extrabold">{air.data.aqi}</span>
            <span className="text-body text-slate-700">{t(air.data.level)}</span>
          </p>
          <p className="mt-1 text-sm text-slate-600">
            {t(
              "US AQI. Lower is cleaner, and under 50 is good. PM2.5 is {pm25} and PM10 is {pm10} µg/m³.",
              { pm25: air.data.pm25, pm10: air.data.pm10 },
            )}
          </p>
          <p className="mt-3 text-body text-slate-700">{t(air.data.advice)}</p>
        </>
      ) : (
        <LoadState failed={air.isError} retry={() => air.refetch()} what="air quality" />
      )}
      {note && <p className="mt-3 text-caption text-slate-600">{note}</p>}
    </div>
  );
}

export function Notices({ notices }: { notices: HillGuide["notices"] }) {
  const t = useT();
  return (
    <div className="rounded-2xl bg-amber-50 p-5">
      <h3 className="flex items-center gap-2 text-h3 font-bold">
        <TriangleAlert className="size-5 text-amber-700" aria-hidden /> {t("Before you leave home")}
      </h3>
      <dl className="mt-4 grid gap-x-10 gap-y-5 sm:grid-cols-2">
        {notices.map((n) => (
          <div key={n.title}>
            <dt className="text-body font-semibold">{t(n.title)}</dt>
            <dd className="mt-1 text-body text-slate-700">
              {t(n.text)}
              {n.url && (
                <a
                  href={n.url}
                  target="_blank"
                  rel="noreferrer"
                  className={`flex min-h-11 w-fit items-center gap-1 text-sm font-semibold ${LINK}`}
                >
                  {t(n.title === "E-pass needed" ? "Get the e-pass" : "Read more")}
                  <ArrowUpRight className="size-3.5" aria-hidden />
                </a>
              )}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

function LoadState({ failed, retry, what }: { failed: boolean; retry: () => void; what: string }) {
  const t = useT();
  if (!failed)
    return <p className="mt-2 min-h-40 text-body text-slate-600">{t(`Loading live ${what}…`)}</p>;
  return (
    <p className="mt-2 text-body text-slate-700">
      {t(`Live ${what} did not load.`)}{" "}
      <button
        type="button"
        onClick={retry}
        className={`min-h-11 cursor-pointer font-semibold ${LINK}`}
      >
        {t("Try again")}
      </button>
    </p>
  );
}
