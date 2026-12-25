/** The places the site shows: the live catalogue (or a saved copy given as a path) plus the lists in the code. */
import { readFileSync } from "node:fs";
import { CANONICAL_PLACES } from "@/lib/data/canonical-places";
import type { DistrictSpot } from "@/lib/data/districts";
import { PLACE_GUIDES } from "@/lib/data/place-guides";
import { SITE_URL } from "@/lib/site-url";

export type Row = {
  from: "database" | "code" | "guide";
  slug: string;
  name: string;
  category: string;
  description: string;
  image: string;
  lat: number;
  lng: number;
  district: string;
  address: string;
};

export async function loadSpots(file = process.argv[2]): Promise<DistrictSpot[]> {
  if (file) return JSON.parse(readFileSync(file, "utf8"));
  const res = await fetch(`${SITE_URL}/api/v1/catalogue`);
  if (!res.ok) throw new Error(`The catalogue answered ${res.status}`);
  return res.json();
}

export async function loadRows(file?: string): Promise<Row[]> {
  const spots = (await loadSpots(file)).filter((s) => (s.state ?? "Tamil Nadu") === "Tamil Nadu");
  return [
    ...spots.map((s) => ({
      from: "database" as const,
      slug: s.id,
      name: s.name,
      category: s.dbCategory ?? "",
      description: s.description,
      image: s.image,
      lat: s.latitude,
      lng: s.longitude,
      district: s.district ?? "",
      address: s.address,
    })),
    ...CANONICAL_PLACES.map((p) => ({
      from: "code" as const,
      slug: p.slug,
      name: p.name,
      category: p.primaryCategory as string,
      description: p.description,
      image: p.image,
      lat: p.latitude,
      lng: p.longitude,
      district: p.district,
      address: "",
    })),
    ...PLACE_GUIDES.map((g) => ({
      from: "guide" as const,
      slug: g.slug,
      name: g.name,
      category: g.kind,
      description: g.summary,
      image: g.photo ?? "",
      lat: g.lat,
      lng: g.lng,
      district: g.where,
      address: "",
    })),
  ];
}

export const metres = (a: Row, b: Row) => {
  const rad = Math.PI / 180;
  const h =
    Math.sin(((b.lat - a.lat) * rad) / 2) ** 2 +
    Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(((b.lng - a.lng) * rad) / 2) ** 2;
  return 2 * 6_371_000 * Math.asin(Math.sqrt(h));
};
