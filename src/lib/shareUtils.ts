import { formatPKR } from '../i18n/translations';
import type { Advertisement } from '../types/marketplace';

export function getAdShareUrl(adId: string): string {
  const safeId = encodeURIComponent(adId.trim());
  if (typeof window === 'undefined' || !window.location?.origin) {
    return `/ad/${safeId}`;
  }
  return `${window.location.origin}/ad/${safeId}`;
}

export function getWhatsAppShareUrl(
  ad: Pick<Advertisement, 'id' | 'title' | 'price' | 'city' | 'area'>
): string {
  const url = getAdShareUrl(ad.id);
  const priceText = formatPKR(ad.price);
  const locationText = [ad.area, ad.city].filter(Boolean).join(', ');
  const text = `${ad.title}\nPrice: ${priceText}${locationText ? `\nLocation: ${locationText}` : ''}\nView on SAB MILE GA:\n${url}`;
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

export function getFacebookShareUrl(adId: string): string {
  const url = getAdShareUrl(adId);
  return `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`;
}

export async function copyTextToClipboard(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // fall through to textarea fallback
    }
  }
  if (typeof document === 'undefined') return false;
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export function canUseNativeShare(): boolean {
  return typeof navigator !== 'undefined' && typeof navigator.share === 'function';
}

export async function shareAdViaNative(
  ad: Pick<Advertisement, 'id' | 'title' | 'price' | 'city'>
): Promise<boolean> {
  if (!canUseNativeShare()) return false;
  try {
    await navigator.share({
      title: `${ad.title} — ${formatPKR(ad.price)}`,
      text: `${ad.title} (${formatPKR(ad.price)}) in ${ad.city} on SAB MILE GA`,
      url: getAdShareUrl(ad.id),
    });
    return true;
  } catch {
    return false;
  }
}
