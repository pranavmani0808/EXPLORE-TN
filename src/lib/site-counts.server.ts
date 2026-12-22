import { INTERESTS, type InterestKey } from "./interests";
import type { SiteCounts } from "./site-counts";
import { supabase } from "./supabase-client";
import { loadCatalogue } from "./supabase-places-service";

export async function loadSiteCounts(): Promise<SiteCounts> {
  const [spots, guides] = await Promise.all([
    loadCatalogue(),
    supabase
      .from("guide_posts")
      .select("*", { count: "exact", head: true })
      .eq("status", "approved"),
  ]);
  const interests = Object.fromEntries(
    INTERESTS.map((i) => [
      i.key,
      spots.filter((s) => (i.cats as readonly string[]).includes(s.dbCategory ?? "")).length,
    ]),
  ) as Record<InterestKey, number>;
  // The table is missing until its migration is applied: that is no guides.
  return { interests, guides: guides.error ? 0 : (guides.count ?? 0) };
}
