import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { AppShell } from "@/components/site/app-shell";
import { DistrictView, type DistrictTab } from "@/components/site/district-view";
import { FOCUS } from "@/components/site/guide-parts";
import { getAllDistrictsList, getDistrictBySlug } from "@/lib/data/districts";

const DISTRICT_TABS: DistrictTab[] = ["places", "food", "stay", "map"];


export const Route = createFileRoute("/districts/$districtSlug")({
  validateSearch: (search: Record<string, unknown>): { tab?: DistrictTab } => {
    const tab = DISTRICT_TABS.find((t) => t === search["tab"]);
    return tab && tab !== "places" ? { tab } : {};
  },
  loader: async ({ params }) => {
    const district = getDistrictBySlug(params.districtSlug);
    if (!district) throw notFound();
    // The checked temple, heritage and hill station guides of this district.
    const { getDistrictGuides } = await import("@/lib/data/place-guides");
    return { guides: getDistrictGuides(district.slug) };
  },
  head: ({ params }) => {
    const district = getDistrictBySlug(params.districtSlug);
    if (!district) {
      return {
        meta: [
          { title: "District not found — ExplorerTN" },
          { name: "robots", content: "noindex" },
        ],
      };
    }
    return {
      meta: [
        { title: `${district.title} | ExplorerTN` },
        { name: "description", content: district.tagline },
        { property: "og:title", content: district.title },
        { property: "og:description", content: district.tagline },
      ],
    };
  },
  component: DistrictPage,
  notFoundComponent: DistrictNotFound,
});

function DistrictPage() {
  const { districtSlug } = Route.useParams();
  const { tab = "places" } = Route.useSearch();
  const { guides } = Route.useLoaderData();
  const navigate = Route.useNavigate();
  const district = getDistrictBySlug(districtSlug);
  if (!district) return <DistrictNotFound />;
  return (
    <AppShell>
      <DistrictView
        key={district.slug}
        district={district}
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

function DistrictNotFound() {
  return (
    <AppShell>
      <div className="mx-auto min-h-[70vh] max-w-4xl px-4 pb-20 pt-32 font-sans text-[#0B1B33] sm:px-6 sm:pt-40">
        <h1 className="text-h1 font-extrabold tracking-tight">District not found</h1>
        <p className="mt-3 text-article text-slate-700">Choose a Tamil Nadu district.</p>
        <ul className="mt-6 grid gap-x-6 sm:grid-cols-2 lg:grid-cols-3">
          {getAllDistrictsList()
            .sort((a, b) => a.name.localeCompare(b.name))
            .map((d) => (
              <li key={d.slug} className="border-b border-sky-100">
                <Link
                  to="/districts/$districtSlug"
                  params={{ districtSlug: d.slug }}
                  className={`flex min-h-12 items-center rounded-lg text-body font-semibold text-[#0670B8] hover:underline ${FOCUS}`}
                >
                  {d.name}
                </Link>
              </li>
            ))}
        </ul>
      </div>
    </AppShell>
  );
}
