import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { AppShell } from "@/components/site/app-shell";
import { useT } from "@/hooks/use-lang";
import type { Trail } from "@/lib/data/trails";

const DESCRIPTION =
  "Navagraha, Arupadai Veedu and Pancha Bhoota temple trails planned around opening hours, with ghat roads and train trips in Tamil Nadu.";

export const Route = createFileRoute("/trails/")({
  loader: async () => {
    const { TRAILS } = await import("@/lib/data/trails");
    return TRAILS.map((x) => ({
      slug: x.slug,
      title: x.title,
      badge: x.badge,
      description: x.description,
      kind: x.kind,
      count: x.kind === "road" ? x.stops.length : x.stations.length,
    }));
  },
  head: () => ({
    meta: [
      { title: "Temple, road and train trails in Tamil Nadu — ExploreTN" },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: "Temple, road and train trails in Tamil Nadu" },
      { property: "og:description", content: DESCRIPTION },
    ],
  }),
  component: TrailsPage,
});

const isTemple = (x: { badge: Trail["badge"] }) => x.badge === "Temple trail";

function TrailsPage() {
  const t = useT();
  const trails = Route.useLoaderData();
  const groups = [
    [
      "Temple trails",
      "Each one can be planned into days that fit the temples' opening hours, by car or by bus and train.",
      trails.filter(isTemple),
    ],
    ["Roads and trains", "", trails.filter((x) => !isTemple(x))],
  ] as const;
  return (
    <AppShell>
      <div className="mx-auto max-w-6xl space-y-12 px-4 pb-16 pt-28 text-slate-900 sm:px-6">
        <h1 className="max-w-3xl font-display text-3xl font-extrabold tracking-tight sm:text-5xl">
          {t("Trails in Tamil Nadu")}
        </h1>
        {groups.map(([title, intro, list]) => (
          <section key={title} aria-label={t(title)}>
            <h2 className="font-display text-2xl font-bold">{t(title)}</h2>
            {intro && <p className="mt-1 max-w-2xl text-slate-700">{t(intro)}</p>}
            <ul className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {list.map((x) => (
                <li
                  key={x.slug}
                  className="relative flex flex-col rounded-3xl border border-slate-200 bg-white p-5 focus-within:ring-2 focus-within:ring-sky-700 hover:border-sky-400"
                >
                  <h3 className="text-lg font-bold leading-snug">
                    <Link
                      to="/trails/$slug"
                      params={{ slug: x.slug }}
                      className="after:absolute after:inset-0 focus-visible:outline-none"
                    >
                      {t(x.title)}
                    </Link>
                  </h3>
                  <p className="mt-2 flex-1 text-sm text-slate-700">{t(x.description)}</p>
                  <p className="mt-4 flex items-center gap-2 text-sm font-semibold text-sky-800">
                    {t(x.kind === "road" ? "{n} stops" : "{n} stations", { n: x.count })}
                    <ArrowRight className="size-4" aria-hidden />
                  </p>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </AppShell>
  );
}
