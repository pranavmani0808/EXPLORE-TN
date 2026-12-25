// Detailed guides shown on /place/$slug for temples, historical places and hill stations.
// Rule: every fact comes from one of the guide's `sources`. When a fact could not be
// confirmed, leave it out or say so. Never add ratings, reviews or guessed fees.

export interface GuideSource {
  label: string;
  url: string;
}

export interface GuideRow {
  label: string;
  value: string;
}

export interface GuidePoint {
  title: string;
  text: string;
}

interface GuideBase {
  slug: string;
  /** Other slugs in the catalogue that are the same place. */
  aliases?: string[];
  name: string;
  /** Town and district, shown under the name. */
  where: string;
  lat: number;
  lng: number;
  /** Key in PHOTOS (photos.ts). */
  photo?: string;
  summary: string;
  /** Day the facts were last checked, YYYY-MM-DD. */
  checked: string;
  sources: GuideSource[];
}

export interface HeritageGuide extends GuideBase {
  kind: "temple" | "heritage";
  /** Short facts: built, by whom, deity, style… */
  facts: GuideRow[];
  history: string[];
  /** How it was built: material, plan, dimensions. */
  built: string[];
  famous: GuidePoint[];
  /** Empty when no source could be confirmed. */
  timings: GuideRow[];
  timingsNote?: string;
  tickets?: string;
  festivals?: GuidePoint[];
  tips: string[];
}

export type HillCategory =
  | "waterfalls"
  | "trekking"
  | "viewpoints"
  | "lakes"
  | "gardens"
  | "culture"
  | "wildlife"
  | "food"
  | "shopping";

export interface HillSpot {
  name: string;
  /** The spot's own page, when its name there is different. */
  slug?: string;
  text: string;
  timings?: string;
  fee?: string;
  photo?: string;
}

export interface HillGuide extends GuideBase {
  kind: "hill";
  facts: GuideRow[];
  history: string[];
  bestTime: {
    summary: string;
    /** 1-12 */
    months: number[];
    seasons: GuidePoint[];
    /** Average rainfall in mm, January to December (climate-data.org model averages). */
    rainMm?: number[];
  };
  /** Dated road and entry notices that can change. */
  notices: (GuidePoint & { url?: string })[];
  traffic: string[];
  safety: {
    /** What is in place for women, from police and news sources. */
    local: string[];
    /** Common-sense advice with no source. The page labels it as general advice. */
    advice: string[];
    contacts: { label: string; phone: string }[];
  };
  air: string;
  gettingThere: GuideRow[];
  /** The hill roads up. Hairpin counts come from the source named beside them. */
  ghats?: { road: string; bends?: number; text: string; source: string }[];
  /** Areas and kinds of stay, never single hotels. */
  stay?: GuidePoint[];
  /** January to December: [average day high °C, night low °C, rain mm], Open-Meteo 2016 to 2025. */
  climate?: number[][];
  climateHeightM?: number;
  spots: Partial<Record<HillCategory, HillSpot[]>>;
  tips: string[];
}

export type PlaceGuide = HeritageGuide | HillGuide;

export interface GuidePhoto {
  url: string;
  author: string;
  license: string;
  source: string;
}
