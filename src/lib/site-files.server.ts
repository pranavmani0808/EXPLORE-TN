import feed from "./site-files/feed.xml?raw";
import llms from "./site-files/llms.txt?raw";
import robots from "./site-files/robots.txt?raw";
import { DEFAULT_SITE_URL, SITE_URL } from "./site-url";

const FILES: Record<string, { body: string; type: string }> = {
  "/robots.txt": { body: robots, type: "text/plain" },
  "/llms.txt": { body: llms, type: "text/plain" },
  "/llms-full.txt": { body: llms, type: "text/plain" },
  "/feed.xml": { body: feed, type: "application/rss+xml" },
};

/** Text files that name the site's own address, so they follow VITE_SITE_URL. */
export function siteFile(path: string): Response | undefined {
  const file = FILES[path];
  if (!file) return undefined;
  return new Response(file.body.replaceAll(DEFAULT_SITE_URL, SITE_URL), {
    headers: {
      "Content-Type": `${file.type}; charset=utf-8`,
      "Cache-Control": "public, s-maxage=3600",
    },
  });
}

/** Once the site has its own domain, its old vercel.app address sends everyone (and Google) there. */
export function movedToOwnDomain(url: URL): Response | undefined {
  if (SITE_URL === DEFAULT_SITE_URL || url.host !== new URL(DEFAULT_SITE_URL).host) return undefined;
  if (url.pathname.startsWith("/api/")) return undefined;
  return new Response(null, {
    status: 301,
    headers: { Location: SITE_URL + url.pathname + url.search },
  });
}
