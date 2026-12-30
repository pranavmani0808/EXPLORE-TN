import { createFileRoute, notFound, redirect } from "@tanstack/react-router";
import { AppShell } from "@/components/site/app-shell";
import { DistrictView } from "@/components/site/district-view";
import { NotFoundPage, notFoundHead } from "@/components/site/not-found-page";
import { taFor } from "@/lib/localize";
import { hasRealPhoto } from "@/lib/place-photos";
import { SITE_URL } from "@/lib/site-url";
import { breadcrumbs, itemList, ldJson, snippet } from "@/lib/structured-data";
import { nearbyFill } from "@/lib/row-fill";
import { loadCatalogue } from "@/lib/supabase-places-service";

/** The page had tabs once; old links to one scroll to that part of the page. */
const TABS = ["places", "food", "stay", "map"];

export const Route = createFileRoute("/districts/$districtSlug")({
  validateSearch: (search: Record<string, unknown>): { tab?: string } => {
    const tab = TABS.find((t) => t === search["tab"]);
    return tab ? { tab } : {};
  },
  loader: async ({ params }) => {
    const [{ getDistrictBySlug }, { cityOfDistrict }] = await Promise.all([
      import("@/lib/data/districts"),
      import("@/lib/data/city-guides"),
    ]);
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
    const [
      { getDistrictGuides },
      { DISTRICT_FACTS },
      { DISTRICT_INTROS },
      { DISTRICT_TA },
      { HILLS_TA },
      { PLACE_GUIDE_TA },
      outlines,
      { photoOf },
      all,
    ] = await Promise.all([
      import("@/lib/data/place-guides"),
      import("@/lib/data/district-facts"),
      import("@/lib/data/district-intros"),
      import("@/lib/data/ta/districts"),
      import("@/lib/data/ta/hills"),
      import("@/lib/data/ta/place-guides"),
      import("@/lib/data/district-outlines.json"),
      import("@/lib/place-page"),
      // The page still works without the database.
      loadCatalogue().catch(() => []),
    ]);
    const spots = all.filter((s) => s.district === district.slug);
    // The nearest places of the same kind in other districts, for kinds with fewer than three here.
    const fill = [...new Set(spots.map((s) => s.category))].flatMap((kind) =>
      nearbyFill(
        spots.filter((s) => s.category === kind),
        all,
        (s) => s.id,
        (s) => s.category,
      ),
    );
    const facts = DISTRICT_FACTS[district.slug]!;
    const intro = DISTRICT_INTROS[district.slug];
    const guides = getDistrictGuides(district.slug);
    const image = [district.heroImage, ...spots.map((s) => s.image)].find(hasRealPhoto);
    return {
      facts,
      intro,
      fill,
      ta: taFor([facts, intro, guides], { ...DISTRICT_TA, ...HILLS_TA, ...PLACE_GUIDE_TA }),
      outline: (outlines.default as unknown as Record<string, [number, number][][]>)[
        district.slug
      ]!,
      photo: image ? await photoOf({ image }) : undefined,
      guides,
      slug: district.slug,
      name: district.name,
      district: { ...district, spots },
      city: cityOfDistrict(district.slug),
      spots,
    };
  },
  head: ({ loaderData }) => {
    if (!loaderData) return notFoundHead("District not found");
    const { slug, facts, spots, photo } = loaderData;
    // People search for "places to visit in Madurai", not "Madurai District".
    const name = loaderData.name.replace(/\s+District$/i, "");
    const title = `Places to visit in ${name}, Tamil Nadu`;
    const known = facts.famousFor.slice(0, 3).join(", ");
    const description = snippet(
      `Places to visit in ${name}${known && `, known for ${known}`}. Temples, hills, food and more, with photos and a map.`,
    );
    return {
      meta: [
        { title: `${title} — ExploreTN` },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        ...(photo ? [{ property: "og:image", content: photo.url }] : []),
        ldJson({
          "@type": "TouristDestination",
          name: `${name}, Tamil Nadu`,
          description,
          url: `${SITE_URL}/districts/${slug}`,
          ...(photo && { image: photo.url }),
        }),
        ...(spots.length
          ? [
              itemList(
                title,
                spots.map((s) => ({ name: s.name, path: `/place/${encodeURIComponent(s.id)}` })),
              ),
            ]
          : []),
        breadcrumbs([
          ["Districts", "/districts"],
          [name, `/districts/${slug}`],
        ]),
      ],
    };
  },
  component: DistrictPage,
  notFoundComponent: () => <NotFoundPage title="District not found" />,
});

function DistrictPage() {
  const { slug, district, city, fill, guides, facts, intro, outline, photo, ta } = Route.useLoaderData();
  const { tab } = Route.useSearch();
  return (
    <AppShell>
      <DistrictView
        key={slug}
        district={district}
        guides={guides}
        facts={facts}
        intro={intro}
        fill={fill}
        ta={ta}
        city={city}
        outline={outline}
        photo={photo}
        scrollTo={tab}
      />
    </AppShell>
  );
}
