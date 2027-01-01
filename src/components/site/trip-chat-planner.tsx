import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { addDays, format } from "date-fns";
import {
  Car,
  CloudSun,
  Bookmark,
  BookmarkCheck,
  Download,
  List,
  LogIn,
  Map as MapIcon,
  MapPin,
  Mic,
  Moon,
  Navigation,
  Send,
  Sunrise,
} from "lucide-react";
import { MotionConfig, motion } from "motion/react";
import { TripOverview } from "@/components/site/trip-overview";
import { Button } from "@/components/ui/button";
import { Map, MapControls, MapMarker, MapRoute, MarkerTooltip } from "@/components/ui/mapcn";
import { SafeImage } from "@/components/ui/safe-image";
import type { DistrictSpot } from "@/lib/data/districts";
import {
  MAX_DAYS,
  SLOTS,
  arrivalEvening,
  categoryLabel,
  categoryOf,
  foodAndMarkets,
  readPlanRequest,
  realHours,
  tripStops,
  wantsDaytimeDrive,
} from "@/lib/day-plan";
import {
  GuestLimitError,
  planTripWithAi,
  understandTrip,
  type UnderstandResult,
} from "@/lib/ai/trip-planner-ai-browser";
import { GUEST_PLANS_PER_DAY } from "@/lib/ai/trip-planner-ai.shared";
import { useLang, useT } from "@/hooks/use-lang";
import { useSpeechInput } from "@/hooks/use-speech-input";
import { useDayText } from "@/hooks/use-day-text";
import {
  getUserSavedTrips,
  saveGuestTripDraft,
  saveTripToUserAccount,
  TRIPS_UPDATED_EVENT,
} from "@/lib/user-saved-trips";
import { useAuthGuard } from "@/lib/auth-guard-context";
import { groupByCategory, placesForDestination } from "@/lib/destination-places";
import type { Destination } from "@/lib/find-destination";
import { haversineKm } from "@/lib/geo-radius";
import { planByRules, understandByRules } from "@/lib/rule-planner";
import { placesCatalogue } from "@/lib/supabase-places-service";
import { requestInEnglish } from "@/lib/tamil-request";
import { findTripTown } from "@/lib/town-places";
import { formatDuration } from "@/lib/trip-store";

export type Plan = {
  destination: Destination;
  days: DistrictSpot[][];
  restaurants: DistrictSpot[];
  markets: DistrictSpot[];
  /** Set when the AI arranged the days: why each stop fits (by place id) and a theme per day. */
  notes?: Record<string, string>;
  titles?: string[];
  /** Road trips: a clock time to show instead of morning, afternoon or evening (by place id). */
  times?: Record<string, string>;
};
type Wanted = {
  destination?: Destination | undefined;
  days?: number | undefined;
  interests: string[];
  wishes?: string | undefined;
  /** Road trips: where they start and the towns they stop at on the way. */
  origin?: Destination | undefined;
  stops?: Destination[];
  /** Multi-city trips: towns to spend days in before the destination, in visiting order. */
  places?: Destination[];
  /** Nobody drives through the night: the way home is by day. */
  daytime?: boolean;
};
type Answer = { say: string; ideas: string[]; plan?: Plan };
type Message = { from: "user" | "planner"; text: string; plan?: boolean };

const DAY_COLORS = ["#2563eb", "#0369A1", "#7c3aed", "#c2410c", "#be185d", "#0369A1"];
const dayColor = (d: number) => DAY_COLORS[d % DAY_COLORS.length] ?? "#2563eb";
const SLOT_ICONS = [Sunrise, CloudSun, Moon];
/** The label and icon of a stop: its clock time on a drive, else morning, afternoon or evening. */
function slotOf(stops: DistrictSpot[], n: number, times?: Record<string, string>) {
  const time = times?.[stops[n]!.id];
  if (time) return { label: time, Icon: stops[n]!.id.startsWith("trip:") ? Car : Moon };
  const i = Math.min(SLOTS.length - 1, stops.slice(0, n).filter((p) => !times?.[p.id]).length);
  return { label: SLOTS[i]!, Icon: SLOT_ICONS[i]! };
}
/** Said when any part of a plan came from our own rules instead of the AI. */
const AI_BUSY =
  "The AI planner is busy right now, so I picked these places from our own list. You can ask again in a few minutes.";

const DAYTIME_DRIVE = "Drive home in the daytime";

const FIRST_IDEAS = [
  "3 days in Ooty",
  "2 days in Thanjavur",
  "Weekend in Kodaikanal",
  "Madurai temples, 2 days",
];

