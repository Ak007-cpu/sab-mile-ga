import { useEffect, useState } from 'react';
import { ExternalLink, Sparkles, X } from 'lucide-react';
import { useApp } from '../contexts/AppContext';

export function isValidAdsterraHttpsUrl(raw?: string): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function isValidNumericId(raw?: string): string | null {
  if (raw === undefined || raw === null) return null;
  const trimmed = String(raw).trim();
  if (!/^[0-9]+$/.test(trimmed)) return null;
  return trimmed;
}

const AD_SAFE_PASSIVE_VIEWS = new Set(['home', 'browse', 'ad-detail']);
const INFOLINKS_SCRIPT_URL = 'https://resources.infolinks.com/js/infolinks_main.js';

function isAdBypassRoute(): boolean {
  if (typeof window === 'undefined') return true;
  if (window.location.pathname.startsWith('/admin')) return true;
  const params = new URLSearchParams(window.location.search);
  return params.get('noads') === '1';
}

export function hasLoadedThirdPartyAdScripts(): boolean {
  if (typeof document === 'undefined') return false;
  return Boolean(document.querySelector('script[data-adsterra-slot], script[data-infolinks-script]'));
}

export function AdsterraManager() {
  const { siteSettings, view } = useApp();

  const onBypassRoute = isAdBypassRoute();
  const isPassivePublicView = AD_SAFE_PASSIVE_VIEWS.has(view);
  const canLoadAnyAds = !onBypassRoute && view !== 'admin' && isPassivePublicView;

  const adsterraMasterEnabled = canLoadAnyAds && siteSettings.adsterraEnabled !== false;
  // Popunder is strictly opt-in (default OFF) because click-hijack popunders break Back navigation on mobile & iframes
  const popunderUrl =
    adsterraMasterEnabled && siteSettings.adsterraPopunderEnabled === true
      ? isValidAdsterraHttpsUrl(siteSettings.adsterraPopunderUrl)
      : null;
  const socialBarUrl =
    adsterraMasterEnabled && siteSettings.adsterraSocialBarEnabled !== false
      ? isValidAdsterraHttpsUrl(siteSettings.adsterraSocialBarUrl)
      : null;

  const infolinksPid =
    canLoadAnyAds && siteSettings.infolinksEnabled !== false
      ? isValidNumericId(siteSettings.infolinksPid || '3450798')
      : null;
  const infolinksWsid = isValidNumericId(siteSettings.infolinksWsid || '0') || '0';

  useEffect(() => {
    const manageAdsterraScript = (slot: 'popunder' | 'socialbar', url: string | null) => {
      const selector = `script[data-adsterra-slot="${slot}"]`;
      const existing = document.querySelector<HTMLScriptElement>(selector);

      if (!url) {
        if (existing) existing.remove();
        return;
      }

      if (existing && existing.src === url) {
        return;
      }

      if (existing) {
        existing.remove();
      }

      const script = document.createElement('script');
      script.src = url;
      script.async = true;
      script.setAttribute('data-cfasync', 'false');
      script.setAttribute('data-adsterra-slot', slot);
      document.body.appendChild(script);
    };

    manageAdsterraScript('popunder', popunderUrl);
    manageAdsterraScript('socialbar', socialBarUrl);

    // Manage Infolinks script safely using numeric globals only
    const existingInfolinks = document.querySelector<HTMLScriptElement>('script[data-infolinks-script="true"]');
    if (!infolinksPid) {
      if (existingInfolinks) existingInfolinks.remove();
    } else if (!existingInfolinks) {
      const win = window as unknown as Record<string, unknown>;
      win.infolinks_pid = Number(infolinksPid);
      win.infolinks_wsid = Number(infolinksWsid);
      const script = document.createElement('script');
      script.src = INFOLINKS_SCRIPT_URL;
      script.async = true;
      script.type = 'text/javascript';
      script.setAttribute('data-infolinks-script', 'true');
      document.body.appendChild(script);
    }

    return () => {
      if (!canLoadAnyAds) {
        document
          .querySelectorAll('script[data-adsterra-slot], script[data-infolinks-script]')
          .forEach((el) => el.remove());
      }
    };
  }, [canLoadAnyAds, popunderUrl, socialBarUrl, infolinksPid, infolinksWsid]);

  return null;
}

