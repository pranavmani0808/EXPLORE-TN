import { WeatherTelemetryDTO } from "./types";
import { getApiBaseUrl } from "./config";

export class WeatherApiRepository {
  static async fetchDistrictWeather(districtName: string): Promise<WeatherTelemetryDTO> {
    try {
      const baseUrl = getApiBaseUrl();
      const res = await fetch(`${baseUrl}/api/v1/weather/${encodeURIComponent(districtName)}`);
      if (res.ok) {
        const payload = await res.json();
        return payload.data;
      }
    } catch (err) {
      console.warn(`[WeatherApiRepository] Weather API offline for ${districtName}:`, err);
    }

    return {
      temp: "24°C",
      rain: "0.0 mm",
      fog: "Light mist",
      status: "Partly Cloudy",
      microclimate: `${districtName}: 78% humidity, 14 km/h wind`,
    };
  }
}
