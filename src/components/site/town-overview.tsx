import { Link } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";
import { useMemo, useState } from "react";
import { Season } from "@/components/site/district-about";
import { DistrictExplorerMap } from "@/components/site/district-explorer-map";
import { LINK } from "@/components/site/guide-parts";
import { AirNow, Notices, WeatherNow } from "@/components/site/live-conditions";
import { NetworkCheck } from "@/components/site/network-check";
import { useT } from "@/hooks/use-lang";
import { DISTRICT_FACTS } from "@/lib/data/district-facts";
import outlineData from "@/lib/data/district-outlines.json";
import { getDistrictBySlug, shortDistrictName, type DistrictSpot } from "@/lib/data/districts";
import { getPlaceGuide } from "@/lib/data/place-guides";
import { TOWN_ABOUT } from "@/lib/data/town-about";
import type { Centre } from "@/lib/destination-places";
import { districtAt } from "@/lib/district-at";

const OUTLINES = outlineData as unknown as Record<string, [number, number][][]>;
const CARD = "rounded-3xl border border-sky-100 bg-white p-5 shadow-sm sm:p-6";
const EPASS = "https://www.tnepass.tn.gov.in/home";

/** Map, live weather and season on the left; history, e-pass and network on the right. */
export function TownOverview({
  name,
  typed,
  centre,
  spots,
}: {
  name: string;
  /** What the visitor searched for: "Ooty" where `name` may be its district. */
  typed: string;
  centre: Centre;
  spots: DistrictSpot[];
}) {
  const t = useT();
  const [active, setActive] = useState<string | null>(null);
  const town = TOWN_ABOUT[typed.toLowerCase()] ?? TOWN_ABOUT[name.toLowerCase()];
  const { lat, lng } = town ?? centre;
  const slug = useMemo(() => districtAt(lat, lng, OUTLINES), [lat, lng]);
  const outline = slug ? OUTLINES[slug] : undefined;
  const facts = slug ? DISTRICT_FACTS[slug] : undefined;
  const district = slug ? shortDistrictName(getDistrictBySlug(slug)!.name) : undefined;
  const found = getPlaceGuide(town?.guide ?? typed.replace(/\s+/g, "-"));
  const guide = found?.kind === "hill" ? found : undefined;
  const inMap = useMemo(
    () =>
      slug ? spots.filter((s) => districtAt(s.latitude, s.longitude, OUTLINES) === slug) : spots,
    [spots, slug],
  );
  const coords = useMemo((): [number, number] => [lat, lng], [lat, lng]);

  const history = guide?.history ?? town?.history;
  const source = guide ? undefined : town?.source;
  const climate = town?.climate ?? facts?.climate;
  const heightM = town?.climate ? town.climateHeightM : facts?.climateHeightM;
  const needsPass = guide?.notices.some((n) => n.title === "E-pass needed");

  return (
    <section
      aria-label={t("About {town}", { town: name })}
      className="grid gap-6 pt-8 lg:grid-cols-2"
    >
      <div className="min-w-0 space-y-6">
        <div className={CARD}>
          <h3 className="text-h3 font-bold">
            {district ? t("{district} district on the map", { district }) : t("On the map")}
          </h3>
          <div className="isolate mt-4 h-96 overflow-hidden rounded-2xl border border-sky-100 bg-sky-50">
            <DistrictExplorerMap
              spots={inMap}
              {...(outline ? { outline } : {})}
              centerCoords={coords}
              defaultZoom={10}
              selectedCategory="all"
              activeSpotId={active}
              onSelectSpot={(s) => setActive(s?.id ?? null)}
              className="size-full"
            />
          </div>
        </div>
        <div className={CARD}>
          <WeatherNow lat={lat} lng={lng} />
        </div>
        {climate && heightM != null && (
          <div className={CARD}>
            <h3 className="mb-2 text-h3 font-bold">{t("Season and climate")}</h3>
            <Season climate={climate} heightM={heightM} narrow />
          </div>
        )}
      </div>
      <div className="min-w-0 space-y-6">
        {(history || facts) && (
          <div className={CARD}>
            <h3 className="text-h3 font-bold">
              {history
                ? t("History of {town}", { town: name })
                : t("History of {district} district", { district: district! })}
            </h3>
            <div className="mt-3 max-w-[65ch] space-y-3 text-body text-slate-700">
              {(history ?? [facts!.history]).map((p) => (
                <p key={p}>{p}</p>
              ))}
            </div>
            {town && (
              <>
                <h3 className="mt-6 text-h3 font-bold">{t("Land and location")}</h3>
                <p className="mt-3 max-w-[65ch] text-body text-slate-700">{town.geography}</p>
              </>
            )}
            <p className="mt-3 flex flex-wrap items-center gap-x-6 text-sm">
              {guide ? (
                <Link
                  to="/place/$slug"
                  params={{ slug: guide.slug }}
                  className={`inline-flex min-h-11 items-center font-semibold ${LINK}`}
                >
                  {t("Full guide with sources")}
                </Link>
              ) : (
                <SourceLink href={history ? source! : facts!.source} />
              )}
              {slug && (
                <Link
                  to="/districts/$districtSlug"
                  params={{ districtSlug: slug }}
                  className={`inline-flex min-h-11 items-center font-semibold ${LINK}`}
                >
                  {t("More about {district} district", { district: district! })}
                </Link>
              )}
            </p>
          </div>
        )}
        {guide && guide.notices.length > 0 && <Notices notices={guide.notices} />}
        {town && !needsPass && (
          <div className={CARD}>
            <h3 className="text-h3 font-bold">{t("E-pass")}</h3>
            <p className="mt-2 text-body text-slate-700">
              {t(
                "We found no e-pass rule for {town} on 23 December 2026. Ooty, Kodaikanal and Valparai need one. Rules can change, so check before you leave.",
                { town: name },
              )}
            </p>
            <a
              href={EPASS}
              target="_blank"
              rel="noreferrer"
              className={`inline-flex min-h-11 items-center gap-1 text-sm font-semibold ${LINK}`}
            >
              {t("Official e-pass site")} <ArrowUpRight className="size-4" aria-hidden />
            </a>
          </div>
        )}
        <div className={CARD}>
          <NetworkCheck town={name} />
        </div>
        <div className={CARD}>
          <AirNow lat={lat} lng={lng} note={t("A live model estimate, not a roadside sensor.")} />
        </div>
      </div>
    </section>
  );
}

function SourceLink({ href }: { href: string }) {
  const t = useT();
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className={`inline-flex min-h-11 items-center gap-1 font-semibold ${LINK}`}
    >
      {t("Source:")} {t("Wikipedia")} <ArrowUpRight className="size-4" aria-hidden />
    </a>
  );
}
