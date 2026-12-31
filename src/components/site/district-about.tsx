import { Link } from "@tanstack/react-router";
import { ArrowRight, ArrowUpRight, CalendarDays, Navigation } from "lucide-react";
import type { ReactNode } from "react";
import { FOCUS, LINK, mapsSearch } from "@/components/site/guide-parts";
import { useLang, useT } from "@/hooks/use-lang";
import type { DistrictFacts } from "@/lib/data/district-facts";
import { DISTRICT_DETAILS } from "@/lib/data/districts";
import { eventDateLabel, getEventsForDistrict, hasEnded } from "@/lib/data/events-data";
import { pleasantMonths } from "@/lib/pleasant-months";

const CARD = "rounded-3xl border border-sky-100 bg-white p-5 shadow-sm sm:p-6";
const PILL = `inline-flex min-h-11 items-center gap-2 rounded-full px-5 text-button font-bold ${FOCUS}`;

/** A block of the district page; `id` is what the menu at the top of the page jumps to. */
export function DistrictSection({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="scroll-mt-40 pt-12">
      <h2 id={`${id}-title`} className="font-display text-h2 font-bold">
        {title}
      </h2>
      <div className="mt-5">{children}</div>
    </section>
  );
}

export function AtAGlance({
  slug,
  facts,
  places,
}: {
  slug: string;
  facts: DistrictFacts;
  places: number;
}) {
  const t = useT();
  const n = (value: number) => value.toLocaleString("en-IN");
  const area = t("{n} sq km", { n: n(facts.areaKm2) });
  const rows: [string, string | undefined][] = [
    ["Main town", DISTRICT_DETAILS.find((d) => d.slug === slug)?.hq],
    ["Area", facts.areaMeasured ? t("About {area}", { area }) : area],
    ["People (2011 census)", facts.population && n(facts.population)],
    ["Assembly seats", n(facts.seats)],
    ["District formed", facts.formed && String(facts.formed)],
    ["Places we list", n(places)],
  ].map(([label, value]) => [label as string, value ? String(value) : undefined]);
  return (
    <>
      <dl className="grid grid-cols-2 gap-3 md:grid-cols-3">
        {rows.map(
          ([label, value]) =>
            value && (
              <div key={label} className="rounded-2xl border border-sky-100 bg-sky-50/70 p-4">
                <dt className="text-sm text-slate-600">{t(label)}</dt>
                <dd className="mt-1 text-lg font-bold">{t(value)}</dd>
              </div>
            ),
        )}
      </dl>
      <p className="mt-3 text-caption text-slate-600">
        {t("Source:")}{" "}
        <a href={facts.source} target="_blank" rel="noreferrer" className={LINK}>
          {t("Wikipedia")}
        </a>
        {facts.areaMeasured && `. ${t("Area measured on the OpenStreetMap boundary.")}`}
      </p>
    </>
  );
}

export function PlanTrip({ name, centre }: { name: string; centre: [number, number] }) {
  const t = useT();
  return (
    <div className={`${CARD} bg-gradient-to-br from-sky-50 to-white`}>
      <p className="max-w-[60ch] text-body text-slate-700">
        {t("Say how many days you have and get a day by day plan with a map.")}
      </p>
      <div className="mt-4 flex flex-wrap gap-3">
        <Link
          to="/planner"
          search={{ destination: name }}
          className={`${PILL} bg-primary text-primary-foreground hover:bg-primary/90`}
        >
          {t("Plan my trip")} <ArrowRight className="size-4" aria-hidden />
        </Link>
        <a
          href={`https://www.google.com/maps/dir/?api=1&destination=${centre.join(",")}`}
          target="_blank"
          rel="noreferrer"
          className={`${PILL} border border-sky-200 bg-white text-[#0670B8] hover:bg-sky-50`}
        >
          <Navigation className="size-4" aria-hidden /> {t("Directions from where you are")}
        </a>
      </div>
      <h3 id="stay" className="mt-6 scroll-mt-40 text-body font-bold">
        {t("Where to stay")}
      </h3>
      <p className="mt-1 max-w-[60ch] text-sm text-slate-600">
        {t("We have not checked any hotels ourselves. These open Google Maps.")}
      </p>
      <div className="flex flex-wrap gap-x-6">
        {["Hotels", "Homestays", "Resorts"].map((kind) => (
          <a
            key={kind}
            href={mapsSearch(`${kind} in ${name}, Tamil Nadu`)}
            target="_blank"
            rel="noreferrer"
            className={`inline-flex min-h-11 items-center gap-1 text-sm font-semibold ${LINK}`}
          >
            {t(kind)} <ArrowUpRight className="size-4" aria-hidden />
          </a>
        ))}
      </div>
    </div>
  );
}