/** Chat on one side, the day by day plan and its map on the other. Plans use only places in our catalogue. */
export function TripChatPlanner({ ask }: { ask?: string | undefined }) {
  const queryClient = useQueryClient();
  const { isLoaded, isAuthenticated: isSignedIn } = useAuthGuard();
  const { openAuthModal } = useAuthGuard();
  const t = useT();
  const { lang } = useLang(); /** The free plans of the day are used up; signing in lifts this. */
  const [limited, setLimited] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      from: "planner",
      text: "Hi! Tell me where you want to go, for how many days, and what you like. For example: 3 days in Ooty, waterfalls and lakes.",
    },
  ]);
  const [ideas, setIdeas] = useState(FIRST_IDEAS);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [wanted, setWanted] = useState<Wanted>({ interests: [] });
  const [plan, setPlan] = useState<Plan | null>(null);
  const speech = useSpeechInput(lang, setInput);
  const log = useRef<HTMLDivElement>(null);
  const result = useRef<HTMLElement>(null);

  useEffect(() => {
    log.current?.scrollTo({ top: log.current.scrollHeight });
  }, [messages, busy]);

  /** Every request goes to the AI. When it does not answer, our own rules read the message instead. */
  const answer = async (text: string): Promise<Answer> => {
    const current = {
      destination: wanted.destination?.name,
      days: wanted.days,
      interests: wanted.interests,
      wishes: wanted.wishes,
      origin: wanted.origin?.name,
      stops: wanted.stops?.map((s) => s.name) ?? [],
      places: wanted.places?.map((s) => s.name) ?? [],
    };
    const ai = await understandTrip({
      messages: [...messages.map(({ from, text }) => ({ from, text })), { from: "user", text }],
      current,
      lang,
    });
    return aiAnswer(
      text,
      ai ?? understandByRules(lang === "ta" ? requestInEnglish(text) : text, current),
    );
  };

  const aiAnswer = async (text: string, ai: UnderstandResult): Promise<Answer> => {
    if (ai.action === "chat" && ai.reply) return { say: ai.reply, ideas };
    let destination = wanted.destination;
    if (ai.destination && ai.destination.toLowerCase() !== destination?.name.toLowerCase()) {
      const found = await findTripTown(ai.destination);
      if (!found) {
        setWanted({ ...wanted, days: ai.days ?? wanted.days, destination: undefined });
        return {
          say: `I do not know "${ai.destination}" yet. I can plan trips in Tamil Nadu and nearby places in Kerala, Karnataka, Puducherry and Andhra Pradesh.`,
          ideas: FIRST_IDEAS,
        };
      }
      destination = found;
    }
    // A start or stop we cannot place on the map is left out, and the reply says so.
    const located = (names: string[]) =>
      Promise.all(names.map(async (n) => [n, await findTown(n)] as const));
    const [origin, stops, places] = await Promise.all([
      ai.origin ? findTown(ai.origin) : undefined,
      located(ai.stops),
      located(ai.places ?? []),
    ]);
    const unplaced = [
      ...(ai.origin && !origin ? [ai.origin] : []),
      ...stops.filter(([, d]) => !d).map(([n]) => n),
      ...places.filter(([, d]) => !d).map(([n]) => n),
    ];
    const same = (a?: Destination, b?: Destination) =>
      !!a && !!b && a.name.toLowerCase() === b.name.toLowerCase();
    const next: Wanted = {
      destination,
      days: ai.days ?? wanted.days,
      interests: ai.interests,
      wishes: ai.wishes || undefined,
      origin: origin ?? undefined,
      stops: stops.flatMap(([, d]) => (d && !same(d, destination) ? [d] : [])),
      places: places.flatMap(([, d], i) =>
        d &&
        !same(d, destination) &&
        !same(d, origin) &&
        !places.slice(0, i).some(([, e]) => same(d, e))
          ? [d]
          : [],
      ),
      daytime: wanted.daytime || wantsDaytimeDrive(`${text} ${ai.wishes}`),
    };
    setWanted(next);
    if (!next.destination)
      return { say: ai.reply || "Where do you want to go?", ideas: FIRST_IDEAS };
    if (!next.days)
      return {
        say: ai.reply || `${next.destination.name}, good choice. How many days do you have?`,
        ideas: ["1 day", "2 days", "3 days", "5 days"],
      };
    if (ai.action !== "plan" && ai.reply) return { say: ai.reply, ideas };
    const planned = await makePlan(
      { ...next, destination: next.destination, days: next.days },
      text,
      ai.tip,
      ai.ticket,
    );
    return unplaced.length
      ? {
          ...planned,
          say: `${planned.say} I could not find ${unplaced.join(" or ")} on the map, so I left it out.`,
        }
      : planned;
  };

  /** The plan for a known place and length: the AI picks and explains the stops from our catalogue. */
  const makePlan = async (
    next: Wanted & { destination: Destination; days: number },
    request: string,
    tip = "",
    ticket?: string,
  ): Promise<Answer> => {
    const catalogue = await queryClient.ensureQueryData(placesCatalogue);
    // A multi-city trip spends days in each town in turn; the destination is the last one.
    const wantedTowns = [...(next.places ?? []), next.destination];
    const listed = wantedTowns.filter(
      (t) => aiCandidates(tripStops(catalogue, t), next.interests).length,
    );
    if (!listed.length)
      return {
        say: `We have no places listed for ${next.destination.name} yet.`,
        ideas: FIRST_IDEAS,
      };
    const skipped = wantedTowns.filter((t) => !listed.includes(t));
    // At least a day in each town: with fewer days, the last towns are kept.
    let towns = listed.slice(-next.days);
    let trip = roadShape({ ...next, destination: towns[0]! });
    if (trip && trip.placeDays < towns.length) {
      towns = towns.slice(-trip.placeDays);
      trip = roadShape({ ...next, destination: towns[0]! });
    }
    // Towns there are no days for become rest stops on the drive from home.
    const passBy = listed.slice(0, listed.length - towns.length);
    if (passBy.length && next.origin)
      trip = roadShape({
        ...next,
        destination: towns[0]!,
        stops: [...(next.stops ?? []), ...passBy],
      });
    // Each place belongs to the nearest town of the trip, so no place is planned twice.
    const nearestTown = (p: DistrictSpot) => {
      let best = 0;
      let bestKm = Infinity;
      towns.forEach((t, i) => {
        const km = t.centre
          ? haversineKm(p.latitude, p.longitude, t.centre.lat, t.centre.lng)
          : Infinity;
        if (km < bestKm) [best, bestKm] = [i, km];
      });
      return towns[best];
    };
    const tripName = towns.map((t) => t.name).join(" & ");
    const placeDays = Math.max(trip?.placeDays ?? next.days, towns.length);
    // Days for each town: an even share, with the days left over going to the last towns.
    const share = towns.map(
      (_, i) =>
        Math.floor(placeDays / towns.length) +
        (i >= towns.length - (placeDays % towns.length) ? 1 : 0),
    );
    let withoutAi = false;
    const planTown = async (town: Destination, days: number) => {
      const spots = catalogue.filter((p) => towns.length < 2 || nearestTown(p) === town);
      // The plan on screen, when it is for the same place, so "a different plan" can change it.
      const previous =
        plan?.destination.name === tripName
          ? plan.days.flat().flatMap((p) => (p.id.startsWith("trip:") ? [] : [p.id]))
          : [];
      const made = await planTripWithAi({
        ticket,
        lang,
        request,
        destination: town.name,
        days,
        interests: next.interests,
        wishes: next.wishes,
        previous,
        candidates: aiCandidates(tripStops(spots, town), next.interests),
      });
      if (!made) withoutAi = true;
      return (
        made ??
        planByRules({
          catalogue: spots,
          destination: town,
          days,
          interests: next.interests,
          previous,
        })
      );
    };
    const parts = await Promise.all(towns.map((t, i) => planTown(t, share[i]!)));
    const made = joinTowns(
      towns,
      parts,
      await (towns.length > 1 ? driveLegs(towns) : Promise.resolve([])),
    );
    const drive = trip
      ? await roadTrip(
          catalogue,
          { ...next, destination: towns[0]! },
          trip,
          made.days,
          made.titles,
          towns.at(-1)!,
        )
      : null;
    if (!made.days.flat().length)
      return {
        say: `We have no places listed for ${next.destination.name} yet.`,
        ideas: FIRST_IDEAS,
      };
    const groups = groupByCategory(
      placesForDestination(catalogue, [next.destination.name], next.destination.centre),
    );
    return {
      say: [
        made.summary || `Here is your ${next.days} day plan for ${tripName}.`,
        withoutAi && AI_BUSY,
        drive?.say,
        skipped.length
          ? `We have no places listed for ${skipped.map((t) => t.name).join(" or ")} yet, so I left it out.`
          : "",
        tip,
      ]
        .filter(Boolean)
        .join(" "),
      ideas: [
        "A different plan",
        ...(drive?.overnight ? [DAYTIME_DRIVE] : []),
        ...(next.days < MAX_DAYS ? [`${next.days + 1} days`] : []),
        ...groups
          .filter((g) => g.key !== "other" && !next.interests.includes(g.key))
          .sort((a, b) => b.places.length - a.places.length)
          .slice(0, 3)
          .map((g) => g.label),
      ],
      plan: {
        destination: { ...next.destination, name: tripName },
        days: drive?.days ?? made.days,
        ...foodAndMarkets(catalogue, next.destination),
        notes: { ...made.notes, ...drive?.notes },
        titles: drive?.titles ?? made.titles,
        times: { ...made.times, ...drive?.times },
      },
    };
  };

  const send = async (raw: string) => {
    const text = raw.trim();
    if (!text || busy) return;
    setInput("");
    setBusy(true);
    setMessages((m) => [...m, { from: "user", text }]);
    try {
      const reply = await answer(text);
      setMessages((m) => [...m, { from: "planner", text: reply.say, plan: !!reply.plan }]);
      setIdeas(reply.ideas);
      if (reply.plan) setPlan(reply.plan);
    } catch (err) {
      const limit = err instanceof GuestLimitError;
      setLimited(limit);
      setMessages((m) => [
        ...m,
        {
          from: "planner",
          text: limit
            ? `You have made ${GUEST_PLANS_PER_DAY} plans today, the most without an account. Sign in to make more, or come back tomorrow.`
            : "The places could not be loaded. Check your connection and send it again.",
        },
      ]);
      setIdeas([text]);
    } finally {
      setBusy(false);
    }
  };

  // A link can open the planner with its first message already asked.
  const asked = useRef(false);
  useEffect(() => {
    if (!ask || asked.current || !isLoaded) return;
    asked.current = true;
    send(ask);
  }, [isLoaded]);

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    send(input);
  };

  const lastPlanIdx = (() => {
    for (let k = messages.length - 1; k >= 0; k--) {
      if (messages[k]?.plan) return k;
    }
    return -1;
  })();

  return (
    <MotionConfig reducedMotion="user">
      <div
        className={`mx-auto grid gap-4 px-3 pb-8 pt-24 sm:px-5 ${plan ? "max-w-[1600px] lg:grid-cols-[22rem_minmax(0,1fr)]" : "max-w-3xl"}`}
      >
        <section
          aria-label={t("Trip planner chat")}
          className={`flex max-h-[calc(100svh-12rem)] min-h-[26rem] flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm ${plan ? "h-[calc(100svh-12rem)] lg:h-[calc(100svh-8rem)] lg:max-h-none" : "h-[32rem]"}`}
        >
          <header className="border-b border-slate-100 px-5 py-4">
            <h1 className="font-display text-xl font-bold text-slate-900">{t("Plan your trip")}</h1>
          </header>
          <div
            ref={log}
            role="log"
            aria-label={t("Messages")}
            tabIndex={0}
            className="flex-1 space-y-3 overflow-y-auto p-4"
          >
            {messages.map((m, i) => (
              <motion.div
                key={i}
                initial={i ? { opacity: 0, y: 12 } : false}
                animate={{ opacity: 1, y: 0 }}
                className={m.from === "user" ? "ml-auto w-fit max-w-[85%]" : "w-fit max-w-[90%]"}
              >
                <p
                  className={`break-words rounded-2xl px-4 py-2.5 text-sm ${
                    m.from === "user" ? "bg-sky-700 text-white" : "bg-slate-100 text-slate-800"
                  }`}
                >
                  {t(m.text)}
                </p>
                {m.plan && i === lastPlanIdx && (
                  <button
                    type="button"
                    onClick={() => result.current?.scrollIntoView({ block: "start" })}
                    className="mt-2 flex w-full cursor-pointer items-center gap-3 rounded-2xl border border-sky-600 p-3 text-left hover:bg-sky-50 lg:hidden"
                  >
                    <MapIcon className="size-5 text-sky-700" aria-hidden />
                    <span className="text-sm font-bold text-slate-900">
                      {t("View trip details")}
                    </span>
                  </button>
                )}
              </motion.div>
            ))}
            {busy && (
              <p className="w-fit rounded-2xl bg-slate-100 px-4 py-2.5 text-sm text-slate-600">
                {t("Planning...")}
              </p>
            )}
          </div>
          {limited && !isSignedIn && (
            <div className="border-t border-slate-100 px-4 pt-3">
              <Button
                type="button"
                onClick={() => openAuthModal()}
                className="h-11 rounded-full bg-sky-700 px-5 text-white hover:bg-sky-800"
              >
                <LogIn className="size-4" aria-hidden /> {t("Sign in, it is free")}
              </Button>
            </div>
          )}
          <div className="border-t border-slate-100 p-3">
            <div aria-label={t("Suggestions")} role="group" className="mb-2 flex flex-wrap gap-2">
              {ideas.map((s) => (
                <button
                  key={s}
                  type="button"
                  disabled={busy}
                  onClick={() => send(s)}
                  className="cursor-pointer rounded-full border border-sky-200 bg-sky-50 px-3 py-1.5 text-xs font-semibold text-sky-800 hover:bg-sky-100 disabled:opacity-50"
                >
                  {t(s)}
                </button>
              ))}
            </div>
            <form onSubmit={onSubmit} className="flex gap-2">
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                maxLength={200}
                aria-label={t("Your message")}
                placeholder={t("3 days in Ooty, waterfalls")}
                className="h-11 min-w-0 flex-1 rounded-full border border-slate-300 bg-white px-4 text-base text-slate-900 outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
              />
              {speech.supported && (
                <Button
                  type="button"
                  variant="outline"
                  disabled={busy}
                  onClick={speech.toggle}
                  aria-pressed={speech.listening}
                  aria-label={t(speech.listening ? "Stop listening" : "Speak your trip")}
                  className="size-11 shrink-0 rounded-full p-0 aria-pressed:bg-sky-700 aria-pressed:text-white"
                >
                  <Mic className="size-4" aria-hidden />
                </Button>
              )}
              <Button
                type="submit"
                disabled={busy || !input.trim()}
                aria-label={t("Send")}
                className="size-11 shrink-0 rounded-full bg-sky-700 p-0 text-white hover:bg-sky-600"
              >
                <Send className="size-4" aria-hidden />
              </Button>
            </form>
            {(speech.listening || speech.failed) && (
              <p role="status" className="mt-2 px-2 text-sm text-slate-600">
                {t(
                  speech.failed
                    ? "I could not hear you. Allow the microphone, or type instead."
                    : "Listening. Your browser turns your voice into text.",
                )}
              </p>
            )}
          </div>
        </section>

        {plan && (
          <section ref={result} aria-label={t("Your trip")} className="min-w-0 scroll-mt-24">
            <TripResult plan={plan} />
          </section>
        )}
      </div>
    </MotionConfig>
  );
}

