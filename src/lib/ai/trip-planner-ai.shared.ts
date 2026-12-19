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
  "fort",
  "heritage",
  "museum",
  "market",
] as const;
export const MAX_AI_DAYS = 10;
export const MAX_STOPS_PER_DAY = 3;
/** Most other towns a multi-city trip spends days in, besides the destination. */
export const MAX_PLACES = 4;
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
  /** One practical tip for their needs (budget, kids, solo, rain), or empty. */
  tip: string;
};

export type PlanResult = {
  summary: string;
  days: { title: string; stops: { id: string; note: string }[] }[];
};
