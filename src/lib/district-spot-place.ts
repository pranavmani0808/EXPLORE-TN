import type { CategoryId, Place } from "@/data/places";
import { getDistanceFromChennai } from "@/lib/utils";
import type { PlaceGuide } from "@/lib/data/place-guides/types";
import { getAllDistrictsDetailed } from "@/lib/data/districts";

const CATEGORY: Record<string, CategoryId> = {
  temples: "spiritual",
  "food-spots": "food",
  hills: "hills",
  falls: "waterfalls",
  beaches: "beaches",
};

type Known = Pick<
  Place,
  "slug" | "name" | "district" | "category" | "image" | "tagline" | "story" | "tips" | "latitude" | "longitude"
>;

/** Fills what nobody has verified with blanks, which the place page shows as "not verified yet". */
function toPlace(known: Known): Place {
  return {
    ...known,
    distanceFromChennai: getDistanceFromChennai(known.latitude, known.longitude) || "",
    difficulty: "Easy",
    bestSeason: "",
    roadCondition: "",
    parking: "",
    entryFee: "",
    timings: "",
    safety: "",
    weather: "",
    nearbyFood: [],
    nearbyFuel: [],
    x: 50,
    y: 50,
    coords: [known.latitude, known.longitude],
  };
}

/** A place that is only listed on a district page, in the shape the place page needs. */
export function getDistrictSpotPlace(slug: string): Place | undefined {
  const q = slug.toLowerCase().trim();
  for (const d of getAllDistrictsDetailed()) {
    const s = d.spots.find(
      (x) => x.id.toLowerCase() === q || x.name.toLowerCase().replace(/[^a-z0-9]+/g, "-") === q,
    );
    if (!s) continue;
    return toPlace({
      slug: s.id,
      name: s.name,
      district: d.name.replace(/\s+District$/i, ""),
      category: CATEGORY[s.category] ?? "photography",
      image: s.image,
      tagline: s.tagline,
      story: s.description,
      tips: s.highlights ?? [],
      latitude: s.latitude,
      longitude: s.longitude,
    });
  }
  return undefined;
}

/** A place that only has a guide. The guide view brings its own text and photo. */
export function placeFromGuide(g: PlaceGuide): Place {
  return toPlace({
    slug: g.slug,
    name: g.name,
    district: g.where.split(",").pop()!.replace(/\s+district$/i, "").trim(),
    category: g.kind === "hill" ? "hills" : "spiritual",
    image: "",
    tagline: g.where,
    story: g.summary,
    tips: [],
    latitude: g.lat,
    longitude: g.lng,
  });
}
