import { createFileRoute, notFound, redirect } from "@tanstack/react-router";
import { AppShell } from "@/components/site/app-shell";
import { NotFoundPage, notFoundHead } from "@/components/site/not-found-page";
import { TrailView } from "@/components/site/trail-view";
import { MOVED_TRAILS } from "@/lib/data/road-trails";
import { breadcrumbs, itemList } from "@/lib/structured-data";

export const Route = createFileRoute("/trails/$slug")({
  loader: async ({ params }) => {
    const moved = MOVED_TRAILS[params.slug];
    if (moved) throw redirect({ to: "/trails/$slug", params: { slug: moved }, statusCode: 301 });
    const [{ getTrail }, { loadTrailStops }] = await Promise.all([
      import("@/lib/data/trails"),
      import("@/lib/trail-stops"),
    ]);
    const trail = getTrail(params.slug);
    if (!trail) throw notFound();
    if (trail.kind === "rail") {
      return {
        trail,
        stops: trail.stations.map((s) => ({ ...s, label: s.code, slug: undefined, image: "" })),
      };
    }
    return { trail, stops: await loadTrailStops(trail) };
  },
  head: ({ loaderData }) => {
    if (!loaderData) return notFoundHead("Trail not found");
    const { title, description, slug } = loaderData.trail;
    const stops = loaderData.stops.flatMap((s) =>
      s.slug ? [{ name: s.name, path: `/place/${s.slug}` }] : [],
    );
    const photo = loaderData.stops.find((s) => s.image?.startsWith("http"))?.image;
    return {
      meta: [
        { title: `${title} — ExploreTN` },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        ...(photo ? [{ property: "og:image", content: photo }] : []),
        ...(stops.length ? [itemList(title, stops)] : []),
        breadcrumbs([[title, `/trails/${slug}`]]),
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
