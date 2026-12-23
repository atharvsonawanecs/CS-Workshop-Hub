/* CS Workshop Hub — Subpath-Safe Static Service Worker (GitHub Pages Ready) */
const CACHE_NAME = 'cs-workshop-hub-v20';
const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/tokens.css',
  './css/layout.css',
  './css/components.css',
  './css/dashboards.css',
  './css/calendar.css',
  './css/motion-3d.css',
  './js/icons.js',
  './js/utils.js',
  './js/events.js',
  './js/data.js',
  './js/visuals.js',
  './js/venues.js',
  './js/store.js',
  './js/engine.js',
  './js/charts.js',
  './js/ai-engine.js',
  './js/ui-modals.js',
  './js/ui-calendar.js',
  './js/ui-innovation.js',
  './js/ui-network.js',
  './js/ui-institutional.js',
  './js/ui-command.js',
  './js/experience-3d.js',
  './js/ui-public.js',
  './js/ui-dashboards.js',
  './js/app.js',
  './assets/icons/icon.svg',
  './assets/icons/icon-192.png',
  './assets/icons/icon-512.png',
  './assets/images/hero-ecosystem.jpg',
  './assets/images/cs-innovation-lab.jpg',
  './assets/images/project-ai-research.jpg',
  './assets/images/archive-systems.jpg'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const reqUrl = new URL(event.request.url);
  if (reqUrl.origin !== self.location.origin) return;

  // Subpath isolation: only handle requests inside this repo's scope (e.g. /CS-Workshop-Hub/)
  const scope = (self.registration && self.registration.scope) || `${self.location.origin}/`;
  if (!reqUrl.href.startsWith(scope)) return;

  // Network-first for HTML, CSS, JS & manifest so mobile browsers never get stuck on stale animation files
  const isCodeOrDoc =
    event.request.mode === 'navigate' ||
    /\.(css|js|webmanifest|html)(\?|$)/i.test(reqUrl.pathname);

  if (isCodeOrDoc) {
    event.respondWith(
      fetch(event.request)
        .then((res) => {
          if (res && res.status === 200 && res.type === 'basic') {
            const clone = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
          }
          return res;
        })
        .catch(() =>
          caches.match(event.request).then((cached) => {
            if (cached) return cached;
            if (event.request.mode === 'navigate') {
              return caches.match('./index.html').then((r) => r || Response.error());
            }
            return Response.error();
          })
        )
    );
    return;
  }

  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request).then((res) => {
        if (res && res.status === 200 && res.type === 'basic') {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        }
        return res;
      }).catch(() => Response.error()); // never serve HTML fallback for missing JS/CSS/images!
    })
  );
});
