// Dedicated lightweight PWA service worker scoped to /property-bot.
// Keeps the standalone Property Rate Bot app installable and APK-ready
// without interfering with /api/* requests, live ads, or the root /sw.js worker.
const CACHE_NAME = 'smg-property-bot-v1';
const APP_SHELL_ASSETS = [
  '/assets/property-bot-192.png',
  '/assets/property-bot-512.png',
  '/assets/property-bot-maskable-512.png',
  '/assets/property-bot-apple-touch-icon.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_SHELL_ASSETS))
      .catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key.startsWith('smg-property-bot-') && key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  let url;
  try {
    url = new URL(req.url);
  } catch {
    return;
  }

  // Never intercept cross-origin requests (Adsterra, Firebase, Fonts) or API calls
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/ad-banner-')) return;

  // Cache-first for our Property Bot icon assets
  if (url.pathname.startsWith('/assets/property-bot-')) {
    event.respondWith(
      caches.match(req).then(
        (cached) =>
          cached ||
          fetch(req).then((resp) => {
            if (resp.ok) {
              const copy = resp.clone();
              caches.open(CACHE_NAME).then((cache) => cache.put(req, copy)).catch(() => {});
            }
            return resp;
          })
      )
    );
    return;
  }

  // Network-first for navigation to /property-bot so live updates always load immediately
  if (req.mode === 'navigate' && url.pathname.startsWith('/property-bot')) {
    event.respondWith(fetch(req).catch(() => caches.match('/assets/property-bot-192.png')));
  }
});
