import { useT } from "@/hooks/use-lang";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, Clock, DoorOpen, MapPin, Navigation, Ticket } from "lucide-react";
import { MotionConfig, motion } from "motion/react";
import { AppShell } from "@/components/site/app-shell";
import { SafeImage } from "@/components/ui/safe-image";
import { Button } from "@/components/ui/button";
import { Map, MapMarker, MapRoute } from "@/components/ui/mapcn";
import { supabase } from "@/lib/supabase-client";
import { tripPlace } from "@/lib/trip-place";
import { openLiveDrive } from "@/lib/live-navigation";

// A trip plan that staff built for a client in the admin portal. Anyone with the link can read it.
export const Route = createFileRoute("/trip/$id")({
  head: () => ({
    meta: [
      { title: "Your trip plan — ExploreTN" },
      { name: "description", content: "A day by day trip plan made for you by ExploreTN." },
      { property: "og:title", content: "Your trip plan — ExploreTN" },
      { property: "og:description", content: "A day by day trip plan made for you by ExploreTN." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ClientTripPage,
});

type TripPlace = {
  name: string;
  description?: string;
  category?: string | undefined;
  latitude: number;
  longitude: number;
  image_url?: string;
  time?: string | null;
  fare?: string | null;
  hours?: string | null;
  address?: string | null;
  highlights?: string[];
};
type ClientTrip = {
  title: string;
  client_name: string | null;
  note: string | null;
  days: { places: TripPlace[] }[];
};

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

function ClientTripPage() {
  const t = useT();
  const { id } = Route.useParams();
  const trip = useQuery({
    queryKey: ["client-trip", id],
    queryFn: async () => {
      if (!UUID.test(id)) return null;
      const { data, error } = await supabase.rpc("get_client_trip", { trip_id: id });
      if (error) throw error;
      return data as ClientTrip | null;
    },
  });

  return (
    // clip, not hidden: hidden would stop the map from sticking while the days scroll.
    <AppShell className="overflow-x-clip">
      {trip.data ? (
        <TripStory trip={trip.data} />
      ) : (
        <div className="mx-auto max-w-4xl px-4 pb-20 pt-28 sm:px-6 sm:pt-36">
          {trip.isPending ? (
            <p role="status" className="py-16 text-center text-slate-500">
              {t("Loading your trip...")}
            </p>
          ) : trip.isError ? (
            <div role="alert" className="py-16 text-center text-slate-600">
              <p>{t("Your trip could not be loaded.")}</p>
              <Button
                variant="outline"
                className="mt-4 rounded-full"
                onClick={() => trip.refetch()}
              >
                {t("Try again")}
              </Button>
            </div>
          ) : (
            <div className="py-16 text-center text-slate-600">
              <h1 className="font-display text-2xl font-bold text-slate-900">
                {t("This trip plan is not available")}
              </h1>
              <p className="mt-2">
                {t(
                  "The link may be incomplete, or the plan was removed. Ask the person who sent it for a new link.",
                )}
              </p>
              <Link
                to="/places"
                className="mt-4 inline-block font-semibold text-sky-700 hover:underline"
              >
                {t("Explore places")}
              </Link>
            </div>
          )}
        </div>
      )}
    </AppShell>
  );
}

const rise = {
  hidden: { opacity: 0, y: 40, filter: "blur(10px)" },
  shown: { opacity: 1, y: 0, filter: "blur(0px)", transition: { duration: 0.9 } },
};

function TripStory({ trip }: { trip: ClientTrip }) {
  const t = useT();
  const [active, setActive] = useState(0);
  const [hovered, setHovered] = useState<TripPlace | null>(null);
  const days = useRef<(HTMLElement | null)[]>([]);
  const place = tripPlace(trip.title);
  const places = trip.days.flatMap((d) => d.places);
  const coverSpot = places.find((p) => p.image_url);
  const cover = coverSpot?.image_url;

  // The day crossing a line just below the middle of the screen is in focus.
  useEffect(() => {
    const seen = new IntersectionObserver(
      (entries) => {
        const hit = entries.find((e) => e.isIntersecting);
        if (hit) setActive(days.current.indexOf(hit.target as HTMLElement));
      },
      { rootMargin: "-55% 0px -44% 0px" },
    );
    days.current.forEach((el) => el && seen.observe(el));
    return () => seen.disconnect();
  }, [trip]);

  const goTo = (i: number) => {
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    days.current[i]?.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "start" });
  };

  return (
    <MotionConfig reducedMotion="user">
      <section className="relative mx-3 mt-24 flex min-h-[calc(100svh-7rem)] items-center justify-center overflow-hidden rounded-[2rem] bg-slate-950 px-5 text-center text-white">
        {cover && (
          <motion.div
            className="absolute inset-0"
            initial={{ scale: 1.2 }}
            animate={{ scale: 1 }}
            transition={{ duration: 6, ease: "easeOut" }}
          >
            <SafeImage src={cover} category={coverSpot?.category} alt="" loading="eager" className="size-full object-cover" />
          </motion.div>
        )}
        <div className="absolute inset-0 bg-gradient-to-b from-slate-950/70 via-slate-950/55 to-slate-950/85" />
        <motion.div
          className="relative max-w-4xl py-14"
          initial="hidden"
          animate="shown"
          transition={{ delayChildren: 0.3, staggerChildren: 0.6 }}
        >
          <motion.p variants={rise} className="font-display text-3xl font-bold sm:text-5xl">
            {t("Hi")}
            {trip.client_name ? ` ${trip.client_name}` : ""},
          </motion.p>
          <motion.h1
            variants={rise}
            className="mt-4 text-balance font-display text-4xl font-black tracking-tight sm:text-7xl"
          >
            {t("Here is your")} <span className="text-sky-300">{place}</span> {t("trip map")}
          </motion.h1>
          <svg viewBox="0 0 400 70" className="mx-auto mt-6 w-64 sm:w-96" aria-hidden>
            <motion.path
              d="M10 55 C 90 -10, 150 100, 220 35 S 340 10, 385 40"
              fill="none"
              stroke="#7dd3fc"
              strokeWidth="4"
              strokeLinecap="round"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ delay: 1.6, duration: 2, ease: "easeInOut" }}
            />
            <circle cx="10" cy="55" r="7" fill="#fff" />
            <motion.circle
              cx="385"
              cy="40"
              r="9"
              fill="#38bdf8"
              stroke="#fff"
              strokeWidth="3"
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 3.4, type: "spring", stiffness: 260 }}
            />
          </svg>
          <motion.p variants={rise} className="mt-6 font-semibold text-slate-200">
            {trip.days.length} {trip.days.length === 1 ? t("day") : t("days")}, {places.length}{" "}
            {places.length === 1 ? t("place") : t("places")}
          </motion.p>
          {trip.note && (
            <motion.p
              variants={rise}
              className="mx-auto mt-3 max-w-2xl whitespace-pre-line text-slate-200"
            >
              {t(trip.note)}
            </motion.p>
          )}
          <motion.div variants={rise} className="mt-8">
            <Button
              onClick={() => goTo(0)}
              className="h-12 rounded-full bg-white px-6 font-bold text-slate-900 hover:bg-sky-100"
            >
              {t("Start with day 1")} <ChevronDown className="size-4" aria-hidden />
            </Button>
          </motion.div>
        </motion.div>
      </section>

      <div className="mx-auto grid max-w-6xl gap-6 px-4 pb-[30vh] pt-24 sm:px-6 lg:grid-cols-[1fr_26rem] lg:gap-10">
        <div className="sticky top-20 z-10 self-start rounded-3xl bg-white/95 p-2 shadow-lg lg:top-28 lg:order-2">
          <DayMap
            key={active}
            places={trip.days[active]?.places ?? []}
            hovered={hovered}
            onHover={setHovered}
          />
          <nav aria-label={t("Days")} className="mt-2 flex gap-2 overflow-x-auto">
            {trip.days.map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => goTo(i)}
                aria-current={i === active ? "step" : undefined}
                className={`shrink-0 cursor-pointer rounded-full px-4 py-2 text-sm font-bold transition-colors ${
                  i === active
                    ? "bg-sky-700 text-white"
                    : "bg-slate-100 text-slate-700 hover:bg-sky-100"
                }`}
              >
                {t("Day")} {i + 1}
              </button>
            ))}
          </nav>
        </div>

        <div className="min-w-0 space-y-16">
          {trip.days.map((day, i) => (
            <section
              key={i}
              ref={(el) => {
                days.current[i] = el;
              }}
              aria-labelledby={`day-${i + 1}`}
              onFocusCapture={() => setActive(i)}
              onClick={i === active ? undefined : () => goTo(i)}
              className={`scroll-mt-[21rem] transition duration-500 motion-reduce:transition-none lg:scroll-mt-28 ${
                i === active ? "" : "scale-[0.98] cursor-pointer opacity-40 blur-[5px]"
              }`}
            >
              <h2 id={`day-${i + 1}`} className="font-display text-3xl font-black text-slate-900">
                {t("Day")} {i + 1}
              </h2>
              {!day.places.length && <p className="mt-3 text-slate-600">{t("A free day.")}</p>}
              {day.places.length >= 2 && (
                <Button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    openLiveDrive(
                      day.places.map((p) => ({ name: p.name, lat: p.latitude, lng: p.longitude })),
                    );
                  }}
                  className={`mt-3 rounded-full bg-sky-600 text-white hover:bg-sky-500 ${i === active ? "" : "pointer-events-none"}`}
                >
                  <Navigation className="size-4" aria-hidden /> {t("Start day")} {i + 1} {t("trip")}
                </Button>
              )}
              <ol className="group/day mt-5 space-y-5">
                {day.places.map((p, n) => (
                  <motion.li
                    key={n}
                    onMouseEnter={() => setHovered(p)}
                    onMouseLeave={() => setHovered(null)}
                    onFocus={() => setHovered(p)}
                    onBlur={() => setHovered(null)}
                    initial={{ opacity: 0, y: 40 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, margin: "0px 0px -10% 0px" }}
                    transition={{ duration: 0.6, delay: 0.05 * Math.min(n, 4) }}
                    className={`group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-[translate,filter,border-color,box-shadow] duration-300 motion-reduce:transition-none sm:flex ${
                      i === active
                        ? "hover:-translate-y-1 hover:border-sky-300 hover:shadow-xl motion-reduce:hover:translate-y-0 [@media(hover:hover)]:group-has-[>li:hover]/day:not-hover:blur-[2px]"
                        : ""
                    }`}
                  >
                    <div className="relative h-44 shrink-0 overflow-hidden sm:h-auto sm:w-52">
                      <SafeImage
                        src={p.image_url}
                        category={p.category}
                        alt={t(p.name)}
                        className="absolute inset-0 size-full object-cover transition-transform duration-700 group-hover:scale-110 motion-reduce:transform-none"
                      />
                      {p.time && (
                        <p className="absolute bottom-3 left-3 flex max-w-[calc(100%-1.5rem)] items-center gap-1.5 rounded-full bg-slate-950/55 px-3 py-1 text-sm font-semibold text-white backdrop-blur-md">
                          <Clock className="size-4 shrink-0" aria-hidden />
                          <span className="sr-only">{t("Visit time")}</span> {p.time}
                        </p>
                      )}
                    </div>
                    <div className="min-w-0 p-4">
                      <h3 className="text-lg font-bold text-slate-900">
                        {n + 1}. {t(p.name)}
                      </h3>
                      {p.description && (
                        <p className="mt-2 text-sm text-slate-600">{t(p.description)}</p>
                      )}
                      {!!p.highlights?.length && (
                        <ul aria-label={t("Highlights")} className="mt-3 flex flex-wrap gap-1.5">
                          {p.highlights.map((h) => (
                            <li
                              key={h}
                              className="rounded-full bg-sky-50 px-2.5 py-1 text-xs font-semibold text-sky-800"
                            >
                              {h}
                            </li>
                          ))}
                        </ul>
                      )}
                      <dl className="mt-3 space-y-1.5 text-sm text-slate-700">
                        {(
                          [
                            [DoorOpen, "Open", p.hours],
                            [Ticket, "Fare", p.fare],
                            [MapPin, "Address", p.address],
                          ] as const
                        ).map(
                          ([Icon, label, value]) =>
                            value && (
                              <div key={label} className="flex gap-2">
                                <Icon className="mt-0.5 size-4 shrink-0 text-sky-600" aria-hidden />
                                <dt className="font-semibold text-slate-900">{label}:</dt>
                                <dd className="min-w-0">{value}</dd>
                              </div>
                            ),
                        )}
                      </dl>
                      <a
                        href={`https://www.google.com/maps/dir/?api=1&destination=${p.latitude},${p.longitude}`}
                        target="_blank"
                        rel="noreferrer"
                        aria-label={t("Directions to {name}", { name: p.name })}
                        className={`mt-3 flex w-fit items-center gap-1.5 text-sm font-semibold text-sky-700 hover:underline ${i === active ? "" : "pointer-events-none"}`}
                      >
                        <Navigation className="size-4" aria-hidden /> {t("Directions")}
                      </a>
                    </div>
                  </motion.li>
                ))}
              </ol>
            </section>
          ))}
        </div>
      </div>
    </MotionConfig>
  );
}

