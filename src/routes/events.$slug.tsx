import React, { useState } from "react";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { AppShell } from "@/components/site/app-shell";
import { eventDateLabel, findEvent, getUpcomingEvents, hasEnded, isYearly, eventPlace } from "@/lib/data/events-data";
import { EventDiscoveryCard } from "@/components/events/event-discovery-card";
import { getSavedEventIds, saveEventToUser, removeSavedEvent } from "@/lib/events-state-manager";
import { toast } from "sonner";
import {
  CalendarDays,
  MapPin,
  Clock,
  ShieldCheck,
  Bookmark,
  Share2,
  Sparkles,
  ArrowRight,
  CheckCircle2,
  Compass,
} from "lucide-react";

export const Route = createFileRoute("/events/$slug")({
  loader: async ({ params }) => {
    const event = await findEvent(params.slug);
    if (!event) throw notFound();
    return { event };
  },
  head: ({ loaderData }) => {
    const event = loaderData?.event;
    if (!event) return { meta: [{ title: "Event — ExploreTN" }] };
    return {
      meta: [
        { title: `${event.title} — ExploreTN Events` },
        { name: "description", content: event.shortDescription },
        { property: "og:title", content: event.title },
        { property: "og:description", content: event.shortDescription },
        { property: "og:image", content: event.coverImage },
      ],
    };
  },
  component: EventDetailPage,
});

