// Opens saved pages without signal. Online, every page still comes from the site first.
// The cache names are shared with src/lib/offline.ts.
const PAGES = "etn-pages-v1";
const FILES = "etn-files-v1";
const OFFLINE = "/offline.html";
const MAX_FILES = 400;

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(FILES)
      .then((c) => c.add(OFFLINE))
      .then(() => self.skipWaiting()),
  );
});
self.addEventListener("activate", (event) => {
  const keep = [PAGES, FILES];
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k.startsWith("etn-") && !keep.includes(k)).map((k) => caches.delete(k))),
      )
      .then(() => self.clients.claim()),
  );
});

async function page(request) {
  const path = new URL(request.url).pathname;
  try {
    return await fetch(request);
  } catch {
    const pages = await caches.open(PAGES);
    return (await pages.match(path)) ?? (await caches.match(OFFLINE)) ?? Response.error();
  }
}

// Built files carry a hash in their name, so a stored one is never out of date.
async function asset(request) {
  const files = await caches.open(FILES);
  const stored = await files.match(request.url);
  if (stored) return stored;
  const res = await fetch(request);
  if (res.ok && res.status === 200) {
    await files.put(request.url, res.clone());
    const keys = await files.keys();
    // Oldest first, and never the offline page.
    const old = keys.filter((k) => !k.url.endsWith(OFFLINE)).slice(0, Math.max(0, keys.length - MAX_FILES));
    await Promise.all(old.map((k) => files.delete(k)));
  }
  return res;
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (request.mode === "navigate") {
    if (url.origin === location.origin) event.respondWith(page(request));
  } else if (url.origin === location.origin && url.pathname.startsWith("/assets/")) {
    event.respondWith(asset(request));
  } else if (request.destination === "image" && url.origin !== location.origin) {
    // Only photos kept with a saved page, and only when the network fails.
    event.respondWith(
      fetch(request).catch(async () => (await (await caches.open(FILES)).match(request.url)) ?? Response.error()),
    );
  }
});
