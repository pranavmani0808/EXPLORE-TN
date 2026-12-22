import { useEffect, useState, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowUpRight, Check, Clock, MapPin, Navigation, Ticket } from "lucide-react";
import {
  BulletList,
  FOCUS,
  GuideSection,
  LINK,
  PointList,
  RowList,
} from "@/components/site/guide-parts";
import { HillGuideSections, HILL_SECTIONS } from "@/components/site/hill-guide-sections";
import { places, type Place } from "@/data/places";
import { useAuthGuard } from "@/lib/auth-guard-context";
import { PHOTOS } from "@/lib/data/place-guides/photos";
import type { RelatedGuide } from "@/lib/data/place-guides";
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
import { hasRealPhoto, photoUrl } from "@/lib/place-photos";

const KIND = { temple: "Temple", heritage: "Historical place", hill: "Hill station" } as const;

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
  guide,
  related,
  place,
}: {
  guide: PlaceGuide;
  related: RelatedGuide[];
  place: Place;
}) {
  const photo = guide.photo ? PHOTOS[guide.photo] : undefined;
  const sections = guide.kind === "hill" ? HILL_SECTIONS : HERITAGE_SECTIONS;

  return (
    <article className="bg-white font-sans text-[#0B1B33]">
      <header className="bg-sky-50">
        <div className="mx-auto max-w-6xl px-4 pb-10 pt-24 sm:px-6 sm:pt-32">
          <Link
            to="/places"
            className={`inline-flex min-h-11 items-center gap-2 text-sm font-medium ${LINK}`}
          >
            <ArrowLeft className="size-4" aria-hidden /> All places
          </Link>
          <div
            className={`mt-3 grid items-center gap-8 ${photo ? "lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]" : ""}`}
          >
            <div>
              <p className="flex items-start gap-2 text-sm text-slate-600">
                <MapPin className="mt-0.5 size-4 shrink-0 text-[#0670B8]" aria-hidden />
                <span>
                  {KIND[guide.kind]} in {guide.where}
                </span>
              </p>
              <h1 className="mt-2 text-balance text-h1 font-extrabold tracking-tight">
                {guide.name}
              </h1>
              <p className="mt-4 max-w-[60ch] text-article text-slate-700">{guide.summary}</p>
              <div className="mt-6 flex flex-wrap gap-3">
                <a
                  href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${guide.name}, ${guide.where}, Tamil Nadu`)}`}
                  target="_blank"
                  rel="noreferrer"
                  className={`inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#FFB84D] px-5 text-button font-semibold text-[#0B1B33] transition-colors hover:bg-[#FFA929] ${FOCUS}`}
                >
                  <Navigation className="size-4" aria-hidden /> Get directions
                </a>
                <Link
                  to="/planner"
                  search={{ destination: guide.name }}
                  className={`inline-flex min-h-11 items-center rounded-xl border border-sky-200 bg-white px-5 text-button font-semibold text-[#0670B8] transition-colors hover:bg-sky-100 ${FOCUS}`}
                >
                  Plan a trip here
                </Link>
              </div>
            </div>
            {photo && (
              <figure>
                <img
                  src={photo.url}
                  alt={guide.name}
                  width={1280}
                  height={853}
                  fetchPriority="high"
                  className="aspect-[4/3] w-full rounded-2xl bg-sky-100 object-cover sm:aspect-[3/2]"
                />
                <figcaption className="mt-2 text-caption text-slate-600">
                  Photo:{" "}
                  <a href={photo.source} target="_blank" rel="noreferrer" className={LINK}>
                    {photo.author}
                  </a>
                  , {photo.license}
                </figcaption>
              </figure>
            )}
          </div>
        </div>
      </header>

      <nav aria-label="On this page" className="border-b border-sky-100">
        <ul className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-2 [scrollbar-width:none] sm:px-4">
          {sections.map(([id, label]) => (
            <li key={id} className="shrink-0">
              <a
                href={`#${id}`}
                className={`flex min-h-12 items-center rounded-lg px-3 text-sm font-medium text-[#0670B8] hover:bg-sky-50 ${FOCUS}`}
              >
                {label}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <div className="mx-auto max-w-6xl px-4 pb-16 pt-10 sm:px-6">
        {guide.kind === "hill" ? (
          <HillGuideSections guide={guide} />
        ) : (
          <HeritageBody guide={guide} />
        )}

        <div className="mt-10 space-y-10 border-t border-sky-100 pt-8">
          <NearbyPlaces guide={guide} place={place} related={related} />
          <BeenHere guide={guide} place={place} />
          <Sources guide={guide} />
        </div>
      </div>
    </article>
  );
}

function HeritageBody({ guide }: { guide: HeritageGuide }) {
  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-14">
      <aside aria-label="Visiting details" className="space-y-8 lg:order-2">
        <div className="rounded-2xl bg-sky-50 p-5">
          <h2 className="flex items-center gap-2 text-h3 font-bold">
            <Clock className="size-5 text-[#0670B8]" aria-hidden /> Timings
          </h2>
          <div className="mt-4">
            {guide.timings.length > 0 ? (
              <RowList rows={guide.timings} />
            ) : (
              <p className="text-body font-semibold">Not confirmed yet</p>
            )}
          </div>
          {guide.timingsNote && <p className="mt-3 text-sm text-slate-600">{guide.timingsNote}</p>}
          {guide.tickets && (
            <div className="mt-5 border-t border-sky-200 pt-4">
              <h3 className="flex items-center gap-2 text-body font-bold">
                <Ticket className="size-4 text-[#0670B8]" aria-hidden /> Entry
              </h3>
              <p className="mt-1 text-sm text-slate-700">{guide.tickets}</p>
            </div>
          )}
        </div>
        <div className="px-5 lg:px-0">
          <h2 className="mb-4 text-h3 font-bold">At a glance</h2>
          <RowList rows={guide.facts} />
        </div>
      </aside>

      <div className="min-w-0 space-y-10 lg:order-1">
        <GuideSection id="history" title="History">
          <Prose paragraphs={guide.history} />
        </GuideSection>
        <GuideSection id="built" title="How it was built">
          <Prose paragraphs={guide.built} />
        </GuideSection>
        <GuideSection id="famous" title="What it is famous for">
          <PointList points={guide.famous} />
        </GuideSection>
        {guide.festivals && (
          <GuideSection id="festivals" title="Festivals">
            <PointList points={guide.festivals} />
          </GuideSection>
        )}
        <GuideSection id="tips" title="Tips for your visit">
          <BulletList items={guide.tips} />
        </GuideSection>
      </div>
    </div>
  );
}

function NearbyPlaces({
  guide,
  place,
  related,
}: {
  guide: PlaceGuide;
  place: Place;
  related: RelatedGuide[];
}) {
  const skip = new Set([
    guide.slug,
    place.slug,
    ...(guide.aliases ?? []),
    ...related.map((r) => r.slug),
  ]);
  const near =
    guide.kind === "hill"
      ? [] // Attractions of a hill station are already listed by category.
      : places
          .filter(
            (p) =>
              !skip.has(p.slug) &&
              hasRealPhoto(p.image) &&
              p.latitude != null &&
              p.longitude != null,
          )
          .map((p) => ({
            slug: p.slug,
            name: p.name,
            image: photoUrl(p.image),
            km: Math.round(haversine([guide.lat, guide.lng], [p.latitude, p.longitude]) / 1000),
          }))
          .filter((p) => p.km <= 25)
          .sort((a, b) => a.km - b.km)
          .slice(0, 3);
  const cards = [
    ...related.map((r) => ({
      slug: r.slug,
      name: r.name,
      km: r.km,
      image: r.photo && PHOTOS[r.photo]?.url,
    })),
    ...near,
  ];
  return (
    <GuideSection
      id="nearby"
      title={guide.kind === "hill" ? "Other hill stations" : "Nearby places"}
      intro="Distances are in a straight line. The road is longer."
    >
      <ul className="grid grid-cols-2 gap-x-4 gap-y-6 lg:grid-cols-3">
        {cards.map((c) => (
          <li key={c.slug}>
            <Link
              to="/place/$slug"
              params={{ slug: c.slug }}
              className={`group block rounded-xl ${FOCUS}`}
            >
              {c.image ? (
                <img
                  src={c.image}
                  alt=""
                  width={640}
                  height={427}
                  loading="lazy"
                  className="aspect-[3/2] w-full rounded-xl bg-sky-100 object-cover"
                />
              ) : (
                <span className="grid aspect-[3/2] w-full place-items-center rounded-xl bg-sky-100">
                  <MapPin className="size-6 text-[#0670B8]" aria-hidden />
                </span>
              )}
              <span className="mt-2 block text-body font-semibold group-hover:text-[#0670B8]">
                {c.name}
              </span>
              <span className="block text-sm text-slate-600">
                {c.km < 1 ? "Less than 1 km" : `${c.km} km`}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </GuideSection>
  );
}

/** Visit log and visitor notes. Both are kept for the signed-in user, as on the other place pages. */
function BeenHere({ guide, place }: { guide: PlaceGuide; place: Place }) {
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
      const res = recordPlaceVisit(place.slug, guide.name, place.district);
      if (res.success || res.isDuplicate) setVisited(true);
      setStatus(res.message);
    }, `Sign in to log your visit to ${guide.name}.`);

  const send = (e: FormEvent) => {
    e.preventDefault();
    const content = text.trim();
    if (!content) return;
    requireAuth(() => {
      const note = submitCommunityContribution(
        "review",
        place.slug,
        guide.name,
        "Visitor note",
        content,
      );
      setNotes((n) => [note, ...n]);
      setText("");
      setStatus("Your note is saved on this device only. Other visitors can't see it yet.");
    }, `Sign in to share a note about ${guide.name}.`);
  };

  return (
    <GuideSection
      id="been-here"
      title="Been here?"
      intro="Log your visit, or leave a short note to help the next visitor."
    >
      <button
        type="button"
        onClick={logVisit}
        disabled={visited}
        className={`inline-flex min-h-11 items-center gap-2 rounded-xl border border-sky-200 px-5 text-button font-semibold text-[#0670B8] transition-colors enabled:hover:bg-sky-50 disabled:bg-sky-50 ${FOCUS}`}
      >
        {visited && <Check className="size-4" aria-hidden />}
        {visited ? "Visit logged" : "I have been here"}
      </button>
      <form onSubmit={send} className="mt-5 max-w-xl">
        <label htmlFor="visitor-note" className="text-sm font-medium">
          Your note
        </label>
        <textarea
          id="visitor-note"
          rows={3}
          maxLength={600}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Road, parking, crowd or timings on the day you went"
          className={`mt-1 w-full rounded-xl border border-slate-300 bg-white p-3 text-body placeholder:text-slate-500 ${FOCUS}`}
        />
        <button
          type="submit"
          disabled={!text.trim()}
          className={`mt-2 inline-flex min-h-11 items-center rounded-xl bg-[#0670B8] px-5 text-button font-semibold text-white transition-colors enabled:hover:bg-[#055A94] disabled:bg-slate-200 disabled:text-slate-600 ${FOCUS}`}
        >
          Send note
        </button>
      </form>
      <p role="status" className="mt-3 text-sm text-slate-700">
        {status}
      </p>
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
  const checked = new Date(`${guide.checked}T00:00:00Z`).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
  return (
    <GuideSection
      id="sources"
      title="Sources"
      intro={`Facts checked on ${checked}. Timings, fees and road rules can change, so confirm before a long trip.`}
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
