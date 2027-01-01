/** Names shared with public/sw.js. */
const PAGES = "etn-pages-v1";
const FILES = "etn-files-v1";

export function registerServiceWorker() {
  if (!import.meta.env.PROD || !("serviceWorker" in navigator)) return;
  navigator.serviceWorker.register("/sw.js").catch(() => {});
}

export const isSavedOffline = async (path: string) =>
  !!(await (await caches.open(PAGES)).match(path));

/** Stores a page with the code and photos it needs. */
export async function saveOffline(path: string) {
  const res = await fetch(path, { headers: { accept: "text/html" } });
  if (!res.ok || res.redirected) throw new Error(`Page not stored: ${res.status}`);
  const html = await res.clone().text();
  const loaded = performance.getEntriesByType("resource").map((e) => e.name);
  const own = [
    ...[...html.matchAll(/["'(](\/assets\/[^"'()\s\\]+)/g)].map(
      (m) => new URL(m[1]!, location.origin).href,
    ),
    ...loaded.filter((u) => u.startsWith(`${location.origin}/assets/`)),
  ].filter((u) => !u.endsWith(".map"));
  const files = await caches.open(FILES);
  await Promise.all([...new Set(own)].map(async (u) => (await files.match(u)) ?? files.add(u)));
  // Photos come from other sites, which answer without letting us read them. A missing photo is no failure.
  const photos = [...document.querySelectorAll<HTMLImageElement>("main img, article img")]
    .map((i) => i.currentSrc)
    .filter((u) => u.startsWith("http"))
    .slice(0, 20);
  await Promise.all(
    [...new Set(photos)].map(async (u) => {
      try {
        if (!(await files.match(u))) await files.put(u, await fetch(u, { mode: "no-cors" }));
      } catch {
        /* the page opens without it */
      }
    }),
  );
  await (await caches.open(PAGES)).put(path, res);
}
