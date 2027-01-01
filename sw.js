/* Auto-generated offline precache Service Worker for AI Vocal Coach */
const CACHE_PREFIX = "vocal-coach-offline-";
const CACHE_NAME = "vocal-coach-offline-72e6b349a5a1";
const PRECACHE_URLS = [
  "./",
  "./assets/index-BE5Mxxhk.js",
  "./assets/index-DCug0OIE.css",
  "./assets/web-B29aX6cA.js",
  "./assets/web-Buxyl3e5.js",
  "./icons/apple-touch-icon.png",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon.svg",
  "./index.html",
  "./manifest.webmanifest"
];

async function normalizeCacheableResponse(response) {
  if (!response.redirected) {
    return response;
  }
  const body = await response.arrayBuffer();
  const headers = new Headers(response.headers);
  return new Response(body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

async function precacheAllAssets() {
  const cache = await caches.open(CACHE_NAME);
  await Promise.all(
    PRECACHE_URLS.map(async (relativeUrl) => {
      const targetUrl = new URL(relativeUrl, self.registration.scope).toString();
      const request = new Request(targetUrl, { cache: 'reload' });
      const response = await fetch(request);
      if (!response || !response.ok) {
        throw new Error('Precache fetch failed for ' + relativeUrl + ' (' + (response ? response.status : 'no response') + ')');
      }
      // A partially published deployment must not replace the last working shell.
      if ((relativeUrl === './' || relativeUrl === './index.html') &&
          !(await response.clone().text()).includes('content="' + CACHE_NAME + '"')) {
        throw new Error('Precache HTML version mismatch');
      }
      const cacheable = await normalizeCacheableResponse(response.clone());
      await cache.put(targetUrl, cacheable);
    })
  );
}

async function computeCacheStatus() {
  const cache = await caches.open(CACHE_NAME);
  let cachedCount = 0;
  for (const relativeUrl of PRECACHE_URLS) {
    const targetUrl = new URL(relativeUrl, self.registration.scope).toString();
    const matched = await cache.match(targetUrl, { ignoreSearch: true });
    if (matched) {
      cachedCount += 1;
    }
  }
  return {
    type: "VOCAL_SW_OFFLINE_READY",
    ready: PRECACHE_URLS.length > 0 && cachedCount >= PRECACHE_URLS.length,
    cacheName: CACHE_NAME,
    cachedCount,
    expectedCount: PRECACHE_URLS.length,
  };
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    precacheAllAssets().then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys();
      await Promise.all(
        names
          .filter((name) => name.startsWith(CACHE_PREFIX) && name !== CACHE_NAME)
          .map((name) => caches.delete(name))
      );
      await self.clients.claim();
      const status = await computeCacheStatus();
      const clients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      for (const client of clients) {
        client.postMessage(status);
      }
    })()
  );
});

self.addEventListener('message', (event) => {
  const data = event.data;
  if (!data || typeof data !== 'object') return;
  if (data.type === "VOCAL_SW_SKIP_WAITING") {
    self.skipWaiting();
    return;
  }
  if (data.type === "VOCAL_SW_CHECK_STATUS") {
    event.waitUntil(
      computeCacheStatus().then((status) => {
        if (event.ports && event.ports[0]) {
          event.ports[0].postMessage(status);
        } else if (event.source && typeof event.source.postMessage === 'function') {
          event.source.postMessage(status);
        }
      })
    );
  }
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/') || url.pathname === '/api') return;

  if (request.mode === 'navigate') {
    event.respondWith(
      (async () => {
        const cache = await caches.open(CACHE_NAME);
        const rootUrl = new URL('./', self.registration.scope).toString();
        const indexUrl = new URL('./index.html', self.registration.scope).toString();
        const cachedIndex =
          (await cache.match(request, { ignoreSearch: true })) ||
          (await cache.match(indexUrl, { ignoreSearch: true })) ||
          (await cache.match(rootUrl, { ignoreSearch: true }));
        if (cachedIndex) {
          return cachedIndex;
        }
        return fetch(request);
      })()
    );
    return;
  }

  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      const cached = await cache.match(request, { ignoreSearch: true });
      if (cached) {
        return cached;
      }
      return fetch(request);
    })()
  );
});
