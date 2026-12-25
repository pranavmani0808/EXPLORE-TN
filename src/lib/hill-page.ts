import { TOWN_ABOUT } from "@/lib/data/town-about";
import type { HillCategory, HillGuide, HillSpot } from "@/lib/data/place-guides/types";
import { haversineKm } from "@/lib/geo-radius";
import { loadTiles, type Tile } from "@/lib/place-tiles";
import { foldName } from "@/lib/tn-places";

/** Groups of the "what to see" cards. */
export const SEE_GROUPS = [
  ["viewpoints", "View points"],
  ["lakes", "Lakes"],
  ["waterfalls", "Falls"],
  ["gardens", "Gardens"],
  ["more", "More to see"],
] as const;

export type SeeGroup = (typeof SEE_GROUPS)[number][0];

export interface SeeCard {
  group: SeeGroup;
  /** Missing when the spot has no page of its own yet. */
  tile?: Tile;
  spot?: HillSpot;
  km?: number;
}

const GROUP_OF_KIND: Record<string, SeeGroup> = {
  viewpoint: "viewpoints",
  hill: "viewpoints",
  lake: "lakes",
  falls: "waterfalls",
  park: "gardens",
};

const NEAR_KM = 25;

/** The guide's own spots, linked to their pages, and the other sights we list close by. */
export async function hillPage(guide: HillGuide) {
  const town = Object.values(TOWN_ABOUT).find((a) => a.guide === guide.slug);
  const near = (await loadTiles().catch(() => [] as Tile[]))
    .map((tile) => ({
      tile,
      km: Math.round(haversineKm(guide.lat, guide.lng, tile.lat, tile.lng)),
    }))
    .filter(({ tile, km }) => km <= NEAR_KM * 1.6 && tile.slug !== guide.slug)
    .sort((a, b) => a.km - b.km);
  const used = new Set<string>();
  const cards: SeeCard[] = [];
  const add = (key: HillCategory, group: SeeGroup) => {
    for (const spot of guide.spots[key] ?? []) {
      const name = foldName(spot.name.replace(/\(.*\)/, ""));
      const page = near.find(
        ({ tile }) =>
          !used.has(tile.slug) &&
          (spot.slug
            ? tile.slug === spot.slug
            : [foldName(tile.name), foldName(tile.name.replace(/\(.*\)|&.*/g, ""))].some(
                (n) => n === name || (n.length > 7 && (n.startsWith(name) || name.startsWith(n))),
              )),
      );
      if (page) used.add(page.tile.slug);
      cards.push({ group, spot, ...page });
    }
  };
  add("viewpoints", "viewpoints");
  add("lakes", "lakes");
  add("waterfalls", "waterfalls");
  add("gardens", "gardens");
  add("culture", "more");
  add("wildlife", "more");
  for (const { tile, km } of near) {
    const group = GROUP_OF_KIND[tile.kind];
    if (group && km <= NEAR_KM && !used.has(tile.slug)) cards.push({ group, tile, km });
  }
  return {
    cards,
    climate: guide.climate ?? town?.climate,
    climateHeightM: guide.climate ? guide.climateHeightM : town?.climateHeightM,
  };
}

export type HillPage = Awaited<ReturnType<typeof hillPage>>;
