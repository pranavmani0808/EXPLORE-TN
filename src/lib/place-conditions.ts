import { WMO } from "./trip-overview";

export interface Conditions {
  /** When Open-Meteo measured this, Indian time: "3:15 pm". */
  at: string;
  now: { temp: number; feels: number; sky: string; humidity: number; wind: number };
  days: { date: string; sky: string; min: number; max: number; rainChance: number | null }[];
}

const get = async (url: string) => {
  const res = await fetch(url, { signal: AbortSignal.timeout(10_000) });
  if (!res.ok) throw new Error(`Request failed: ${res.status}`);
  return res.json();
};

/** Weather right now and for the next seven days, from Open-Meteo. */
export async function fetchConditions(lat: number, lng: number): Promise<Conditions> {
  const { current, daily } = await get(
    `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=Asia%2FKolkata&forecast_days=7`,
  );
  const [hour, minute] = current.time.slice(11, 16).split(":").map(Number);
  return {
    at: `${hour % 12 || 12}:${String(minute).padStart(2, "0")} ${hour < 12 ? "am" : "pm"}`,
    now: {
      temp: Math.round(current.temperature_2m),
      feels: Math.round(current.apparent_temperature),
      sky: WMO[current.weather_code] ?? "Mixed",
      humidity: Math.round(current.relative_humidity_2m),
      wind: Math.round(current.wind_speed_10m),
    },
    days: daily.time.map((date: string, i: number) => ({
      date,
      sky: WMO[daily.weather_code[i]] ?? "Mixed",
      min: Math.round(daily.temperature_2m_min[i]),
      max: Math.round(daily.temperature_2m_max[i]),
      rainChance: daily.precipitation_probability_max?.[i] ?? null,
    })),
  };
}

export interface AirQuality {
  aqi: number;
  pm25: number;
  pm10: number;
  level: string;
  advice: string;
}

/** US EPA index bands. */
const AQI_BANDS: [number, string, string][] = [
  [50, "Good", "Fine for everyone to be outdoors."],
  [100, "Moderate", "Fine for most people. If you are very sensitive to dust, take it easy."],
  [
    150,
    "Unhealthy for sensitive people",
    "Children, older people and anyone with asthma should limit hard exercise.",
  ],
  [200, "Unhealthy", "Keep outdoor exercise short and consider a mask."],
  [300, "Very unhealthy", "Stay indoors as much as you can."],
  [Infinity, "Hazardous", "Avoid going outdoors."],
];

export async function fetchAirQuality(lat: number, lng: number): Promise<AirQuality> {
  const { current } = await get(
    `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${lat}&longitude=${lng}&current=us_aqi,pm2_5,pm10&timezone=Asia%2FKolkata`,
  );
  if (current?.us_aqi == null) throw new Error("No air quality value for this place");
  const aqi = Math.round(current.us_aqi);
  const [, level, advice] = AQI_BANDS.find(([max]) => aqi <= max)!;
  return { aqi, level, advice, pm25: Math.round(current.pm2_5), pm10: Math.round(current.pm10) };
}
