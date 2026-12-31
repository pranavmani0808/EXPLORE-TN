import { useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import {
  ArrowUpRight,
  BedDouble,
  Bookmark,
  BookmarkCheck,
  CalendarCheck,
  CarFront,
  Mountain,
  Navigation,
  Phone,
  Plane,
  TrainFront,
} from "lucide-react";
import { BulletList, FOCUS, LINK, mapsSearch, PHONE_ROW } from "@/components/site/guide-parts";
import { AirNow, Notices, WeatherNow } from "@/components/site/live-conditions";
import { PlaceTile } from "@/components/site/place-tile";
import { useLang, useT } from "@/hooks/use-lang";
import { PHOTOS } from "@/lib/data/place-guides/photos";
import type { HillGuide, HillSpot } from "@/lib/data/place-guides/types";
import type { HillPage, SeeCard } from "@/lib/hill-page";
import { SEE_GROUPS, type SeeGroup } from "@/lib/page-groups";
import type { PagePhoto } from "@/lib/place-page";

const PANEL = "rounded-3xl border border-sky-100 bg-white p-5 shadow-sm sm:p-6";
const BUTTON = `inline-flex min-h-11 items-center gap-2 rounded-full px-5 text-button font-bold ${FOCUS}`;

const SECTIONS = [
  ["overview", "Overview"],
  ["weather", "Weather"],
  ["reach", "How to reach"],
  ["see", "What to see"],
  ["season", "Best season"],
  ["stay", "Where to stay"],
  ["safety", "Tips and safety"],
] as const;

/** The hill station page. `children` is what every place page ends with: nearby places, reviews, sources. */
export function HillStationView({
  guide,
  page,
  photo,
  name,
  distance,
  saved = false,
  onToggleSave,
  visitButton,
  children,
}: {
  guide: HillGuide;
  page: HillPage;
  photo: PagePhoto | undefined;
  name: string;
  distance: ReactNode;
  saved?: boolean;
  onToggleSave?: () => void;
  visitButton?: ReactNode;
  children: ReactNode;
}) {
  const t = useT();
  const height = guide.facts.find((f) => /height|உயரம்/i.test(f.label));
  const others = guide.facts.filter((f) => f !== height);
  const shown = SECTIONS.filter(
    ([id]) => (id !== "stay" || guide.stay) && (id !== "weather" || page.climate),
  );
  return (
    <article className="bg-gradient-to-b from-sky-100 via-white to-white font-sans text-[#0B1B33]">
      <header className="mx-auto max-w-7xl px-4 pt-24 sm:px-6 sm:pt-28">
        <div className="relative isolate overflow-hidden rounded-[2rem] bg-slate-900 text-white">
          {photo && (
            <img
              src={photo.url}
              alt=""
              width={1280}
              height={853}
              fetchPriority="high"
              className="absolute inset-0 -z-10 size-full object-cover"
            />
          )}
          <div
            aria-hidden
            className="absolute inset-0 -z-10 bg-gradient-to-r from-slate-950/85 via-slate-950/55 to-slate-950/20"
          />
          <div className="flex min-h-[27rem] flex-col justify-end gap-6 p-6 sm:min-h-[32rem] sm:p-10 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <p className="text-sm font-semibold text-white/90">
                {t("Hill station")} · {guide.where}
              </p>
              <h1 className="mt-2 text-balance font-display text-h1 font-extrabold tracking-tight">
                {name}
              </h1>
              <p className="mt-4 max-w-[55ch] text-article text-white/90">{t(guide.summary)}</p>
              <div className="[&_p]:text-white/90">{distance}</div>
              <div className="mt-6 flex flex-wrap gap-3">
                <a
                  href={`https://www.google.com/maps/dir/?api=1&destination=${guide.lat},${guide.lng}`}
                  target="_blank"
                  rel="noreferrer"
                  className={`${BUTTON} bg-[#FFB84D] text-[#0B1B33] hover:bg-[#FFA929]`}
                >
                  <Navigation className="size-4" aria-hidden /> {t("Get directions")}
                </a>
                <Link
                  to="/planner"
                  search={{ destination: guide.name }}
                  className={`${BUTTON} bg-white text-[#0670B8] hover:bg-sky-100`}
                >
                  {t("Plan a trip here")}
                </Link>
                {onToggleSave && (
                  <button
                    type="button"
                    onClick={onToggleSave}
                    aria-pressed={saved}
                    className={`${BUTTON} ${
                      saved
                        ? "bg-sky-100 text-[#0670B8] ring-2 ring-sky-300"
                        : "bg-white/95 text-[#0670B8] hover:bg-sky-100"
                    }`}
                  >
                    {saved ? (
                      <BookmarkCheck className="size-4" aria-hidden />
                    ) : (
                      <Bookmark className="size-4" aria-hidden />
                    )}
                    {saved ? t("Saved") : t("Save")}
                  </button>
                )}
                {visitButton}
              </div>
            </div>
            {height && (
              <dl className="shrink-0 rounded-3xl bg-white/95 p-5 text-[#0B1B33] sm:p-6">
                <dt className="flex items-center gap-2 text-sm font-semibold text-[#0670B8]">
                  <Mountain className="size-5" aria-hidden /> {t("Altitude")}
                </dt>
                <dd className="mt-1 text-h1 font-extrabold tabular-nums">{height.value}</dd>
              </dl>
            )}
          </div>
        </div>
        {photo &&
          (photo.isAiIllustration ? (
            <p className="mt-2 text-caption text-slate-500">
              {t("AI-generated illustration · Not a real photo")}
            </p>
          ) : (
            <p className="mt-2 text-caption text-slate-600">
              {t("Photo")}:{" "}
              <a href={photo.source} target="_blank" rel="noreferrer" className={LINK}>
                {photo.author || t("Wikimedia Commons")}
              </a>
              {photo.license && `, ${photo.license}`}
            </p>
          ))}
      </header>

      <nav aria-label={t("On this page")} className="mx-auto mt-5 max-w-7xl px-4 sm:px-6">
        <ul className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]">
          {shown.map(([id, label]) => (
            <li key={id} className="shrink-0">
              <a
                href={`#${id}`}
                className={`inline-flex min-h-11 items-center rounded-full border border-sky-200 bg-white px-4 text-sm font-semibold text-[#0670B8] hover:bg-sky-50 ${FOCUS}`}
              >
                {t(label)}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <div className="mx-auto max-w-7xl space-y-14 px-4 pb-16 pt-10 sm:px-6">
        <Block id="overview" title={t("Overview and history")}>
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
            <div className="max-w-[68ch] space-y-4 text-article text-slate-700">
              {guide.history.map((p) => (
                <p key={p}>{p}</p>
              ))}
            </div>
            <dl className="grid grid-cols-2 gap-3 self-start">
              {others.map((f) => (
                <div key={f.label} className="rounded-2xl bg-sky-50 p-4">
                  <dt className="text-sm text-slate-600">{t(f.label)}</dt>
                  <dd className="mt-1 text-body font-bold">{f.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </Block>

        {page.climate && (
          <Block id="weather" title={t("Weather month by month")}>
            <MonthTable
              climate={page.climate}
              best={guide.bestTime.months}
              heightM={page.climateHeightM ?? 0}
            />
          </Block>
        )}

        <section aria-label={t("Right now")} className="grid gap-5 lg:grid-cols-2">
          <div className={PANEL}>
            <WeatherNow lat={guide.lat} lng={guide.lng} />
          </div>
          <div className={PANEL}>
            <AirNow lat={guide.lat} lng={guide.lng} note={guide.air} />
          </div>
          {guide.notices.length > 0 && (
            <div className="lg:col-span-2">
              <Notices notices={guide.notices} />
            </div>
          )}
        </section>

        <Block id="reach" title={t("How to reach")}>
          <Reach guide={guide} />
        </Block>

        <Block id="see" title={t("View points, lakes, falls and gardens")}>
          <See cards={page.cards} town={guide.name} />
        </Block>

        <Extras guide={guide} />

        <Block id="season" title={t("Best season")}>
          <p className="max-w-[68ch] text-article text-slate-700">{t(guide.bestTime.summary)}</p>
          <dl className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {guide.bestTime.seasons.map((s) => (
              <div key={s.title} className={PANEL}>
                <dt className="flex items-start gap-2 text-body font-bold">
                  <CalendarCheck className="mt-0.5 size-5 shrink-0 text-[#0670B8]" aria-hidden />
                  {t(s.title)}
                </dt>
                <dd className="mt-2 text-sm text-slate-700">{t(s.text)}</dd>
              </div>
            ))}
          </dl>
        </Block>

        {guide.stay && (
          <Block id="stay" title={t("Where to stay")}>
            <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {guide.stay.map((s) => (
                <div key={s.title} className={PANEL}>
                  <dt className="flex items-start gap-2 text-body font-bold">
                    <BedDouble className="mt-0.5 size-5 shrink-0 text-[#0670B8]" aria-hidden />
                    {t(s.title)}
                  </dt>
                  <dd className="mt-2 text-sm text-slate-700">{t(s.text)}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-3 text-sm text-slate-600">
              {t("We have not checked any hotels ourselves.")}{" "}
              <a
                href={mapsSearch(`Hotels in ${guide.name}, Tamil Nadu`)}
                target="_blank"
                rel="noreferrer"
                className={LINK}
              >
                {t("See stays on Google Maps")}
              </a>
            </p>
          </Block>
        )}

        <Block id="safety" title={t("Tips and safety")}>
          <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-14">
            <div className="space-y-7">
              <Tips title={t("Tips for your visit")} items={guide.tips} />
              <Tips title={t("Women's safety")} items={guide.safety.local} />
              <Tips
                title={t("General advice")}
                note="Common-sense tips, not from an official source."
                items={guide.safety.advice}
              />
            </div>
            <div className={`${PANEL} self-start`}>
              <h3 className="text-h3 font-bold">{t("Numbers to save")}</h3>
              <ul className="mt-2 divide-y divide-sky-100">
                {guide.safety.contacts.map((c) => (
                  <li key={c.phone}>
                    <a
                      href={`tel:${c.phone.replace(/[^\d+]/g, "")}`}
                      className={`flex min-h-12 items-center justify-between gap-4 rounded-lg text-body hover:bg-sky-50 ${FOCUS}`}
                    >
                      <span className="text-slate-700">{t(c.label)}</span>
                      <span className="flex shrink-0 items-center gap-2 font-semibold text-[#0670B8]">
                        <Phone className="size-4" aria-hidden /> {c.phone}
                      </span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </Block>

        {children}
      </div>
    </article>
  );
}

function Block({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  const t = useT();
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="scroll-mt-28">
      <h2 id={`${id}-title`} className="font-display text-h2 font-bold">
        {t(title)}
      </h2>
      <div className="mt-5">{children}</div>
    </section>
  );
}

function Tips({ title, note, items }: { title: string; note?: string; items: string[] }) {
  const t = useT();
  if (!items.length) return null;
  return (
    <div>
      <h3 className="mb-2 text-h3 font-bold">{t(title)}</h3>
      {note && <p className="mb-2 text-sm text-slate-600">{t(note)}</p>}
      <BulletList items={items} />
    </div>
  );
}

/** Twelve columns with the day and night temperature as a bar and the rain under it. */
function MonthTable({
  climate,
  best,
  heightM,
}: {
  climate: number[][];
  best: number[];
  heightM: number;
}) {
  const t = useT();
  const { lang } = useLang();
  const month = (i: number, style: "short" | "long") =>
    new Date(2026, i, 1).toLocaleDateString(lang === "ta" ? "ta-IN" : "en-IN", { month: style });
  const top = Math.max(...climate.map((c) => c[0]!));
  const low = Math.min(...climate.map((c) => c[1]!));
  const span = Math.max(1, top - low);
  const wettest = Math.max(1, ...climate.map((c) => c[2]!));
  return (
    <div className={PANEL}>
      <div className="relative overflow-x-auto">
        <table className="w-full min-w-[46rem] table-fixed text-center">
          <caption className="sr-only">
            {t("Average day and night temperature and rain for each month")}
          </caption>
          <thead>
            <tr>
              <th scope="col" className="w-24 text-left text-sm font-semibold text-slate-600">
                <span className="sr-only">{t("Month")}</span>
              </th>
              {climate.map((_, i) => (
                <th
                  key={i}
                  scope="col"
                  className={`rounded-t-xl py-2 text-sm font-bold ${best.includes(i + 1) ? "bg-sky-100 text-[#0670B8]" : ""}`}
                >
                  <abbr title={month(i, "long")} className="no-underline">
                    {month(i, "short")}
                  </abbr>
                  {best.includes(i + 1) && <span className="sr-only">, {t("good month")}</span>}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr>
              <th scope="row" className="text-left text-sm font-semibold text-slate-600">
                {t("Day and night")}
              </th>
              {climate.map(([high, night], i) => (
                <td key={i} className={best.includes(i + 1) ? "bg-sky-50" : ""}>
                  <span className="relative mx-auto block h-32 w-12">
                    <span
                      className="absolute inset-x-0 text-sm font-bold"
                      style={{ top: `${((top - high!) / span) * 45}%` }}
                    >
                      {high}°
                    </span>
                    <span
                      aria-hidden
                      className="absolute left-1/2 w-2.5 -translate-x-1/2 rounded-full bg-gradient-to-b from-amber-400 to-sky-500"
                      style={{
                        top: `${((top - high!) / span) * 45 + 19}%`,
                        height: `${Math.max(8, ((high! - night!) / span) * 45)}%`,
                      }}
                    />
                    <span
                      className="absolute inset-x-0 text-sm text-slate-600"
                      style={{
                        top: `${((top - high!) / span) * 45 + 21 + Math.max(8, ((high! - night!) / span) * 45)}%`,
                      }}
                    >
                      {night}°
                    </span>
                  </span>
                </td>
              ))}
            </tr>
            <tr>
              <th scope="row" className="text-left text-sm font-semibold text-slate-600">
                {t("Rain")}
              </th>
              {climate.map(([, , rain], i) => (
                <td
                  key={i}
                  className={`rounded-b-xl pb-2 pt-3 ${best.includes(i + 1) ? "bg-sky-50" : ""}`}
                >
                  <span
                    aria-hidden
                    className="mx-auto flex h-14 w-5 items-end overflow-hidden rounded bg-sky-100"
                  >
                    <span
                      className="w-full bg-[#0670B8]"
                      style={{ height: `${(100 * rain!) / wettest}%` }}
                    />
                  </span>
                  <span className="mt-1 block text-caption text-slate-600">
                    {rain} {t("mm")}
                  </span>
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-caption text-slate-600">
        {t("Averages for 2016 to 2025 at {h} m. Blue months are the best time to come. Source:", {
          h: heightM,
        })}{" "}
        <a href="https://open-meteo.com/" target="_blank" rel="noreferrer" className={LINK}>
          Open-Meteo
        </a>{" "}
        {t("(CC BY 4.0)")}
      </p>
    </div>
  );
}

const REACH_ICON = [
  [/train|rail|ரயில்/i, TrainFront],
  [/air|விமான/i, Plane],
] as const;

function Reach({ guide }: { guide: HillGuide }) {
  const t = useT();
  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <dl className={`${PANEL} space-y-5 self-start`}>
        {guide.gettingThere.map((r) => {
          const Icon = REACH_ICON.find(([re]) => re.test(r.label))?.[1] ?? CarFront;
          return (
            <div key={r.label} className="flex gap-4">
              <span
                aria-hidden
                className="grid size-10 shrink-0 place-items-center rounded-full bg-sky-100 text-[#0670B8]"
              >
                <Icon className="size-5" />
              </span>
              <div>
                <dt className="text-sm text-slate-600">{t(r.label)}</dt>
                <dd className="mt-0.5 text-body font-semibold">{r.value}</dd>
              </div>
            </div>
          );
        })}
      </dl>
      <div className="space-y-5">
        {guide.ghats && (
          <div className={PANEL}>
            <h3 className="text-h3 font-bold">{t("Ghat road")}</h3>
            <ul className="mt-3 space-y-4">
              {guide.ghats.map((g) => (
                <li key={g.road} className="flex gap-4">
                  {g.bends && (
                    <p className="w-20 shrink-0 text-center">
                      <span className="block text-h2 font-extrabold tabular-nums text-[#0670B8]">
                        {g.bends}
                      </span>
                      <span className="block text-caption leading-tight text-slate-600">
                        {t("hairpin bends")}
                      </span>
                    </p>
                  )}
                  <div>
                    <p className="text-body font-bold">{g.road}</p>
                    <p className="mt-0.5 text-sm text-slate-700">{t(g.text)}</p>
                    <a
                      href={g.source}
                      target="_blank"
                      rel="noreferrer"
                      className={`inline-flex min-h-11 items-center gap-1 text-sm ${LINK}`}
                    >
                      {t("Source")} <ArrowUpRight className="size-3.5" aria-hidden />
                    </a>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}
        <div className={PANEL}>
          <h3 className="mb-2 text-h3 font-bold">{t("Driving tips")}</h3>
          <BulletList items={guide.traffic} />
          <a
            href={`https://www.google.com/maps/@${guide.lat},${guide.lng},14z/data=!5m1!1e1`}
            target="_blank"
            rel="noreferrer"
            className={`mt-2 inline-flex min-h-11 items-center gap-1.5 text-button font-semibold ${LINK}`}
          >
            {t("See live traffic on Google Maps")} <ArrowUpRight className="size-4" aria-hidden />
          </a>
        </div>
      </div>
    </div>
  );
}

const chip = (on: boolean) =>
  `inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border px-4 text-button font-medium ${FOCUS} ${
    on
      ? "border-[#0670B8] bg-[#0670B8] text-white"
      : "border-sky-200 bg-white text-[#0670B8] hover:bg-sky-50"
  }`;

function See({ cards, town }: { cards: SeeCard[]; town: string }) {
  const t = useT();
  const [only, setOnly] = useState<SeeGroup | null>(null);
  const groups = SEE_GROUPS.map(([key, label]) => ({
    key,
    label,
    cards: cards.filter((c) => c.group === key),
  })).filter((g) => g.cards.length);
  return (
    <>
      <div
        role="group"
        aria-label={t("Show a category")}
        className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-2 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0"
      >
        <button
          type="button"
          aria-pressed={!only}
          onClick={() => setOnly(null)}
          className={chip(!only)}
        >
          {t("All")}
        </button>
        {groups.map((g) => (
          <button
            key={g.key}
            type="button"
            aria-pressed={only === g.key}
            onClick={() => setOnly(g.key)}
            className={chip(only === g.key)}
          >
            {t(g.label)} <span className="tabular-nums opacity-80">{g.cards.length}</span>
          </button>
        ))}
      </div>
      <div className="mt-5 space-y-9">
        {groups
          .filter((g) => !only || g.key === only)
          .map((g) => (
            <div key={g.key}>
              <h3 className="text-h3 font-bold">{t(g.label)}</h3>
              <ul className={`mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-4 ${PHONE_ROW}`}>
                {g.cards.map((c) =>
                  c.tile ? (
                    <PlaceTile
                      key={c.tile.slug}
                      tile={{
                        ...c.tile,
                        image: (c.spot?.photo && PHOTOS[c.spot.photo]?.url) || c.tile.image,
                      }}
                      note={
                        c.km
                          ? t("{km} km from {town}", { km: c.km, town })
                          : t("Less than 1 km from {town}", { town })
                      }
                      text={c.spot?.text}
                    />
                  ) : (
                    <SpotCard key={c.spot!.name} spot={c.spot!} town={town} />
                  ),
                )}
              </ul>
            </div>
          ))}
      </div>
    </>
  );
}

/** A spot from the guide that has no page of its own yet. */
function SpotCard({ spot, town }: { spot: HillSpot; town: string }) {
  const t = useT();
  const photo = spot.photo ? PHOTOS[spot.photo] : undefined;
  return (
    <li className="card-depth min-w-0 rounded-3xl border border-sky-100 bg-white p-3">
      {photo && (
        <img
          src={photo.url}
          alt=""
          width={640}
          height={427}
          loading="lazy"
          className="mb-3 aspect-[3/2] w-full rounded-2xl bg-sky-100 object-cover"
        />
      )}
      <h4 className="text-body font-bold">{t(spot.name)}</h4>
      <p className="mt-1 text-sm text-slate-700">{t(spot.text)}</p>
      <a
        href={mapsSearch(`${spot.name}, ${town}, Tamil Nadu`)}
        target="_blank"
        rel="noreferrer"
        className={`inline-flex min-h-11 items-center gap-1 text-sm font-semibold ${LINK}`}
      >
        {t("Open in Maps")} <ArrowUpRight className="size-3.5" aria-hidden />
      </a>
    </li>
  );
}

const EXTRAS = [
  ["trekking", "Trekking"],
  ["food", "Food"],
  ["shopping", "Shopping"],
] as const;

/** Treks, food and shopping in three columns of short entries. */
function Extras({ guide }: { guide: HillGuide }) {
  const t = useT();
  const groups = EXTRAS.filter(([key]) => guide.spots[key]?.length);
  if (!groups.length) return null;
  return (
    <div className="grid gap-5 lg:grid-cols-3">
      {groups.map(([key, label]) => (
        <section key={key} className={PANEL}>
          <h2 className="text-h3 font-bold">{t(label)}</h2>
          {key === "trekking" && (
            <p className="mt-2 text-sm text-slate-600">
              {t("Forest treks need a booking and an official guide.")}{" "}
              <a
                href="https://trektamilnadu.com/"
                target="_blank"
                rel="noreferrer"
                className={LINK}
              >
                {t("Trek Tamil Nadu")}
              </a>
            </p>
          )}
          <dl className="mt-3 space-y-3">
            {guide.spots[key]!.map((s) => (
              <div key={s.name}>
                <dt className="text-body font-semibold">
                  {t(s.name)}
                  {s.fee && <span className="text-sm font-normal text-slate-600"> · {s.fee}</span>}
                </dt>
                <dd className="text-sm text-slate-700">{t(s.text)}</dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
    </div>
  );
}