export function AdsterraSmartlinkBanner() {
  const { siteSettings, lang, view } = useApp();

  if (
    view === 'admin' ||
    isAdBypassRoute() ||
    siteSettings.adsterraEnabled === false ||
    siteSettings.adsterraSmartlinkEnabled === false
  ) {
    return null;
  }

  const safeUrl = isValidAdsterraHttpsUrl(siteSettings.adsterraSmartlinkUrl);
  if (!safeUrl) return null;

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6" aria-label="Sponsored partner offers">
      <div className="bg-gradient-to-r from-slate-900 via-emerald-950 to-slate-900 border border-emerald-800/60 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-sm">
        <div className="flex items-start sm:items-center gap-3.5 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-amber-400/15 border border-amber-400/30 text-amber-300 flex items-center justify-center shrink-0">
            <Sparkles className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
              Sponsored Offer · Partner Network
            </p>
            <h3 className={`text-sm sm:text-base font-bold text-white mt-0.5 ${lang === 'ur' ? 'font-urdu' : ''}`}>
              {lang === 'ur'
                ? 'خصوصی ڈیلز اور پارٹنر آفرز دریافت کریں'
                : 'Explore Trending Partner Deals & Exclusive Offers'}
            </h3>
            <p className="text-xs text-slate-300 mt-0.5">
              Sponsored external link — opens safely in a new tab so you stay on SAB MILE GA.
            </p>
          </div>
        </div>

        <a
          href={safeUrl}
          target="_blank"
          rel="noopener noreferrer sponsored"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold transition-colors whitespace-nowrap shrink-0"
        >
          <span>{lang === 'ur' ? 'آفر دیکھیں' : 'View Sponsored Deals'}</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </div>
    </section>
  );
}

export function AdOneTimeSponsorPopup({ adId }: { adId: string }) {
  const { siteSettings, lang, view } = useApp();
  const [open, setOpen] = useState(false);

  const safeUrl =
    view !== 'admin' &&
    !isAdBypassRoute() &&
    siteSettings.adsterraEnabled !== false &&
    siteSettings.adsterraSmartlinkEnabled !== false
      ? isValidAdsterraHttpsUrl(siteSettings.adsterraSmartlinkUrl)
      : null;

  useEffect(() => {
    setOpen(false);
    if (!adId || !safeUrl || typeof window === 'undefined') return;
    const storageKey = `smg_ad_popup_${adId}`;
    try {
      if (window.sessionStorage.getItem(storageKey) === '1') {
        return;
      }
    } catch {
      // ignore storage restriction
    }
    const timer = window.setTimeout(() => {
      try {
        window.sessionStorage.setItem(storageKey, '1');
      } catch {
        // ignore storage restriction
      }
      setOpen(true);
    }, 350);
    return () => window.clearTimeout(timer);
  }, [adId, safeUrl]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  if (!open || !safeUrl) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Sponsored offer"
      onClick={() => setOpen(false)}
    >
      <div
        className="relative w-full max-w-sm rounded-2xl overflow-hidden bg-white border border-slate-200 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-gradient-to-r from-slate-900 via-emerald-950 to-slate-900 px-5 pt-5 pb-4 text-white">
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close sponsored offer"
            className="absolute top-3.5 right-3.5 w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-amber-300 mb-2">
            <Sparkles className="w-3.5 h-3.5" />
            <span>{lang === 'ur' ? 'اسپانسرڈ آفر' : 'Sponsored Offer'}</span>
          </div>

          <h3 className={`text-lg font-extrabold leading-snug pr-6 ${lang === 'ur' ? 'font-urdu' : ''}`}>
            {lang === 'ur'
              ? 'خاص ڈیلز اور آفر دیکھنے کے لیے کلک کریں'
              : 'Special Partner Offer — One-Time View'}
          </h3>
        </div>

        <div className="p-5 space-y-3">
          <p className={`text-xs text-slate-600 leading-relaxed ${lang === 'ur' ? 'font-urdu' : ''}`}>
            {lang === 'ur'
              ? 'اسپانسرڈ لنک نئے ٹیب میں کھلے گا — آپ اس اشتہار پر واپس آسانی سے رہیں گے۔'
              : 'This sponsored partner link opens safely in a new tab. You stay right on this listing.'}
          </p>

          <div className="flex flex-col gap-2 pt-1">
            <a
              href={safeUrl}
              target="_blank"
              rel="noopener noreferrer sponsored"
              onClick={() => setOpen(false)}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 hover:from-amber-300 hover:to-orange-400 text-slate-950 text-sm font-extrabold shadow-sm transition-colors"
            >
              <span>{lang === 'ur' ? 'آفر دیکھیں' : 'View Sponsored Offer'}</span>
              <ExternalLink className="w-4 h-4" />
            </a>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="w-full px-4 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors"
            >
              {lang === 'ur' ? 'اشتہار پر جائیں (بند کریں)' : 'Skip & Continue to Ad'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