/** A town or place we can put on the map, or undefined. */
async function findTown(name: string): Promise<Destination | undefined> {
  const found = await findTripTown(name);
  return found?.centre ? found : undefined;
}

type Leg = { km: number; minutes: number };
type RoadShape = {
  start: Destination;
  via: Destination[];
  /** True when the trip starts from home: the last evening drives back there. */
  returning: boolean;
  placeDays: number;
  /** A last day that only has the arrival home. */
  homeDay: boolean;
  /** A drive of a few hours, or a one-day trip: sightseeing starts on arrival and the last evening gets you home. */
  short: boolean;
  /** A one-day trip with a long drive: leave at dawn rather than after breakfast. */
  early: boolean;
};

/** One-way drives up to this long (by the rough estimate) leave time to see places the same day. */
const SHORT_DRIVE = 5 * 60;

/**
 * How a road trip uses its days. With a start city and 5 days: day 1 drives there through the rest
 * stops, days 2 to 4 are at the destination, the evening of day 4 drives back, day 5 arrives home.
 */
function roadShape(next: Wanted & { days: number }): RoadShape | null {
  const stops = next.stops ?? [];
  const start = next.origin ?? stops[0];
  if (!start) return null;
  const returning = !!next.origin;
  const via = next.origin ? stops : stops.slice(1);
  const towns = [start, ...via, next.destination].filter((t): t is Destination => !!t);
  const roughMin = towns.slice(1).reduce((n, t, i) => n + roughLeg(towns[i]!, t).minutes, 0);
  const near = towns.every((t) => t.centre) && roughMin <= SHORT_DRIVE;
  // A day trip stays one day, however long the drive.
  const short = near || (returning && next.days === 1);
  const homeDay = !short && returning && next.days >= 3;
  return {
    start,
    via,
    returning,
    homeDay,
    short,
    early: short && !near,
    placeDays: short ? next.days : Math.max(1, next.days - 1 - (homeDay ? 1 : 0)),
  };
}

