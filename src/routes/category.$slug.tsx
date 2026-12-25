import { createFileRoute, notFound, redirect } from "@tanstack/react-router";
import { AppShell } from "@/components/site/app-shell";
import { CategoryView } from "@/components/site/category-view";
import { NotFoundPage, notFoundHead } from "@/components/site/not-found-page";
import { findCategoryPage } from "@/lib/category-pages";
import { getDistrictBySlug, shortDistrictName } from "@/lib/data/districts";
import { breadcrumbs, itemList } from "@/lib/structured-data";
import { findWorship, type WorshipKey } from "@/lib/worship";

export const Route = createFileRoute("/category/$slug")({
  validateSearch: (
    search: Record<string, unknown>,
  ): { district?: string | undefined; worship?: WorshipKey | undefined } => {
    const district = getDistrictBySlug(String(search["district"] ?? ""))?.slug;
    const worship = findWorship(String(search["worship"] ?? ""))?.key;
    return { ...(district && { district }), ...(worship && { worship }) };
  },
  loader: async ({ params }) => {
    const page = findCategoryPage(params.slug);
    if (!page) throw notFound();
    if (page.slug !== params.slug)
      throw redirect({
        to: "/category/$slug",
        params: { slug: page.slug },
        search: (s: object) => s,
        statusCode: 301,
      });
    const { categoryTiles } = await import("@/lib/category-tiles");
    return { slug: page.slug, tiles: await categoryTiles(page) };
  },
  head: ({ loaderData, match }) => {
    if (!loaderData) return notFoundHead("Page not found");
    const page = findCategoryPage(loaderData.slug)!;
    const district = getDistrictBySlug(match.search.district ?? "");
    const where = district ? shortDistrictName(district.name) : "Tamil Nadu";
    const title = `${page.title} in ${where}`;
    const tiles = loaderData.tiles.filter((t) => !district || t.district === district.slug);
    return {
      meta: [
        { title: `${title} — ExploreTN` },
        { name: "description", content: `${title}, grouped by region. ${page.intro}` },
        { property: "og:title", content: title },
        { property: "og:description", content: page.intro },
        itemList(
          title,
          tiles.slice(0, 100).map((t) => ({ name: t.name, path: `/place/${t.slug}` })),
        ),
        breadcrumbs([
          ["Places", "/places"],
          [page.title, `/category/${page.slug}`],
        ]),
      ],
    };
  },
  component: CategoryRoute,
  notFoundComponent: () => <NotFoundPage title="Page not found" />,
});

function CategoryRoute() {
  const { slug, tiles } = Route.useLoaderData();
  const { district, worship } = Route.useSearch();
  const navigate = Route.useNavigate();
  return (
    <AppShell>
      <CategoryView
        key={slug}
        page={findCategoryPage(slug)!}
        tiles={tiles}
        district={district}
        worship={slug === "worship" ? worship : undefined}
        onDistrict={(d) =>
          navigate({ search: (s) => ({ ...s, district: d }), resetScroll: false })
        }
        onWorship={(w) => navigate({ search: (s) => ({ ...s, worship: w }), resetScroll: false })}
      />
    </AppShell>
  );
}
