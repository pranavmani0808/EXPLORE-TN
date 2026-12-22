import { createFileRoute, notFound, redirect } from "@tanstack/react-router";
import { AppShell } from "@/components/site/app-shell";
import { NotFoundPage, notFoundHead } from "@/components/site/not-found-page";
import { TrailView } from "@/components/site/trail-view";
import { getTrail, MOVED_TRAILS } from "@/lib/data/trails";
import { orderStopsByRoad } from "@/lib/order-stops";
import { CHENNAI } from "@/lib/road-route";

export const Route = createFileRoute("/trails/$slug")({
  loader: async ({ params }) => {
    const moved = MOVED_TRAILS[params.slug];
    if (moved) throw redirect({ to: "/trails/$slug", params: { slug: moved }, statusCode: 301 });
    const trail = getTrail(params.slug);
    if (!trail) throw notFound();
    if (trail.kind === "rail") {
      return {
        trail,
        stops: trail.stations.map((s) => ({ ...s, label: s.code, slug: undefined, image: "" })),
      };
    }
    const { findPlace, photoOf } = await import("@/lib/place-page");
    const found = await Promise.all(
      trail.stops.map(async ({ slug, label }) => {
        // A stop only the database knows is left out while the database is down.
        const p = await findPlace(slug).catch(() => undefined);
        if (!p) return undefined;
        const { name, nameTa, district, state, latitude, longitude, tagline } = p;
        const image = (await photoOf(p))?.url ?? "";
        return { slug, label, name, nameTa, district, state, latitude, longitude, tagline, image };
      }),
    );
    const stops = found
      .filter((s) => !!s)
      .map((s) => ({ ...s, lat: s.latitude, lng: s.longitude }));
    return { trail, stops: orderStopsByRoad(stops, { lat: CHENNAI[0], lng: CHENNAI[1] }) };
  },
  head: ({ loaderData }) => {
    if (!loaderData) return notFoundHead("Trail not found");
    const { title, description } = loaderData.trail;
    return {
      meta: [
        { title: `${title} — ExploreTN` },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
      ],
    };
  },
  component: TrailPage,
  notFoundComponent: () => <NotFoundPage title="Trail not found" />,
});

function TrailPage() {
  const { trail, stops } = Route.useLoaderData();
  return (
    <AppShell>
      <TrailView key={trail.slug} trail={trail} stops={stops} />
    </AppShell>
  );
}
