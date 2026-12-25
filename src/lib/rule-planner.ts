/** Plans without the AI: used whenever the AI is off, busy or too slow, so a traveller always gets a plan. */
import type { UnderstandResult } from "./ai/trip-planner-ai.shared";
import type { DistrictSpot } from "./data/districts";
import { MAX_DAYS, SLOTS, planDays, readPlanRequest, tripStops } from "./day-plan";
import type { Destination } from "./find-destination";

/** Length of a trip when the message does not say. */
const USUAL_DAYS = 2;

type Current = {
  destination?: string | undefined;
  days?: number | undefined;
  interests: string[];
  origin?: string | undefined;
  stops?: string[] | undefined;
  places?: string[] | undefined;
};

const townIn = (text?: string) => (text ? readPlanRequest(text).destination : undefined);

/** Reads one chat message the way the AI step does: start, destination, days and interests. */
export function understandByRules(message: string, current: Current): UnderstandResult {
  const read = readPlanRequest(message);
  // "Chennai to Madurai, 3 days" names the start first; "trip to Ooty from Chennai" names it last.
  const [, before, after] = message.match(/^(.*?)\bto\b(.*)$/is) ?? [];
  const from = message.match(/\bfrom\b(.*?)(?=\b(?:to|for|in|with)\b|[,.]|$)/is)?.[1];
  const start = townIn(from) ?? (townIn(after) ? townIn(before) : undefined);
  const destination = townIn(after) ?? read.destination;
  // "3 days in Delhi" names a place we do not have; "a different plan" is about the trip we are on.
  const unknown =
    !destination && (!current.destination || /\b(in|to|at)\b/i.test(message))
      ? read.unknown
      : undefined;
  const isNew = !!destination && destination.name !== current.destination;
  const name = destination?.name ?? current.destination ?? null;
  const days = read.days ?? current.days ?? (name ? USUAL_DAYS : null);
  const interests = read.interests.length || isNew ? read.interests : current.interests;
  const same = start && name && start.name === name;
  return {
    action: name && !same && !unknown ? "plan" : "ask",
    destination: same ? null : (unknown ?? name),
    days,
    interests,
    wishes: "",
    origin: (same ? undefined : start?.name) ?? (isNew ? null : (current.origin ?? null)),
    stops: isNew ? [] : (current.stops ?? []),
    places: isNew ? [] : (current.places ?? []),
    reply: "",
    tip: "",
  };
}

/** The days of a trip from our own places, leaving out the plan on screen where there is enough to choose from. */
export function planByRules<T extends DistrictSpot>(input: {
  catalogue: T[];
  destination: Destination;
  days: number;
  interests: string[];
  previous: string[];
}) {
  const days = Math.min(MAX_DAYS, input.days);
  const others = input.catalogue.filter((p) => !input.previous.includes(p.id));
  const enough = tripStops(others, input.destination).length >= days * SLOTS.length;
  return {
    days: planDays(enough ? others : input.catalogue, input.destination, days, input.interests),
    notes: {} as Record<string, string>,
    titles: [] as string[],
    summary: "",
  };
}
