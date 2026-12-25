/**
 * The top of each district page: who ruled the area, its main towns and how to get there.
 * Every line comes from one of `sources`. A line we could not source is left out, and the page hides it.
 * History, "famous for" and the climate behind "best season" are in district-facts.ts. Tamil: ta/districts.ts.
 */
export interface DistrictIntro {
  /** Who ruled the area, oldest first. */
  rulers?: string;
  towns?: string[];
  reach?: { road?: string; rail?: string; air?: string };
  sources: { label: string; url: string }[];
}

export const DISTRICT_INTROS: Record<string, DistrictIntro> = {};