/** Straight-line distance times 1.25: a rough road distance when the routing service is down. */
const roughLeg = (a: Destination, b: Destination): Leg => {
  const km =
    a.centre && b.centre
      ? haversineKm(a.centre.lat, a.centre.lng, b.centre.lat, b.centre.lng) * 1.25
      : 0;
  return { km: Math.round(km), minutes: Math.round((km / 45) * 60) };
};

/**
 * Road distance and driving time of each leg. The routing service assumes speed limits, so its times
 * get a quarter more for traffic, towns and ghat roads.
 */
async function driveLegs(towns: Destination[]): Promise<Leg[]> {
  const pairs = towns.slice(1).map((t, i) => [towns[i]!, t] as const);
  try {
    const points = towns.map((t) => `${t.centre!.lng},${t.centre!.lat}`).join(";");
    const res = await fetch(
      `https://router.project-osrm.org/route/v1/driving/${points}?overview=false`,
      {
        signal: AbortSignal.timeout(10_000),
      },
    );
    const legs: { distance: number; duration: number }[] = (await res.json()).routes[0].legs;
    if (legs.length !== pairs.length) throw new Error("legs");
    return legs.map((l) => ({
      km: Math.round(l.distance / 1000),
      minutes: Math.round((l.duration / 60) * 1.25),
    }));
  } catch {
    return pairs.map(([a, b]) => roughLeg(a, b));
  }
}

