export const DEFAULT_NEWS_ALERT_ICON = '/assets/aistudio/SabMilega_Marketplace_Logo_a73bca0e.png';
export const DEFAULT_NEWS_ALERT_TITLE = 'SAB MILE GA News Alerts';
export const NEWS_ALERTS_SW_PATH = '/news-alerts-sw.js';
export const NEWS_ALERTS_SW_SCOPE = '/alerts';
export const PUSH_SUB_STORAGE_KEY = 'smg_news_alerts_sub';

export interface StoredPushMeta {
  id: string;
  city: string;
  endpoint: string;
  active: boolean;
}

export function isSafeAlertIconUrl(raw?: string | null): boolean {
  if (!raw) return false;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 600) return false;
  if (
    (trimmed.startsWith('/api/media/') ||
      trimmed.startsWith('/uploads/') ||
      trimmed.startsWith('/assets/')) &&
    !trimmed.includes('..')
  ) {
    return true;
  }
  if (!trimmed.startsWith('https://')) return false;
  try {
    return new URL(trimmed).protocol === 'https:';
  } catch {
    return false;
  }
}

export function resolveNewsAlertIcon(raw?: string | null): string {
  const trimmed = (raw || '').trim();
  return isSafeAlertIconUrl(trimmed) ? trimmed : DEFAULT_NEWS_ALERT_ICON;
}

export function isSafeAlertTargetUrl(raw?: string | null): boolean {
  if (!raw) return true;
  const trimmed = raw.trim();
  if (!trimmed) return true;
  if (trimmed.length > 600) return false;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return true;
  if (!trimmed.startsWith('https://')) return false;
  try {
    return new URL(trimmed).protocol === 'https:';
  } catch {
    return false;
  }
}

export function isWebPushSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    'Notification' in window
  );
}

export function isIosDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent.toLowerCase();
  return /iphone|ipad|ipod/.test(ua);
}

export function isStandalonePwa(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia?.('(display-mode: standalone)').matches ||
    (window.navigator as unknown as { standalone?: boolean }).standalone === true
  );
}

export function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export async function deriveSubscriptionId(endpoint: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(endpoint.trim());
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const bytes = Array.from(new Uint8Array(hashBuffer));
  const hex = bytes
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
    .slice(0, 32);
  return `sub_${hex}`;
}

export function readStoredPushMeta(): StoredPushMeta | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(PUSH_SUB_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredPushMeta>;
    if (
      typeof parsed.id === 'string' &&
      /^sub_[a-f0-9]{24,48}$/.test(parsed.id) &&
      typeof parsed.city === 'string' &&
      typeof parsed.endpoint === 'string'
    ) {
      return {
        id: parsed.id,
        city: parsed.city,
        endpoint: parsed.endpoint,
        active: Boolean(parsed.active),
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function writeStoredPushMeta(meta: StoredPushMeta | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (!meta) {
      window.localStorage.removeItem(PUSH_SUB_STORAGE_KEY);
    } else {
      window.localStorage.setItem(PUSH_SUB_STORAGE_KEY, JSON.stringify(meta));
    }
  } catch {
    // ignore storage restriction
  }
}

export async function registerNewsAlertsServiceWorker(): Promise<ServiceWorkerRegistration> {
  const registration = await navigator.serviceWorker.register(NEWS_ALERTS_SW_PATH, {
    scope: NEWS_ALERTS_SW_SCOPE,
  });
  await navigator.serviceWorker.ready;
  return registration;
}