/** The day's stops in order, with the hovered one named and enlarged. The line joins them straight; it is not the road. */
function DayMap({
  places,
  hovered,
  onHover,
}: {
  places: TripPlace[];
  hovered: TripPlace | null;
  onHover: (place: TripPlace | null) => void;
}) {
  const t = useT();
  const points = useMemo(
    () => places.map((p): [number, number] => [p.latitude, p.longitude]),
    [places],
  );
  if (!points.length)
    return (
      <div className="flex h-40 items-center justify-center gap-2 rounded-2xl bg-slate-100 text-sm text-slate-600 lg:h-[22rem]">
        <MapPin className="size-4" aria-hidden /> {t("No stops this day")}
      </div>
    );
  const shown = hovered ? places.indexOf(hovered) : -1;
  return (
    <Map
      fitPoints={points}
      fitMaxZoom={points.length > 1 ? 16 : 14}
      center={points[0]}
      zoom={11}
      style="outdoors"
      interactive={false}
      className="h-40 rounded-2xl lg:h-[22rem]"
    >
      <MapRoute coordinates={points} color="#0284c7" casingColor="#ffffff" weight={4} animated />
      {places.map((p, n) => {
        // Places at the same spot sit side by side instead of hiding each other.
        const sameSpot = places
          .slice(0, n)
          .filter((q) => q.latitude === p.latitude && q.longitude === p.longitude).length;
        return (
          <MapMarker
            key={n}
            latitude={p.latitude}
            longitude={p.longitude}
            className={`cursor-default ${n === shown ? "z-30" : ""}`}
          >
            <motion.span
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 0.25 + n * 0.15, type: "spring", stiffness: 260, damping: 16 }}
              onMouseEnter={() => onHover(p)}
              onMouseLeave={() => onHover(null)}
              style={{ left: sameSpot * 30 }}
              className={`relative flex size-7 items-center justify-center rounded-full border-2 border-white text-xs font-bold text-white shadow-md transition-[scale,opacity,background-color] duration-300 motion-reduce:transition-none ${
                n === shown
                  ? "scale-150 bg-orange-700"
                  : shown < 0
                    ? "bg-sky-700"
                    : "bg-sky-700 opacity-60"
              }`}
            >
              {n + 1}
            </motion.span>
          </MapMarker>
        );
      })}
      {shown >= 0 && places[shown] && (
        <p className="pointer-events-none absolute inset-x-2 top-2 z-40 truncate rounded-xl bg-white/95 px-3 py-1.5 text-sm font-bold text-slate-900 shadow-md">
          {shown + 1}. {t(places[shown].name)}
        </p>
      )}
    </Map>
  );
}
