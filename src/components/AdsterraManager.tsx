import { useEffect } from 'react';
import { ExternalLink, Sparkles } from 'lucide-react';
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

export function AdsterraManager() {
  const { siteSettings, view } = useApp();

  const masterEnabled = siteSettings.adsterraEnabled !== false && view !== 'admin';
  const popunderUrl =
    masterEnabled && siteSettings.adsterraPopunderEnabled !== false
      ? isValidAdsterraHttpsUrl(siteSettings.adsterraPopunderUrl)
      : null;
  const socialBarUrl =
    masterEnabled && siteSettings.adsterraSocialBarEnabled !== false
      ? isValidAdsterraHttpsUrl(siteSettings.adsterraSocialBarUrl)
      : null;

  useEffect(() => {
    const manageScript = (slot: 'popunder' | 'socialbar', url: string | null) => {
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

    manageScript('popunder', popunderUrl);
    manageScript('socialbar', socialBarUrl);

    return () => {
      if (!masterEnabled) {
        document.querySelectorAll('script[data-adsterra-slot]').forEach((el) => el.remove());
      }
    };
  }, [masterEnabled, popunderUrl, socialBarUrl]);

  return null;
}

export function AdsterraSmartlinkBanner() {
  const { siteSettings, lang } = useApp();

  if (siteSettings.adsterraEnabled === false || siteSettings.adsterraSmartlinkEnabled === false) {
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
              Sponsored external link — opens in a separate browser tab.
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
