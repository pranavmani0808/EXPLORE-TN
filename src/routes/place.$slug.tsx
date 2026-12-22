import { useState, useEffect } from "react";
import { createFileRoute, Link, notFound, redirect } from "@tanstack/react-router";
import { motion } from "motion/react";
import {
  MapPin,
  Navigation,
  CloudSun,
  Utensils,
  Fuel,
  Lightbulb,
  ArrowLeft,
  Map,
  CheckCircle2,
  MessageSquare,
  Award,
} from "lucide-react";
import { AppShell } from "@/components/site/app-shell";
import { PlaceCard } from "@/components/site/place-card";
import { Button } from "@/components/ui/button";
import { getPlace, places, type Place } from "@/data/places";
import { hasRealPhoto, photoUrl } from "@/lib/place-photos";
import { haversine } from "@/lib/live-navigation";
import { recordPlaceVisit, getUserVisits, submitCommunityContribution, getCommunityContributions } from "@/lib/explorer-activity";
import { useAuthGuard } from "@/lib/auth-guard-context";
import { fetchConditions, type Conditions } from "@/lib/place-conditions";
import { PlaceSlideGallery } from "@/components/site/place-slide-gallery";
import { PlaceGuideView } from "@/components/site/place-guide-view";
import type { RelatedGuide } from "@/lib/data/place-guides";
import type { PlaceGuide } from "@/lib/data/place-guides/types";

export const Route = createFileRoute("/place/$slug")({
  loader: async ({ params }) => {
    const { getDistrictSpotPlace, placeFromGuide } = await import("@/lib/district-spot-place");
    // Temples, historical places and hill stations have a detailed, sourced guide.
    const { getPlaceGuide, getRelatedGuides } = await import("@/lib/data/place-guides");
    const named = getPlaceGuide(params.slug);
    const known = getPlace(params.slug) ?? getDistrictSpotPlace(params.slug);
    // Some guides cover places that are not in the catalogue.
    const place = known ?? (named && placeFromGuide(named));
    if (!place) {
      // A district name belongs on the district page. getDistrictBySlug falls back to Madurai for unknown names.
      const { getDistrictBySlug } = await import("@/lib/data/districts");
      const district = getDistrictBySlug(params.slug)?.slug;
      if (district && (district !== "madurai" || params.slug.toLowerCase() === "madurai")) {
        throw redirect({ to: "/districts/$districtSlug", params: { districtSlug: district } });
      }
      throw notFound();
    }
    const guide = named ?? getPlaceGuide(place.slug);
    return { place, guide, related: guide ? getRelatedGuides(guide) : [] };
  },
  head: ({ loaderData }) => {
    if (!loaderData) {
      return { meta: [{ title: "Place not found — ExplorerTN" }, { name: "robots", content: "noindex" }] };
    }
    const { place, guide } = loaderData;
    if (guide) {
      const title =
        guide.kind === "hill"
          ? `${guide.name} travel guide: best time, weather, safety, places`
          : `${guide.name}: history, timings, what it is famous for`;
      return {
        meta: [
          { title: `${title} — ExplorerTN` },
          { name: "description", content: guide.summary },
          { property: "og:title", content: title },
          { property: "og:description", content: guide.summary },
        ],
      };
    }
    return {
      meta: [
        { title: `${place.name}, ${place.district} — ExplorerTN` },
        { name: "description", content: place.tagline },
        { property: "og:title", content: `${place.name} — ExplorerTN` },
        { property: "og:description", content: place.tagline },
      ],
    };
  },
  component: PlacePage,
  notFoundComponent: PlaceNotFound,
});

/** Live weather from Open-Meteo. Shows nothing if it cannot be loaded. */
function WeatherNow({ lat, lng }: { lat: number; lng: number }) {
  const [now, setNow] = useState<Conditions["now"] | null>(null);
  useEffect(() => {
    let live = true;
    setNow(null);
    fetchConditions(lat, lng)
      .then((c) => live && setNow(c.now))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [lat, lng]);
  if (!now) return null;
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-border bg-card p-4 text-sm">
      <CloudSun className="size-6 shrink-0 text-primary" aria-hidden />
      <p>
        <span className="font-semibold">
          {now.temp}°C now, {now.sky.toLowerCase()}
        </span>
        <span className="block text-muted-foreground">
          Humidity {now.humidity}%, wind {now.wind} km/h. Source: Open-Meteo
        </span>
      </p>
    </div>
  );
}

function PlaceNotFound() {
  return (
    <AppShell>
      <div className="mx-auto max-w-xl px-4 pb-24 pt-36 text-center">
        <h1 className="text-3xl font-bold">Place not found</h1>
        <p className="mt-3 text-muted-foreground">
          We don't have a page for this place. It may be spelled differently, or we haven't added it yet.
        </p>
        <Button size="lg" className="mt-6 rounded-2xl" asChild>
          <Link to="/places">Search all places</Link>
        </Button>
      </div>
    </AppShell>
  );
}

