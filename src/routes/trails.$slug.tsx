import { createFileRoute, notFound, redirect } from "@tanstack/react-router";
import { AppShell } from "@/components/site/app-shell";
import { NotFoundPage, notFoundHead } from "@/components/site/not-found-page";
import { TrailView } from "@/components/site/trail-view";
import { getTrail, MOVED_TRAILS } from "@/lib/data/trails";
import { loadTrailStops } from "@/lib/trail-stops";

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
    return { trail, stops: await loadTrailStops(trail) };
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
