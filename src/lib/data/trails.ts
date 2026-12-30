import { TN_TRAIN_TRAILS } from "./railway-network-data";
import { MOVED_TRAILS, ROAD_TRAILS, type RoadTrail, type TrailStop } from "./road-trails";

export type { RoadTrail, TrailStop };
export { MOVED_TRAILS };

interface TrailText {
  slug: string;
  title: string;
  badge: string;
  description: string;
}

export interface RailTrail extends TrailText {
  kind: "rail";
  stations: { name: string; code: string; district: string; latitude: number; longitude: number }[];
}

export type Trail = RoadTrail | RailTrail;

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

export const TRAILS: Trail[] = [...ROAD_TRAILS, ...RAIL];

export const getTrail = (slug: string) => TRAILS.find((t) => t.slug === slug);