/** Minutes after midnight on the first day, as a clock time rounded to a quarter hour. */
function clock(minutes: number) {
  const m = Math.round(minutes / 15) * 15;
  const h = Math.floor(m / 60) % 24;
  return `${h % 12 || 12}:${String(m % 60).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
}

const LEAVE = 5 * 60;
const REST = 60;
const LEAVE_BACK = 20 * 60;
/** Short drives start after breakfast and head home in the early evening. */
const LEAVE_SHORT = 7 * 60;
const LEAVE_BACK_SHORT = 18 * 60;

const LEAVE_TOWN = 8 * 60;
/** The drive home by day, on a last day that still has a morning of sights. */
const LEAVE_BACK_NOON = 13 * 60;

type TownPlan = {
  days: DistrictSpot[][];
  notes: Record<string, string>;
  titles: string[];
  summary: string;
};

/**
 * One plan from the plans of each town of a multi-city trip: the town's days follow each other, and
 * the first day in each new town starts with the drive there from the town before.
 */
function joinTowns(towns: Destination[], parts: TownPlan[], legs: Leg[]) {
  const times: Record<string, string> = {};
  const days: DistrictSpot[][] = [];
  const titles: string[] = [];
  parts.forEach((part, i) => {
    part.days.forEach((day, d) => {
      const leg = legs[i - 1];
      if (i > 0 && d === 0 && leg) {
        const from = towns[i - 1]!;
        const to = towns[i]!;
        times[`trip:move${i}`] = `Leave around ${clock(LEAVE_TOWN)}`;
        times[`trip:reach${i}`] = `Around ${clock(LEAVE_TOWN + leg.minutes)}`;
        days.push([
          drivePoint(
            `move${i}`,
            `Drive to ${to.name}`,
            from,
            `Check out after breakfast. ${to.name} is about ${leg.km} km away, around ${formatDuration(leg.minutes)} of driving.`,
          ),
          drivePoint(
            `reach${i}`,
            `Reach ${to.name}`,
            to,
            `Arrive around ${clock(LEAVE_TOWN + leg.minutes)} and carry on with the day.`,
          ),
          ...day,
        ]);
        titles.push(
          [`Drive ${from.name} to ${to.name}, about ${leg.km} km`, part.titles[d]]
            .filter(Boolean)
            .join(". "),
        );
      } else {
        days.push([...day]);
        titles.push(part.titles[d] ?? "");
      }
    });
  });
  const firstSentence = (text: string) => text.match(/^.*?[.!?](\s|$)/)?.[0].trim() ?? text;
  return {
    days,
    titles,
    times,
    notes: Object.assign({}, ...parts.map((p) => p.notes)) as Record<string, string>,
    summary:
      parts.length === 1
        ? parts[0]!.summary
        : parts
            .map((p, i) => (p.summary ? `${towns[i]!.name}: ${firstSentence(p.summary)}` : ""))
            .filter(Boolean)
            .join(" "),
  };
}

/** A point on the drive: it is shown on the map and in the days, but it is not a place to visit. */
function drivePoint(id: string, name: string, at: Destination, description: string): DistrictSpot {
  return {
    id: `trip:${id}`,
    name,
    category: "tourist-spots",
    categoryLabel: "Drive",
    tagline: "",
    description,
    latitude: at.centre!.lat,
    longitude: at.centre!.lng,
    image: "",
    address: at.name,
    timings: "",
    highlights: [],
  };
}

/**
 * Road trips: day 1 drives from the start through the rest stops with leave and arrival times, the
 * AI's days at the destination follow, and when the trip starts from home the last evening drives
 * back, arriving on a day of its own.
 */
async function roadTrip(
  catalogue: DistrictSpot[],
  next: Wanted & { destination: Destination; days: number },
  shape: RoadShape,
  atPlace: DistrictSpot[][],
  aiTitles: string[],
  /** Where the drive home starts: the last town of a multi-city trip. */
  lastTown: Destination = next.destination,
) {
  const { start, via, returning, homeDay, short, early } = shape;
  const leave = short && !early ? LEAVE_SHORT : LEAVE;
  const dest = next.destination;
  const [out, backLegs] = await Promise.all([
    driveLegs([start, ...via, dest]),
    returning ? driveLegs([lastTown, start]) : Promise.resolve([]),
  ]);
  const back = backLegs[0];
  const eveningBack = short ? LEAVE_BACK_SHORT : LEAVE_BACK;
  // By day when asked for, and only when leaving in the evening would mean driving past 11 PM.
  const daytime = !!next.daytime && !!back && !early && eveningBack + back.minutes > 23 * 60;
  const leaveBack = !daytime ? eveningBack : homeDay ? LEAVE_TOWN : LEAVE_BACK_NOON;
  const outKm = out.reduce((n, l) => n + l.km, 0);
  const outMin = out.reduce((n, l) => n + l.minutes, 0);
  const times: Record<string, string> = {};
  const viaNames = via.map((v) => v.name).join(" and ");

  times["trip:start"] = clock(leave);
  const long = outMin > 11 * 60;
  const drive: DistrictSpot[] = [
    drivePoint(
      "start",
      `Leave ${start.name}`,
      start,
      `${short && !early ? "Leave after breakfast" : "Start early"}. ${dest.name} is about ${outKm} km away, around ${formatDuration(outMin)} of driving${
        via.length ? ` with a break in ${viaNames}` : ""
      }.${long ? " That is a long day at the wheel: share the driving, or start earlier." : ""}`,
    ),
  ];
  let t = leave;
  via.forEach((v, i) => {
    t += out[i]!.minutes;
    const nearby = tripStops(catalogue, v)[0];
    times[`trip:via${i}`] = `Around ${clock(t)}`;
    drive.push(
      drivePoint(
        `via${i}`,
        `Rest stop in ${v.name}`,
        v,
        `Reach ${v.name} around ${clock(t)}, about ${out[i]!.km} km. Take an hour for food and rest.${
          nearby ? ` Close by: ${nearby.name}.` : ""
        }`,
      ),
    );
    t += REST;
  });
  t += out.at(-1)!.minutes;
  const evening = short
    ? []
    : arrivalEvening(
        catalogue,
        dest,
        t,
        next.interests,
        atPlace.flat().map((p) => p.id),
      );
  times["trip:arrive"] = `Around ${clock(t)}`;
  drive.push(
    drivePoint(
      "arrive",
      `Reach ${dest.name}`,
      dest,
      short
        ? `Arrive around ${clock(t)} and start sightseeing straight away.`
        : `Arrive around ${clock(t)}${t >= 24 * 60 ? " (after midnight)" : ""}. ${
            evening.length
              ? "Check in and rest before the evening."
              : "Check in and rest; sightseeing starts the next day."
          }`,
    ),
  );
  for (const { place, at } of evening) {
    times[place.id] = `Around ${clock(at)}`;
    drive.push(place);
  }

  const driveTitle = `Drive ${start.name} to ${dest.name}${via.length ? ` via ${viaNames}` : ""}, about ${outKm} km`;
  // A short drive shares day 1 with the first day of sightseeing.
  const placeDays = atPlace.map((d, i) => (short && i === 0 ? [...drive, ...d] : [...d]));
  const titles = short
    ? placeDays.map((_, d) =>
        (d === 0 ? [driveTitle, aiTitles[0]] : [aiTitles[d]]).filter(Boolean).join(". "),
      )
    : [driveTitle, ...placeDays.map((_, d) => aiTitles[d] ?? "")];
  // Where the destination days start in the list of days.
  const first = short ? 0 : 1;
  const home = homeDay ? ([] as DistrictSpot[]) : undefined;
  if (back) {
    const arrive = leaveBack + back.minutes;
    const nextDay = arrive >= 24 * 60;
    times["trip:back"] = `Leave around ${clock(leaveBack)}`;
    const last = placeDays.length - 1;
    // A last day that ends at noon has time for two sights.
    if (daytime && !home) placeDays[last] = placeDays[last]!.slice(0, 2);
    if (daytime && !home)
      placeDays[last]!.forEach((p, i) => (times[p.id] = `Around ${clock(LEAVE_TOWN + i * 150)}`));
    const backDay = daytime && home ? home : placeDays[last]!;
    backDay.push(
      drivePoint(
        "back",
        `Drive back to ${start.name}`,
        start,
        `Leave ${lastTown.name} ${
          daytime
            ? home
              ? "after breakfast"
              : "after lunch"
            : short
              ? "in the early evening"
              : "after an early dinner"
        }. About ${back.km} km, around ${formatDuration(back.minutes)} of driving${
          nextDay ? " overnight" : ""
        }. You reach ${start.name} around ${clock(arrive)}${nextDay ? " the next morning" : ""}.`,
      ),
    );
    if (!(daytime && home))
      titles[last + first] = [
        titles[last + first],
        `${daytime ? "Afternoon" : short ? "Evening" : "Night"} drive back to ${start.name}`,
      ]
        .filter(Boolean)
        .join(". ");
    if (home) {
      times["trip:home"] = `Around ${clock(arrive)}`;
      home.push(drivePoint("home", `Back in ${start.name}`, start, "Home again. End of the trip."));
      titles.push(daytime ? `Drive back to ${start.name}` : `Back in ${start.name}`);
    }
  }
  return {
    days: [...(short ? [] : [drive]), ...placeDays, ...(home ? [home] : [])],
    titles,
    times,
    notes: {} as Record<string, string>,
    /** The drive home runs past 11 PM. */
    overnight: !!back && !daytime && leaveBack + back.minutes > 23 * 60,
    say: `Day 1 ${short ? "starts with" : "is"} the drive from ${start.name}${via.length ? ` with a rest stop in ${viaNames}` : ""}, reaching ${dest.name} around ${clock(t)}.${
      back
        ? daytime
          ? ` You drive back to ${start.name} by day, on day ${placeDays.length + first + (home ? 1 : 0)}.`
          : ` On the evening of day ${placeDays.length + first} you drive back to ${start.name}.`
        : ""
    }`,
  };
}

/**
 * What the AI may choose from: places matching the interests first, then the nearest others, with
 * few eateries unless food was asked for. Kept short so the request stays small.
 */
function aiCandidates<T extends DistrictSpot & { distanceKm: number }>(
  pool: T[],
  interests: string[],
) {
  const wanted = pool.filter((p) => interests.includes(categoryOf(p))).slice(0, 25);
  const eateryLimit = interests.includes("market") ? Infinity : 6;
  let eateries = 0;
  const rest = pool.filter(
    (p) => !wanted.includes(p) && (categoryOf(p) !== "market" || eateries++ < eateryLimit),
  );
  return [...wanted, ...rest].slice(0, 50);
}

type Road = { line: [number, number][]; km: number; minutes: number } | null;

/** The road through a day's stops, or null when there is none or the routing service fails. */
async function fetchRoad(stops: DistrictSpot[]): Promise<Road> {
  if (stops.length < 2) return null;
  try {
    const points = stops.map((p) => `${p.longitude},${p.latitude}`).join(";");
    const res = await fetch(
      `https://router.project-osrm.org/route/v1/driving/${points}?overview=full&geometries=geojson`,
      { signal: AbortSignal.timeout(10_000) },
    );
    const route = (await res.json()).routes[0];
    return {
      line: route.geometry.coordinates.map(([lng, lat]: [number, number]) => [lat, lng]),
      km: Math.round(route.distance / 1000),
      minutes: Math.round(route.duration / 60),
    };
  } catch {
    return null;
  }
}

