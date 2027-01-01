const SHELL_CACHE = 'phys-a2-cram-shell-v7';
const RUNTIME_CACHE = 'phys-a2-cram-runtime-v7';
const MAX_RUNTIME_ENTRIES = 320;

const BASE = self.registration.scope;
const PRECACHE_URLS = [
  BASE,
  BASE + 'index.html',
  BASE + 'manifest.webmanifest',
  BASE + 'favicon.svg',
  BASE + 'icons/icon-192.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(SHELL_CACHE)
      .then((cache) => cache.addAll(PRECACHE_URLS).catch(() => undefined)),
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k !== SHELL_CACHE && k !== RUNTIME_CACHE)
            .map((k) => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

async function trimCache(cacheName, maxItems) {
  const cache = await caches.open(cacheName);
  const keys = await cache.keys();
  if (keys.length > maxItems) {
    await Promise.all(keys.slice(0, keys.length - maxItems).map((k) => cache.delete(k)));
  }
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Navigation requests: network-first with cached shell fallback for offline launch
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.status === 200) {
            const copy = res.clone();
            caches.open(SHELL_CACHE).then((c) => c.put(BASE + 'index.html', copy)).catch(() => undefined);
          }
          return res;
        })
        .catch(() =>
          caches.match(BASE + 'index.html').then((cached) => cached || caches.match(BASE)),
        ),
    );
    return;
  }

  // JSON data & manifest: network-first so question/annotation updates arrive immediately
  if (url.pathname.endsWith('.json') || url.pathname.endsWith('.webmanifest')) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.status === 200) {
            const copy = res.clone();
            caches
              .open(RUNTIME_CACHE)
              .then((c) => c.put(req, copy).then(() => trimCache(RUNTIME_CACHE, MAX_RUNTIME_ENTRIES)))
              .catch(() => undefined);
          }
          return res;
        })
        .catch(() => caches.match(req)),
    );
    return;
  }

  // Static bundles, icons, slides, diagrams: cache-first for fast mobile loading
  event.respondWith(
    caches.match(req).then((cached) => {
      if (cached) return cached;
      return fetch(req).then((res) => {
        if (res && res.status === 200 && res.type === 'basic') {
          const copy = res.clone();
          caches
            .open(RUNTIME_CACHE)
            .then((c) => c.put(req, copy).then(() => trimCache(RUNTIME_CACHE, MAX_RUNTIME_ENTRIES)))
            .catch(() => undefined);
        }
        return res;
      });
    }),
  );
});
