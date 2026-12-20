import { FIELD_LIMITS } from '../types/marketplace';

const LOCAL_APK_PREFIX = '/api/apk/download/';
const SAFE_APK_FILENAME_REGEX = /^[a-zA-Z0-9_.-]+\.apk$/;

export function isLocalServerApkUrl(url?: string | null): boolean {
  return typeof url === 'string' && url.trim().startsWith(LOCAL_APK_PREFIX);
}

export function getLocalApkFilename(url?: string | null): string | null {
  if (!isLocalServerApkUrl(url)) return null;
  const raw = (url as string).trim().slice(LOCAL_APK_PREFIX.length).split('?')[0].split('#')[0];
  return SAFE_APK_FILENAME_REGEX.test(raw) ? raw : null;
}

export function sanitizeApkFileName(rawName?: string | null): string {
  const cleaned = (rawName || '')
    .trim()
    .replace(/[^a-zA-Z0-9._-]/g, '_')
    .replace(/\.apk$/i, '')
    .replace(/^\.+/, '');
  return `${cleaned || 'SAB-MILE-GA'}.apk`;
}

export function isSafeApkUrl(url?: string | null): boolean {
  if (typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (!trimmed || trimmed.length > 1000) return false;
  if (isLocalServerApkUrl(trimmed)) {
    return Boolean(getLocalApkFilename(trimmed));
  }
  if (!trimmed.startsWith('https://')) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

/**
 * Normalizes common cloud-sharing links (Google Drive, Dropbox) into direct
 * download HTTPS URLs and appends a clean ?name= param for local server APKs.
 */
export function normalizeApkDownloadUrl(rawUrl: string, fileName?: string | null): string {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed) return '';

  if (isLocalServerApkUrl(trimmed)) {
    const storedFile = getLocalApkFilename(trimmed);
    if (!storedFile) return '';
    return `${LOCAL_APK_PREFIX}${encodeURIComponent(storedFile)}?name=${encodeURIComponent(
      sanitizeApkFileName(fileName)
    )}`;
  }

  if (!trimmed.startsWith('https://')) return '';

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return '';

    // Google Drive share link -> direct download URL
    if (parsed.hostname === 'drive.google.com') {
      const fileMatch = parsed.pathname.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
      const idParam = parsed.searchParams.get('id');
      const driveId = fileMatch?.[1] || idParam;
      if (driveId && /^[a-zA-Z0-9_-]+$/.test(driveId)) {
        return `https://drive.google.com/uc?export=download&id=${encodeURIComponent(driveId)}`;
      }
    }

    // Dropbox share link -> force direct download
    if (parsed.hostname === 'www.dropbox.com' || parsed.hostname === 'dropbox.com') {
      parsed.searchParams.set('dl', '1');
      return parsed.toString();
    }

    return parsed.toString();
  } catch {
    return '';
  }
}

export function getApkAnchorProps(
  rawUrl: string,
  fileName?: string | null
): { href: string; download?: string; target?: string; rel?: string } | null {
  const href = normalizeApkDownloadUrl(rawUrl, fileName);
  if (!href) return null;

  if (isLocalServerApkUrl(rawUrl)) {
    return {
      href,
      download: sanitizeApkFileName(fileName),
    };
  }

  return {
    href,
    target: '_blank',
    rel: 'noopener noreferrer',
  };
}

export const DEFAULT_BRAND_LOGO_URL = '/assets/aistudio/SabMilega_Marketplace_Logo_a73bca0e.png';

/**
 * Validates website brand logo URLs strictly:
 * only bundled /assets/ images, persistent Firestore media (/api/media/),
 * server uploads (/uploads/), or https:// links.
 */
export function isSafeLogoUrl(url?: string | null): boolean {
  if (typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (!trimmed || trimmed.length > FIELD_LIMITS.URL_MAX) return false;
  if (trimmed.startsWith('/assets/')) {
    return !trimmed.includes('..') && /^\/assets\/[a-zA-Z0-9_./-]+\.(png|jpe?g|webp|gif|svg)$/i.test(trimmed);
  }
  if (trimmed.startsWith('/api/media/') || trimmed.startsWith('/uploads/')) {
    return /^\/(api\/media|uploads)\/[a-zA-Z0-9_.-]+$/.test(trimmed);
  }
  if (!trimmed.startsWith('https://')) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}
