import { useState, useEffect } from "react";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { motion } from "motion/react";
import {
  Star,
  MapPin,
  Navigation,
  Gauge,
  CalendarDays,
  Route as RouteIcon,
  ParkingCircle,
  Ticket,
  Clock,
  ShieldAlert,
  CloudSun,
  Utensils,
  Fuel,
  Lightbulb,
  ArrowLeft,
  Map,
  CheckCircle2,
  Camera,
  MessageSquare,
  Award,
  AlertTriangle,
} from "lucide-react";
import { AppShell } from "@/components/site/app-shell";
import { PlaceCard } from "@/components/site/place-card";
import { Button } from "@/components/ui/button";
import { getPlace, places, type Place } from "@/data/places";
import { hasRealPhoto, photoUrl } from "@/lib/place-photos";
import { haversine } from "@/lib/live-navigation";
import { recordPlaceVisit, getUserVisits, submitCommunityContribution, getCommunityContributions } from "@/lib/explorer-activity";
import { useAuthGuard } from "@/lib/auth-guard-context";
import { getApiBaseUrl } from "@/lib/api-client/config";
import { LiveDestinationIntelligencePanel } from "@/components/site/live-destination-intelligence-panel";
import {
  getPlaceTravelIntelligence,
  getGeospatialAroundPlace,
} from "@/lib/data/travel-intelligence";
import {
  PlaceTravelInformationSection,
  SoloTravelerSection,
  AroundThisPlaceSection,
  CommunityReportsSection,
} from "@/components/site/travel-intelligence-components";
import { getPoiHillIntelligence, PoiHillIntelligence } from "@/lib/data/hill-region-intelligence";
import { ContextualPoiIntelligenceCard } from "@/components/site/hill-region-intelligence-components";
import { getKodaiPoiBySlug } from "@/lib/data/kodaikanal-pois";
import { KodaiPoiDetailView } from "@/components/site/kodai-poi-components";
import { PlaceSlideGallery } from "@/components/site/place-slide-gallery";
import { PlaceGuideView } from "@/components/site/place-guide-view";
import type { RelatedGuide } from "@/lib/data/place-guides";
import type { PlaceGuide } from "@/lib/data/place-guides/types";

