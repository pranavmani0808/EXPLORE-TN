import { queryOptions, useQuery } from "@tanstack/react-query";
import type { InterestKey } from "./interests";

export const SITE_COUNTS_PATH = "/api/v1/site-counts";

/** Travel stories stay out of the menus until there are this many approved ones. */
export const MIN_STORIES = 3;

export interface SiteCounts {
  /** Places in Tamil Nadu; the database also has some in the neighbouring states. */
  places: number;
  /** Places in the database for each interest. */
  interests: Record<InterestKey, number>;
  /** Approved stories in the database. */
  stories: number;
}

const siteCounts = queryOptions({
  queryKey: ["site-counts"],
  queryFn: async (): Promise<SiteCounts> => {
    const res = await fetch(SITE_COUNTS_PATH);
    if (!res.ok) throw new Error("Counts did not load");
    return res.json();
  },
  staleTime: 60 * 60_000,
});

/** Undefined until loaded, so a page never shows a made-up number. */
export const useSiteCounts = () => useQuery(siteCounts).data;

export const useShowStories = () => (useSiteCounts()?.stories ?? 0) >= MIN_STORIES;
