/**
 * The public address of the site, used in canonical links, the sitemap, robots.txt and structured data.
 * To move to an own domain, set VITE_SITE_URL in Vercel (e.g. https://www.example.com) and redeploy.
 */
export const DEFAULT_SITE_URL = "https://explore-tn-ochre.vercel.app";

export const SITE_URL = (import.meta.env["VITE_SITE_URL"] || DEFAULT_SITE_URL).replace(/\/+$/, "");
