import { useEffect, useRef, useState } from 'react';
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

const AD_SAFE_PASSIVE_VIEWS = new Set(['home', 'browse', 'ad-detail', 'games', 'software', 'property-bot']);

function isAdBypassRoute(): boolean {
  if (typeof window === 'undefined') return true;
  if (window.location.pathname.startsWith('/admin')) return true;
  const params = new URLSearchParams(window.location.search);
  return params.get('noads') === '1';
}

export function getActiveAdsterraSmartlinkUrl(
  siteSettings: {
    adsterraEnabled?: boolean;
    adsterraSmartlinkEnabled?: boolean;
    adsterraSmartlinkUrl?: string;
  },
  view: string
): string | null {
  if (
    view === 'admin' ||
    isAdBypassRoute() ||
    siteSettings.adsterraEnabled === false ||
    siteSettings.adsterraSmartlinkEnabled === false
  ) {
    return null;
  }
  return isValidAdsterraHttpsUrl(siteSettings.adsterraSmartlinkUrl);
}

export function hasSeenSponsorPopup(storageKey: string): boolean {
  if (!storageKey || typeof window === 'undefined') return false;
  try {
    return window.sessionStorage.getItem(storageKey) === '1';
  } catch {
    return false;
  }
}

export function hasLoadedThirdPartyAdScripts(): boolean {
  if (typeof document === 'undefined') return false;
  return Boolean(document.querySelector('script[data-adsterra-slot]'));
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

    return () => {
      if (!canLoadAnyAds) {
        document.querySelectorAll('script[data-adsterra-slot]').forEach((el) => el.remove());
      }
    };
  }, [canLoadAnyAds, popunderUrl, socialBarUrl]);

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

interface DownloadActionConfig {
  href: string;
  download?: string;
  target?: '_blank';
  rel?: string;
  labelUr: string;
  labelEn: string;
  readyLabelUr: string;
  readyLabelEn: string;
  onClick: () => void;
}

interface OneTimeSponsorDialogProps {
  storageKey: string;
  active: boolean;
  eyebrowUr: string;
  eyebrowEn: string;
  titleUr: string;
  titleEn: string;
  bodyUr: string;
  bodyEn: string;
  ctaUr: string;
  ctaEn: string;
  skipUr: string;
  skipEn: string;
  zIndexClass?: string;
  immediate?: boolean;
  downloadAction?: DownloadActionConfig;
  onOfferClick?: () => void;
  onClose?: () => void;
}

