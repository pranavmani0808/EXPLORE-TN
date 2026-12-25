import { haversineKm } from "./geo-radius";

/** Cards in one row of a place grid on a wide screen. */
const ROW = 3;
const FAR_KM = 150;

interface Spot {
  latitude: number;
  longitude: number;
}

/**
 * The nearest places of the same kind outside a short list, enough to fill its one row. Empty when the
 * list fills a row by itself. `slugOf` names the page of a place, so no page shows twice, and `kindOf`
 * the heading it belongs under.
 */
export function nearbyFill<T extends Spot>(
  shown: T[],
  all: T[],
  slugOf: (p: T) => string,
  kindOf: (p: T) => string | undefined,
): (T & { fillKm: number })[] {
  const first = shown[0];
  if (!first || shown.length >= ROW) return [];
  const seen = new Set(shown.map(slugOf));
  const out: (T & { fillKm: number })[] = [];
  const candidates = all
    .filter((p) => kindOf(p) === kindOf(first) && p.latitude && p.longitude)
    .map((p) => ({
      ...p,
      fillKm: Math.round(
        haversineKm(first.latitude, first.longitude, p.latitude, p.longitude),
      ),
    }))
    .filter((p) => p.fillKm <= FAR_KM)
    .sort((a, b) => a.fillKm - b.fillKm);
  for (const p of candidates) {
    if (shown.length + out.length === ROW) break;
    if (seen.has(slugOf(p))) continue;
    seen.add(slugOf(p));
    out.push(p);
  }
  return out;
}

/** Only on screens where the row has room for it: two cards from 640 px, three from 1024 px. */
export const fillClass = (index: number) => (index === 1 ? "hidden sm:flex" : "hidden lg:flex");
