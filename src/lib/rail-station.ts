import data from "./data/rail-stations.json";
import { haversineKm } from "./geo-radius";

export type NearStation = { name: string; nameTa: string; code: string; km: number };

/** Nearest railway station in use, in a straight line. Undefined when none is within 80 km. */
export function nearestStation(lat: number, lng: number): NearStation | undefined {
  let best: NearStation | undefined;
  for (const [name, nameTa, code, sLat, sLng] of data.stations as [
    string,
    string,
    string,
    number,
    number,
  ][]) {
    const km = haversineKm(lat, lng, sLat, sLng);
    if (km <= 80 && km < (best?.km ?? Infinity)) best = { name, nameTa, code, km };
  }
  return best;
}
