// Dedicated lightweight Web Push & PWA service worker scoped to /alerts.
// Completely isolated from root /sw.js, /property-bot-sw.js, /api/*, and live ads.
const DEFAULT_ICON = '/assets/aistudio/SabMilega_Marketplace_Logo_a73bca0e.png';

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

function isSafeNotificationUrl(raw) {
  if (typeof raw !== 'string') return '/alerts';
  const trimmed = raw.trim();
  if (!trimmed) return '/alerts';
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:') return parsed.toString();
  } catch {
    // ignore invalid URL
  }
  return '/alerts';
}

function isSafeIconUrl(raw) {
  if (typeof raw !== 'string') return DEFAULT_ICON;
  const trimmed = raw.trim();
  if (!trimmed) return DEFAULT_ICON;
  if (
    (trimmed.startsWith('/api/media/') ||
      trimmed.startsWith('/uploads/') ||
      trimmed.startsWith('/assets/')) &&
    !trimmed.includes('..')
  ) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:') return parsed.toString();
  } catch {
    // ignore invalid icon URL
  }
  return DEFAULT_ICON;
}

self.addEventListener('push', (event) => {
  let payload = {};
  if (event.data) {
    try {
      payload = event.data.json();
    } catch {
      payload = { body: event.data.text() };
    }
  }

  const title =
    typeof payload.title === 'string' && payload.title.trim()
      ? payload.title.trim().slice(0, 100)
      : 'SAB MILE GA News Alert';
  const body =
    typeof payload.body === 'string' && payload.body.trim()
      ? payload.body.trim().slice(0, 300)
      : 'New update available for your city.';
  const icon = isSafeIconUrl(payload.icon);
  const badge = isSafeIconUrl(payload.badge || payload.icon);
  const url = isSafeNotificationUrl(payload.url);
  const tag =
    typeof payload.tag === 'string' && payload.tag.trim()
      ? payload.tag.trim().slice(0, 64)
      : 'smg-news-alert';

  event.waitUntil(
    self.registration.showNotification(title, {
      body,
      icon,
      badge,
      tag,
      renotify: true,
      data: { url },
    })
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = isSafeNotificationUrl(event.notification.data?.url || '/alerts');
  const absTarget = targetUrl.startsWith('/')
    ? `${self.location.origin}${targetUrl}`
    : targetUrl;

  event.waitUntil(
    self.clients
      .matchAll({ type: 'window', includeUncontrolled: true })
      .then((clientList) => {
        for (const client of clientList) {
          if (client.url === absTarget && 'focus' in client) {
            return client.focus();
          }
        }
        if (self.clients.openWindow) {
          return self.clients.openWindow(absTarget);
        }
        return undefined;
      })
  );
});
