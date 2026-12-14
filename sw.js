/* ==========================================================================
   Service Worker — 100% Offline Cache-First Strategy
   ========================================================================== */

const APP_CACHE_VERSION = 'v2026-30';
const APP_BUILD_DATE = '14-Dec-2026';
const CACHE_NAME = `potsetnik-mvr-${APP_CACHE_VERSION}`;
const ASSETS = [
  './',
  './index.html',
  './styles.css',
  './app.js',
  './manifest.json',
  './data/potsetnik-db.js',
  './data/advanced-db.js',
  './data/guides-db.js',
  './data/laws-db.js',
  './icons/favicon-64.png',
  './icons/favicon-32.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))
      ))
      .then(() => self.clients.claim())
      .then(() => self.clients.matchAll({ type: 'window', includeUncontrolled: true }))
      .then((clients) => {
        for (const client of clients) {
          client.postMessage({
            type: 'SW_VERSION_INFO',
            version: APP_CACHE_VERSION,
            buildDate: APP_BUILD_DATE,
            cacheName: CACHE_NAME
          });
        }
      })
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'GET_SW_VERSION' && event.source) {
    event.source.postMessage({
      type: 'SW_VERSION_INFO',
      version: APP_CACHE_VERSION,
      buildDate: APP_BUILD_DATE,
      cacheName: CACHE_NAME
    });
  }
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  let url;
  try {
    url = new URL(event.request.url);
  } catch (e) {
    return;
  }
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    caches.match(event.request, { ignoreSearch: true }).then((cached) => {
      if (cached) return cached;
      return fetch(event.request)
        .then((response) => {
          if (response && response.status === 200 && response.type === 'basic') {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
          }
          return response;
        })
        .catch(() => caches.match('./index.html'));
    })
  );
});
