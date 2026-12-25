/** Limits shared by the planner's AI endpoint and the browser. */
export const INTEREST_KEYS = [
  "falls",
  "viewpoint",
  "hill",
  "lake",
  "wildlife",
  "park",
  "beach",
  "adventure",
  "cave",
  "temple",
  "church",
  "mosque",
  "fort",
  "heritage",
  "museum",
  "market",
] as const;
export const MAX_AI_DAYS = 10;
export const MAX_STOPS_PER_DAY = 3;
/** Most other towns a multi-city trip spends days in, besides the destination. */
export const MAX_PLACES = 4;
/** Plans a visitor can make in a day without an account. */
export const GUEST_PLANS_PER_DAY = 3;
export const PLANNER_AI_PATH = "/api/v1/planner/ai";

export type UnderstandResult = {
  action: "plan" | "ask" | "chat";
  destination: string | null;
  days: number | null;
  interests: string[];
  wishes: string;
  /** Where the trip starts, when they said so. */
  origin: string | null;
  /** Towns to stop at on the way, in order. */
  stops: string[];
  /** Other towns to spend days in before the destination, in visiting order. */
  places: string[];
  reply: string;
  /** Guests only: lets the browser ask for the days of this plan. */
  ticket?: string;
  /** One practical tip for their needs (budget, kids, solo, rain), or empty. */
  tip: string;
};

export type PlanResult = {
  summary: string;
  days: { title: string; stops: { id: string; note: string }[] }[];
};
