/* DuelMarket service worker
   App shell: network first, cache as the offline fallback — a deploy is visible
   on the next reload without bumping a version. Card artwork is cache first.
   Card data is network first so prices are never stale when online. */

const SHELL = 'dm-shell-v3';
const DATA = 'dm-data-v2';

const SHELL_FILES = [
  './',
  './index.html',
  './manifest.webmanifest',
  './assets/app.css',
  './assets/app.js',
  './assets/data.js',
  './assets/ui.js',
  './assets/store.js',
  './assets/screens-shop.js',
  './assets/screens-account.js',
  './assets/icon-192.png',
  './assets/icon-512.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(SHELL)
      .then((c) => c.addAll(SHELL_FILES))
      .then(() => self.skipWaiting())
      .catch(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== SHELL && k !== DATA).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  // live card data: network first, cached copy offline
  if (url.hostname.endsWith('ygoprodeck.com') && url.pathname.includes('/api/')) {
    event.respondWith(
      fetch(request)
        .then((res) => {
          const copy = res.clone();
          caches.open(DATA).then((c) => c.put(request, copy)).catch(() => {});
          return res;
        })
        .catch(() => caches.match(request))
    );
    return;
  }

  // card artwork never changes for a given id: cache first
  if (url.hostname === 'images.ygoprodeck.com') {
    event.respondWith(
      caches.match(request).then(
        (hit) =>
          hit ||
          fetch(request)
            .then((res) => {
              const copy = res.clone();
              caches.open(DATA).then((c) => c.put(request, copy)).catch(() => {});
              return res;
            })
            .catch(() => hit)
      )
    );
    return;
  }

  if (url.origin !== self.location.origin) return;

  // app shell: fresh copy first, cache when offline
  event.respondWith(
    fetch(request)
      .then((res) => {
        const copy = res.clone();
        caches.open(SHELL).then((c) => c.put(request, copy)).catch(() => {});
        return res;
      })
      .catch(() =>
        caches.match(request).then((hit) => hit || (request.mode === 'navigate' ? caches.match('./index.html') : undefined))
      )
  );
});
