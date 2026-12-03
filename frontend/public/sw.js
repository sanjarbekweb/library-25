/*
 * libra25 service worker.
 *
 * Privacy rule: pages (HTML) and API responses are never stored. School devices are shared,
 * and pages can contain a signed-in reader's loans and holds. Only content-hashed build assets,
 * icons and book cover images are cached; when a page cannot be reached the offline page is shown.
 */
const VERSION = "v1";
const STATIC_CACHE = `libra25-static-${VERSION}`;
const IMAGE_CACHE = `libra25-images-${VERSION}`;
// Cross-origin covers are opaque responses, which browsers bill heavily against storage quota.
const COVER_CACHE = `libra25-covers-${VERSION}`;
const OFFLINE_URL = "/offline";
const PRECACHE = [OFFLINE_URL, "/icons/icon-192.png", "/icons/icon-512.png", "/manifest.webmanifest"];
const MAX_IMAGE_ENTRIES = 200;
const MAX_COVER_ENTRIES = 60;
const COVER_HOSTS = ["covers.openlibrary.org", "archive.org"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(STATIC_CACHE)
      .then((cache) => cache.addAll(PRECACHE))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith("libra25-") && ![STATIC_CACHE, IMAGE_CACHE, COVER_CACHE].includes(key))
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

function isCoverImage(url) {
  return COVER_HOSTS.some((host) => url.hostname === host || url.hostname.endsWith(`.${host}`));
}

async function trimCache(cacheName, maxEntries) {
  const cache = await caches.open(cacheName);
  const keys = await cache.keys();
  for (let i = 0; i < keys.length - maxEntries; i += 1) {
    await cache.delete(keys[i]);
  }
}

/** Cache-first: build assets are content-hashed, so a cached copy is always correct. */
async function cacheFirst(request) {
  const cache = await caches.open(STATIC_CACHE);
  const cached = await cache.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response.ok) cache.put(request, response.clone());
  return response;
}

/** Stale-while-revalidate for images: instant repeat visits, refreshed in the background. */
async function staleWhileRevalidate(event, cacheName, maxEntries) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(event.request);
  const network = fetch(event.request)
    .then((response) => {
      // Opaque (no-cors) cover responses are cacheable but report status 0.
      if (response.ok || response.type === "opaque") {
        cache.put(event.request, response.clone()).then(() => trimCache(cacheName, maxEntries));
      }
      return response;
    })
    .catch(() => cached);
  if (cached) {
    event.waitUntil(network);
    return cached;
  }
  return network;
}

/** Pages always come from the network; offline, the reader sees the offline page. */
async function networkOnlyPage(request) {
  try {
    return await fetch(request);
  } catch {
    const cache = await caches.open(STATIC_CACHE);
    return (await cache.match(OFFLINE_URL)) || Response.error();
  }
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);

  if (request.mode === "navigate") {
    event.respondWith(networkOnlyPage(request));
    return;
  }

  if (url.origin === self.location.origin) {
    if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/icons/")) {
      event.respondWith(cacheFirst(request));
      return;
    }
    if (url.pathname.startsWith("/_next/image")) {
      event.respondWith(staleWhileRevalidate(event, IMAGE_CACHE, MAX_IMAGE_ENTRIES));
      return;
    }
    // Everything else same-origin (RSC payloads, route handlers, manifest) goes to the network.
    return;
  }

  if (request.destination === "image" && isCoverImage(url)) {
    event.respondWith(staleWhileRevalidate(event, COVER_CACHE, MAX_COVER_ENTRIES));
  }
  // Cross-origin API, sign-in and analytics requests are left to the browser untouched.
});