function TripResult({ plan }: { plan: Plan }) {
  const t = useT();
  const dayText = useDayText();
  const { destination, days } = plan;
  const [view, setView] = useState<"map" | "text">("map");
  const [side, setSide] = useState<"days" | "detail">("days");
  const [start, setStart] = useState("");
  const [day, setDay] = useState<number | null>(null);
  useEffect(() => setDay(null), [plan]);
  // The day stays set for one render after a new, shorter plan arrives.
  const shown = day !== null && day < days.length ? day : null;

  const roads = useQuery({
    queryKey: ["day-roads", days.map((d) => d.map((p) => `${p.latitude},${p.longitude}`))],
    queryFn: () => Promise.all(days.map(fetchRoad)),
    staleTime: Infinity,
  });
  const firstDay = start ? new Date(`${start}T00:00`) : null;
  const dates = firstDay
    ? `${dayText(firstDay, "d MMM yyyy")} ${t("to")} ${dayText(addDays(firstDay, days.length - 1), "d MMM yyyy")}, `
    : "";
  const length = `${days.length} ${days.length === 1 ? "day" : "days"}`;
  const itinerary = {
    days,
    roads: roads.data,
    firstDay,
    notes: plan.notes,
    titles: plan.titles,
    times: plan.times,
  };

  return (
    <div className="flex flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm lg:h-[calc(100svh-8rem)]">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
        <div>
          <h2 className="font-display text-3xl font-black text-slate-900">{t(destination.name)}</h2>
          <p role="status" className="text-sm text-slate-600">
            {dates}
            {t(length)}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label className="flex items-center gap-2 text-sm font-semibold text-slate-700">
            {t("Start date")}
            <input
              type="date"
              value={start}
              onChange={(e) => setStart(e.target.value)}
              className="h-10 rounded-full border border-slate-300 bg-white px-3 text-sm text-slate-900"
            />
          </label>
          <div role="group" aria-label={t("View")} className="flex rounded-full bg-slate-100 p-1">
            {(
              [
                ["text", "Text", List],
                ["map", "Map", MapIcon],
              ] as const
            ).map(([key, label, Icon]) => (
              <button
                key={key}
                type="button"
                aria-pressed={view === key}
                onClick={() => setView(key)}
                className={`flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold ${view === key ? "bg-white text-slate-900 shadow-sm" : "text-slate-600"}`}
              >
                <Icon className="size-4" aria-hidden /> {t(label)}
              </button>
            ))}
          </div>
          <SaveTrip plan={plan} startDate={start} />
          <Button
            type="button"
            onClick={() => window.print()}
            className="rounded-full bg-sky-700 font-bold text-white hover:bg-sky-600"
          >
            <Download className="size-4" aria-hidden /> {t("Download PDF")}
          </Button>
        </div>
      </header>

      {view === "map" ? (
        <div className="grid min-h-0 flex-1 lg:grid-cols-[minmax(0,1fr)_22rem]">
          <TripMap plan={plan} roads={roads.data} day={shown} onDay={setDay} />
          <div className="flex min-h-0 flex-col lg:border-l lg:border-slate-100">
            <div
              role="group"
              aria-label={t("Trip information")}
              className="grid grid-cols-2 border-b border-slate-100"
            >
              {(
                [
                  ["days", "Daily itinerary"],
                  ["detail", "Detail"],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  aria-pressed={side === key}
                  onClick={() => setSide(key)}
                  className={`cursor-pointer border-b-2 py-3 text-sm font-bold ${side === key ? "border-sky-700 bg-sky-50 text-slate-900" : "border-transparent text-slate-600 hover:bg-slate-50"}`}
                >
                  {t(label)}
                </button>
              ))}
            </div>
            <div
              key={side}
              tabIndex={0}
              role="region"
              aria-label={side === "days" ? t("Daily itinerary") : t("Trip details")}
              className="min-h-0 flex-1 overflow-y-auto p-5"
            >
              {side === "days" ? (
                <Itinerary {...itinerary} only={shown} />
              ) : (
                <TripOverview plan={plan} firstDay={firstDay} />
              )}
            </div>
          </div>
        </div>
      ) : (
        <div
          tabIndex={0}
          role="region"
          aria-label={t("Daily itinerary")}
          className="min-h-0 flex-1 overflow-y-auto p-5 sm:p-8"
        >
          <TripOverview plan={plan} firstDay={firstDay} />
          <Itinerary {...itinerary} photos />
        </div>
      )}

      {createPortal(
        <div id="trip-print" className="hidden p-6 print:block">
          <style>{"@media print { body > *:not(#trip-print) { display: none !important } }"}</style>
          <h1 className="text-2xl font-bold">
            {t("{destination} trip plan", { destination: destination.name })}
          </h1>
          <p className="mb-6">
            {t("{dates}. Made with ExploreTN.", { dates: `${dates}${t(length)}` })}
          </p>
          <TripOverview plan={plan} firstDay={firstDay} />
          <Itinerary {...itinerary} />
        </div>,
        document.body,
      )}
    </div>
  );
}

