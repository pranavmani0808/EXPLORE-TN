import { createFileRoute, notFound, redirect } from "@tanstack/react-router";
import { AppShell } from "@/components/site/app-shell";
import { NotFoundPage, notFoundHead } from "@/components/site/not-found-page";
import { PlaceGuideView } from "@/components/site/place-guide-view";
import { taFor } from "@/lib/localize";
import { currentSlug } from "@/lib/place-redirects";
import { breadcrumbs, placeLd, snippet } from "@/lib/structured-data";

export const Route = createFileRoute("/place/$slug")({
  loader: async ({ params }) => {
    const slug = currentSlug(params.slug);
    const move = (to: string) =>
      redirect({ to: "/place/$slug", params: { slug: to }, statusCode: 301 });
    if (slug !== params.slug) throw move(slug);

    const { districtForSlug, findPlace, nearbyPlaces, photoOf } = await import("@/lib/place-page");
    const { getPlaceGuide } = await import("@/lib/data/place-guides");
    const district = districtForSlug(slug);
    if (district) {
      throw redirect({
        to: "/districts/$districtSlug",
        params: { districtSlug: district },
        statusCode: 301,
      });
    }
    const named = getPlaceGuide(slug);
    if (named && named.slug !== slug) throw move(named.slug);
    const place = await findPlace(slug);
    if (!place) throw notFound();
    if (place.slug !== params.slug && !named) throw move(place.slug);
    const guide = named ?? getPlaceGuide(place.slug);
    const [nearby, photo, { storedRoadKm }, hill, ta] = await Promise.all([
      nearbyPlaces(place),
      photoOf(place, guide),
      import("@/lib/road-km"),
      guide?.kind === "hill"
        ? import("@/lib/hill-page").then((m) => m.hillPage(guide))
        : undefined,
      !guide
        ? {}
        : guide.kind === "hill"
          ? import("@/lib/data/ta/hills").then((m) => taFor(guide, m.HILLS_TA))
          : import("@/lib/data/ta/place-guides").then((m) => taFor(guide, m.PLACE_GUIDE_TA)),
    ]);
    const roadKm = storedRoadKm(place.slug, place.latitude, place.longitude);
    return { place, guide, nearby, photo, roadKm, hill, ta };
  },
  head: ({ loaderData }) => {
    if (!loaderData) return notFoundHead("Place not found");
    const { place, guide, photo } = loaderData;
    const title = !guide
      ? [place.name, place.district].filter(Boolean).join(", ")
      : guide.kind === "hill"
        ? `${guide.name} travel guide: best time, weather, safety, places`
        : `${guide.name}: history, timings, what it is famous for`;
    const summary = guide?.summary ?? place.story;
    const where = [place.district, place.state ?? "Tamil Nadu"].filter(Boolean).join(", ");
    const description = snippet(
      summary || `${place.name} in ${where}: photo, location on the map, directions and places nearby.`,
    );
    const name = guide?.name ?? place.name;
    return {
      meta: [
        { title: `${title} — ExploreTN` },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        ...(photo ? [{ property: "og:image", content: photo.url }] : []),
        placeLd(place, { name, description: summary || description, image: photo?.url }),
        breadcrumbs([
          ["Places", "/places"],
          [name, `/place/${encodeURIComponent(place.slug)}`],
        ]),
      ],
    };
  },
  component: PlacePage,
  notFoundComponent: () => <NotFoundPage title="Place not found" />,
});

function PlacePage() {
  const { place, guide, nearby, photo, roadKm, hill, ta } = Route.useLoaderData();
  return (
    <AppShell>
      <PlaceGuideView
        key={place.slug}
        place={place}
        guide={guide}
        nearby={nearby}
        photo={photo}
        roadKm={roadKm}
        hill={hill}
        ta={ta}
      />
    </AppShell>
  );
}
