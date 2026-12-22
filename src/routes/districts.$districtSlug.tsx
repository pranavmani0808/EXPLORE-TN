import { createFileRoute, notFound, redirect } from "@tanstack/react-router";
import { AppShell } from "@/components/site/app-shell";
import { DistrictView, type DistrictTab } from "@/components/site/district-view";
import { NotFoundPage, notFoundHead } from "@/components/site/not-found-page";
import { getDistrictBySlug } from "@/lib/data/districts";
import { fetchDistrictSpotsFromSupabase } from "@/lib/supabase-places-service";

const TABS: DistrictTab[] = ["places", "food", "stay", "map"];

export const Route = createFileRoute("/districts/$districtSlug")({
  validateSearch: (search: Record<string, unknown>): { tab?: DistrictTab } => {
    const tab = TABS.find((t) => t === search["tab"]);
    return tab && tab !== "places" ? { tab } : {};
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
    const { getDistrictGuides } = await import("@/lib/data/place-guides");
    return {
      guides: getDistrictGuides(district.slug),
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
  const { slug, spots, guides } = Route.useLoaderData();
  const { tab = "places" } = Route.useSearch();
  const navigate = Route.useNavigate();
  return (
    <AppShell>
      <DistrictView
        key={slug}
        district={{ ...getDistrictBySlug(slug)!, spots }}
        guides={guides}
        tab={tab}
        onTab={(next) =>
          navigate({
            search: next === "places" ? {} : { tab: next },
            replace: true,
            resetScroll: false,
          })
        }
      />
    </AppShell>
  );
}
