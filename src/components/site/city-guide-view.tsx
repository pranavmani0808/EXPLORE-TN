import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowUpRight, Building2, Car } from "lucide-react";
import { FOCUS, LINK, PHONE_ROW } from "@/components/site/guide-parts";
import { PlaceTile } from "@/components/site/place-tile";
import { useT } from "@/hooks/use-lang";
import type { CityPage, CityTile } from "@/lib/city-page";
import { CITY_GUIDES, type CityArea, type CityGuide } from "@/lib/data/city-guides";
import { useContent, type TaTexts } from "@/lib/localize";
import { CITY_THEMES, type CityTheme } from "@/lib/page-groups";

/** An area shows this many cards until its button is pressed. */
const FEW = 8;

/** The city guide: areas one under the other, tabs that filter them by theme, and day trips. */
export function CityGuideView({
  source,
  page,
  ta,
}: {
  source: CityGuide;
  page: CityPage;
  ta: TaTexts;
}) {
  const t = useT();
  const guide = useContent(ta)(source);
  const [theme, setTheme] = useState<CityTheme | null>(null);
  const all = [...page.areas.flat(), ...page.elsewhere];
  const fits = (p: CityTile) => !theme || p.themes.includes(theme);
  const themes = CITY_THEMES.filter(([key]) => all.some((p) => p.themes.includes(key)));
  const areas: { area?: CityArea; tiles: CityTile[] }[] = [
    ...guide.areas.map((area, i) => ({ area, tiles: (page.areas[i] ?? []).filter(fits) })),
    { tiles: page.elsewhere.filter(fits) },
  ].filter((a) => a.tiles.length);

  return (
    <article className="bg-white font-sans text-[#0B1B33]">
      <header className="bg-[#0B2A4A] text-white">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 pb-10 pt-24 sm:px-8 sm:pt-32 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:items-end">
          <div>
            <p className="flex items-center gap-2 text-sm font-semibold text-sky-200">
              <Building2 className="size-4" aria-hidden /> {t("City guide")}
            </p>
            <h1 className="mt-2 font-display text-h1 font-extrabold tracking-tight">
              {t(guide.name)}
            </h1>
            <p className="mt-4 max-w-[55ch] text-article text-white/90">{t(guide.summary)}</p>
            <ul className="mt-6 flex flex-wrap gap-2">
              {CITY_GUIDES.filter((c) => c.slug !== guide.slug).map((c) => (
                <li key={c.slug}>
                  <Link
                    to="/city/$slug"
                    params={{ slug: c.slug }}
                    className="inline-flex min-h-10 items-center rounded-full border border-white/40 px-4 text-sm font-semibold hover:bg-white hover:text-[#0B2A4A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                  >
                    {t(c.name)}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          {page.photo && (
            <figure>
              <img
                src={page.photo.url}
                alt=""
                width={1280}
                height={720}
                fetchPriority="high"
                className="aspect-video w-full rounded-3xl bg-slate-800 object-cover"
              />
              <figcaption className="mt-2 text-caption text-white/80">
                {t("Photo")}:{" "}
                <a
                  href={page.photo.source}
                  target="_blank"
                  rel="noreferrer"
                  className="hover:underline"
                >
                  {page.photo.author || t("Wikimedia Commons")}
                </a>
                {page.photo.license && `, ${page.photo.license}`}
              </figcaption>
            </figure>
          )}
        </div>
      </header>

      <div className="sticky top-22 z-20 border-b border-sky-100 bg-white">
        <div
          role="group"
          aria-label={t("Show a theme")}
          className="mx-auto flex max-w-7xl gap-1 overflow-x-auto px-2 [scrollbar-width:none] sm:px-6"
        >
          {[[null, "All areas"] as const, ...themes].map(([key, label]) => (
            <button
              key={label}
              type="button"
              aria-pressed={theme === key}
              onClick={() => setTheme(key)}
              className={`min-h-13 shrink-0 border-b-[3px] px-3 text-sm font-bold sm:px-4 ${FOCUS} ${
                theme === key
                  ? "border-[#0670B8] text-[#0670B8]"
                  : "border-transparent text-slate-600 hover:text-[#0670B8]"
              }`}
            >
              {t(label)}
            </button>
          ))}
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 pb-16 sm:px-8">
        {areas.map(({ area, tiles }, i) => (
          <Area key={`${area?.name ?? "more"}-${theme}`} n={i + 1} area={area} tiles={tiles} />
        ))}

        {page.trips.length > 0 && (
          <section aria-labelledby="trips" className="mt-14 rounded-[2rem] bg-sky-50 p-5 sm:p-8">
            <h2 id="trips" className="flex items-center gap-3 font-display text-h2 font-bold">
              <Car className="size-6 text-[#0670B8]" aria-hidden />
              {t("Day trips from {town}", { town: guide.name })}
            </h2>
            <ul className="-mx-5 mt-5 flex snap-x gap-4 overflow-x-auto px-5 pb-3 sm:-mx-8 sm:px-8">
              {page.trips.map((p) => (
                <PlaceTile
                  key={p.slug}
                  tile={p}
                  className="w-64 shrink-0 snap-start"
                  note={
                    p.roadKm
                      ? t("{km} km by road", { km: p.roadKm })
                      : t("{km} km in a straight line", { km: p.straightKm })
                  }
                />
              ))}
            </ul>
          </section>
        )}

        <p className="mt-10 flex flex-wrap items-center gap-x-5 text-caption text-slate-600">
          {t("Sources")}:
          {guide.sources.map((s) => (
            <a
              key={s.url}
              href={s.url}
              target="_blank"
              rel="noreferrer"
              className={`inline-flex min-h-11 items-center gap-1 ${LINK}`}
            >
              {t(s.label)} <ArrowUpRight className="size-3" aria-hidden />
            </a>
          ))}
        </p>
      </div>
    </article>
  );
}

function Area({ n, area, tiles }: { n: number; area: CityArea | undefined; tiles: CityTile[] }) {
  const t = useT();
  const [all, setAll] = useState(false);
  const id = `area-${n}`;
  return (
    <section
      aria-labelledby={id}
      className="grid gap-5 border-b border-sky-100 py-10 lg:grid-cols-[17rem_minmax(0,1fr)] lg:gap-10"
    >
      <div>
        <p aria-hidden className="text-sm font-bold tabular-nums text-[#0670B8]">
          {String(n).padStart(2, "0")}
        </p>
        <h2 id={id} className="mt-1 text-balance font-display text-h2 font-bold">
          {t(area?.name) ?? t("Elsewhere in the city")}
        </h2>
        {area && (
          <>
            <p className="mt-3 text-body text-slate-700">{t(area.text)}</p>
            <a
              href={area.source}
              target="_blank"
              rel="noreferrer"
              className={`inline-flex min-h-11 items-center gap-1 text-caption ${LINK}`}
            >
              {t("Source:")} {t("Wikipedia")} <ArrowUpRight className="size-3" aria-hidden />
            </a>
          </>
        )}
      </div>
      <div className="min-w-0">
        <ul
          className={`grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 ${all ? "" : PHONE_ROW}`}
        >
          {(all ? tiles : tiles.slice(0, FEW)).map((p) => (
            <PlaceTile key={p.slug} tile={p} />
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
      </div>
    </section>
  );
}
