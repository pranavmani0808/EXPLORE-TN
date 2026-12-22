import { DEFAULT_ARUPADAI_VEEDU_TEMPLES, DEFAULT_PANCHA_BHOOTA_TEMPLES } from "@/data/places";
import { TN_TRAIN_TRAILS } from "./railway-network-data";

/** A stop is one of our own places. `label` says what it stands for on this trail. */
export interface TrailStop {
  slug: string;
  label?: string;
}

interface TrailText {
  slug: string;
  title: string;
  badge: string;
  description: string;
}

export interface RoadTrail extends TrailText {
  kind: "road";
  /** Listed in the traditional order when `order` names one. The page works out the road order. */
  stops: TrailStop[];
  /** Round trip from Chennai in road order, driving only. OSRM on OpenStreetMap roads, 23 Dec 2026. Measure again when stops change. */
  road?: { km: number; hours: number };
  order?: { title: string; text: string };
}

export interface RailTrail extends TrailText {
  kind: "rail";
  stations: { name: string; code: string; district: string; latitude: number; longitude: number }[];
}

export type Trail = RoadTrail | RailTrail;

const ABODES = [
  "thirupparankundram",
  "tiruchendur",
  "palani",
  "swamimalai",
  "thiruttani",
  "pazhamudircholai",
];

const ROAD: RoadTrail[] = [
  {
    kind: "road",
    slug: "pancha-bhoota",
    road: { km: 933, hours: 13 },
    title: "Pancha Bhoota: five temples, five elements",
    badge: "Temple trail",
    description:
      "Five Shiva temples, each standing for one element: earth, water, fire, air and space. Four are in Tamil Nadu. Srikalahasti is across the border in Andhra Pradesh.",
    stops: DEFAULT_PANCHA_BHOOTA_TEMPLES.map((t) => ({
      slug: t.slug,
      label: `${t.elementSymbol} ${t.element}`,
    })),
    order: {
      title: "Order of the elements",
      text: "The traditional order is earth, water, fire, air, space. Driving in that order means going back and forth.",
    },
  },
  {
    kind: "road",
    slug: "arupadai-veedu",
    road: { km: 1567, hours: 21 },
    title: "Arupadai Veedu: the six abodes of Murugan",
    badge: "Temple trail",
    description: "The six main temples of Lord Murugan, all in Tamil Nadu.",
    stops: ABODES.map((abode, i) => ({
      slug: DEFAULT_ARUPADAI_VEEDU_TEMPLES.find((t) => t.slug.startsWith(abode))!.slug,
      label: `Abode ${i + 1}`,
    })),
    order: {
      title: "Order of the abodes",
      text: "The traditional order of the six abodes, from first to sixth.",
    },
  },
  {
    kind: "road",
    slug: "kolli-hills-70-hairpins",
    road: { km: 727, hours: 11 },
    title: "Kolli Hills 70 Hairpins",
    badge: "Hill road",
    description:
      "The ghat road up to Kolli Hills in Namakkal district climbs through 70 hairpin bends. These hills are part of the Eastern Ghats.",
    stops: [{ slug: "kolli-hills", label: "70 hairpin bends" }, { slug: "agaya-gangai-falls" }],
  },
  {
    kind: "road",
    slug: "valparai-40-hairpins",
    title: "Valparai 40 Hairpins",
    badge: "Hill road",
    description:
      "The road from Aliyar up to Valparai climbs through 40 hairpin bends. Valparai is a tea town in the Western Ghats, in Coimbatore district.",
    stops: [
      { slug: "aliyar-dam", label: "Foot of the ghat road" },
      { slug: "monkey-falls" },
      { slug: "valparai", label: "40 hairpin bends" },
      { slug: "sholayar-dam" },
    ],
  },
  {
    kind: "road",
    slug: "coromandel-coastal",
    road: { km: 1217, hours: 17 },
    title: "Coromandel coast drive",
    badge: "Coast road",
    description:
      "Down the Bay of Bengal coast from Chennai to the tip of Pamban Island, past beaches, mangroves and seaside shrines.",
    stops: [
      { slug: "marina-beach" },
      { slug: "mahabalipuram-shore-temple" },
      { slug: "pichavaram-mangrove-forest-boating" },
      { slug: "velankanni-basilica-of-our-lady-of-good-health" },
      { slug: "dhanushkodi" },
    ],
  },
];

const RAIL_TEXT: Record<string, Pick<TrailText, "title" | "description">> = {
  "nilgiri-mountain-railway": {
    title: "Nilgiri Mountain Railway",
    description:
      "The toy train from Mettupalayam up to Coonoor and Ooty. It is part of the Mountain Railways of India World Heritage Site and climbs on a rack rail.",
  },
  "pamban-ocean-rail-corridor": {
    title: "Pamban Bridge by train",
    description:
      "From Madurai to Rameswaram. The last part crosses the sea to Pamban Island on the rail bridge.",
  },
  "cauvery-delta-heritage-rail": {
    title: "Cauvery delta by train",
    description:
      "From Chennai through the Cauvery delta temple towns, including Chidambaram, Kumbakonam and Thanjavur.",
  },
};

const RAIL: RailTrail[] = Object.values(TN_TRAIN_TRAILS)
  .filter((t) => RAIL_TEXT[t.slug])
  .map((t) => ({
    kind: "rail",
    slug: t.slug,
    badge: "Train trail",
    ...RAIL_TEXT[t.slug]!,
    stations: t.stops.map(({ name, code, district, latitude, longitude }) => ({
      name,
      code,
      district,
      latitude,
      longitude,
    })),
  }));

export const TRAILS: Trail[] = [...ROAD, ...RAIL];

/** Old trail addresses. The first one mixed two different hill roads. */
export const MOVED_TRAILS: Record<string, string> = {
  "western-ghats-70-hairpin": "kolli-hills-70-hairpins",
};

export const getTrail = (slug: string) => TRAILS.find((t) => t.slug === slug);
