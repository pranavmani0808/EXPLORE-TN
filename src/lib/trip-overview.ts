import { haversineKm } from "./geo-radius";
import type { Destination } from "./find-destination";

/** Weather codes used by Open-Meteo. */
export const WMO: Record<number, string> = {
  0: "Clear Sky",
  1: "Mainly Clear",
  2: "Partly Cloudy",
  3: "Overcast",
  45: "Fog",
  48: "Freezing Fog",
  51: "Light Drizzle",
  53: "Drizzle",
  55: "Heavy Drizzle",
  61: "Light Rain",
  63: "Rain",
  65: "Heavy Rain",
  80: "Rain Showers",
  81: "Heavy Showers",
  82: "Violent Showers",
  95: "Thunderstorm",
  96: "Thunderstorm & Hail",
  99: "Thunderstorm & Hail",
};

export type About = { text: string; url: string } | null;

/** The opening of the Wikipedia article on the destination, or null when no article is clearly about it. */
export async function fetchAbout(
  { name, centre }: Destination,
  /** Reads the Tamil Wikipedia instead when given. */
  tamilName?: string,
): Promise<About> {
  // "Salem" alone is a list of towns; "Salem, Tamil Nadu" is the right one.
  for (const title of tamilName ? [tamilName] : [name, `${name}, Tamil Nadu`]) {
    const res = await fetch(
      `https://${tamilName ? "ta" : "en"}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title.replace(/ /g, "_"))}`,
      { signal: AbortSignal.timeout(10_000) },
    );
    if (!res.ok) continue;
    const page = await res.json();
    const at = page.coordinates;
    const near = at && (!centre || haversineKm(centre.lat, centre.lng, at.lat, at.lon) <= 80);
    if (page.type === "standard" && near)
      return { text: page.extract, url: page.content_urls.desktop.page };
  }
  return null;
}

export type DayWeather = {
  date: string;
  sky: string;
  min: number;
  max: number;
  humidity: number;
  wind: number;
};

/** Daily forecast for the next 16 days, the longest Open-Meteo gives. */
export async function fetchForecast(lat: number, lng: number): Promise<DayWeather[]> {
  const res = await fetch(
    `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&daily=weather_code,temperature_2m_max,temperature_2m_min,relative_humidity_2m_mean,wind_speed_10m_max&timezone=Asia%2FKolkata&forecast_days=16`,
    { signal: AbortSignal.timeout(10_000) },
  );
  if (!res.ok) throw new Error(`Forecast failed: ${res.status}`);
  const { daily } = await res.json();
  return daily.time.map((date: string, i: number) => ({
    date,
    sky: WMO[daily.weather_code[i]] ?? "Mixed",
    min: Math.round(daily.temperature_2m_min[i]),
    max: Math.round(daily.temperature_2m_max[i]),
    humidity: Math.round(daily.relative_humidity_2m_mean[i]),
    wind: Math.round(daily.wind_speed_10m_max[i]),
  }));
}
