import { INTERESTS, type InterestKey } from "./interests";
import type { SiteCounts } from "./site-counts";
import { supabase } from "./supabase-client";
import { loadCatalogue } from "./supabase-places-service";

export async function loadSiteCounts(): Promise<SiteCounts> {
  const [spots, stories] = await Promise.all([
    loadCatalogue(),
    supabase
      .from("community_posts")
      .select("id", { count: "exact", head: true })
      .eq("kind", "story")
      .eq("status", "approved"),
  ]);
  const interests = Object.fromEntries(
    INTERESTS.map((i) => [
      i.key,
      spots.filter((s) => (i.cats as readonly string[]).includes(s.dbCategory ?? "")).length,
    ]),
  ) as Record<InterestKey, number>;
  return { places: spots.filter((s) => s.state === "Tamil Nadu").length, interests, stories: stories.error ? 0 : (stories.count ?? 0) };
}
