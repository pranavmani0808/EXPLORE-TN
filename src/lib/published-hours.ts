import { getPlaceGuide } from "./data/place-guides";
import { TEMPLE_HOURS, type TempleHours } from "./data/temple-hours";

/** The published opening hours of a place, from its guide or the list of temple hours. */
export function publishedHours(
  slug: string,
): (Pick<TempleHours, "rows"> & Partial<TempleHours>) | undefined {
  const guide = getPlaceGuide(slug);
  if (guide && guide.kind !== "hill" && guide.timings.length) return { rows: guide.timings };
  return TEMPLE_HOURS[slug];
}
