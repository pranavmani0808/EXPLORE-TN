import { createFileRoute, notFound, redirect } from "@tanstack/react-router";
import { AppShell } from "@/components/site/app-shell";
import { DistrictView } from "@/components/site/district-view";
import { NotFoundPage, notFoundHead } from "@/components/site/not-found-page";
import { getDistrictBySlug } from "@/lib/data/districts";
import { hasRealPhoto } from "@/lib/place-photos";
import { fetchDistrictSpotsFromSupabase } from "@/lib/supabase-places-service";

/** The page had tabs once; old links to one scroll to that part of the page. */
const TABS = ["places", "food", "stay", "map"];

export const Route = createFileRoute("/districts/$districtSlug")({
  validateSearch: (search: Record<string, unknown>): { tab?: string } => {
    const tab = TABS.find((t) => t === search["tab"]);
    return tab ? { tab } : {};
  },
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
    const [{ getDistrictGuides }, { DISTRICT_FACTS }, outlines, { photoOf }, spots] =
      await Promise.all([
        import("@/lib/data/place-guides"),
        import("@/lib/data/district-facts"),
        import("@/lib/data/district-outlines.json"),
        import("@/lib/place-page"),
        fetchDistrictSpotsFromSupabase(district.slug),
      ]);
    const image = [district.heroImage, ...spots.map((s) => s.image)].find(hasRealPhoto);
    return {
      facts: DISTRICT_FACTS[district.slug]!,
      outline: (outlines.default as unknown as Record<string, [number, number][][]>)[
        district.slug
      ]!,
      photo: image ? await photoOf({ image }) : undefined,
      guides: getDistrictGuides(district.slug),
      slug: district.slug,
      name: district.name,
      spots,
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
  const { slug, spots, guides, facts, outline, photo } = Route.useLoaderData();
  const { tab } = Route.useSearch();
  return (
    <AppShell>
      <DistrictView
        key={slug}
        district={{ ...getDistrictBySlug(slug)!, spots }}
        guides={guides}
        facts={facts}
        outline={outline}
        photo={photo}
        scrollTo={tab}
      />
    </AppShell>
  );
}