/** Saves the plan to the account. A guest is asked to sign in right here, and only after pressing Save. */
function SaveTrip({ plan, startDate }: { plan: Plan; startDate: string }) {
  const { user, openAuthModal } = useAuthGuard();
  const t = useT();
  // A new plan is a new trip, so it gets a new id.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const id = useMemo(() => `trip-${crypto.randomUUID()}`, [plan]);
  const [saved, setSaved] = useState(false);
  const [asking, setAsking] = useState(false);
  useEffect(() => {
    const read = () => setSaved(!!user && getUserSavedTrips(user.id).some((x) => x.id === id));
    read();
    setAsking(false);
    window.addEventListener(TRIPS_UPDATED_EVENT, read);
    return () => window.removeEventListener(TRIPS_UPDATED_EVENT, read);
  }, [user, id]);

  const stops = plan.days.flatMap((day, d) =>
    day.map((p) => ({
      id: p.id,
      name: p.name,
      latitude: p.latitude,
      longitude: p.longitude,
      day: d + 1,
    })),
  );
  const trip = {
    id,
    title: `${plan.destination.name}, ${plan.days.length} ${plan.days.length === 1 ? "day" : "days"}`,
    origin: stops[0]?.name ?? plan.destination.name,
    destination: plan.destination.name,
    days: plan.days.length,
    stops,
    ...(startDate && { startDate }),
  };

  return (
    <>
      <Button
        type="button"
        variant="outline"
        disabled={saved}
        onClick={() => (user ? saveTripToUserAccount(trip, user.id) : setAsking(true))}
        className="rounded-full font-bold"
      >
        {saved ? (
          <BookmarkCheck className="size-4" aria-hidden />
        ) : (
          <Bookmark className="size-4" aria-hidden />
        )}
        {t(saved ? "Saved" : "Save trip")}
      </Button>
      {asking && !user && (
        <p role="status" className="basis-full text-sm text-slate-700">
          {t("Sign in to keep this trip in your account. It is free.")}{" "}
          <button
            type="button"
            onClick={() => {
              saveGuestTripDraft(trip); // moves to the account after sign-in, even after a Google redirect
              openAuthModal();
            }}
            className="font-bold text-sky-800 underline"
          >
            {t("Sign in")}
          </button>
        </p>
      )}
    </>
  );
}

