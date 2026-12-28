const LOCAL_DOWNLOAD_PREFIX = '/api/downloads/file/';
const ALLOWED_LOCAL_DOWNLOAD_EXT_REGEX = /\.(apk|zip|rar|7z|exe|msi|dmg|deb|pdf|tar|gz)$/i;

export function isLocalServerDownloadUrl(raw?: string | null): boolean {
  if (!raw) return false;
  return raw.trim().startsWith(LOCAL_DOWNLOAD_PREFIX);
}

export function getLocalDownloadFilename(raw?: string | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed.startsWith(LOCAL_DOWNLOAD_PREFIX)) return null;
  const file = trimmed.slice(LOCAL_DOWNLOAD_PREFIX.length).split('?')[0].split('#')[0];
  if (!file || !/^[a-zA-Z0-9_.-]+$/.test(file) || !ALLOWED_LOCAL_DOWNLOAD_EXT_REGEX.test(file)) {
    return null;
  }
  return file;
}

export function isSafeDownloadUrl(raw?: string | null): boolean {
  if (!raw) return false;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 1000) return false;
  if (isLocalServerDownloadUrl(trimmed)) {
    return Boolean(getLocalDownloadFilename(trimmed));
  }
  if (!trimmed.startsWith('https://')) return false;
  try {
    return new URL(trimmed).protocol === 'https:';
  } catch {
    return false;
  }
}

export function isSafeThumbnailUrl(raw?: string | null): boolean {
  if (!raw) return false;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 600) return false;
  if (
    trimmed.startsWith('/api/media/') ||
    trimmed.startsWith('/uploads/') ||
    trimmed.startsWith('/assets/')
  ) {
    return !trimmed.includes('..');
  }
  if (!trimmed.startsWith('https://')) return false;
  try {
    return new URL(trimmed).protocol === 'https:';
  } catch {
    return false;
  }
}

export function sanitizeDownloadFileName(raw?: string | null, fallback = 'download.zip'): string {
  const cleaned = (raw || '')
    .trim()
    .replace(/[^a-zA-Z0-9._-]/g, '_')
    .replace(/^\.+/, '')
    .slice(0, 140);
  return cleaned || fallback;
}

export function normalizeExternalDownloadUrl(raw?: string | null): string {
  const trimmed = (raw || '').trim();
  if (!trimmed) return '';
  if (isLocalServerDownloadUrl(trimmed)) return trimmed;
  try {
    const parsed = new URL(trimmed);
    // Convert standard Google Drive sharing links to direct download URLs
    const host = parsed.hostname.toLowerCase();
    if (host === 'drive.google.com') {
      const fileMatch = parsed.pathname.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
      const idParam = parsed.searchParams.get('id');
      const id = fileMatch?.[1] || idParam;
      if (id) {
        return `https://drive.google.com/uc?export=download&id=${encodeURIComponent(id)}`;
      }
    }
    return parsed.toString();
  } catch {
    return trimmed;
  }
}

export function getDownloadAnchorProps(
  url: string,
  fileName?: string
): {
  href: string;
  download?: string;
  target?: '_blank';
  rel?: string;
} | null {
  if (!isSafeDownloadUrl(url)) return null;
  const trimmed = url.trim();
  if (isLocalServerDownloadUrl(trimmed)) {
    const safeName = sanitizeDownloadFileName(fileName, getLocalDownloadFilename(trimmed) || 'download');
    const sep = trimmed.includes('?') ? '&' : '?';
    return {
      href: `${trimmed}${sep}name=${encodeURIComponent(safeName)}`,
      download: safeName,
    };
  }
  return {
    href: trimmed,
    target: '_blank',
    rel: 'noopener noreferrer',
  };
}

export function formatDownloadCount(count: number): string {
  if (!Number.isFinite(count) || count <= 0) return '0';
  if (count >= 1_000_000) return `${(count / 1_000_000).toFixed(1)}M`;
  if (count >= 1_000) return `${(count / 1_000).toFixed(1)}K`;
  return String(Math.round(count));
}
