import type { CategoryPage } from "@/lib/category-pages";
import { districtSlugOf, loadTiles, type Tile } from "@/lib/place-tiles";
import { HILL_GUIDES } from "@/lib/data/place-guides/hills";
import { PHOTOS } from "@/lib/data/place-guides/photos";

/** The places of one category page. Hill stations with a full guide lead their list. */
export async function categoryTiles(page: CategoryPage): Promise<Tile[]> {
  const all = await loadTiles();
  const listed = all.filter((t) => page.cats.includes(t.kind));
  if (page.slug !== "hill-stations") return listed;
  const guides = HILL_GUIDES.map((g): Tile => {
    const stored = all.find((t) => t.slug === g.slug || g.aliases?.includes(t.slug));
    return {
      slug: g.slug,
      name: g.name,
      nameTa: stored?.nameTa,
      image: (g.photo && PHOTOS[g.photo]?.url) || stored?.image || "",
      kind: "hill",
      district: districtSlugOf(
        g.where
          .split(",")
          .at(-1)!
          .trim()
          .replace(/ district$/i, ""),
      ),
      lat: g.lat,
      lng: g.lng,
    };
  });
  const own = new Set(HILL_GUIDES.flatMap((g) => [g.slug, ...(g.aliases ?? [])]));
  return [...guides, ...listed.filter((t) => !own.has(t.slug))];
}
