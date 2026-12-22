import { createFileRoute, notFound, redirect } from "@tanstack/react-router";
import { AppShell } from "@/components/site/app-shell";
import { DistrictView } from "@/components/site/district-view";
import { NotFoundPage, notFoundHead } from "@/components/site/not-found-page";
import { getDistrictBySlug } from "@/lib/data/districts";
import { fetchDistrictSpotsFromSupabase } from "@/lib/supabase-places-service";

export const Route = createFileRoute("/districts/$districtSlug")({
  loader: async ({ params }) => {
    const district = getDistrictBySlug(params.districtSlug);
    if (!district) throw notFound();
    // One address per district: /districts/trichy goes to /districts/tiruchirappalli.
    if (district.slug !== params.districtSlug) {
      throw redirect({
        to: "/districts/$districtSlug",
        params: { districtSlug: district.slug },
        statusCode: 301,
      });
    }
    return {
      slug: district.slug,
      name: district.name,
      spots: await fetchDistrictSpotsFromSupabase(district.slug),
    };
  },
  head: ({ loaderData }) =>
    loaderData
      ? {
          meta: [
            { title: `Places to visit in ${loaderData.name} — ExploreTN` },
            {
              name: "description",
              content: `Temples, hills, food and other places in ${loaderData.name}, on a map.`,
            },
            { property: "og:title", content: `Places to visit in ${loaderData.name}` },
            {
              property: "og:description",
              content: `Temples, hills, food and other places in ${loaderData.name}, on a map.`,
            },
          ],
        }
      : notFoundHead("District not found"),
  component: DistrictPage,
  notFoundComponent: () => <NotFoundPage title="District not found" />,
});

function DistrictPage() {
  const { slug, spots } = Route.useLoaderData();
  return (
    <AppShell>
      <DistrictView key={slug} district={{ ...getDistrictBySlug(slug)!, spots }} />
    </AppShell>
  );
}
