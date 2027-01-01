import { places } from "@/data/places";
import { CATEGORY_PAGES } from "@/lib/category-pages";
import { CITY_GUIDES } from "@/lib/data/city-guides";
import { getAllDistrictsDetailed } from "@/lib/data/districts";
import { EXPLORE_TN_EVENTS } from "@/lib/data/events-data";
import { PLACE_GUIDES } from "@/lib/data/place-guides";
import { TRAILS } from "@/lib/data/trails";
import { INTERESTS } from "@/lib/interests";
import { districtForSlug, pageSlug } from "@/lib/place-page";
import { SITE_URL } from "@/lib/site-url";
import { loadCatalogue } from "@/lib/supabase-places-service";

const PAGES = [
  "/",
  "/places",
  "/map",
  "/planner",
  "/events",
  "/districts",
  "/trails",
  "/support",
  "/legal/photo-credits",
];

const escapeXml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Every page search engines should know. `complete` is false when the database's places are missing from it. */
export async function sitemapXml(): Promise<{ xml: string; complete: boolean }> {
  const stored = await loadCatalogue().catch(() => undefined);
  const slugs = [...PLACE_GUIDES, ...places].map((p) => p.slug);
  for (const s of stored ?? []) slugs.push(s.id);
  const paths = new Set([
    ...PAGES,
    ...INTERESTS.map((i) => `/places?interest=${i.key}`),
    ...CATEGORY_PAGES.map((c) => `/category/${c.slug}`),
    ...CITY_GUIDES.map((c) => `/city/${c.slug}`),
    ...getAllDistrictsDetailed().map((d) => `/districts/${d.slug}`),
    ...TRAILS.map((t) => `/trails/${t.slug}`),
    ...EXPLORE_TN_EVENTS.map((e) => `/events/${e.slug}`),
    ...slugs
      .map(pageSlug)
      .filter((s) => !districtForSlug(s))
      .map((s) => `/place/${encodeURIComponent(s)}`),
  ]);
  const urls = [...paths].map((p) => `  <url><loc>${escapeXml(SITE_URL + p)}</loc></url>`).join("\n");
  return {
    xml: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
    complete: !!stored,
  };
}