function PlacePage() {
  const { place, guide, related } = Route.useLoaderData() as {
    place: Place;
    guide?: PlaceGuide;
    related: RelatedGuide[];
  };
  if (!guide) return <GenericPlacePage />;
  return (
    <AppShell>
      <PlaceGuideView key={guide.slug} guide={guide} related={related} place={place} />
    </AppShell>
  );
}

function GenericPlacePage() {
  const { requireAuth } = useAuthGuard();
  const { place } = Route.useLoaderData() as { place: Place };

  // Nearest places first, straight-line distance.
  const nearby = places
    .filter((p) => p.slug !== place.slug && p.name !== place.name)
    .map((p) => ({ p, km: haversine([place.latitude, place.longitude], [p.latitude, p.longitude]) / 1000 }))
    .filter((x) => x.km <= 40)
    .sort((a, b) => a.km - b.km)
    .slice(0, 6);

  const [hasVisited, setHasVisited] = useState(false);
  const [visitFeedback, setVisitFeedback] = useState<string | null>(null);
  const [communityReviews, setCommunityReviews] = useState<ReturnType<typeof getCommunityContributions>>([]);

  // Review Form State
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [reviewTitle, setReviewTitle] = useState("");
  const [reviewContent, setReviewContent] = useState("");
  const [reviewStatus, setReviewStatus] = useState<string | null>(null);

  useEffect(() => {
    const visits = getUserVisits();
    setHasVisited(visits.some((v) => v.placeSlug === place.slug));
    setCommunityReviews(getCommunityContributions());
  }, [place.slug]);

  const ownReviews = communityReviews.filter(
    (c) => c.type === "review" && (c.placeSlug === place.slug || c.placeName === place.name),
  );

  const handleRecordVisit = () => {
    requireAuth(() => {
      const res = recordPlaceVisit(place.slug, place.name, place.district, "Manual Explorer Log");
      setVisitFeedback(res.message);
      if (res.success) {
        setHasVisited(true);
      }
    }, `Sign in to log your visit to ${place.name}.`);
  };

  const handleReviewSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewContent) return;
    requireAuth(() => {
      submitCommunityContribution("review", place.slug, place.name, reviewTitle || "Explorer Review", reviewContent);
      setCommunityReviews(getCommunityContributions());
      setReviewStatus("Saved on this device. Reviews are not public yet, so other visitors cannot see it.");
      setReviewTitle("");
      setReviewContent("");
      setShowReviewForm(false);
    }, `Sign in to submit a review for ${place.name}.`);
  };

  return (
    <AppShell>
      <article className="font-sans">
        <div className="relative flex min-h-[70vh] items-end overflow-hidden">
          <motion.img
            src={place.image}
            alt={place.name}
            onError={(e) => {
              e.currentTarget.src = "/images/photo-coming-soon.svg";
            }}
            initial={{ scale: 1.1 }}
            animate={{ scale: 1 }}
            transition={{ duration: 1.8, ease: "easeOut" }}
            className="absolute inset-0 size-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/60 to-slate-900/30" />
          <div className="relative mx-auto w-full max-w-6xl px-4 pb-10 pt-24 sm:px-6">
            <div className="flex flex-wrap items-center gap-3 mb-6">
              <Link
                to="/places"
                className="inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-bold text-white bg-slate-900/70 backdrop-blur-md border border-white/20 hover:bg-slate-800 transition"
              >
                <ArrowLeft className="size-3.5" aria-hidden /> Back to All Places
              </Link>

              <Link
                to="/districts/$districtSlug"
                params={{ districtSlug: (place.district || "chennai").toLowerCase().replace(/[^a-z0-9]+/g, "-") }}
                className="inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-bold text-amber-300 bg-amber-950/40 backdrop-blur-md border border-amber-400/40 hover:bg-amber-900/60 transition"
              >
                <MapPin className="size-3.5 text-amber-400" /> Explore {place.district} District Guide →
              </Link>
            </div>
            <p className="flex items-center gap-2 text-sm text-slate-300 font-mono">
              <MapPin className="size-4 text-sky-400" aria-hidden />
              <span>
                {place.district} District
                {place.distanceFromChennai ? ` · ${place.distanceFromChennai} from Chennai` : ""}
              </span>
            </p>
            <h1 className="mt-2 text-4xl font-extrabold sm:text-6xl text-white tracking-tight drop-shadow-md">{place.name}</h1>
            <p className="mt-3 max-w-2xl text-base text-slate-200 sm:text-lg font-medium leading-relaxed drop-shadow-sm">{place.tagline}</p>
            
            {/* Dynamic Controls Row */}
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link
                to="/routes"
                search={{ place: place.slug }}
                className="inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-bold text-sky-300 bg-slate-900/80 backdrop-blur-md border border-sky-400/30 hover:bg-sky-950/60 transition shadow-md"
              >
                <Map className="size-4" />
                <span>View on Map</span>
              </Link>

              {/* Explicit "I've Been Here" Visit Button */}
              <Button
                onClick={handleRecordVisit}
                disabled={hasVisited}
                size="lg"
                className={`rounded-2xl font-black text-xs shadow-lg transition cursor-pointer ${
                  hasVisited
                    ? "bg-sky-600/30 text-sky-400 border border-sky-500/40"
                    : "bg-primary hover:bg-primary/90 text-primary-foreground shadow-sky-600/20"
                }`}
              >
                {hasVisited ? (
                  <>
                    <CheckCircle2 className="size-4 mr-1.5 text-sky-400" />
                    <span>Visit Logged (Stamp Unlocked)</span>
                  </>
                ) : (
                  <>
                    <Award className="size-4 mr-1.5 text-amber-300" />
                    <span>Log Visit: I've Been Here</span>
                  </>
                )}
              </Button>

              <Button size="lg" className="rounded-2xl" asChild>
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place.name + " " + place.district)}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  <Navigation className="size-4" />
                  <span>Navigate</span>
                </a>
              </Button>
            </div>

            {/* Visit Log Feedback Alert */}
            {visitFeedback && (
              <div className="mt-4 p-3.5 bg-sky-500/20 border border-sky-500/40 rounded-2xl text-sky-100 text-xs font-mono font-bold flex items-center gap-2 max-w-md">
                <Award className="size-4 text-amber-400 shrink-0" />
                <span>{visitFeedback}</span>
              </div>
            )}
          </div>
        </div>

        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:px-6 lg:grid-cols-[minmax(0,1fr)_18rem]">
          <div className="min-w-0 space-y-10">
            <section>
              <h2 className="text-2xl font-bold">The story</h2>
              <p className="mt-3 text-muted-foreground leading-relaxed">{place.story}</p>
            </section>

            <section>
              <h2 className="text-2xl font-bold">Know before you go</h2>
              <div className="mt-4 space-y-3">
                <WeatherNow lat={place.latitude} lng={place.longitude} />
                <div className="rounded-2xl border border-border bg-card p-4 text-sm">
                  <p className="font-semibold">Timings, entry fee and parking are not verified yet</p>
                  <p className="mt-1 text-muted-foreground">
                    Please check with the place before you travel.{" "}
                    <a
                      href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${place.name} ${place.district}`)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-medium text-primary hover:underline"
                    >
                      Look it up on Google Maps <span aria-hidden>↗</span>
                    </a>
                  </p>
                </div>
              </div>
            </section>

            {(() => {
              // Only real photos: this place's own, then places within 15 km, each captioned with its own name.
              const near = places
                .filter((p) => p.slug !== place.slug && hasRealPhoto(p.image))
                .map((p) => ({ p, km: haversine([place.latitude, place.longitude], [p.latitude, p.longitude]) / 1000 }))
                .filter((x) => x.km <= 15)
                .sort((a, b) => a.km - b.km)
                .slice(0, 5)
                .map((x) => ({ slug: x.p.slug, image: x.p.image, caption: x.p.name }));
              const tiles = [
                ...(hasRealPhoto(place.image) ? [{ slug: place.slug, image: place.image, caption: place.name }] : []),
                ...near,
              ].filter((t, i, all) => all.findIndex((o) => o.image === t.image) === i);
              if (!tiles.length) return null;
              return (
                <PlaceSlideGallery
                  heading="Gallery"
                  className="mt-4"
                  placeName={place.name}
                  category={place.category}
                  hideBroken
                  photos={tiles.map((t) => ({
                    src: photoUrl(t.image),
                    alt: t.caption,
                    title: t.caption,
                  }))}
                />
              );
            })()}

            {/* Community Reviews & Share Experience Section */}
            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-2xl font-bold">Reviews</h2>
                <Button
                  onClick={() => setShowReviewForm(!showReviewForm)}
                  size="sm"
                  variant="outline"
                  className="rounded-xl text-xs font-bold border-sky-500/30 text-sky-600 dark:text-sky-400"
                >
                  <MessageSquare className="size-3.5 mr-1" /> Write a review
                </Button>
              </div>

              {reviewStatus && (
                <div className="p-3.5 bg-sky-500/10 border border-sky-500/30 rounded-2xl text-sky-700 text-xs font-mono font-bold">
                  ✓ {reviewStatus}
                </div>
              )}

              {showReviewForm && (
                <form onSubmit={handleReviewSubmit} className="p-5 bg-card border border-border rounded-3xl space-y-3 font-sans">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">Your review</h3>
                  <input
                    type="text"
                    placeholder="Review headline (e.g. Early morning ride recommendation)"
                    value={reviewTitle}
                    onChange={(e) => setReviewTitle(e.target.value)}
                    className="w-full h-9 px-3 bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl text-xs"
                  />
                  <textarea
                    rows={3}
                    required
                    placeholder="Describe road conditions, parking, or tips..."
                    value={reviewContent}
                    onChange={(e) => setReviewContent(e.target.value)}
                    className="w-full p-3 bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl text-xs"
                  />
                  <div className="flex justify-end gap-2">
                    <Button type="button" onClick={() => setShowReviewForm(false)} variant="outline" size="sm" className="text-xs rounded-xl">
                      Cancel
                    </Button>
                    <Button type="submit" size="sm" className="bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-bold rounded-xl">
                      Save review
                    </Button>
                  </div>
                </form>
              )}

              {/* Live Explorer Reviews List */}
              <div className="space-y-3">
                {ownReviews.map((c) => (
                    <div key={c.id} className="rounded-3xl border border-sky-500/30 bg-card p-5 space-y-2">
                      <div className="flex items-center justify-between">
                        <p className="flex items-center gap-2 font-display text-sm font-semibold">
                          {c.userName}
                        </p>
                        <span className="text-xs font-mono px-2 py-0.5 rounded-full bg-sky-500/10 text-sky-700">
                          Only on this device
                        </span>
                      </div>
                      <p className="font-bold text-xs text-foreground">{c.title}</p>
                      <p className="text-sm text-muted-foreground">{c.content}</p>
                      <p className="text-xs text-muted-foreground font-mono">{c.submittedAt}</p>
                    </div>
                  ))}

                {ownReviews.length === 0 && (
                  <p className="rounded-3xl border border-dashed border-border bg-card p-5 text-sm text-muted-foreground">
                    No reviews yet.
                  </p>
                )}
              </div>
            </section>
          </div>

          <aside className="min-w-0 space-y-4 lg:sticky lg:top-28 lg:h-fit">
            {place.tips.length > 0 && (
              <div className="glass rounded-3xl p-5">
                <p className="flex items-center gap-2 font-display text-sm font-semibold">
                  <Lightbulb className="size-4 text-amber-400" aria-hidden /> Travel tips
                </p>
                <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
                  {place.tips.map((t) => (
                    <li key={t} className="flex gap-2">
                      <span className="mt-2 size-1.5 shrink-0 rounded-full bg-sky-500" aria-hidden />
                      {t}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <NearbyCard
              icon={<Utensils className="size-4 text-amber-500" aria-hidden />}
              title="Nearby food"
              items={realNearby(place.nearbyFood)}
              mapsQuery="restaurants"
              mapsLabel="Find restaurants nearby"
              place={place}
            />
            <NearbyCard
              icon={<Fuel className="size-4 text-blue-400" aria-hidden />}
              title="Fuel stops"
              items={realNearby(place.nearbyFuel)}
              mapsQuery="petrol bunk"
              mapsLabel="Find petrol bunks nearby"
              place={place}
            />
          </aside>
        </div>

        {nearby.length > 0 && (
          <section className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
            <h2 className="mb-6 text-2xl font-bold">Nearby places</h2>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {nearby.map(({ p, km }) => (
                <div key={p.slug}>
                  <PlaceCard place={p} />
                  <p className="mt-2 text-sm text-muted-foreground">
                    About {km < 1 ? "1" : Math.round(km)} km away in a straight line
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}
      </article>
    </AppShell>
  );
}

// Generic stand-ins used when a place has no real food/fuel data.
const PLACEHOLDER_NEARBY = new Set(["local eatery", "local eateries", "petrol bunk"]);

function realNearby(items: string[] | undefined): string[] {
  return (items ?? []).filter((i) => !PLACEHOLDER_NEARBY.has(i.trim().toLowerCase()));
}

function NearbyCard({
  icon,
  title,
  items,
  mapsQuery,
  mapsLabel,
  place,
}: {
  icon: React.ReactNode;
  title: string;
  items: string[];
  mapsQuery: string;
  mapsLabel: string;
  place: Place;
}) {
  const near =
    place.latitude != null && place.longitude != null
      ? `${place.latitude},${place.longitude}`
      : `${place.name}, ${place.district}`;
  const href = `https://www.google.com/maps/search/${encodeURIComponent(`${mapsQuery} near ${near}`)}`;
  return (
    <div className="glass rounded-3xl p-5">
      <p className="flex items-center gap-2 font-display text-sm font-semibold">
        {icon} {title}
      </p>
      {items.length > 0 && (
        <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
          {items.map((f) => (
            <li key={f}>{f}</li>
          ))}
        </ul>
      )}
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
      >
        {mapsLabel} <span aria-hidden>↗</span>
      </a>
    </div>
  );
}