function OneTimeSponsorDialog({
  storageKey,
  active,
  eyebrowUr,
  eyebrowEn,
  titleUr,
  titleEn,
  bodyUr,
  bodyEn,
  ctaUr,
  ctaEn,
  skipUr,
  skipEn,
  zIndexClass = 'z-50',
  immediate = false,
  downloadAction,
  onOfferClick,
  onClose,
}: OneTimeSponsorDialogProps) {
  const { siteSettings, lang, view } = useApp();
  const [open, setOpen] = useState(false);
  const [offerClicked, setOfferClicked] = useState(false);
  const shownForKeyRef = useRef('');

  const safeUrl = getActiveAdsterraSmartlinkUrl(siteSettings, view);

  const handleClose = () => {
    setOpen(false);
    setOfferClicked(false);
    onClose?.();
  };

  useEffect(() => {
    setOfferClicked(false);
    if (!active || !storageKey || !safeUrl || typeof window === 'undefined') {
      setOpen(false);
      return;
    }

    if (shownForKeyRef.current === storageKey) {
      if (immediate) setOpen(true);
      return;
    }

    if (hasSeenSponsorPopup(storageKey)) {
      setOpen(false);
      return;
    }

    setOpen(false);

    const showDialog = () => {
      shownForKeyRef.current = storageKey;
      try {
        window.sessionStorage.setItem(storageKey, '1');
      } catch {
        // ignore storage restriction
      }
      setOpen(true);
    };

    if (immediate) {
      showDialog();
      return;
    }

    const timer = window.setTimeout(showDialog, 150);
    return () => window.clearTimeout(timer);
  }, [active, storageKey, safeUrl, immediate]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        setOfferClicked(false);
        onClose?.();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open || !safeUrl) return null;

  return (
    <div
      className={`fixed inset-0 ${zIndexClass} flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-xs`}
      role="dialog"
      aria-modal="true"
      aria-label="Sponsored offer"
      onClick={handleClose}
    >
      <div
        className="relative w-full max-w-sm rounded-2xl overflow-hidden bg-white border border-slate-200 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-gradient-to-r from-slate-900 via-emerald-950 to-slate-900 px-5 pt-5 pb-4 text-white">
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close sponsored offer"
            className="absolute top-3.5 right-3.5 w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-amber-300 mb-2">
            <Sparkles className="w-3.5 h-3.5" />
            <span>{lang === 'ur' ? eyebrowUr : eyebrowEn}</span>
          </div>

          <h3 className={`text-lg font-extrabold leading-snug pr-6 ${lang === 'ur' ? 'font-urdu' : ''}`}>
            {lang === 'ur' ? titleUr : titleEn}
          </h3>
        </div>

        <div className="p-5 space-y-3">
          <p className={`text-xs text-slate-600 leading-relaxed ${lang === 'ur' ? 'font-urdu' : ''}`}>
            {lang === 'ur' ? bodyUr : bodyEn}
          </p>

          <div className="flex flex-col gap-2 pt-1">
            <a
              href={safeUrl}
              target="_blank"
              rel="noopener noreferrer sponsored"
              onClick={() => {
                onOfferClick?.();
                if (downloadAction) {
                  setOfferClicked(true);
                } else {
                  handleClose();
                }
              }}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 hover:from-amber-300 hover:to-orange-400 text-slate-950 text-sm font-extrabold shadow-sm transition-colors"
            >
              <span>{lang === 'ur' ? ctaUr : ctaEn}</span>
              <ExternalLink className="w-4 h-4" />
            </a>
            {downloadAction ? (
              <a
                href={downloadAction.href}
                download={downloadAction.download}
                target={downloadAction.target}
                rel={downloadAction.rel}
                onClick={() => {
                  downloadAction.onClick();
                  handleClose();
                }}
                className={`w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-colors ${
                  offerClicked
                    ? 'bg-emerald-700 hover:bg-emerald-800 text-white shadow-sm'
                    : 'border border-slate-200 hover:bg-slate-50 text-slate-700'
                }`}
              >
                <span>
                  {offerClicked
                    ? lang === 'ur'
                      ? downloadAction.readyLabelUr
                      : downloadAction.readyLabelEn
                    : lang === 'ur'
                    ? downloadAction.labelUr
                    : downloadAction.labelEn}
                </span>
                {downloadAction.target === '_blank' && <ExternalLink className="w-3.5 h-3.5 opacity-80" />}
              </a>
            ) : (
              <button
                type="button"
                onClick={handleClose}
                className="w-full px-4 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors"
              >
                {lang === 'ur' ? skipUr : skipEn}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export function AdOneTimeSponsorPopup({ adId }: { adId: string }) {
  return (
    <OneTimeSponsorDialog
      storageKey={adId ? `smg_ad_popup_${adId}` : ''}
      active={Boolean(adId)}
      eyebrowUr="اسپانسرڈ آفر"
      eyebrowEn="Sponsored Offer"
      titleUr="خاص ڈیلز اور آفر دیکھنے کے لیے کلک کریں"
      titleEn="Special Partner Offer — One-Time View"
      bodyUr="اسپانسرڈ لنک نئے ٹیب میں کھلے گا — آپ اس اشتہار پر واپس آسانی سے رہیں گے۔"
      bodyEn="This sponsored partner link opens safely in a new tab. You stay right on this listing."
      ctaUr="آفر دیکھیں"
      ctaEn="View Sponsored Offer"
      skipUr="اشتہار پر جائیں (بند کریں)"
      skipEn="Skip & Continue to Ad"
      zIndexClass="z-50"
    />
  );
}

export function RegisterOneTimeSponsorPopup({ active }: { active: boolean }) {
  return (
    <OneTimeSponsorDialog
      storageKey="smg_register_popup_seen"
      active={active}
      eyebrowUr="اسپانسرڈ آفر"
      eyebrowEn="Sponsored Offer"
      titleUr="رجسٹر یا سائن ان کرنے سے پہلے ایک آفر دیکھیں"
      titleEn="One-Time Partner Offer Before You Sign In"
      bodyUr="اسپانسرڈ لنک نئے ٹیب میں کھلے گا — آپ آسانی سے رجسٹریشن یا لاگ ان جاری رکھ سکیں گے۔"
      bodyEn="This sponsored partner link opens safely in a new tab. Your sign-in / registration stays right here."
      ctaUr="آفر دیکھیں"
      ctaEn="Open Sponsored Offer"
      skipUr="رجسٹریشن / لاگ ان جاری رکھیں"
      skipEn="Continue to Sign In / Register"
      zIndexClass="z-[60]"
    />
  );
}

export function PropertyBotOneTimeSponsorPopup({
  active,
  onOfferClick,
}: {
  active: boolean;
  onOfferClick?: () => void;
}) {
  return (
    <OneTimeSponsorDialog
      storageKey="smg_property_bot_popup_seen"
      active={active}
      eyebrowUr="اسپانسرڈ آفر"
      eyebrowEn="Sponsored Offer"
      titleUr="پراپرٹی ریٹ دیکھنے سے پہلے ایک آفر دیکھیں"
      titleEn="One-Time Partner Offer — Property Bot"
      bodyUr="اسپانسرڈ لنک نئے ٹیب میں کھلے گا — آپ آسانی سے پراپرٹی ریٹ روبوٹ استعمال کر سکیں گے۔"
      bodyEn="This sponsored partner link opens safely in a new tab. Your Property Rate Bot stays right here."
      ctaUr="آفر دیکھیں"
      ctaEn="View Sponsored Offer"
      skipUr="روبوٹ پر جائیں (بند کریں)"
      skipEn="Continue to Property Bot"
      zIndexClass="z-[60]"
      onOfferClick={onOfferClick}
    />
  );
}

export function getGamePopupStorageKey(gameId: string): string {
  return gameId ? `smg_game_popup_${gameId}` : '';
}

export function GameOneTimeSponsorPopup({
  gameId,
  gameTitle,
  active,
  immediate = false,
  downloadAction,
  onClose,
}: {
  gameId: string;
  gameTitle?: string;
  active: boolean;
  immediate?: boolean;
  downloadAction?: DownloadActionConfig;
  onClose?: () => void;
}) {
  return (
    <OneTimeSponsorDialog
      storageKey={getGamePopupStorageKey(gameId)}
      active={active && Boolean(gameId)}
      immediate={immediate}
      downloadAction={downloadAction}
      onClose={onClose}
      eyebrowUr="اسپانسرڈ آفر"
      eyebrowEn="Sponsored Offer"
      titleUr={
        gameTitle
          ? `${gameTitle} — ایک بار آفر دیکھیں`
          : 'گیم ڈاؤن لوڈ سے پہلے ایک آفر دیکھیں'
      }
      titleEn={
        gameTitle
          ? `${gameTitle} — One-Time Offer`
          : 'One-Time Partner Offer — Free Game'
      }
      bodyUr="اسپانسرڈ لنک نئے ٹیب میں کھلے گا — آپ آسانی سے اپنی گیم اسی صفحے پر ڈاؤن لوڈ کر سکیں گے۔"
      bodyEn="This sponsored partner link opens safely in a new tab. You stay right here to view and download your game."
      ctaUr="آفر دیکھیں"
      ctaEn="View Sponsored Offer"
      skipUr="گیم پر جائیں (بند کریں)"
      skipEn="Skip & Continue to Game"
      zIndexClass="z-[60]"
    />
  );
}


const ADSTERRA_NATIVE_BANNER_SRC = 'https://bicea.org/21/7d89e0c05b02ccf04473e50363639da0';
const ADSTERRA_NATIVE_CONTAINER_ID = 'container-7d89e0c05b02ccf04473e50363639da0';

export function AdsterraNativeBanner() {
  const { siteSettings, view } = useApp();
  const enabled =
    view !== 'admin' &&
    !isAdBypassRoute() &&
    AD_SAFE_PASSIVE_VIEWS.has(view) &&
    siteSettings.adsterraEnabled !== false;

  useEffect(() => {
    if (!enabled) return;
    const container = document.getElementById(ADSTERRA_NATIVE_CONTAINER_ID);
    if (!container) return;

    const existing = document.querySelector<HTMLScriptElement>(
      `script[data-adsterra-slot="native-banner"]`
    );
    if (existing) existing.remove();

    const script = document.createElement('script');
    script.async = true;
    script.setAttribute('data-cfasync', 'false');
    script.setAttribute('fetchpriority', 'high');
    script.setAttribute('data-adsterra-slot', 'native-banner');
    script.src = ADSTERRA_NATIVE_BANNER_SRC;
    container.parentNode?.insertBefore(script, container);

    return () => {
      script.remove();
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6" aria-label="Sponsored ads">
      <div className="bg-white border border-slate-200 rounded-2xl p-3 sm:p-4 overflow-hidden">
        <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-2">
          Sponsored
        </p>
        <div id={ADSTERRA_NATIVE_CONTAINER_ID} className="w-full min-h-[60px]" />
      </div>
    </section>
  );
}

export function AdsterraBanner468x60() {
  const { siteSettings, view } = useApp();
  const enabled =
    view !== 'admin' &&
    !isAdBypassRoute() &&
    AD_SAFE_PASSIVE_VIEWS.has(view) &&
    siteSettings.adsterraEnabled !== false;

  if (!enabled) return null;

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6" aria-label="Sponsored banner">
      <div className="bg-white border border-slate-200 rounded-2xl p-3 flex flex-col items-center justify-center overflow-hidden">
        <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5 self-start">
          Sponsored
        </p>
        <div className="w-full overflow-x-auto flex justify-center">
          <iframe
            title="Sponsored banner 468x60"
            src="/ad-banner-468x60.html"
            width={468}
            height={60}
            scrolling="no"
            frameBorder={0}
            referrerPolicy="no-referrer-when-downgrade"
            className="w-[468px] h-[60px] shrink-0 border-0"
          />
        </div>
      </div>
    </section>
  );
}

export function AdsterraBanner320x50({ compact = false }: { compact?: boolean }) {
  const { siteSettings, view } = useApp();
  const enabled =
    view !== 'admin' &&
    !isAdBypassRoute() &&
    AD_SAFE_PASSIVE_VIEWS.has(view) &&
    siteSettings.adsterraEnabled !== false;

  if (!enabled) return null;

  const card = (
    <div className="bg-white border border-slate-200 rounded-2xl p-2.5 flex flex-col items-center justify-center overflow-hidden">
      <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1 self-start">
        Sponsored
      </p>
      <div className="w-full overflow-x-auto flex justify-center">
        <iframe
          title="Sponsored banner 320x50"
          src="/ad-banner-320x50.html"
          width={320}
          height={50}
          scrolling="no"
          frameBorder={0}
          referrerPolicy="no-referrer-when-downgrade"
          className="w-[320px] h-[50px] shrink-0 border-0"
        />
      </div>
    </div>
  );

  if (compact) return card;

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6" aria-label="Sponsored mobile banner">
      {card}
    </section>
  );
}


