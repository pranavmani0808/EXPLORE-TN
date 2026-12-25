// Kept apart from the loaders, so a page does not ship their data to show its headings.

/** Groups of the "what to see" cards. */
export const SEE_GROUPS = [
  ["viewpoints", "View points"],
  ["lakes", "Lakes"],
  ["waterfalls", "Falls"],
  ["gardens", "Gardens"],
  ["more", "More to see"],
] as const;

export type SeeGroup = (typeof SEE_GROUPS)[number][0];

/** Tabs of a city guide. */
export const CITY_THEMES = [
  ["food", "Food streets"],
  ["beaches", "Beaches"],
  ["shopping", "Shopping"],
  ["evening", "Evening spots"],
  ["heritage", "Temples and heritage"],
  ["parks", "Parks"],
] as const;

export type CityTheme = (typeof CITY_THEMES)[number][0];
