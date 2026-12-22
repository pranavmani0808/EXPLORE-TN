import { useEffect, useState, type FormEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowUpRight, Check, Clock, CloudSun, MapPin, Navigation, Ticket } from "lucide-react";
import {
  BulletList,
  FOCUS,
  GuideSection,
  LINK,
  PointList,
  RowList,
} from "@/components/site/guide-parts";
import { HillGuideSections, HILL_SECTIONS } from "@/components/site/hill-guide-sections";
import { StateTag } from "@/components/site/state-tag";
import { SafeImage } from "@/components/ui/safe-image";
import type { Place } from "@/data/places";
import { useLang, useT, type Lang } from "@/hooks/use-lang";
import { useAuthGuard } from "@/lib/auth-guard-context";
import { getKindLabel } from "@/lib/categoryLabels";
import type {
  GuidePoint,
  GuideRow,
  HeritageGuide,
  PlaceGuide,
} from "@/lib/data/place-guides/types";
import {
  getCommunityContributions,
  getUserVisits,
  recordPlaceVisit,
  submitCommunityContribution,
  type CommunityContribution,
} from "@/lib/explorer-activity";
import { haversine } from "@/lib/live-navigation";
import { fetchConditions } from "@/lib/place-conditions";
import type { NearbyPlace, PagePhoto } from "@/lib/place-page";
import { CHENNAI } from "@/lib/road-route";

const HERITAGE_SECTIONS = [
  ["history", "History"],
  ["built", "How it was built"],
  ["famous", "Famous for"],
  ["tips", "Tips"],
] as const;

function Prose({ paragraphs }: { paragraphs: string[] }) {
  return (
    <div className="max-w-[65ch] space-y-4 text-article text-slate-700">
      {paragraphs.map((p) => (
        <p key={p}>{p}</p>
      ))}
    </div>
  );
}

