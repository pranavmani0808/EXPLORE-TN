/** Browser side of the AI planner. Every call returns null when the AI is not available, so the caller falls back. */
import { getSupabaseAccessToken } from "@/lib/supabase-client";
import type { DistrictSpot } from "@/lib/data/districts";
import { categoryOf, realHours } from "@/lib/day-plan";
import {
  INTEREST_KEYS,
  MAX_PLACES,
  MAX_STOPS_PER_DAY,
  PLANNER_AI_PATH,
  type PlanResult,
  type UnderstandResult,
} from "./trip-planner-ai.shared";

export type { PlanResult, UnderstandResult };

// Once the server says the AI is off (no key), stop asking for this page load.
let disabled = false;

// After a timeout or an error the rest of the plan is made by our own rules: the days of a plan cannot be asked for
// when reading the message failed, and nobody should wait for a second timeout.
const PAUSE_MS = 2 * 60_000;
let pausedUntil = 0;
const pause = () => {
  pausedUntil = Date.now() + PAUSE_MS;
  return null;
};

/** A visitor without an account has used the free plans of the day. */
export class GuestLimitError extends Error {
  constructor() {
    super("guest_limit");
  }
}

async function call<T>(body: unknown, ticket?: string, waitLong = false): Promise<T | null> {
  if (disabled || Date.now() < pausedUntil) return null;
  let res: Response;
  try {
    const token = await getSupabaseAccessToken();
    res = await fetch(PLANNER_AI_PATH, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token && { Authorization: `Bearer ${token}` }),
        ...(ticket && { "X-Plan-Ticket": ticket }),
      },
      body: JSON.stringify(body),
      // Longer than the server waits for the model; past this the rule-based plan is quicker.
      signal: AbortSignal.timeout(waitLong ? 60_000 : 35_000),
    });
  } catch {
    return pause();
  }
  if (res.status === 429) {
    const { reason } = await res.json().catch(() => ({}) as { reason?: string });
    // This plan was already counted, so make it without the AI rather than turn the visitor away.
    if (reason === "guest_limit" && !ticket) throw new GuestLimitError();
    return null;
  }
  try {
    if (
      res.status === 503 &&
      (
        await res
          .clone()
          .json()
          .catch(() => ({}))
      ).error?.includes("configured")
    )
      disabled = true;
    if (!res.ok) return pause();
    return ((await res.json()) as { data?: T }).data ?? null;
  } catch {
    return null;
  }
}

export const understandTrip = (input: {
  messages: { from: "user" | "planner"; text: string }[];
  current: {
    destination?: string | undefined;
    days?: number | undefined;
    interests: string[];
    wishes?: string | undefined;
    origin?: string | undefined;
    stops?: string[];
    places?: string[];
  };
  lang?: "en" | "ta";
}) =>
  call<UnderstandResult>({
    step: "understand",
    lang: input.lang,
    messages: input.messages.slice(-12).map((m) => ({ ...m, text: m.text.slice(0, 600) })),
    current: {
      ...input.current,
      interests: input.current.interests.filter((i) =>
        (INTEREST_KEYS as readonly string[]).includes(i),
      ),
      wishes: input.current.wishes?.slice(0, 200) || undefined,
      origin: input.current.origin?.slice(0, 80) || undefined,
      stops: (input.current.stops ?? []).slice(0, 3).map((x) => x.slice(0, 80)),
      places: (input.current.places ?? []).slice(0, MAX_PLACES).map((x) => x.slice(0, 80)),
    },
  });

type Candidate = DistrictSpot & { distanceKm: number };

/**
 * Asks the AI to arrange candidate places into days. Returns the days as catalogue places plus a
 * note per stop, or null when the answer is missing or uses no real place.
 */
export async function planTripWithAi(input: {
  request: string;
  destination: string;
  days: number;
  interests: string[];
  wishes?: string | undefined;
  /** Place ids of the plan they have now, so a "different plan" can avoid them. */
  previous?: string[];
  candidates: Candidate[];
  ticket?: string | undefined;
  lang?: "en" | "ta";
}): Promise<{
  days: Candidate[][];
  notes: Record<string, string>;
  titles: string[];
  summary: string;
} | null> {
  const byId = new Map(input.candidates.map((p) => [p.id, p]));
  const out = await call<PlanResult>(
    {
      step: "plan",
      lang: input.lang,
      request: input.request.slice(0, 600),
      destination: input.destination,
      days: input.days,
      interests: input.interests,
      wishes: input.wishes?.slice(0, 200) || undefined,
      previous: (input.previous ?? []).slice(0, 40),
      places: input.candidates.map((p) => ({
        id: p.id,
        name: p.name.slice(0, 120),
        category: categoryOf(p),
        km: p.distanceKm,
        hours: realHours(p)?.slice(0, 80),
        about: (p.description || p.tagline || "").slice(0, 200) || undefined,
      })),
    },
    input.ticket,
    true,
  );
  if (!out?.days) return null;

  // Check everything again here: only real places, each once, at most three a day.
  const used = new Set<string>();
  const notes: Record<string, string> = {};
  const days = Array.from({ length: input.days }, (_, d) =>
    (out.days[d]?.stops ?? [])
      .filter((s) => byId.has(s.id) && !used.has(s.id) && used.add(s.id))
      .slice(0, MAX_STOPS_PER_DAY)
      .map((s) => {
        if (s.note) notes[s.id] = s.note;
        return byId.get(s.id)!;
      }),
  );
  if (!used.size) return null;
  return {
    days,
    notes,
    titles: Array.from({ length: input.days }, (_, d) => out.days[d]?.title ?? ""),
    summary: out.summary,
  };
}