export function Season({
  climate,
  heightM,
  narrow,
}: {
  climate: number[][];
  heightM: number;
  /** Half a page wide, so never twelve months in one row. */
  narrow?: boolean;
}) {
  const t = useT();
  const { lang } = useLang();
  const month = (i: number, style: "short" | "long") =>
    new Date(2026, i, 1).toLocaleDateString(lang === "ta" ? "ta-IN" : "en-IN", { month: style });
  const good = pleasantMonths(climate);
  const wettest = climate.reduce((best, m, i) => (m[2]! > climate[best]![2]! ? i : best), 0);
  const most = Math.max(1, climate[wettest]![2]!);
  return (
    <>
      <p className="max-w-[65ch] text-body text-slate-700">
        {good.length > 0 && (
          <>
            {t("Dry and not too hot:")}{" "}
            <strong>{good.map((i) => month(i, "long")).join(", ")}</strong>.{" "}
          </>
        )}
        {t("Most rain:")} <strong>{month(wettest, "long")}</strong>.
      </p>
      <ol
        className={`mt-5 grid grid-cols-4 gap-2 sm:grid-cols-6 ${narrow ? "" : "lg:grid-cols-12"}`}
      >
        {climate.map(([high, low, rain], i) => (
          <li
            key={i}
            className={`rounded-2xl border p-2 text-center ${
              good.includes(i) ? "border-sky-400 bg-sky-50" : "border-slate-200 bg-white"
            }`}
          >
            <span className="block text-sm font-bold">{month(i, "short")}</span>
            {/* One line only where a month is wide enough; otherwise every month stacks, so the bars line up. */}
            <span
              className={`mt-1 flex justify-center text-sm leading-tight max-sm:flex-col ${narrow ? "flex-col" : ""}`}
            >
              <span>
                <span className="sr-only">{t("Day")} </span>
                {high}°
              </span>
              <span className="text-slate-600">
                <span aria-hidden className={`max-sm:hidden ${narrow ? "hidden" : ""}`}>
                  {" / "}
                </span>
                <span className="sr-only">{t("Night")} </span>
                {low}°
              </span>
            </span>
            <span aria-hidden className="mx-auto mt-2 flex h-14 w-4 items-end rounded bg-sky-100">
              <span
                className="w-full rounded bg-sky-600"
                style={{ height: `${(100 * rain!) / most}%` }}
              />
            </span>
            <span className="mt-1 block text-caption text-slate-600">
              {rain} {t("mm")}
            </span>
          </li>
        ))}
      </ol>
      <p className="mt-3 max-w-[75ch] text-caption text-slate-600">
        {t(
          "Day and night temperature in °C and rain, averages for 2016 to 2025 at one point {h} m high. Hills are cooler and the plains hotter. Highlighted months have days below 33°C and less than 60 mm of rain. Source:",
          { h: heightM },
        )}{" "}
        <a href="https://open-meteo.com/" target="_blank" rel="noreferrer" className={LINK}>
          Open-Meteo
        </a>{" "}
        {t("(CC BY 4.0)")}
      </p>
    </>
  );
}

/** Festivals from the facts file, and any of our own event pages for this district. */
export function Festivals({ slug, facts }: { slug: string; facts: DistrictFacts }) {
  const t = useT();
  const { lang } = useLang();
  const events = getEventsForDistrict(slug).filter((e) => !hasEnded(e));
  if (!events.length && !facts.festivals.length)
    return (
      <p className="text-body text-slate-700">
        {t("We have not found a festival here with a source we can show yet.")}
      </p>
    );
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {events.map((e) => (
        <li key={e.slug} className={`${CARD} card-depth`}>
          <When>{eventDateLabel(e, lang)}</When>
          <h3 className="mt-2 text-body font-bold">
            <Link to="/events/$slug" params={{ slug: e.slug }} className={LINK}>
              {t(e.title)}
            </Link>
          </h3>
          <p className="mt-1 text-sm text-slate-600">{t(e.shortDescription)}</p>
        </li>
      ))}
      {facts.festivals.map((f) => (
        <li key={f.name} className={`${CARD} card-depth`}>
          <When>{f.when}</When>
          <h3 className="mt-2 text-body font-bold">{t(f.name)}</h3>
          <p className="mt-1 text-sm text-slate-600">{t(f.text)}</p>
          <a
            href={f.source}
            target="_blank"
            rel="noreferrer"
            aria-label={`${t("Source")}: ${f.name}`}
            className={`inline-flex min-h-11 items-center gap-1 text-sm font-semibold ${LINK}`}
          >
            {t("Source")} <ArrowUpRight className="size-4" aria-hidden />
          </a>
        </li>
      ))}
    </ul>
  );
}

function When({ children }: { children: ReactNode }) {
  return (
    <p className="flex items-center gap-1.5 text-sm font-semibold text-[#0670B8]">
      <CalendarDays className="size-4 shrink-0" aria-hidden /> {children}
    </p>
  );
}