export function PlaceGuideView({
  place,
  guide,
  nearby,
  photo,
}: {
  place: Place;
  /** Sourced long-form guide. Places without one show only what is stored about them. */
  guide: PlaceGuide | undefined;
  nearby: NearbyPlace[];
  photo: PagePhoto | undefined;
}) {
  const { lang } = useLang();
  const t = useT();
  const name = (lang === "ta" && place.nameTa) || (guide?.name ?? place.name);
  const translated = lang === "ta" ? place.descriptionTa : undefined;
  const kind = getKindLabel(guide?.kind === "hill" ? "hill" : (place.kind ?? place.category), lang);
  const sections: readonly (readonly [string, string])[] = !guide
    ? []
    : guide.kind === "hill"
      ? HILL_SECTIONS
      : HERITAGE_SECTIONS;
  const destination = guide
    ? `${guide.name}, ${guide.where}, Tamil Nadu`
    : `${place.latitude},${place.longitude}`;

  return (
    <article className="bg-white font-sans text-[#0B1B33]">
      <header className="bg-sky-50">
        <div className="mx-auto max-w-6xl px-4 pb-10 pt-24 sm:px-6 sm:pt-32">
          <Link
            to="/places"
            className={`inline-flex min-h-11 items-center gap-2 text-sm font-medium ${LINK}`}
          >
            <ArrowLeft className="size-4" aria-hidden /> {t("All places")}
          </Link>
          <div className="mt-3 grid items-center gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
            <div>
              <p className="flex items-start gap-2 text-sm text-slate-600">
                <MapPin className="mt-0.5 size-4 shrink-0 text-[#0670B8]" aria-hidden />
                <span>{[kind, guide?.where ?? place.district].filter(Boolean).join(" · ")}</span>
              </p>
              <StateTag state={place.state} className="mt-2" />
              <h1 className="mt-2 text-balance text-h1 font-extrabold tracking-tight">{name}</h1>
              <p className="mt-4 max-w-[60ch] text-article text-slate-700">
                {translated ?? guide?.summary ?? place.story}
              </p>
              {lang === "ta" && !translated && (
                <p className="mt-2 text-sm text-slate-600">{t("Tamil coming soon")}</p>
              )}
              <DistanceFromChennai place={place} />
              <div className="mt-6 flex flex-wrap gap-3">
                <a
                  href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(destination)}`}
                  target="_blank"
                  rel="noreferrer"
                  className={`inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#FFB84D] px-5 text-button font-semibold text-[#0B1B33] transition-colors hover:bg-[#FFA929] ${FOCUS}`}
                >
                  <Navigation className="size-4" aria-hidden /> {t("Get directions")}
                </a>
                <Link
                  to="/planner"
                  search={{ destination: guide?.name ?? place.name }}
                  className={`inline-flex min-h-11 items-center rounded-xl border border-sky-200 bg-white px-5 text-button font-semibold text-[#0670B8] transition-colors hover:bg-sky-100 ${FOCUS}`}
                >
                  {t("Plan a trip here")}
                </Link>
              </div>
            </div>
            <figure>
              <SafeImage
                src={photo?.url}
                category={place.kind ?? place.category}
                alt={name}
                width={1280}
                height={853}
                loading="eager"
                fetchPriority="high"
                className="aspect-[4/3] w-full rounded-2xl bg-sky-100 object-cover sm:aspect-[3/2]"
              />
              {photo && (
                <figcaption className="mt-2 text-caption text-slate-600">
                  {t("Photo")}:{" "}
                  <a href={photo.source} target="_blank" rel="noreferrer" className={LINK}>
                    {photo.author || "Wikimedia Commons"}
                  </a>
                  {photo.license && `, ${photo.license}`}
                </figcaption>
              )}
            </figure>
          </div>
        </div>
      </header>

      {sections.length > 0 && (
        <nav aria-label={t("On this page")} className="border-b border-sky-100">
          <ul className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-2 [scrollbar-width:none] sm:px-4">
            {sections.map(([id, label]) => (
              <li key={id} className="shrink-0">
                <a
                  href={`#${id}`}
                  className={`flex min-h-12 items-center rounded-lg px-3 text-sm font-medium text-[#0670B8] hover:bg-sky-50 ${FOCUS}`}
                >
                  {t(label)}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      )}

      <div className="mx-auto max-w-6xl space-y-10 px-4 pb-16 pt-10 sm:px-6">
        {guide?.kind === "hill" && <HillGuideSections guide={guide} />}
        {guide && guide.kind !== "hill" && <HeritageBody guide={guide} />}
        {guide?.kind !== "hill" && <WeatherNow lat={place.latitude} lng={place.longitude} />}
        {!guide && <StoredFacts place={place} />}
        <NearbyPlaces nearby={nearby} />
        <BeenHere place={place} name={guide?.name ?? place.name} />
        {guide ? (
          <Sources guide={guide} />
        ) : (
          place.factsCheckedAt && (
            <p className="text-sm text-slate-600">
              {t("Facts checked on {date}", { date: longDate(place.factsCheckedAt, lang) })}
            </p>
          )
        )}
      </div>
    </article>
  );
}

const longDate = (day: string, lang: Lang) =>
  new Date(`${day.slice(0, 10)}T00:00:00Z`).toLocaleDateString(lang === "ta" ? "ta-IN" : "en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });

/** Kilometres from Chennai: a straight line at once, then the road distance when the routing service answers. */
function DistanceFromChennai({ place }: { place: Place }) {
  const t = useT();
  const straight = Math.round(haversine(CHENNAI, [place.latitude, place.longitude]) / 1000);
  const road = useQuery({
    queryKey: ["road-distance", place.slug],
    queryFn: async (): Promise<number> => {
      const res = await fetch(`/api/v1/road-distance?slug=${encodeURIComponent(place.slug)}`);
      if (!res.ok) throw new Error(`Road distance failed: ${res.status}`);
      return (await res.json()).km;
    },
    staleTime: Infinity,
    retry: false,
    enabled: straight >= 5,
  });
  if (straight < 5) return null;
  return (
    <p className="mt-3 text-sm font-medium text-slate-700">
      {road.data
        ? t("{km} km from Chennai by road", { km: road.data })
        : t("{km} km from Chennai (straight line)", { km: straight })}
    </p>
  );
}

/** Weather from Open-Meteo with the time it was measured. Shows nothing if it cannot be loaded. */
function WeatherNow({ lat, lng }: { lat: number; lng: number }) {
  const t = useT();
  const { data: w } = useQuery({
    queryKey: ["place-weather", lat, lng],
    queryFn: () => fetchConditions(lat, lng),
    staleTime: 10 * 60_000,
    retry: 1,
  });
  if (!w) return null;
  return (
    <p className="flex items-start gap-3 rounded-2xl bg-sky-50 p-4 text-body">
      <CloudSun className="mt-0.5 size-5 shrink-0 text-[#0670B8]" aria-hidden />
      <span>
        <span className="font-semibold">
          {w.now.temp}°C, {t(w.now.sky)}
        </span>
        <span className="block text-sm text-slate-600">
          {t("Humidity {h}%, wind {w} km/h. Open-Meteo, as of {time}.", {
            h: w.now.humidity,
            w: w.now.wind,
            time: w.at,
          })}
        </span>
      </span>
    </p>
  );
}

/** Timings and entry fee, only when they are stored with a source. */
function StoredFacts({ place }: { place: Place }) {
  const t = useT();
  const rows = [
    { label: t("Timings"), value: place.timings },
    { label: t("Entry"), value: place.entryFee },
  ].filter((r) => r.value);
  if (!rows.length || !place.factsSourceUrl) return null;
  return (
    <GuideSection id="details" title={t("Visiting details")}>
      <RowList rows={rows} />
      <a
        href={place.factsSourceUrl}
        target="_blank"
        rel="noreferrer"
        className={`mt-3 inline-flex min-h-11 items-center gap-1.5 text-sm ${LINK}`}
      >
        {t("Source")} <ArrowUpRight className="size-3.5" aria-hidden />
      </a>
    </GuideSection>
  );
}

function HeritageBody({ guide }: { guide: HeritageGuide }) {
  const t = useT();
  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-14">
      <aside aria-label={t("Visiting details")} className="space-y-8 lg:order-2">
        <div className="rounded-2xl bg-sky-50 p-5">
          <h2 className="flex items-center gap-2 text-h3 font-bold">
            <Clock className="size-5 text-[#0670B8]" aria-hidden /> {t("Timings")}
          </h2>
          <div className="mt-4">
            {guide.timings.length > 0 ? (
              <RowList rows={guide.timings} />
            ) : (
              <p className="text-body font-semibold">{t("Not confirmed yet")}</p>
            )}
          </div>
          {guide.timingsNote && <p className="mt-3 text-sm text-slate-600">{guide.timingsNote}</p>}
          {guide.tickets && (
            <div className="mt-5 border-t border-sky-200 pt-4">
              <h3 className="flex items-center gap-2 text-body font-bold">
                <Ticket className="size-4 text-[#0670B8]" aria-hidden /> {t("Entry")}
              </h3>
              <p className="mt-1 text-sm text-slate-700">{guide.tickets}</p>
            </div>
          )}
        </div>
        <div className="px-5 lg:px-0">
          <h2 className="mb-4 text-h3 font-bold">{t("At a glance")}</h2>
          <RowList rows={guide.facts} />
        </div>
      </aside>

      <div className="min-w-0 space-y-10 lg:order-1">
        <GuideSection id="history" title={t("History")}>
          <Prose paragraphs={guide.history} />
        </GuideSection>
        <GuideSection id="built" title={t("How it was built")}>
          <Prose paragraphs={guide.built} />
        </GuideSection>
        <GuideSection id="famous" title={t("What it is famous for")}>
          <PointList points={guide.famous} />
        </GuideSection>
        {guide.festivals && (
          <GuideSection id="festivals" title={t("Festivals")}>
            <PointList points={guide.festivals} />
          </GuideSection>
        )}
        <GuideSection id="tips" title={t("Tips for your visit")}>
          <BulletList items={guide.tips} />
        </GuideSection>
      </div>
    </div>
  );
}

function NearbyPlaces({ nearby }: { nearby: NearbyPlace[] }) {
  const { lang } = useLang();
  const t = useT();
  if (!nearby.length) return null;
  return (
    <GuideSection
      id="nearby"
      title={t("Nearby places")}
      intro={t("Within 30 km, nearest first. Distances are in a straight line. The road is longer.")}
    >
      <ul className="grid grid-cols-2 gap-x-4 gap-y-6 lg:grid-cols-3">
        {nearby.map((p) => (
          <li key={p.slug}>
            <Link
              to="/place/$slug"
              params={{ slug: p.slug }}
              className={`group block rounded-xl ${FOCUS}`}
            >
              <SafeImage
                src={p.image}
                category={p.kind}
                alt=""
                width={640}
                height={427}
                className="aspect-[3/2] w-full rounded-xl bg-sky-100 object-cover"
              />
              <span className="mt-2 block text-body font-semibold group-hover:text-[#0670B8]">
                {(lang === "ta" && p.nameTa) || p.name}
              </span>
              <span className="block text-sm text-slate-600">
                {getKindLabel(p.kind, lang)} ·{" "}
                {p.km < 1 ? t("Less than 1 km") : t("{km} km", { km: Math.round(p.km) })}
              </span>
              <StateTag state={p.state} className="mt-1" />
            </Link>
          </li>
        ))}
      </ul>
    </GuideSection>
  );
}

/** Visit log and visitor notes. Both are kept for the signed-in user, as on the other place pages. */
function BeenHere({ place, name }: { place: Place; name: string }) {
  const t = useT();
  const { requireAuth } = useAuthGuard();
  const [visited, setVisited] = useState(false);
  const [notes, setNotes] = useState<CommunityContribution[]>([]);
  const [text, setText] = useState("");
  const [status, setStatus] = useState("");

  useEffect(() => {
    setVisited(getUserVisits().some((v) => v.placeSlug === place.slug));
    setNotes(
      getCommunityContributions().filter((c) => c.type === "review" && c.placeSlug === place.slug),
    );
    setStatus("");
    setText("");
  }, [place.slug]);

  const logVisit = () =>
    requireAuth(() => {
      const res = recordPlaceVisit(place.slug, name, place.district);
      if (res.success || res.isDuplicate) setVisited(true);
      setStatus(res.message);
    }, `Sign in to log your visit to ${name}.`);

  const send = (e: FormEvent) => {
    e.preventDefault();
    const content = text.trim();
    if (!content) return;
    requireAuth(() => {
      const note = submitCommunityContribution(
        "review",
        place.slug,
        name,
        "Visitor note",
        content,
      );
      setNotes((n) => [note, ...n]);
      setText("");
      setStatus("Your note is saved on this device only. Other visitors can't see it yet.");
    }, `Sign in to share a note about ${name}.`);
  };

  return (
    <GuideSection
      id="been-here"
      title={t("Been here?")}
      intro={t("Log your visit, or leave a short note to help the next visitor.")}
    >
      <button
        type="button"
        onClick={logVisit}
        disabled={visited}
        className={`inline-flex min-h-11 items-center gap-2 rounded-xl border border-sky-200 px-5 text-button font-semibold text-[#0670B8] transition-colors enabled:hover:bg-sky-50 disabled:bg-sky-50 ${FOCUS}`}
      >
        {visited && <Check className="size-4" aria-hidden />}
        {visited ? t("Visit logged") : t("I have been here")}
      </button>
      <form onSubmit={send} className="mt-5 max-w-xl">
        <label htmlFor="visitor-note" className="text-sm font-medium">
          {t("Your note")}
        </label>
        <textarea
          id="visitor-note"
          rows={3}
          maxLength={600}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={t("Road, parking, crowd or timings on the day you went")}
          className={`mt-1 w-full rounded-xl border border-slate-300 bg-white p-3 text-body placeholder:text-slate-500 ${FOCUS}`}
        />
        <button
          type="submit"
          disabled={!text.trim()}
          className={`mt-2 inline-flex min-h-11 items-center rounded-xl bg-[#0670B8] px-5 text-button font-semibold text-white transition-colors enabled:hover:bg-[#055A94] disabled:bg-slate-200 disabled:text-slate-600 ${FOCUS}`}
        >
          {t("Send note")}
        </button>
      </form>
      <p role="status" className="mt-3 text-sm text-slate-700">
        {status}
      </p>
      {notes.length === 0 && (
        <p className="mt-2 text-sm text-slate-600">{t("No visitor notes yet. Be the first.")}</p>
      )}
      {notes.length > 0 && (
        <ul className="mt-2 max-w-xl divide-y divide-sky-100">
          {notes.map((n) => (
            <li key={n.id} className="py-3">
              <p className="text-body text-slate-700">{n.content}</p>
              <p className="mt-1 text-sm text-slate-600">
                {n.userName}, {n.submittedAt}
              </p>
            </li>
          ))}
        </ul>
      )}
    </GuideSection>
  );
}

function Sources({ guide }: { guide: PlaceGuide }) {
  const { lang } = useLang();
  const t = useT();
  const checked = longDate(guide.checked, lang);
  return (
    <GuideSection
      id="sources"
      title={t("Sources")}
      intro={`${t("Facts checked on {date}", { date: checked })}. ${t("Timings, fees and road rules can change, so confirm before a long trip.")}`}
    >
      <ul className="grid gap-x-10 sm:grid-cols-2">
        {guide.sources.map((s) => (
          <li key={s.url}>
            <a
              href={s.url}
              target="_blank"
              rel="noreferrer"
              className={`inline-flex min-h-11 items-center gap-1.5 text-sm ${LINK}`}
            >
              {s.label} <ArrowUpRight className="size-3.5 shrink-0" aria-hidden />
            </a>
          </li>
        ))}
      </ul>
    </GuideSection>
  );
}
