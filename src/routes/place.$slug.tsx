import { createFileRoute, notFound } from "@tanstack/react-router";
import { AppShell } from "@/components/site/app-shell";
import { PlaceGuideView } from "@/components/site/place-guide-view";
import { PlaceNotFound } from "@/components/site/place-not-found";
import { SimplePlaceView } from "@/components/site/simple-place-view";
import { getPlace } from "@/data/places";

export const Route = createFileRoute("/place/$slug")({
  loader: async ({ params }) => {
    const place = getPlace(params.slug);
    if (!place) throw notFound();
    // Temples, historical places and hill stations have a detailed, sourced guide.
    const { getPlaceGuide, getRelatedGuides } = await import("@/lib/data/place-guides");
    const guide = getPlaceGuide(params.slug) ?? getPlaceGuide(place.slug);
    return { place, guide, related: guide ? getRelatedGuides(guide) : [] };
  },
  head: ({ loaderData }) => {
    if (!loaderData) {
      return { meta: [{ title: "Place not found — ExplorerTN" }, { name: "robots", content: "noindex" }] };
    }
    const { place, guide } = loaderData;
    if (guide) {
      const title =
        guide.kind === "hill"
          ? `${guide.name} travel guide: best time, weather, safety, places`
          : `${guide.name}: history, timings, what it is famous for`;
      return {
        meta: [
          { title: `${title} — ExplorerTN` },
          { name: "description", content: guide.summary },
          { property: "og:title", content: title },
          { property: "og:description", content: guide.summary },
        ],
      };
    }
    return {
      meta: [
        { title: `${place.name}, ${place.district} — ExplorerTN` },
        { name: "description", content: place.tagline },
        { property: "og:title", content: `${place.name} — ExplorerTN` },
        { property: "og:description", content: place.tagline },
      ],
    };
  },
  component: PlacePage,
  notFoundComponent: PlaceMissing,
});

function PlacePage() {
  const { place, guide, related } = Route.useLoaderData();
  return (
    <AppShell>
      {guide ? (
        <PlaceGuideView key={guide.slug} guide={guide} related={related} place={place} />
      ) : (
        <SimplePlaceView key={place.slug} place={place} />
      )}
    </AppShell>
  );
}

function PlaceMissing() {
  const { slug } = Route.useParams();
  return (
    <AppShell>
      <PlaceNotFound key={slug} slug={slug} />
    </AppShell>
  );
}