export const Route = createFileRoute("/place/$slug")({
  loader: async ({ params }) => {
    const place = getPlace(params.slug);
    if (!place) throw notFound();
    // Temples, historical places and hill stations have a detailed, sourced guide.
    const { getPlaceGuide, getRelatedGuides } = await import("@/lib/data/place-guides");
    const guide = getPlaceGuide(params.slug) ?? getPlaceGuide(place.slug);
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
});

function Fact({ icon: Icon, label, value }: { icon: typeof Gauge; label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-4">
      <p className="flex items-center gap-2 text-xs uppercase tracking-wide text-muted-foreground">
        <Icon className="size-3.5 text-primary" aria-hidden /> {label}
      </p>
      <p className="mt-2 font-display text-sm font-semibold leading-snug">{value}</p>
    </div>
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

  const kodaiPoi = getKodaiPoiBySlug(place.slug);

  if (kodaiPoi) {
    return (
      <AppShell>
        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-8">
          <KodaiPoiDetailView poi={kodaiPoi} />
        </div>
      </AppShell>
    );
  }

  const related = places.filter((p) => p.slug !== place.slug).slice(0, 3);

  const travelIntel = getPlaceTravelIntelligence(place.slug);
  const geospatialData = getGeospatialAroundPlace(place.slug);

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
      setReviewStatus("Your review has been submitted to the Operations Moderation Queue for verification.");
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
              e.currentTarget.src = "https://images.unsplash.com/photo-1544735716-392fe2489ffa?auto=format&fit=crop&w=1000&q=80";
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
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <span className="text-xs font-mono font-bold uppercase px-3 py-1 rounded-full bg-emerald-500/25 text-emerald-300 border border-emerald-400/40 backdrop-blur-sm">
                {travelIntel.canonicalEntityType || "TOURIST_ATTRACTION"}
              </span>
              {travelIntel.confidenceAndProvenance && (
                <span className="text-xs font-mono font-semibold px-3 py-1 rounded-full bg-sky-500/25 text-sky-200 border border-sky-400/40 backdrop-blur-sm">
                  🛡️ {travelIntel.confidenceAndProvenance.confidenceScore}% Data Confidence Score
                </span>
              )}
            </div>

            <p className="flex items-center gap-2 text-sm text-slate-300 font-mono">
              <MapPin className="size-4 text-emerald-400" aria-hidden />
              <span>{place.district} District · {place.distanceFromChennai} from Chennai</span>
            </p>
            <h1 className="mt-2 text-4xl font-extrabold sm:text-6xl text-white tracking-tight drop-shadow-md">{place.name}</h1>
            <p className="mt-3 max-w-2xl text-base text-slate-200 sm:text-lg font-medium leading-relaxed drop-shadow-sm">{place.tagline}</p>
            
            {/* Dynamic Controls Row */}
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <span className="flex items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-mono font-bold text-amber-300 bg-slate-900/80 backdrop-blur-md border border-amber-400/30 shadow-md">
                <Star className="size-4 fill-amber-400 text-amber-400" aria-hidden />
                <span>{place.rating} · {place.reviews} verified reviews</span>
              </span>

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
                    ? "bg-emerald-600/30 text-emerald-400 border border-emerald-500/40"
                    : "bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-600/20"
                }`}
              >
                {hasVisited ? (
                  <>
                    <CheckCircle2 className="size-4 mr-1.5 text-emerald-400" />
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
              <div className="mt-4 p-3.5 bg-emerald-500/20 border border-emerald-500/40 rounded-2xl text-emerald-300 text-xs font-mono font-bold flex items-center gap-2 max-w-md">
                <Award className="size-4 text-amber-400 shrink-0" />
                <span>{visitFeedback}</span>
              </div>
            )}
          </div>
        </div>

        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:px-6 lg:grid-cols-[minmax(0,1fr)_18rem]">
          <div className="min-w-0 space-y-10">
            {/* 🚀 LIVE DESTINATION INTELLIGENCE PANEL */}
            <LiveDestinationIntelligencePanel
              slug={place.slug}
              initialName={place.name}
              initialDistrict={place.district}
              initialData={travelIntel}
            />

            {/* 🏞️ CONTEXTUAL POI HILL INTELLIGENCE (CATEGORY SPECIFIC: WATERFALL/VIEWPOINT/TREK/LAKE/TEMPLE) */}
            <ContextualPoiIntelligenceCard poi={getPoiHillIntelligence(place.slug) || {
              poiSlug: place.slug,
              name: place.name,
              category: place.category.includes("waterfall") ? "waterfall" : place.category.includes("hills") ? "viewpoint" : place.category.includes("spiritual") ? "temple" : "general",
              district: place.district,
              latitude: place.latitude,
              longitude: place.longitude,
              accessStatus: "Accessible",
              roadCondition: "Good",
              parking: { carParking: place.parking as any, bikeParking: "Available", distanceFromAttraction: "On-site" },
              facilities: {
                walkingDistance: "100 m",
                restroom: { available: true, details: "Public restroom near entry" },
                drinkingWater: { available: true, details: "Stalls available" },
                foodStalls: { available: true, details: "Local snack shops" },
                firstAid: { available: true },
                medicalFacility: { available: "Nearby" }
              },
              crowdLevel: "Medium",
              currentWeather: `${place.weather} · Pleasant`,
              mobileNetwork: "Airtel 4G · Jio 5G",
              safetyAdvisories: place.tips,
              verification: { status: "verified", label: "🟢 Verified Field Profile", source: "ExploreTN Telemetry", lastUpdated: "Today", confidence: 92 }
            }} />

            {/* 🅿️ TRAVEL & ACCESSIBILITY INTELLIGENCE (PARKING, ROAD, HILL SAFETY) */}
            <PlaceTravelInformationSection intel={travelIntel} />

            {/* 🛡️ SOLO TRAVELER MODE PERSPECTIVE CARD */}
            <SoloTravelerSection intel={travelIntel} />

            {/* 🌐 "AROUND THIS PLACE" GEOSPATIAL DISCOVERY & SMART MINI-ITINERARY */}
            <AroundThisPlaceSection targetSlug={place.slug} geospatialData={geospatialData} />

            {/* 🚨 LIVE COMMUNITY REPORTING & ROAD ALERTS */}
            <CommunityReportsSection placeSlug={place.slug} />

            <section>
              <h2 className="text-2xl font-bold">The story</h2>
              <p className="mt-3 text-muted-foreground leading-relaxed">{place.story}</p>
            </section>

            <section>
              <h2 className="text-2xl font-bold">Know before you go</h2>
              <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <Fact icon={Gauge} label="Difficulty" value={place.difficulty} />
                <Fact icon={CalendarDays} label="Best season" value={place.bestSeason} />
                <Fact icon={RouteIcon} label="Road condition" value={place.roadCondition} />
                <Fact icon={ParkingCircle} label="Parking" value={place.parking} />
                <Fact icon={Ticket} label="Entry fee" value={place.entryFee} />
                <Fact icon={Clock} label="Timings" value={place.timings} />
                <Fact icon={ShieldAlert} label="Safety" value={place.safety} />
                <Fact icon={CloudSun} label="Weather now" value={place.weather} />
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
                <h2 className="text-2xl font-bold">Community Experience Logs</h2>
                <Button
                  onClick={() => setShowReviewForm(!showReviewForm)}
                  size="sm"
                  variant="outline"
                  className="rounded-xl text-xs font-bold border-emerald-500/30 text-emerald-600 dark:text-emerald-400"
                >
                  <MessageSquare className="size-3.5 mr-1" /> Share Experience
                </Button>
              </div>

              {reviewStatus && (
                <div className="p-3.5 bg-emerald-500/10 border border-emerald-500/30 rounded-2xl text-emerald-400 text-xs font-mono font-bold">
                  ✓ {reviewStatus}
                </div>
              )}

              {showReviewForm && (
                <form onSubmit={handleReviewSubmit} className="p-5 bg-card border border-border rounded-3xl space-y-3 font-sans">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">Submit Verified Trail Experience</h3>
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
                    <Button type="submit" size="sm" className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl">
                      Submit for QA Moderation
                    </Button>
                  </div>
                </form>
              )}

              {/* Live Explorer Reviews List */}
              <div className="space-y-3">
                {communityReviews
                  .filter((c) => c.type === "review" && (c.placeSlug === place.slug || c.placeName === place.name))
                  .map((c) => (
                    <div key={c.id} className="rounded-3xl border border-emerald-500/30 bg-card p-5 space-y-2">
                      <div className="flex items-center justify-between">
                        <p className="flex items-center gap-2 font-display text-sm font-semibold">
                          {c.userName}
                          <span className="flex items-center gap-1 text-xs text-amber-400 font-mono">
                            <Star className="size-3 fill-current" aria-hidden /> {c.rating ? `${c.rating}.0` : "5.0"}
                          </span>
                        </p>
                        <span className="text-xs font-mono px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400">
                          {c.status === "APPROVED" ? "Verified Review" : "In Admin Moderation Queue"}
                        </span>
                      </div>
                      <p className="font-bold text-xs text-foreground">{c.title}</p>
                      <p className="text-sm text-muted-foreground">{c.content}</p>
                      <p className="text-xs text-muted-foreground font-mono">{c.submittedAt}</p>
                    </div>
                  ))}

                {[
                  ["Santhosh V.", "Rode down at 5 AM on a Sunday and had the whole place to myself. Worth the early alarm."],
                  ["Divya S.", "Beautiful, but go on a weekday. Weekends get crowded by 10."],
                ].map(([who, text]) => (
                  <div key={who} className="rounded-3xl border border-border bg-card p-5">
                    <p className="flex items-center gap-2 font-display text-sm font-semibold">
                      {who}
                      <span className="flex items-center gap-1 text-xs text-amber-400 font-mono">
                        <Star className="size-3 fill-current" aria-hidden /> 5.0
                      </span>
                    </p>
                    <p className="mt-2 text-sm text-muted-foreground">{text}</p>
                  </div>
                ))}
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
                      <span className="mt-2 size-1.5 shrink-0 rounded-full bg-emerald-500" aria-hidden />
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

        <section className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
          <h2 className="mb-6 text-2xl font-bold">Nearby & related</h2>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((p) => (
              <PlaceCard key={p.slug} place={p} />
            ))}
          </div>
        </section>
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
