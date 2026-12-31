import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { DISTRICT_DETAILS } from "./data/districts";
import { titleCase } from "./find-destination";
import { findInterest } from "./interests";
import { hasRealPhoto } from "./place-photos";
import { normalizeDistrictSlug, placesCatalogue } from "./supabase-places-service";
import { withPages } from "./town-places";

/** A place as the Map Explorer and the full-screen places window show it. */
export interface ExploreSpot {
  slug: string;
  name: string;
  nameTa?: string | undefined;
  text: string;
  image: string;
  latitude: number;
  longitude: number;
  /** Name of the district, or of the state for places in the neighbouring states. */
  area: string;
  state?: string | undefined;
  category: string;
}

const DISTRICT_BY_SLUG = new Map(
  DISTRICT_DETAILS.map((d) => [normalizeDistrictSlug(d.slug), d.name]),
);

/** Every place with a page, once each, those with a photo first. Undefined while loading. */
export function useExploreSpots(enabled = true) {
  const catalogue = useQuery({ ...placesCatalogue, enabled });
  const spots = useMemo(() => {
    if (!catalogue.data) return undefined;
    const bySlug = new Map<string, ExploreSpot>();
    for (const s of withPages(catalogue.data)) {
      if (bySlug.has(s.pageSlug)) continue;
      const district = s.district ?? "";
      bySlug.set(s.pageSlug, {
        slug: s.pageSlug,
        name: s.name,
        nameTa: s.nameTa,
        text: s.tagline || s.description,
        image: s.image,
        latitude: s.latitude,
        longitude: s.longitude,
        area:
          DISTRICT_BY_SLUG.get(normalizeDistrictSlug(district)) ??
          (district === "around"
            ? (s.state ?? "Tamil Nadu")
            : titleCase(normalizeDistrictSlug(district))),
        state: s.state,
        category: s.dbCategory ?? "",
      });
    }
    const all = [...bySlug.values()];
    return [
      ...all.filter((s) => hasRealPhoto(s.image)),
      ...all.filter((s) => !hasRealPhoto(s.image)),
    ];
  }, [catalogue.data]);
  return { spots, isError: catalogue.isError, refetch: catalogue.refetch };
}

export function filterSpots(
  spots: ExploreSpot[],
  { interest, text = "", area = "" }: { interest?: string; text?: string; area?: string },
) {
  const cats = findInterest(interest)?.cats as readonly string[] | undefined;
  const q = text.trim().toLowerCase();
  return spots.filter(
    (s) =>
      (!cats || cats.includes(s.category)) &&
      (!area || s.area === area) &&
      (!q || `${s.name} ${s.nameTa ?? ""} ${s.area}`.toLowerCase().includes(q)),
  );
}

export const areasOf = (spots: ExploreSpot[]) => [...new Set(spots.map((s) => s.area))].sort();
