import type { CityGuide } from "@/lib/data/city-guides";
import type { CityTheme } from "@/lib/page-groups";
import cityRoads from "@/lib/data/city-road-km.json";
import { haversineKm } from "@/lib/geo-radius";
import { loadTiles, type Tile } from "@/lib/place-tiles";
import { getPlaceGuide } from "@/lib/data/place-guides";
import { photoOf } from "@/lib/place-page";

const DAY_TRIP_KM = 100;
const TRIPS = 12;

const THEME_KINDS: Record<Exclude<CityTheme, "food">, readonly string[]> = {
  beaches: ["beach"],
  shopping: ["market"],
  evening: ["beach", "lake", "park", "viewpoint"],
  heritage: ["temple", "church", "mosque", "heritage", "fort", "museum"],
  parks: ["park", "wildlife"],
};

const themesOf = (t: Tile, guide: CityGuide): CityTheme[] => {
  const themes = (Object.keys(THEME_KINDS) as Exclude<CityTheme, "food">[]).filter((k) =>
    THEME_KINDS[k].includes(t.kind),
  );
  return guide.food.includes(t.slug) ? ["food", ...themes] : themes;
};

export interface CityTile extends Tile {
  themes: CityTheme[];
}

/** The city's places by area, and the places for a day out around it. */
export async function cityPage(guide: CityGuide) {
  const tiles = await loadTiles();
  const from = (t: Tile) => haversineKm(guide.lat, guide.lng, t.lat, t.lng);
  const inCity = tiles
    .filter((t) => !t.state && from(t) <= guide.radiusKm)
    .map((t): CityTile => ({ ...t, themes: themesOf(t, guide) }));
  const areaOf = (t: Tile) =>
    guide.areas
      .map((a, i) => ({ i, km: haversineKm(a.lat, a.lng, t.lat, t.lng) / a.km }))
      .filter((a) => a.km <= 1)
      .sort((a, b) => a.km - b.km)[0]?.i;
  const roads = (cityRoads as Record<string, Record<string, number>>)[guide.slug] ?? {};
  // One of each kind first, so the strip is not only temples.
  const seen = new Map<string, number>();
  const trips = tiles
    .filter((t) => from(t) > guide.radiusKm && from(t) <= DAY_TRIP_KM && t.image)
    .slice(0, 150)
    .map((t, rank) => {
      const nth = seen.get(t.kind) ?? 0;
      seen.set(t.kind, nth + 1);
      return { t, score: nth * 14 + rank - (getPlaceGuide(t.slug) ? 40 : 0) };
    })
    .sort((a, b) => a.score - b.score)
    .slice(0, TRIPS)
    .map(({ t }) => ({ ...t, roadKm: roads[t.slug], straightKm: Math.round(from(t)) }))
    .sort((a, b) => (a.roadKm ?? a.straightKm) - (b.roadKm ?? b.straightKm));
  const cover = tiles.find((t) => t.slug === guide.photoSlug)?.image;
  return {
    areas: guide.areas.map((_, i) => inCity.filter((t) => areaOf(t) === i)),
    elsewhere: inCity.filter((t) => areaOf(t) === undefined),
    trips,
    photo: await photoOf({ image: cover ?? "" }, getPlaceGuide(guide.photoSlug)),
  };
}

export type CityPage = Awaited<ReturnType<typeof cityPage>>;
