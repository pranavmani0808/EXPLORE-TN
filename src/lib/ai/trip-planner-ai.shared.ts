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
export const PLANNER_AI_PATH = "/api/v1/planner/ai";
