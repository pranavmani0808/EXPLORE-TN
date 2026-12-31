import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ChevronDown, Compass } from "lucide-react";
import { FOCUS, PHONE_ROW } from "@/components/site/guide-parts";
import { PlaceTile } from "@/components/site/place-tile";
import { WorshipChips } from "@/components/site/worship-chips";
import { useT } from "@/hooks/use-lang";
import { CATEGORY_PAGES, groupByRegion, type CategoryPage } from "@/lib/category-pages";
import { findDistrictMeta, shortDistrictName } from "@/lib/data/district-hqs";
import type { Tile } from "@/lib/place-tiles";
import { findWorship, type WorshipKey } from "@/lib/worship";

/** A region shows this many cards until its button is pressed. */
const FEW = 9;

const districtName = (slug: string) =>
  shortDistrictName(findDistrictMeta(slug)?.name ?? slug.replace(/-/g, " "));

/** The category page: a district filter at the side and the places under region headings, north to south. */
export function CategoryView({
  page,
  tiles,
  district,
  worship,
  onDistrict,
  onWorship,
}: {
  page: CategoryPage;
  tiles: Tile[];
  district: string | undefined;
  worship: WorshipKey | undefined;
  onDistrict: (slug: string | undefined) => void;
  onWorship: (key: WorshipKey | undefined) => void;
}) {
  const t = useT();
  const kind = findWorship(worship)?.kind;
  const ofKind = useMemo(() => tiles.filter((p) => !kind || p.kind === kind), [tiles, kind]);
  const districts = useMemo(() => {
    const count = new Map<string, number>();
    for (const p of ofKind) if (p.district) count.set(p.district, (count.get(p.district) ?? 0) + 1);
    // A shared link can name a district with none of these places.
    if (district && !count.has(district)) count.set(district, 0);
    return [...count]
      .map(([slug, n]) => ({ slug, n, name: districtName(slug) }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [ofKind, district]);
  const groups = useMemo(
    () =>
      groupByRegion(
        page,
        ofKind.filter((p) => !district || p.district === district),
      ),
    [page, ofKind, district],
  );
  const total = groups.reduce((n, g) => n + g.tiles.length, 0);

  return (
    <div className="bg-white font-sans text-[#0B1B33]">
      <header className="border-b border-sky-100 bg-gradient-to-b from-sky-100/80 to-white">
        <div className="mx-auto max-w-7xl px-4 pb-8 pt-24 sm:px-8 sm:pt-32">
          <h1 className="font-display text-h1 font-extrabold tracking-tight">{t(page.title)}</h1>
          <p className="mt-3 max-w-[60ch] text-article text-slate-700">{t(page.intro)}</p>
          <nav
            aria-label={t("Categories")}
            className="-mx-4 mt-6 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0"
          >
            {CATEGORY_PAGES.map((c) => (
              <Link
                key={c.slug}
                to="/category/$slug"
                params={{ slug: c.slug }}
                search={district ? { district } : {}}
                aria-current={c.slug === page.slug ? "page" : undefined}
                className={`inline-flex min-h-10 shrink-0 items-center rounded-full border px-4 text-sm font-semibold ${FOCUS} ${
                  c.slug === page.slug
                    ? "border-[#0670B8] bg-[#0670B8] text-white"
                    : "border-sky-200 bg-white text-[#0670B8] hover:bg-sky-50"
                }`}
              >
                {t(c.title)}
              </Link>
            ))}
          </nav>
        </div>
      </header>

      <div className="mx-auto grid max-w-7xl gap-8 px-4 pb-20 pt-8 sm:px-8 lg:grid-cols-[14rem_minmax(0,1fr)] lg:gap-12">
        <aside aria-label={t("Filter by district")}>
          <label className="block lg:hidden">
            <span className="text-sm font-semibold">{t("District")}</span>
            <span className="relative mt-1 block">
              <select
                value={district ?? ""}
                onChange={(e) => onDistrict(e.target.value || undefined)}
                className={`h-12 w-full appearance-none rounded-2xl border border-sky-200 bg-white pl-4 pr-10 text-body font-semibold ${FOCUS}`}
              >
                <option value="">{t("All districts")}</option>
                {districts.map((d) => (
                  <option key={d.slug} value={d.slug}>
                    {t(d.name)} ({d.n})
                  </option>
                ))}
              </select>
              <ChevronDown
                className="pointer-events-none absolute right-3 top-1/2 size-5 -translate-y-1/2 text-slate-500"
                aria-hidden
              />
            </span>
          </label>
          <div className="sticky top-28 hidden lg:block">
            <h2 className="text-sm font-bold">{t("District")}</h2>
            <ul className="mt-2 max-h-[calc(100vh-11rem)] space-y-0.5 overflow-y-auto pr-1">
              {[{ slug: undefined, name: "All districts", n: ofKind.length }, ...districts].map(
                (d) => (
                  <li key={d.slug ?? "all"}>
                    <button
                      type="button"
                      aria-pressed={district === d.slug}
                      onClick={() => onDistrict(d.slug)}
                      className={`flex min-h-10 w-full items-center justify-between gap-2 rounded-xl px-3 text-left text-sm font-medium text-slate-700 hover:bg-sky-50 aria-pressed:bg-sky-100 aria-pressed:font-bold aria-pressed:text-[#0670B8] ${FOCUS}`}
                    >
                      {t(d.name)} <span className="tabular-nums text-slate-500">{d.n}</span>
                    </button>
                  </li>
                ),
              )}
            </ul>
          </div>
        </aside>

        <div className="min-w-0">
          <p role="status" className="text-sm font-medium text-slate-600">
            {district
              ? t("{n} places in {district}", { n: total, district: t(districtName(district)) })
              : t("{n} places, north to south", { n: total })}
          </p>
          {page.slug === "worship" && (
            <WorshipChips value={worship} onChange={onWorship} className="mt-3" />
          )}
          {groups.map((g) => (
            <RegionSection key={`${g.region}-${district}-${worship}`} {...g} />
          ))}
          {!total && (
            <div className="mt-8 rounded-3xl border border-sky-100 bg-sky-50 p-8 text-body">
              <p>
                {t("We have no places of this kind in {district} yet.", {
                  district: t(districtName(district ?? "")),
                })}
              </p>
              <button
                type="button"
                onClick={() => onDistrict(undefined)}
                className={`mt-3 min-h-11 font-semibold text-[#0670B8] hover:underline ${FOCUS}`}
              >
                {t("Show all districts")}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function RegionSection({ region, tiles }: { region: string; tiles: Tile[] }) {
  const t = useT();
  const [all, setAll] = useState(false);
  const id = region.toLowerCase().replace(/[^a-z]+/g, "-");
  return (
    <section aria-labelledby={id} className="mt-8 border-l-2 border-sky-200 pl-5 sm:pl-7">
      <h2 id={id} className="relative font-display text-h2 font-bold">
        <span
          aria-hidden
          className="absolute -left-[2.05rem] top-1/2 grid size-6 -translate-y-1/2 place-items-center rounded-full bg-[#0670B8] text-white sm:-left-[2.55rem]"
        >
          <Compass className="size-3.5" />
        </span>
        {t(region)}{" "}
        <span className="text-body font-semibold tabular-nums text-slate-500">{tiles.length}</span>
      </h2>
      <ul className={`mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3 ${all ? "" : PHONE_ROW}`}>
        {(all ? tiles : tiles.slice(0, FEW)).map((p) => (
          <PlaceTile key={p.slug} tile={p} note={t(p.state ?? districtName(p.district))} />
        ))}
      </ul>
      {!all && tiles.length > FEW && (
        <button
          type="button"
          onClick={() => setAll(true)}
          className={`mt-4 min-h-11 rounded-xl border border-sky-200 px-5 text-button font-semibold text-[#0670B8] hover:bg-sky-50 ${FOCUS}`}
        >
          {t("Show {n} more", { n: tiles.length - FEW })}
        </button>
      )}
    </section>
  );
}
