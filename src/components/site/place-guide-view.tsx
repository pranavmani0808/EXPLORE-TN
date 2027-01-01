import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import {
  ArrowLeft,
  ArrowUpRight,
  Bookmark,
  BookmarkCheck,
  Check,
  Clock,
  CloudSun,
  Footprints,
  MapPin,
  Navigation,
  Ticket,
} from "lucide-react";
import {
  BulletList,
  FOCUS,
  GuideSection,
  LINK,
  PointList,
  RowList,
} from "@/components/site/guide-parts";
import { GettingThere, type VisitFacts } from "@/components/site/getting-there";
import { HillStationView } from "@/components/site/hill-station-view";
import { OpenBadge } from "@/components/site/open-badge";
import { PlaceReviews } from "@/components/site/place-reviews";
import { StateTag } from "@/components/site/state-tag";
import { PhotoNote } from "@/components/ui/photo-note";
import { SafeImage } from "@/components/ui/safe-image";
import { photoShows } from "@/lib/place-photos";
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
import { getUserVisits, recordPlaceVisit } from "@/lib/explorer-activity";
import { isPlaceSaved, toggleSavedPlace } from "@/lib/explorer-gamification";
import { toast } from "sonner";
import type { HillPage } from "@/lib/hill-page";
import { haversine } from "@/lib/live-navigation";
import { useContent, type TaTexts } from "@/lib/localize";
import { fetchConditions } from "@/lib/place-conditions";
import type { NearbyPlace, PagePhoto } from "@/lib/place-page";
import type { PlaceText } from "@/lib/place-text";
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
  guide: source,
  text,
  nearby,
  photo,
  roadKm,
  hill,
  ta,
  visit,
}: {
  place: Place;
  /** Sourced long-form guide. Places without one show only what is stored about them. */
  guide: PlaceGuide | undefined;
  /** Sourced overview and history of a place without a guide. */
  text: PlaceText | undefined;
  nearby: NearbyPlace[];
  photo: PagePhoto | undefined;
  /** Measured road distance from Chennai, when we hold one. */
  roadKm: number | undefined;
  /** Hill stations only: their sights and climate. */
  hill: HillPage | undefined;
  /** Tamil for the guide. */
  ta: TaTexts;
  /** Opening hours, nearest station and trails that pass here. */
  visit: VisitFacts;
}) {
  const { lang } = useLang();
  const t = useT();
  const { user } = useAuthGuard();
  const [imageFailed, setImageFailed] = useState(false);
  const [saved, setSaved] = useState(false);
  const inLang = useContent(ta);
  const guide = inLang(source);
  const name = (lang === "ta" && place.nameTa) || t(guide?.name ?? place.name);
  const [overview, history] = text?.[lang === "ta" ? "ta" : "en"] ?? [];
  const translated = lang === "ta" && !guide ? place.descriptionTa : undefined;
  const kind = getKindLabel(guide?.kind === "hill" ? "hill" : (place.kind ?? place.category), lang);
  const sections: readonly (readonly [string, string])[] = guide ? HERITAGE_SECTIONS : [];
  const located = !!(place.latitude && place.longitude);
  const destination = guide
    ? `${guide.name}, ${guide.where}, Tamil Nadu`
    : located
      ? `${place.latitude},${place.longitude}`
      : `${place.name}, ${place.district}, Tamil Nadu`;

  useEffect(() => {
    const syncSaved = () => setSaved(isPlaceSaved(place.slug));
    syncSaved();
    window.addEventListener("etn-saved-places-updated", syncSaved);
    window.addEventListener("etn_auth_updated", syncSaved);
    return () => {
      window.removeEventListener("etn-saved-places-updated", syncSaved);
      window.removeEventListener("etn_auth_updated", syncSaved);
    };
  }, [place.slug, user?.id]);

  const handleToggleSave = () => {
    const nowSaved = toggleSavedPlace({
      id: place.slug,
      slug: place.slug,
      name: guide?.name ?? place.name,
      category: place.kind ?? place.category,
      district: place.district,
      imageUrl: photo?.url || place.image,
      savedAt: new Date().toISOString(),
    });
    setSaved(nowSaved);
    toast.success(nowSaved ? t("Saved to your places") : t("Removed from saved places"));
  };

  if (guide?.kind === "hill" && hill)
    return (
      <HillStationView
        guide={guide}
        page={inLang(hill)}
        photo={photo}
        name={name}
        distance={<DistanceFromChennai place={place} roadKm={roadKm} />}
        saved={saved}
        onToggleSave={handleToggleSave}
        visitButton={<VisitButton place={place} name={name} className="rounded-full px-5 font-bold" />}
      >
        <GettingThere place={place} visit={visit} />
        <NearbyPlaces nearby={nearby} />
        <PlaceReviews slug={place.slug} name={name} />
        <Sources guide={guide} />
      </HillStationView>
    );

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
                <span>{[kind, t(guide?.where ?? place.district)].filter(Boolean).join(" · ")}</span>
              </p>
              <StateTag state={place.state} className="mt-2" />
              <h1 className="mt-2 text-balance text-h1 font-extrabold tracking-tight">{name}</h1>
              <p className="mt-4 max-w-[60ch] text-article text-slate-700">
                {overview ?? translated ?? t(guide?.summary) ?? place.story}
              </p>
              <DistanceFromChennai place={place} roadKm={roadKm} />
              {visit.hours && <OpenBadge rows={visit.hours.rows} className="mt-3" />}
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
                <button
                  type="button"
                  onClick={handleToggleSave}
                  aria-pressed={saved}
                  className={`inline-flex min-h-11 items-center gap-2 rounded-xl border px-4 text-button font-semibold transition-colors ${
                    saved
                      ? "border-sky-500 bg-sky-100 text-[#0670B8]"
                      : "border-sky-200 bg-white text-[#0670B8] hover:bg-sky-50"
                  } ${FOCUS}`}
                >
                  {saved ? (
                    <BookmarkCheck className="size-4" aria-hidden />
                  ) : (
                    <Bookmark className="size-4" aria-hidden />
                  )}
                  {saved ? t("Saved") : t("Save")}
                </button>
                <VisitButton place={place} name={name} className="rounded-xl px-4 font-semibold" />
              </div>
            </div>
            <figure>
              <SafeImage
                src={photo?.url}
                category={place.kind ?? place.category}
                alt={
                  photo?.isAiIllustration
                    ? t("AI-generated illustration of {name}", { name })
                    : (t(photoShows(photo?.url)) ?? name)
                }
                width={1280}
                height={853}
                loading="eager"
                fetchPriority="high"
                onError={() => setImageFailed(true)}
                className="aspect-[4/3] w-full rounded-2xl bg-sky-100 object-cover sm:aspect-[3/2]"
              />
              {photo && !imageFailed && photo.isAiIllustration ? (
                <figcaption className="mt-2 text-caption text-slate-500">
                  {t("AI-generated illustration · Not a real photo")}
                </figcaption>
              ) : photo && !imageFailed && (photo.source || photo.author || photo.license) ? (
                <figcaption className="mt-2 text-caption text-slate-600">
                  {photoShows(photo.url) && `${t(photoShows(photo.url))}. `}
                  {t("Photo")}:{" "}
                  {photo.source ? (
                    <a href={photo.source} target="_blank" rel="noreferrer" className={LINK}>
                      {photo.author || t("Wikimedia Commons")}
                    </a>
                  ) : (
                    photo.author || t("Wikimedia Commons")
                  )}
                  {photo.license && `, ${photo.license}`}
                </figcaption>
              ) : (
                <figcaption className="mt-2 text-caption text-slate-500">
                  {t("Category illustration · No verified photo yet")}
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
        {guide && guide.kind !== "hill" && <HeritageBody guide={guide} />}
        {guide?.kind !== "hill" && located && (
          <WeatherNow lat={place.latitude} lng={place.longitude} />
        )}
        {history && (
          <GuideSection id="history" title={t("History")}>
            <Prose paragraphs={[history]} />
          </GuideSection>
        )}
        {!guide && <StoredFacts place={place} />}
        {!guide && !place.timings && visit.hours?.source && <PublishedHours hours={visit.hours} />}
        {located && <GettingThere place={place} visit={visit} />}
        <NearbyPlaces nearby={nearby} />
        <PlaceReviews slug={place.slug} name={name} />
        {text && (
          <p className="text-sm text-slate-600">
            {t("Source")}:{" "}
            <a href={text.source} target="_blank" rel="noreferrer" className={LINK}>
              {t("Wikipedia")}
            </a>
          </p>
        )}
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

/** Kilometres from Chennai: the measured road distance, or a straight line when none is stored. */
function DistanceFromChennai({ place, roadKm }: { place: Place; roadKm: number | undefined }) {
  const t = useT();
  if (!place.latitude || !place.longitude) return null;
  const straight = Math.round(haversine(CHENNAI, [place.latitude, place.longitude]) / 1000);
  if (straight < 5) return null;
  return (
    <p className="mt-3 text-sm font-medium text-slate-700">
      {roadKm
        ? t("{km} km from Chennai by road", { km: roadKm })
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

/** Timings, entry fee, best season and how to reach, only when stored with a source. */
function StoredFacts({ place }: { place: Place }) {
  const { lang } = useLang();
  const t = useT();
  const rows = [
    { label: t("Timings"), value: place.timings },
    { label: t("Entry"), value: place.entryFee },
    {
      label: t("Best time to visit"),
      value: (lang === "ta" && place.bestSeasonTa) || place.bestSeason,
    },
    {
      label: t("How to reach"),
      value: (lang === "ta" && place.howToReachTa) || place.howToReach,
    },
  ].filter((r): r is { label: string; value: string } => Boolean(r.value));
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

/** Hours found in a directory rather than from the temple, with a link to where they came from. */
function PublishedHours({ hours }: { hours: NonNullable<VisitFacts["hours"]> }) {
  const { lang } = useLang();
  const t = useT();
  return (
    <GuideSection
      id="hours"
      title={t("Timings")}
      intro={t("From a temple directory, not from the temple itself. Hours change on festival days.")}
    >
      <RowList rows={hours.rows} />
      {hours.note && <p className="mt-3 text-sm text-slate-600">{t(hours.note)}</p>}
      <p className="mt-3 text-sm text-slate-600">
        <a href={hours.source} target="_blank" rel="noreferrer" className={LINK}>
          {t("Source")}
        </a>
        {hours.checked &&
          ` · ${t("Facts checked on {date}", { date: longDate(hours.checked, lang) })}`}
      </p>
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
      intro={t(
        "Within 30 km, nearest first. Distances are in a straight line. The road is longer.",
      )}
    >
      <ul className="grid grid-cols-2 gap-x-4 gap-y-6 lg:grid-cols-3">
        {nearby.map((p) => (
          <li key={p.slug}>
            <Link
              to="/place/$slug"
              params={{ slug: p.slug }}
              className={`group block rounded-xl ${FOCUS}`}
            >
              <span className="relative block">
                <SafeImage
                  src={p.image}
                  category={p.kind}
                  alt=""
                  width={640}
                  height={427}
                  className="aspect-[3/2] w-full rounded-xl bg-sky-100 object-cover"
                />
                <PhotoNote image={p.image} />
              </span>
              <span className="mt-2 block text-body font-semibold group-hover:text-[#0670B8]">
                {(lang === "ta" && p.nameTa) || t(p.name)}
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

/** Logs a visit for the signed-in user. It sits beside Save, at the top of the page. */
function VisitButton({
  place,
  name,
  className,
}: {
  place: Place;
  name: string;
  className: string;
}) {
  const t = useT();
  const { requireAuth, user } = useAuthGuard();
  const userId = user?.id;
  const [visited, setVisited] = useState(false);

  useEffect(() => {
    const syncVisited = () =>
      setVisited(userId ? getUserVisits(userId).some((v) => v.placeSlug === place.slug) : false);
    syncVisited();
    window.addEventListener("etn-user-visits-updated", syncVisited);
    return () => window.removeEventListener("etn-user-visits-updated", syncVisited);
  }, [place.slug, userId]);

  const logVisit = () =>
    requireAuth(() => {
      const res = recordPlaceVisit(place.slug, name, place.district);
      if (res.success || res.isDuplicate) setVisited(true);
      if (res.success) toast.success(res.message);
      else toast.info(res.message);
    }, `Sign in to log your visit to ${name}.`);

  return (
    <button
      type="button"
      onClick={logVisit}
      disabled={visited}
      className={`inline-flex min-h-11 items-center gap-2 border border-sky-200 bg-white text-button text-[#0670B8] transition-colors enabled:hover:bg-sky-50 disabled:border-sky-500 disabled:bg-sky-100 ${className} ${FOCUS}`}
    >
      {visited ? (
        <Check className="size-4" aria-hidden />
      ) : (
        <Footprints className="size-4" aria-hidden />
      )}
      {visited ? t("Visit logged") : t("I have been here")}
    </button>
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
              {t(s.label)} <ArrowUpRight className="size-3.5 shrink-0" aria-hidden />
            </a>
          </li>
        ))}
      </ul>
    </GuideSection>
  );
}
