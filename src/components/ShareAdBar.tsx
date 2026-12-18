import { useState } from 'react';
import { Check, Copy, Link2, Share2 } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import {
  canUseNativeShare,
  copyTextToClipboard,
  getAdShareUrl,
  getFacebookShareUrl,
  getWhatsAppShareUrl,
  shareAdViaNative,
} from '../lib/shareUtils';
import type { Advertisement } from '../types/marketplace';

interface ShareAdBarProps {
  ad: Pick<Advertisement, 'id' | 'title' | 'price' | 'city' | 'area'>;
  compact?: boolean;
  subtitle?: string;
}

export function ShareAdBar({ ad, compact = false, subtitle }: ShareAdBarProps) {
  const { notify, t } = useApp();
  const [copied, setCopied] = useState(false);

  const shareUrl = getAdShareUrl(ad.id);
  const waShareHref = getWhatsAppShareUrl(ad);
  const fbShareHref = getFacebookShareUrl(ad.id);
  const nativeShareSupported = canUseNativeShare();

  const handleCopy = async () => {
    const ok = await copyTextToClipboard(shareUrl);
    if (ok) {
      setCopied(true);
      notify(t('linkCopied'), 'success');
      window.setTimeout(() => setCopied(false), 2200);
    } else {
      notify('Could not copy link automatically. Please copy from the box.', 'error');
    }
  };

  if (compact) {
    return (
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={handleCopy}
          title={shareUrl}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700"
        >
          {copied ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Link2 className="w-3.5 h-3.5 text-slate-600" />}
          <span>{copied ? 'Copied' : t('copyLink')}</span>
        </button>
        <a
          href={waShareHref}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
        >
          <span>{t('shareWhatsapp')}</span>
        </a>
        <a
          href={fbShareHref}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold"
        >
          <span>{t('shareFacebook')}</span>
        </a>
      </div>
    );
  }

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
          <Share2 className="w-4 h-4 text-emerald-700 shrink-0" />
          <span>{t('shareAd')}</span>
        </div>
        {nativeShareSupported && (
          <button
            type="button"
            onClick={() => shareAdViaNative(ad)}
            className="text-xs font-semibold text-emerald-800 hover:underline"
          >
            More apps
          </button>
        )}
      </div>

      {subtitle && <p className="text-[11px] text-slate-500 leading-relaxed">{subtitle}</p>}

      <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-xl p-1.5">
        <input
          type="text"
          readOnly
          value={shareUrl}
          onFocus={(e) => e.currentTarget.select()}
          aria-label="Shareable advertisement link"
          className="flex-1 min-w-0 bg-transparent px-2 text-xs text-slate-700 font-mono focus:outline-none"
        />
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold shrink-0"
        >
          {copied ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
          <span>{copied ? 'Copied!' : t('copyLink')}</span>
        </button>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <a
          href={waShareHref}
          target="_blank"
          rel="noopener noreferrer"
          className="py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
        >
          <Share2 className="w-3.5 h-3.5" />
          <span>{t('shareWhatsapp')}</span>
        </a>
        <a
          href={fbShareHref}
          target="_blank"
          rel="noopener noreferrer"
          className="py-2 px-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
        >
          <Share2 className="w-3.5 h-3.5" />
          <span>{t('shareFacebook')}</span>
        </a>
      </div>
    </div>
  );
}
