import type { GuideRow } from "./place-guides/types";

export interface TempleHours {
  rows: GuideRow[];
  /** Said beside the hours when sources do not agree. */
  note?: string;
  source: string;
  /** YYYY-MM-DD */
  checked: string;
}

const AT = "https://temple-timings.com/temples/tamil-nadu/";
const CHECKED = "2027-01-01";
const hours = (path: string, morning: string, evening: string, note?: string): TempleHours => ({
  rows: [
    { label: "Morning", value: morning },
    { label: "Evening", value: evening },
  ],
  ...(note && { note }),
  source: AT + path,
  checked: CHECKED,
});
const EVENING_DIFFERS =
  "Other sources give a different closing time in the evening. Arrive well before it.";

/**
 * Published hours of temples that have no full guide, by place slug. They come from a directory, not from
 * the temples, so the pages say so.
 */
export const TEMPLE_HOURS: Record<string, TempleHours> = {
  "suryanar-kovil": hours(
    "suryanar-kovil/suryanar-kovil-temple/",
    "6:00 am – 12:30 pm",
    "4:00 pm – 8:00 pm",
    "Some sources say it opens at 7:00 am.",
  ),
  "kailasanthar-temple-thingalur": hours(
    "thingaloor/kailasanathar-temple-thingaloor/",
    "6:00 am – 1:00 pm",
    "4:00 pm – 9:00 pm",
    EVENING_DIFFERS,
  ),
  "swetharanyeswarar-temple": hours(
    "thiruvenkadu/swetharanyeswarar-temple-thiruvenkadu/",
    "6:00 am – 12:00 pm",
    "4:00 pm – 8:30 pm",
  ),
  "apatsahayesvarar-temple-alangudi": hours(
    "alangudi/apatsahayesvarar-temple-alangudi/",
    "6:00 am – 1:00 pm",
    "4:00 pm – 8:30 pm",
  ),
  "agniswarar-temple-kanjanur": {
    rows: [
      { label: "Sunday to Thursday", value: "6:30 am – 12:30 pm, 4:00 pm – 9:00 pm" },
      { label: "Friday and Saturday", value: "6:00 am – 2:00 pm, 4:00 pm – 8:00 pm" },
    ],
    note: "These hours rest on a single travel site.",
    source: `${AT}kanjanur/agneeswarar-temple-kanjanur/`,
    checked: CHECKED,
  },
  "tirunallar-saniswaran-temple": hours(
    "thirunallar/dharbaranyeswarar-temple-thirunallar/",
    "6:00 am – 1:00 pm",
    "4:00 pm – 9:00 pm",
  ),
  "rahu-stalam": hours(
    "thirunageswaram/naganathaswamy-temple-thirunageswaram/",
    "6:00 am – 1:00 pm",
    "4:00 pm – 8:30 pm",
    EVENING_DIFFERS,
  ),
  "nagannathaswamy-temple-keezhaperumpallam": hours(
    "keezhperumpallam/naganathaswamy-temple-keezhperumpallam/",
    "6:00 am – 12:00 pm",
    "4:00 pm – 8:30 pm",
    EVENING_DIFFERS,
  ),
};
