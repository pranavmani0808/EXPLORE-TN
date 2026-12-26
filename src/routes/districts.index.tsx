import { useT } from "@/hooks/use-lang";
import { useState } from "react";
import { SafeImage } from "@/components/ui/safe-image";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Compass, MapPin, Search, ArrowRight } from "lucide-react";
import { AppShell } from "@/components/site/app-shell";
import { useQuery } from "@tanstack/react-query";
import { getAllDistrictsList } from "@/lib/data/districts";
import { normalizeDistrictSlug, placesCatalogue } from "@/lib/supabase-places-service";

export const Route = createFileRoute("/districts/")({
  head: () => ({
    meta: [
      { title: "Districts of Tamil Nadu — ExploreTN" },
      {
        name: "description",
        content: "Explore places across all 38 districts of Tamil Nadu. From Madurai to Kodaikanal, Nilgiris to Kanyakumari.",
      },
    ],
  }),
  component: DistrictsIndexPage,
});

function DistrictsIndexPage() {
  const t = useT();
  const [search, setSearch] = useState("");
  const allDistricts = getAllDistrictsList();
  const { data: places } = useQuery(placesCatalogue);
  const countOf = (slug: string) =>
    places?.filter((p) => p.district && normalizeDistrictSlug(p.district) === normalizeDistrictSlug(slug)).length;

  const filtered = allDistricts.filter(
    (d) =>
      d.name.toLowerCase().includes(search.toLowerCase()) ||
      d.region.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <AppShell>
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 pt-28 space-y-8 font-sans text-foreground">
        {/* Header */}
        <div className="rounded-3xl border border-border bg-card p-6 sm:p-10 shadow-xl space-y-4">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-sky-500/10 text-sky-700 border border-sky-500/30 text-xs font-mono font-bold">
            <Compass className="size-3.5" /> {t("38 districts")}
          </div>
          <h1 className="text-3xl sm:text-5xl font-extrabold font-serif text-foreground tracking-tight">
            {t("Explore Tamil Nadu by District")}
          </h1>
          <p className="text-sm sm:text-base text-muted-foreground max-w-2xl">
            {t("Pick a district to see its places on a map.")}
          </p>

          <div className="pt-2 max-w-md">
            <div className="relative">
              <Search className="absolute left-3.5 top-3 size-4 text-muted-foreground" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t("Search districts")}
                className="w-full rounded-2xl border border-border bg-background pl-10 pr-4 py-2.5 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-sky-500"
              />
            </div>
          </div>
        </div>

        {/* Districts Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
          {filtered.map((d) => (
            <Link
              key={d.slug}
              to="/districts/$districtSlug"
              params={{ districtSlug: d.slug }}
              className="group relative overflow-hidden rounded-3xl border border-border bg-card p-5 shadow-lg transition-all duration-300 hover:border-sky-500/50 hover:shadow-2xl hover:-translate-y-1 flex flex-col justify-between"
            >
              <div className="space-y-3">
                <div className="relative h-44 w-full overflow-hidden rounded-2xl bg-sky-50">
                  <SafeImage
                    src={d.heroImage}
                    category="heritage"
                    alt={t(d.name)}
                    className="size-full object-cover transition-transform duration-500 group-hover:scale-105"
                    loading="lazy"
                  />
                  <span className="absolute top-3 left-3 rounded-full bg-sky-50 backdrop-blur-md border border-sky-100 px-3 py-1 text-xs font-extrabold text-sky-700">
                    {t(d.region)}
                  </span>
                  {!!countOf(d.slug) && (
                    <span className="absolute top-3 right-3 rounded-full bg-primary px-2.5 py-1 text-xs font-bold text-primary-foreground shadow-md">
                      {t("{n} places", { n: countOf(d.slug) ?? 0 })}
                    </span>
                  )}
                </div>

                <div>
                  <h2 className="font-display text-lg font-bold text-foreground group-hover:text-sky-700 transition-colors">
                    {t(d.name)}
                  </h2>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-border/60 flex items-center justify-between text-xs font-bold text-sky-700 group-hover:text-sky-700">
                <span>{t("View district")}</span>
                <ArrowRight className="size-4 group-hover:translate-x-1 transition-transform" />
              </div>
            </Link>
          ))}
        </div>
      </div>
    </AppShell>
  );
}