function EventDetailPage() {
  const { event } = Route.useLoaderData();

  const [isSaved, setIsSaved] = useState(() => getSavedEventIds().includes(event.id));
  const ended = hasEnded(event);

  const relatedEvents = getUpcomingEvents()
    .filter((e) => e.id !== event.id && (e.category === event.category || e.district === event.district))
    .slice(0, 3);

  const handleToggleSave = () => {
    if (isSaved) {
      removeSavedEvent(event.id);
      setIsSaved(false);
      toast.success(`Removed from saved experiences`);
    } else {
      saveEventToUser(event.id);
      setIsSaved(true);
      toast.success(`Saved "${event.title}" to your ExploreTN bucket list!`);
    }
  };

  const handleShare = async () => {
    const url = window.location.href;
    if (navigator.clipboard) {
      await navigator.clipboard.writeText(url);
      toast.success("Event link copied to clipboard!");
    }
  };

  return (
    <AppShell>
      <div className="min-h-screen bg-slate-50 text-slate-800 font-sans pb-24">
        {/* HERO BANNER SECTION */}
        <section className="relative w-full h-[360px] sm:h-[460px] overflow-hidden bg-zinc-950">
          <img
            src={event.coverImage}
            alt={event.title}
            className="w-full h-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#09090b] via-zinc-950/60 to-transparent" />

          {/* Breadcrumb & Actions */}
          <div className="absolute top-6 inset-x-4 sm:inset-x-8 max-w-7xl mx-auto flex items-center justify-between z-10">
            <Link
              to="/events"
              className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-zinc-950/80 border border-zinc-700 text-xs font-semibold text-zinc-300 hover:text-white backdrop-blur-md transition"
            >
              ← Back to Events
            </Link>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleShare}
                className="size-9 rounded-full bg-zinc-950/80 border border-zinc-700 flex items-center justify-center text-zinc-300 hover:text-white backdrop-blur-md transition cursor-pointer"
                title="Share event"
              >
                <Share2 className="size-4" />
              </button>
              <button
                type="button"
                onClick={handleToggleSave}
                className={`size-9 rounded-full border flex items-center justify-center backdrop-blur-md transition cursor-pointer ${
                  isSaved
                    ? "bg-primary text-primary-foreground border-sky-400 shadow-md shadow-sky-500/30"
                    : "bg-zinc-950/80 text-zinc-300 border-zinc-700 hover:text-white"
                }`}
                title={isSaved ? "Saved" : "Save to bucket list"}
              >
                <Bookmark className={`size-4 ${isSaved ? "fill-current" : ""}`} />
              </button>
            </div>
          </div>

          {/* Hero Bottom Meta */}
          <div className="absolute bottom-6 inset-x-4 sm:inset-x-8 max-w-7xl mx-auto z-10 space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sky-500/20 text-sky-200 border border-sky-500/40 text-xs font-bold uppercase tracking-wider backdrop-blur-md">
                <span>{event.categoryIcon}</span>
                <span>{event.categoryLabel}</span>
              </span>

              {event.isExploreTnVerified && (
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-sky-500/20 text-sky-300 border border-sky-500/40 text-xs font-semibold backdrop-blur-md">
                  <ShieldCheck className="size-3.5 text-sky-400" />
                  ExploreTN Verified
                </span>
              )}

              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-zinc-900/80 text-zinc-300 border border-zinc-700 text-xs font-mono backdrop-blur-md">
                {event.priceDisplay}
              </span>
            </div>

            <h1 className="text-2xl sm:text-4xl md:text-5xl font-black font-display text-white tracking-tight drop-shadow-lg">
              {event.title}
            </h1>

            <div className="flex flex-wrap items-center gap-4 text-xs sm:text-sm text-zinc-300 font-medium">
              <span className="flex items-center gap-1.5">
                <MapPin className="size-4 text-sky-300" />
                {eventPlace(event)}
              </span>
              <span className="flex items-center gap-1.5">
                <CalendarDays className="size-4 text-sky-300" />
                {eventDateLabel(event)}
              </span>
              {event.timeText && !isYearly(event) && (
                <span className="flex items-center gap-1.5">
                  <Clock className="size-4 text-zinc-400" />
                  {event.timeText}
                </span>
              )}
            </div>
          </div>
        </section>

        {/* MAIN DETAIL GRID */}
        <div className="max-w-7xl mx-auto px-4 sm:px-8 pt-8 grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* LEFT 2 COLUMNS: CONTENT & SECTIONS */}
          <div className="lg:col-span-2 space-y-8">
            {/* Overview Section */}
            <section className="space-y-4 rounded-3xl bg-white border border-slate-200/80 p-6 sm:p-8 shadow-sm">
              <h2 className="font-display font-bold text-xl text-slate-900">About the Experience</h2>
              <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-line">
                {event.fullDescription}
              </p>
              {event.source && (
                <p className="text-sm text-slate-600">
                  Dates from{" "}
                  <a
                    href={event.source.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-sky-700 underline underline-offset-4"
                  >
                    {event.source.label}
                  </a>
                  , checked on {event.source.checked}.
                </p>
              )}
            </section>

            {/* GROUP TRIP SPECIALIZED SECTION */}
            {event.groupTrip && (
              <section className="space-y-6 rounded-3xl bg-white border border-sky-200 p-6 sm:p-8">
                <div className="flex items-center justify-between border-b border-slate-200 pb-4">
                  <div>
                    <span className="text-xs uppercase font-bold tracking-wider text-sky-600 font-mono">
                      Curated Road Expedition
                    </span>
                    <h2 className="font-display font-bold text-xl text-slate-900">
                      Group Trip Itinerary & Inclusions
                    </h2>
                  </div>
                  <div className="text-right">
                    <span className="text-xs text-slate-500">Capacity</span>
                    <p className="text-sm font-bold text-sky-600">
                      {event.groupTrip.joinedCount} / {event.groupTrip.totalSeats} Joined
                    </p>
                  </div>
                </div>

                {/* Day-by-day Itinerary */}
                <div className="space-y-4">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Day-by-Day Schedule
                  </h3>
                  {event.groupTrip.itinerary.map((day) => (
                    <div
                      key={day.day}
                      className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2"
                    >
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded-md bg-primary text-primary-foreground text-xs font-black">
                          DAY {day.day}
                        </span>
                        <h4 className="font-bold text-sm text-slate-900">{day.title}</h4>
                      </div>
                      <p className="text-xs text-slate-600 leading-relaxed">{day.description}</p>
                      <div className="flex flex-wrap gap-2 pt-1">
                        {day.highlights.map((h, i) => (
                          <span
                            key={i}
                            className="px-2 py-0.5 rounded-lg bg-slate-50 text-xs text-sky-700 border border-slate-200"
                          >
                            ✓ {h}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Inclusions & Exclusions */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                  <div className="p-4 rounded-2xl bg-slate-50 border border-sky-200 space-y-2">
                    <h4 className="text-xs font-bold text-sky-600 uppercase tracking-wider">
                      What's Included
                    </h4>
                    <ul className="text-xs text-slate-600 space-y-1.5">
                      {event.groupTrip.inclusions.map((item, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <CheckCircle2 className="size-3.5 text-sky-600 shrink-0 mt-0.5" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="p-4 rounded-2xl bg-slate-50 border border-rose-500/20 space-y-2">
                    <h4 className="text-xs font-bold text-rose-600 uppercase tracking-wider">
                      Not Included
                    </h4>
                    <ul className="text-xs text-slate-500 space-y-1.5">
                      {event.groupTrip.exclusions.map((item, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <span className="text-rose-600 font-bold shrink-0">✕</span>
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Transit & Stay Specs */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs text-slate-600 bg-slate-50 p-4 rounded-2xl border border-slate-200">
                  <div className="space-y-1">
                    <span className="text-slate-500 font-semibold">🚍 Transportation:</span>
                    <p className="font-medium text-slate-900">{event.groupTrip.transportation}</p>
                  </div>
                  <div className="space-y-1">
                    <span className="text-slate-500 font-semibold">🏨 Accommodation:</span>
                    <p className="font-medium text-slate-900">{event.groupTrip.accommodation}</p>
                  </div>
                  <div className="space-y-1">
                    <span className="text-slate-500 font-semibold">📍 Assembly Point:</span>
                    <p className="font-medium text-slate-900">{event.groupTrip.meetingPoint}</p>
                  </div>
                  <div className="space-y-1">
                    <span className="text-slate-500 font-semibold">⚠️ Cancellation:</span>
                    <p className="font-medium text-slate-500">{event.groupTrip.cancellationPolicy}</p>
                  </div>
                </div>
              </section>
            )}

            {/* FESTIVAL DEEP DIVE SECTION */}
            {event.festival && (
              <section className="space-y-6 rounded-3xl bg-white border border-amber-500/30 p-6 sm:p-8">
                <div className="border-b border-slate-200 pb-4">
                  <span className="text-xs uppercase font-bold tracking-wider text-amber-600 font-mono">
                    Living Tamil Heritage
                  </span>
                  <h2 className="font-display font-bold text-xl text-slate-900">
                    Cultural Significance & Travel Guide
                  </h2>
                </div>

                <div className="space-y-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-amber-600">
                    History & Lore
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                    {event.festival.history}
                  </p>
                </div>

                <div className="space-y-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-amber-600">
                    Major Rituals & Processions
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {event.festival.majorActivities.map((act, idx) => (
                      <div
                        key={idx}
                        className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600 flex items-center gap-2"
                      >
                        <Sparkles className="size-3.5 text-amber-600 shrink-0" />
                        <span>{act}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 space-y-2">
                  <h4 className="text-xs font-bold text-amber-700 uppercase tracking-wider flex items-center gap-1.5">
                    <Compass className="size-4" /> Best Spots to Experience the Festival
                  </h4>
                  <ul className="text-xs text-slate-600 space-y-1">
                    {event.festival.bestPlacesToExperience.map((spot, idx) => (
                      <li key={idx} className="flex items-center gap-2">
                        <span>📍</span>
                        <span>{spot}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="space-y-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Traveler Tips for Festival Season
                  </h4>
                  <ul className="text-xs text-slate-600 space-y-1.5">
                    {event.festival.travelTips.map((tip, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="text-sky-600 font-bold shrink-0">✓</span>
                        <span>{tip}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </section>
            )}

            {/* SEASONAL CELEBRATION SPECIALIZED SECTION */}
            {event.seasonal && (
              <section className="space-y-6 rounded-3xl bg-white border border-sky-500/30 p-6 sm:p-8">
                <div className="border-b border-slate-200 pb-4">
                  <span className="text-xs uppercase font-bold tracking-wider text-sky-600 font-mono">
                    Seasonal Destination Guide
                  </span>
                  <h2 className="font-display font-bold text-xl text-slate-900">
                    Festive Street Routes, Lights & Local Cuisine
                  </h2>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                    <h4 className="text-xs font-bold text-sky-700 uppercase tracking-wider">
                      Illuminated Churches & Streets
                    </h4>
                    <ul className="text-xs text-slate-600 space-y-1.5">
                      {event.seasonal.festiveStreetsAndChurches.map((item, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <span>✨</span>
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                    <h4 className="text-xs font-bold text-amber-700 uppercase tracking-wider">
                      Festive Local Flavors
                    </h4>
                    <ul className="text-xs text-slate-600 space-y-1.5">
                      {event.seasonal.localFoodHighlights.map((item, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <span>🍰</span>
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </section>
            )}

            {/* Connected ExploreTN Destination Bar */}
            {event.districtSlug && (
              <section className="p-5 rounded-3xl bg-gradient-to-r from-sky-50 via-white to-white border border-sky-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <span className="text-xs uppercase tracking-wider font-bold text-sky-600 font-mono">
                    ExploreTN Destination Integration
                  </span>
                  <h4 className="font-display font-bold text-base text-slate-900">
                    Visiting {event.district} for this event?
                  </h4>
                  <p className="text-xs text-slate-500">
                    Discover handpicked waterfalls, viewpoints, hotels & street food across {event.district} District.
                  </p>
                </div>
                <Link
                  to={`/districts/$districtSlug` as any}
                  params={{ districtSlug: event.districtSlug }}
                  className="px-4 py-2 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-xs flex items-center gap-1.5 shrink-0 transition"
                >
                  <span>Explore {event.district} Guide</span>
                  <ArrowRight className="size-3.5" />
                </Link>
              </section>
            )}
          </div>

          {/* RIGHT COLUMN: STICKY BOOKING / REGISTRATION SIDEBAR */}
          <div className="space-y-6">
            <div className="sticky top-28 rounded-3xl bg-white border border-slate-200 p-6 sm:p-7 space-y-6 shadow-2xl backdrop-blur-xl">
              <div>
                <span className="text-xs font-mono font-bold text-sky-600 uppercase tracking-wider">
                  Access & Participation
                </span>
                <div className="flex items-baseline justify-between mt-1">
                  <span className="text-2xl font-black text-slate-900 font-mono">
                    {event.priceDisplay}
                  </span>
                  <span className="text-xs text-slate-500">
                    {event.isFree ? "Public Admission" : "Per Explorer"}
                  </span>
                </div>
              </div>

              {/* Status & Available Seats */}
              <div className="space-y-2 pt-2 border-t border-slate-200 text-xs">
                {event.totalCapacity && (
                  <div className="flex items-center justify-between text-slate-600">
                    <span>Available Capacity:</span>
                    <strong className="text-slate-900 font-mono">
                      {event.availableSeats ?? event.totalCapacity} / {event.totalCapacity}
                    </strong>
                  </div>
                )}
                <div className="flex items-center justify-between text-slate-600">
                  <span>Location:</span>
                  <span className="text-sky-600 font-semibold">{event.district} District</span>
                </div>
              </div>

              {isYearly(event) && (
                <p className="rounded-2xl border border-sky-200 bg-sky-50 p-3 text-sm text-slate-700">
                  The dates change every year. Check this year's dates with the temple, church or district office
                  before you travel.
                </p>
              )}
              {ended && (
                <p className="rounded-2xl border border-slate-200 bg-slate-50 p-3 text-sm font-semibold text-slate-700">
                  This event has ended.
                </p>
              )}

              {/* ExploreTN does not take bookings: visitors save the event or contact the organiser. */}
              <button
                type="button"
                onClick={handleToggleSave}
                className="w-full py-3 rounded-2xl bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-sm flex items-center justify-center gap-2 transition cursor-pointer"
              >
                <Bookmark className={`size-4 ${isSaved ? "fill-current" : ""}`} />
                <span>{isSaved ? "Saved" : "Save this event"}</span>
              </button>

              {event.organizer && (
                <div className="pt-4 border-t border-slate-200 space-y-2 text-sm">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Organised by</p>
                  <p className="font-bold text-slate-900">{event.organizer.name}</p>
                  {!ended && (event.organizer.website || event.organizer.email || event.organizer.phone) && (
                    <>
                      {!event.isFree && (
                        <p className="text-slate-600">To book, contact the organiser directly.</p>
                      )}
                      <div className="flex flex-col gap-1 font-medium text-primary">
                        {/^https?:\/\//.test(event.organizer.website ?? "") && (
                          <a href={event.organizer.website} target="_blank" rel="noopener noreferrer" className="hover:underline">
                            Website
                          </a>
                        )}
                        {event.organizer.email && (
                          <a href={`mailto:${event.organizer.email}`} className="hover:underline">{event.organizer.email}</a>
                        )}
                        {event.organizer.phone && (
                          <a href={`tel:${event.organizer.phone.replace(/\s+/g, "")}`} className="hover:underline">{event.organizer.phone}</a>
                        )}
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* RELATED EVENTS SECTION */}
        {relatedEvents.length > 0 && (
          <section className="max-w-7xl mx-auto px-4 sm:px-8 pt-16 space-y-6">
            <h2 className="font-display font-bold text-2xl text-slate-900">
              More Experiences in {event.district} & Tamil Nadu
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {relatedEvents.map((rel) => (
                <EventDiscoveryCard key={rel.id} event={rel} />
              ))}
            </div>
          </section>
        )}

      </div>
    </AppShell>
  );
}
