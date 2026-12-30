import { createFileRoute, notFound, redirect } from "@tanstack/react-router";
import { AppShell } from "@/components/site/app-shell";
import { CityGuideView } from "@/components/site/city-guide-view";
import { NotFoundPage, notFoundHead } from "@/components/site/not-found-page";
import { SITE_URL } from "@/lib/site-url";
import { breadcrumbs, ldJson } from "@/lib/structured-data";

export const Route = createFileRoute("/city/$slug")({
  loader: async ({ params }) => {
    const { findCity } = await import("@/lib/data/city-guides");
    const guide = findCity(params.slug);
    if (!guide) throw notFound();
    if (guide.slug !== params.slug)
      throw redirect({ to: "/city/$slug", params: { slug: guide.slug }, statusCode: 301 });
    const [{ cityPage }, { CITY_TA }, { taFor }] = await Promise.all([
      import("@/lib/city-page"),
      import("@/lib/data/ta/cities"),
      import("@/lib/localize"),
    ]);
    return { guide, page: await cityPage(guide), ta: taFor(guide, CITY_TA) };
  },
  head: ({ loaderData }) => {
    if (!loaderData) return notFoundHead("City guide not found");
    const { guide, page } = loaderData;
    const title = `${guide.name} city guide: areas, food, beaches and day trips`;
    return {
      meta: [
        { title: `${title} — ExploreTN` },
        { name: "description", content: guide.summary },
        { property: "og:title", content: title },
        { property: "og:description", content: guide.summary },
        ...(page.photo ? [{ property: "og:image", content: page.photo.url }] : []),
        ldJson({
          "@type": "TouristDestination",
          name: `${guide.name}, Tamil Nadu`,
          description: guide.summary,
          url: `${SITE_URL}/city/${guide.slug}`,
        }),
        breadcrumbs([
          ["Districts", "/districts"],
          [guide.name, `/city/${guide.slug}`],
        ]),
      ],
    };
  },
  component: CityRoute,
  notFoundComponent: () => <NotFoundPage title="City guide not found" />,
});

function CityRoute() {
  const { guide, page, ta } = Route.useLoaderData();
  return (
    <AppShell>
      <CityGuideView key={guide.slug} source={guide} page={page} ta={ta} />
    </AppShell>
  );
}