function TripMap({
  plan,
  roads,
  day,
  onDay,
}: {
  plan: Plan;
  roads?: Road[] | undefined;
  day: number | null;
  onDay: (day: number | null) => void;
}) {
  const t = useT();
  const visible = plan.days
    .map((stops, d) => ({ stops, d }))
    .filter(({ d }) => day === null || d === day);
  const points = visible.flatMap(({ stops }) =>
    stops.map((p): [number, number] => [p.latitude, p.longitude]),
  );
  const all = plan.days.flat();
  const lines = useMemo(
    () =>
      plan.days.map(
        (stops, d) =>
          roads?.[d]?.line ?? stops.map((p): [number, number] => [p.latitude, p.longitude]),
      ),
    [plan, roads],
  );
  const planId = all.map((p) => p.id).join();

  return (
    <div className="relative h-[45svh] min-h-72 lg:h-auto">
      <Map
        key={planId}
        center={[all[0]?.latitude ?? 11.0, all[0]?.longitude ?? 78.6]}
        zoom={11}
        fitPoints={points}
        fitMaxZoom={14}
        fitKey={day === null ? 0 : day + 1}
        style="outdoors"
        className="size-full rounded-none border-0 shadow-none"
      >
        {visible.map(
          ({ stops, d }) =>
            // Wait for the roads, so a straight line does not flash first.
            roads &&
            stops.length > 1 && (
              <MapRoute
                key={d}
                coordinates={lines[d] ?? []}
                color={dayColor(d)}
                casingColor="#ffffff"
                weight={4}
                casingWeight={7}
                animated={!roads[d]}
              />
            ),
        )}
        {visible.flatMap(({ stops, d }) =>
          stops.map((p, n) => {
            const { label, Icon } = slotOf(stops, n, plan.times);
            return (
              <MapMarker
                key={`${d}-${p.id}`}
                latitude={p.latitude}
                longitude={p.longitude}
                onClick={() => onDay(d)}
              >
                <span
                  style={{ borderColor: dayColor(d), color: dayColor(d) }}
                  className="flex items-center gap-1 whitespace-nowrap rounded-full border-2 bg-white px-2 py-1 text-xs font-bold shadow-md transition-transform hover:scale-110 motion-reduce:transform-none"
                >
                  <Icon className="size-3.5" aria-hidden />
                  {day === null ? t("Day {x}", { x: d + 1 }) : label}
                </span>
                <MarkerTooltip>
                  {t(p.name)}, {label.toLowerCase()}
                </MarkerTooltip>
              </MapMarker>
            );
          }),
        )}
        <MapControls className="[&>div:last-child]:hidden" />
      </Map>
      <nav
        aria-label={t("Days on the map")}
        className="absolute inset-x-3 bottom-3 z-30 mx-auto flex w-fit max-w-[calc(100%-1.5rem)] gap-1 overflow-x-auto rounded-full bg-white p-1.5 shadow-lg"
      >
        {[null, ...plan.days.keys()].map((d) => (
          <button
            key={d ?? "all"}
            type="button"
            aria-pressed={day === d}
            onClick={() => onDay(d)}
            className={`flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-bold ${day === d ? "bg-primary text-primary-foreground" : "text-slate-700 hover:bg-slate-100"}`}
          >
            {d !== null && (
              <span
                className="size-2 rounded-full"
                style={{ background: dayColor(d) }}
                aria-hidden
              />
            )}
            {d === null ? t("All") : t("Day {x}", { x: d + 1 })}
          </button>
        ))}
      </nav>
    </div>
  );
}

function Itinerary({
  days,
  roads,
  firstDay,
  only = null,
  photos = false,
  notes,
  titles,
  times,
}: {
  days: DistrictSpot[][];
  notes?: Record<string, string> | undefined;
  titles?: string[] | undefined;
  times?: Record<string, string> | undefined;
  roads?: Road[] | undefined;
  firstDay: Date | null;
  only?: number | null;
  photos?: boolean;
}) {
  const t = useT();
  const { lang } = useLang();
  const day = useDayText();
  return (
    <div className="space-y-8">
      {days.map((stops, d) => {
        if (only !== null && only !== d) return null;
        const road = roads?.[d];
        return (
          <section key={d} aria-label={t("Day {d}", { d: d + 1 })}>
            <h3
              className="break-after-avoid font-display text-xl font-bold"
              style={{ color: dayColor(d) }}
            >
              {t("Day {d} at a glance", { d: d + 1 })}
              {firstDay && (
                <span className="ml-2 text-sm font-semibold text-slate-600">
                  {day(addDays(firstDay, d), "EEE, d MMM")}
                </span>
              )}
            </h3>
            {titles?.[d] && (
              <p className="break-after-avoid text-sm font-semibold text-slate-800">
                {t(titles[d])}
              </p>
            )}
            {/* Drive days give their own distance and times. */}
            {road && !stops[0]?.id.startsWith("trip:") && (
              <p className="break-after-avoid text-sm text-slate-600">
                {t("About {km} km and {minutes} of driving between stops", {
                  km: road.km,
                  minutes: formatDuration(road.minutes),
                })}
              </p>
            )}
            {!stops.length && <p className="mt-2 text-sm text-slate-600">{t("A free day.")}</p>}
            <ol className="mt-4 space-y-6 border-l-2 border-slate-200">
              {stops.map((p, n) => {
                const { label, Icon } = slotOf(stops, n, times);
                const hours = realHours(p);
                return (
                  <li key={p.id} className="relative break-inside-avoid pl-5">
                    <span
                      className="absolute -left-[7px] top-1 size-3 rounded-full border-2 bg-white"
                      style={{ borderColor: dayColor(d) }}
                      aria-hidden
                    />
                    <p
                      className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide"
                      style={{ color: dayColor(d) }}
                    >
                      <Icon className="size-4" aria-hidden /> {t(label)}
                    </p>
                    <div className={photos ? "mt-1 gap-5 sm:flex" : "mt-1"}>
                      {/* The catalogue's Unsplash pictures are stock photos of other places. */}
                      {photos && p.image && (
                        <SafeImage
                          src={p.image}
                          category={p.dbCategory ?? p.category}
                          alt={t(p.name)}
                          className="mb-3 h-40 w-full shrink-0 rounded-2xl object-cover sm:w-60"
                        />
                      )}
                      <div className="min-w-0">
                        <h4 className="font-bold text-slate-900">
                          {(lang === "ta" && p.nameTa) || t(p.name)}
                        </h4>
                        {notes?.[p.id] && (
                          <p className="mt-1 text-sm font-medium text-sky-800">{t(notes[p.id])}</p>
                        )}
                        <p className="mt-1 text-sm text-slate-700">
                          {(lang === "ta" && p.descriptionTa) || t(p.description)}
                        </p>
                        {hours && (
                          <p className="mt-1 text-sm text-slate-700">
                            <span className="font-semibold">{t("Hours:")}</span> {t(hours)}
                          </p>
                        )}
                        {p.address && (
                          <p className="mt-1 flex gap-1 text-sm text-slate-600">
                            <MapPin className="mt-0.5 size-4 shrink-0" aria-hidden /> {t(p.address)}
                          </p>
                        )}
                        <a
                          href={`https://www.google.com/maps/dir/?api=1&destination=${p.latitude},${p.longitude}`}
                          target="_blank"
                          rel="noreferrer"
                          aria-label={t("Directions to {name}", { name: p.name })}
                          className="mt-2 flex w-fit items-center gap-1.5 text-sm font-semibold text-sky-700 hover:underline print:hidden"
                        >
                          <Navigation className="size-4" aria-hidden /> {t("Directions")}
                        </a>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ol>
          </section>
        );
      })}
      <p className="text-xs text-slate-600">
        {t("Morning, afternoon and evening are suggestions. Check opening hours before you go.")}
      </p>
    </div>
  );
}
