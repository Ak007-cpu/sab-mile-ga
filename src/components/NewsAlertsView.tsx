import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Bell,
  BellOff,
  BellRing,
  CheckCircle2,
  Download,
  ExternalLink,
  Globe,
  Loader2,
  MapPin,
  Share,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { formatTimeAgo } from '../i18n/translations';
import {
  DEFAULT_NEWS_ALERT_TITLE,
  deriveSubscriptionId,
  isIosDevice,
  isSafeAlertTargetUrl,
  isStandalonePwa,
  isWebPushSupported,
  readStoredPushMeta,
  registerNewsAlertsServiceWorker,
  resolveNewsAlertIcon,
  urlBase64ToUint8Array,
  writeStoredPushMeta,
  type StoredPushMeta,
} from '../lib/pushAlerts';
import {
  savePushSubscription,
  subscribePublicNewsAlerts,
  updatePushSubscriptionStatus,
} from '../services/marketplaceService';
import { NEWS_ALERT_CITIES, type NewsAlert } from '../types/marketplace';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

interface PushConfigResponse {
  configured: boolean;
  publicKey: string;
}

export function NewsAlertsView() {
  const { siteSettings, lang, setLang, navigate, notify } = useApp();

  const [configLoading, setConfigLoading] = useState(true);
  const [pushConfig, setPushConfig] = useState<PushConfigResponse>({ configured: false, publicKey: '' });
  const [selectedCity, setSelectedCity] = useState<string>('Karachi');
  const [storedMeta, setStoredMeta] = useState<StoredPushMeta | null>(null);
  const [permissionState, setPermissionState] = useState<NotificationPermission | 'unsupported'>('default');
  const [busy, setBusy] = useState(false);
  const [statusError, setStatusError] = useState('');
  const [recentAlerts, setRecentAlerts] = useState<NewsAlert[]>([]);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [showIosGuide, setShowIosGuide] = useState(false);

  const isUr = lang === 'ur';
  const channelTitle = (siteSettings.newsAlertsTitle || '').trim() || DEFAULT_NEWS_ALERT_TITLE;
  const channelIcon = resolveNewsAlertIcon(siteSettings.newsAlertsIconUrl);
  const alertsDisabled = siteSettings.newsAlertsEnabled === false;

  const isIos = useMemo(() => isIosDevice(), []);
  const isStandalone = useMemo(() => isStandalonePwa(), []);
  const pushSupported = useMemo(() => isWebPushSupported(), []);

  useEffect(() => {
    const existing = readStoredPushMeta();
    if (existing) {
      setStoredMeta(existing);
      if (NEWS_ALERT_CITIES.includes(existing.city)) {
        setSelectedCity(existing.city);
      }
    }
    if (isWebPushSupported()) {
      setPermissionState(Notification.permission);
    } else {
      setPermissionState('unsupported');
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch('/api/push/config', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : { configured: false, publicKey: '' }))
      .then((data: Partial<PushConfigResponse>) => {
        if (!active) return;
        setPushConfig({
          configured: Boolean(data.configured && data.publicKey),
          publicKey: typeof data.publicKey === 'string' ? data.publicKey : '',
        });
      })
      .catch(() => {
        if (!active) return;
        setPushConfig({ configured: false, publicKey: '' });
      })
      .finally(() => {
        if (active) setConfigLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const unsub = subscribePublicNewsAlerts((list) => {
      setRecentAlerts(list);
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', onPrompt);
    return () => window.removeEventListener('beforeinstallprompt', onPrompt);
  }, []);

  const isSubscribed = Boolean(storedMeta?.active && permissionState === 'granted');

  const handleInstallClick = async () => {
    if (installPrompt) {
      try {
        await installPrompt.prompt();
        const choice = await installPrompt.userChoice;
        if (choice.outcome === 'accepted') {
          setInstallPrompt(null);
          notify(isUr ? 'ایپ انسٹال ہو گئی!' : 'Alerts app installed!', 'success');
        }
      } catch {
        // ignore dismissed install prompt
      }
      return;
    }
    if (isIos && !isStandalone) {
      setShowIosGuide((prev) => !prev);
      return;
    }
    notify(
      isUr
        ? 'براؤزر مینو سے "Add to Home Screen" منتخب کریں۔'
        : 'Use your browser menu and tap "Add to Home Screen".',
      'info'
    );
  };

  const handleSubscribe = async () => {
    setStatusError('');
    if (alertsDisabled) {
      setStatusError(
        isUr ? 'نیوز الرٹس ابھی عارضی طور پر بند ہیں۔' : 'News alerts are temporarily paused by the administrator.'
      );
      return;
    }
    if (!pushSupported) {
      if (isIos && !isStandalone) {
        setShowIosGuide(true);
        setStatusError(
          isUr
            ? 'آئی فون پر الرٹس کے لیے پہلے نیچے دیے گئے طریقے سے Add to Home Screen کریں۔'
            : 'On iPhone/iPad, tap Share → Add to Home Screen first, then open the app to enable alerts.'
        );
      } else {
        setStatusError(
          isUr
            ? 'یہ براؤزر موبائل پش نوٹیفکیشن سپورٹ نہیں کرتا۔ براہِ کرم Chrome، Edge یا Safari استعمال کریں۔'
            : 'This browser does not support Web Push notifications. Please use Chrome, Edge, or Safari.'
        );
      }
      return;
    }
    if (!pushConfig.configured || !pushConfig.publicKey) {
      setStatusError(
        isUr
          ? 'سرور پر ابھی پش کیز سیٹ نہیں ہیں۔ ایڈمن جلد سیٹ اپ مکمل کر دیں گے۔'
          : 'Push notifications are not configured on the server yet. Please check back shortly.'
      );
      return;
    }

    setBusy(true);
    try {
      const permission = await Notification.requestPermission();
      setPermissionState(permission);
      if (permission !== 'granted') {
        setStatusError(
          permission === 'denied'
            ? isUr
              ? 'آپ نے نوٹیفکیشن بلاک کر دی ہیں۔ براؤزر سیٹنگز میں جا کر اس سائٹ کے لیے Allow کریں۔'
              : 'Notifications are blocked in your browser. Please allow notifications in site settings and try again.'
            : isUr
            ? 'الرٹس آن کرنے کے لیے Allow دبانا ضروری ہے۔'
            : 'Please tap Allow when your browser asks for notification permission.'
        );
        return;
      }

      const registration = await registerNewsAlertsServiceWorker();
      let subscription = await registration.pushManager.getSubscription();
      if (!subscription) {
        subscription = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(pushConfig.publicKey) as BufferSource,
        });
      }

      const json = subscription.toJSON();
      const endpoint = subscription.endpoint;
      const p256dh = json.keys?.p256dh || '';
      const auth = json.keys?.auth || '';
      if (!endpoint || !p256dh || !auth) {
        throw new Error('Browser did not return valid push keys.');
      }

      const subId = await deriveSubscriptionId(endpoint);
      await savePushSubscription({
        id: subId,
        endpoint,
        p256dh,
        auth,
        city: selectedCity,
        isActive: true,
      });

      const meta: StoredPushMeta = {
        id: subId,
        city: selectedCity,
        endpoint,
        active: true,
      };
      writeStoredPushMeta(meta);
      setStoredMeta(meta);
      notify(
        isUr
          ? `${selectedCity} کے لیے موبائل نیوز الرٹس آن ہو گئے!`
          : `Mobile news alerts enabled for ${selectedCity}!`,
        'success'
      );
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Could not enable news alerts. Please try again.';
      setStatusError(message);
      notify(message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleUpdateCity = async () => {
    if (!storedMeta) return;
    setStatusError('');
    setBusy(true);
    try {
      await updatePushSubscriptionStatus(storedMeta.id, {
        city: selectedCity,
        isActive: true,
      });
      const nextMeta: StoredPushMeta = { ...storedMeta, city: selectedCity, active: true };
      writeStoredPushMeta(nextMeta);
      setStoredMeta(nextMeta);
      notify(
        isUr ? `شہر اپڈیٹ ہو کر ${selectedCity} ہو گیا۔` : `Alert city updated to ${selectedCity}.`,
        'success'
      );
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Could not update city.';
      setStatusError(message);
      notify(message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleUnsubscribe = async () => {
    setStatusError('');
    setBusy(true);
    try {
      if (pushSupported) {
        const reg = await navigator.serviceWorker.getRegistration('/alerts');
        const sub = await reg?.pushManager.getSubscription();
        if (sub) {
          await sub.unsubscribe();
        }
      }
      if (storedMeta?.id) {
        try {
          await updatePushSubscriptionStatus(storedMeta.id, {
            city: storedMeta.city,
            isActive: false,
          });
        } catch {
          // non-fatal if already deleted by admin cleanup
        }
      }
      writeStoredPushMeta(null);
      setStoredMeta(null);
      notify(isUr ? 'نیوز الرٹس بند کر دیے گئے ہیں۔' : 'News alerts turned off for this device.', 'info');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Could not turn off alerts.';
      setStatusError(message);
      notify(message, 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900" dir={isUr ? 'rtl' : 'ltr'}>
      {/* Standalone Branded Header */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src={channelIcon}
              alt={channelTitle}
              className="w-10 h-10 rounded-xl object-cover border border-slate-200 bg-white shrink-0"
            />
            <div className="min-w-0">
              <h1 className="text-sm sm:text-base font-extrabold text-slate-900 truncate">{channelTitle}</h1>
              <p className="text-[11px] text-emerald-700 font-medium truncate">
                {isUr ? 'شہر کے مطابق فوری موبائل خبریں' : 'City-wise instant mobile updates'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setLang(isUr ? 'en' : 'ur')}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700"
            >
              <Globe className="w-3.5 h-3.5 text-emerald-700" />
              <span>{isUr ? 'EN' : 'اردو'}</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('home')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700"
            >
              <ArrowLeft className={`w-3.5 h-3.5 ${isUr ? 'rotate-180' : ''}`} />
              <span className="hidden sm:inline">{isUr ? 'مارکیٹ پلیس' : 'Marketplace'}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
        {/* Hero / Subscribe Card */}
        <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
          <div className="bg-gradient-to-br from-emerald-900 via-emerald-800 to-teal-800 px-6 py-7 sm:px-8 sm:py-8 text-white">
            <div className="flex flex-col sm:flex-row sm:items-center gap-5">
              <div className="relative w-20 h-20 rounded-2xl bg-white p-1 shadow-md shrink-0">
                <img
                  src={channelIcon}
                  alt={channelTitle}
                  className="w-full h-full rounded-xl object-cover"
                />
                <span className="absolute -bottom-1.5 -right-1.5 w-7 h-7 rounded-full bg-amber-400 text-emerald-950 flex items-center justify-center border-2 border-emerald-900">
                  <BellRing className="w-3.5 h-3.5" />
                </span>
              </div>
              <div className="space-y-1.5 min-w-0">
                <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight">{channelTitle}</h2>
                <p className="text-xs sm:text-sm text-emerald-100/95 leading-relaxed max-w-2xl">
                  {isUr
                    ? 'کوئی اکاؤنٹ یا لاگ ان نہیں چاہیے۔ اپنا شہر منتخب کریں، Allow دبائیں، اور براہِ راست اپنے موبائل پر تازہ ترین خبریں اور الرٹس حاصل کریں۔'
                    : 'No account or login needed. Choose your city, tap Enable & Allow, and receive important city updates directly on your phone.'}
                </p>
              </div>
            </div>
          </div>

          <div className="p-6 sm:p-8 space-y-6">
            {isSubscribed && storedMeta ? (
              <div className="space-y-5">
                <div className="flex items-start gap-3 p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-950">
                  <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
                  <div className="text-sm space-y-1">
                    <p className="font-bold">
                      {isUr
                        ? `آپ کے موبائل پر ${storedMeta.city} کے الرٹس فعال ہیں`
                        : `Active: Receiving alerts for ${storedMeta.city}`}
                    </p>
                    <p className="text-xs text-emerald-800">
                      {isUr
                        ? 'آپ کسی بھی وقت اپنا شہر تبدیل کر سکتے ہیں یا الرٹس بند کر سکتے ہیں۔'
                        : 'You can change your selected city or turn off notifications at any time.'}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_auto] gap-3 items-end">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-emerald-700" />
                        {isUr ? 'اپنا شہر تبدیل کریں' : 'Change your city'}
                      </span>
                    </label>
                    <select
                      value={selectedCity}
                      onChange={(e) => setSelectedCity(e.target.value)}
                      className="w-full h-11 px-3 rounded-xl border border-slate-300 bg-white text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                    >
                      {NEWS_ALERT_CITIES.map((city) => (
                        <option key={city} value={city}>
                          {city}
                        </option>
                      ))}
                    </select>
                  </div>
                  <button
                    type="button"
                    disabled={busy || selectedCity === storedMeta.city}
                    onClick={handleUpdateCity}
                    className="h-11 px-5 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors"
                  >
                    {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <MapPin className="w-4 h-4" />}
                    <span>{isUr ? 'شہر سیو کریں' : 'Update City'}</span>
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleUnsubscribe}
                    className="h-11 px-4 rounded-xl border border-slate-300 bg-white hover:bg-rose-50 hover:border-rose-300 hover:text-rose-700 text-slate-700 text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
                  >
                    <BellOff className="w-4 h-4" />
                    <span>{isUr ? 'بند کریں' : 'Turn Off'}</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-5">
                {/* 2-Step Visual Flow */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200">
                    <span className="w-7 h-7 rounded-full bg-emerald-700 text-white font-bold flex items-center justify-center shrink-0">
                      1
                    </span>
                    <span className="font-semibold text-slate-800">
                      {isUr ? 'اپنا شہر منتخب کریں (مثلاً Karachi)' : 'Pick your city (e.g. Karachi)'}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200">
                    <span className="w-7 h-7 rounded-full bg-emerald-700 text-white font-bold flex items-center justify-center shrink-0">
                      2
                    </span>
                    <span className="font-semibold text-slate-800">
                      {isUr ? 'بٹن دبائیں اور براؤزر میں Allow کریں' : 'Tap Enable & press Allow in browser'}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-3 items-end">
                  <div>
                    <label htmlFor="alert-city-select" className="block text-xs font-semibold text-slate-700 mb-1.5">
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-emerald-700" />
                        {isUr ? 'شہر منتخب کریں' : 'Select Your City'}
                      </span>
                    </label>
                    <select
                      id="alert-city-select"
                      value={selectedCity}
                      onChange={(e) => setSelectedCity(e.target.value)}
                      className="w-full h-12 px-3.5 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                    >
                      {NEWS_ALERT_CITIES.map((city) => (
                        <option key={city} value={city}>
                          {city}
                        </option>
                      ))}
                    </select>
                  </div>

                  <button
                    type="button"
                    disabled={busy || configLoading || alertsDisabled}
                    onClick={handleSubscribe}
                    className="h-12 px-6 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-55 text-white text-sm font-bold inline-flex items-center justify-center gap-2 shadow-xs transition-colors"
                  >
                    {busy || configLoading ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Bell className="w-4 h-4" />
                    )}
                    <span>
                      {isUr ? 'موبائل نیوز الرٹس آن کریں' : 'Enable Mobile News Alerts'}
                    </span>
                  </button>
                </div>

                {!configLoading && !pushConfig.configured && (
                  <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
                    <p>
                      {isUr
                        ? 'نیوز الرٹس کی سروس ابھی سیٹ اپ کے مرحلے میں ہے۔ جلد ہی یہاں سے الرٹس آن کیے جا سکیں گے۔'
                        : 'Push notifications are awaiting server key setup. Once activated by the admin, you can subscribe here with one tap.'}
                    </p>
                  </div>
                )}

                {alertsDisabled && (
                  <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-slate-100 border border-slate-200 text-slate-700 text-xs">
                    <BellOff className="w-4 h-4 shrink-0 mt-0.5" />
                    <p>
                      {isUr
                        ? 'یہ سروس ابھی عارضی طور پر بند ہے۔'
                        : 'News alerts signups are temporarily paused by the administrator.'}
                    </p>
                  </div>
                )}

                {statusError && (
                  <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                    <p>{statusError}</p>
                  </div>
                )}
              </div>
            )}

            {/* Privacy reassurance + Install App */}
            <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="inline-flex items-center gap-1.5 text-xs text-slate-600">
                <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" />
                <span>
                  {isUr
                    ? 'کوئی فون نمبر یا ای میل محفوظ نہیں کیا جاتا — صرف آپ کے منتخب شہر کے الرٹس۔'
                    : 'No phone number or email required — only city-based alert delivery.'}
                </span>
              </p>

              {!isStandalone && (installPrompt || isIos) && (
                <button
                  type="button"
                  onClick={handleInstallClick}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 text-xs font-bold shrink-0"
                >
                  {isIos ? <Smartphone className="w-3.5 h-3.5" /> : <Download className="w-3.5 h-3.5" />}
                  <span>{isUr ? 'موبائل میں انسٹال کریں' : 'Add to Home Screen'}</span>
                </button>
              )}
            </div>

            {/* iOS Add to Home Screen Guide */}
            {(showIosGuide || (isIos && !isStandalone && !isSubscribed)) && (
              <div className="p-4 rounded-xl bg-sky-50 border border-sky-200 text-sky-950 text-xs space-y-2">
                <p className="font-bold flex items-center gap-1.5">
                  <Smartphone className="w-4 h-4 text-sky-700" />
                  <span>{isUr ? 'آئی فون (iOS) پر الرٹس آن کرنے کا طریقہ' : 'How to enable alerts on iPhone / iPad'}</span>
                </p>
                <ol className="list-decimal list-inside space-y-1 text-sky-900">
                  <li>
                    {isUr ? (
                      <>
                        Safari میں نیچے <strong>Share</strong> آئیکن (<Share className="w-3 h-3 inline" />) پر ٹیپ کریں۔
                      </>
                    ) : (
                      <>
                        In Safari, tap the <strong>Share</strong> icon (<Share className="w-3 h-3 inline" />).
                      </>
                    )}
                  </li>
                  <li>
                    {isUr ? (
                      <>
                        <strong>Add to Home Screen</strong> منتخب کریں۔
                      </>
                    ) : (
                      <>
                        Select <strong>Add to Home Screen</strong> and tap Add.
                      </>
                    )}
                  </li>
                  <li>
                    {isUr
                      ? 'ہوم اسکرین پر بنے نئے آئیکن سے ایپ کھول کر Enable دبائیں۔'
                      : 'Open the new app icon from your Home Screen and tap Enable Mobile News Alerts.'}
                  </li>
                </ol>
              </div>
            )}
          </div>
        </section>

        {/* Recent Published Alerts */}
        <section className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
              <Bell className="w-4 h-4 text-emerald-700" />
              <span>{isUr ? 'تازہ ترین شائع شدہ الرٹس' : 'Recent Published Alerts'}</span>
            </h3>
            <span className="text-xs text-slate-500 font-medium">{recentAlerts.length}</span>
          </div>

          {recentAlerts.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-2">
              <BellRing className="w-8 h-8 text-slate-300 mx-auto" />
              <p className="text-sm font-semibold text-slate-700">
                {isUr ? 'ابھی تک کوئی نیوز الرٹ شائع نہیں ہوا' : 'No news alerts published yet'}
              </p>
              <p className="text-xs text-slate-500">
                {isUr
                  ? 'جب ایڈمن کوئی شہر کا الرٹ بھیجیں گے تو وہ یہاں اور آپ کے موبائل پر فوراً آئے گا۔'
                  : 'City-wise news updates sent by the admin will appear here and arrive on subscribed phones.'}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {recentAlerts.map((alert) => {
                const icon = resolveNewsAlertIcon(alert.iconUrl || siteSettings.newsAlertsIconUrl);
                const hasLink = Boolean(alert.url && alert.url.trim() && isSafeAlertTargetUrl(alert.url));
                return (
                  <article
                    key={alert.id}
                    className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 flex gap-3.5 shadow-2xs"
                  >
                    <img
                      src={icon}
                      alt={alert.title}
                      className="w-12 h-12 rounded-xl object-cover border border-slate-200 bg-white shrink-0"
                    />
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h4 className="text-sm font-bold text-slate-900">{alert.title}</h4>
                        <span className="text-[11px] font-medium text-slate-500">
                          {formatTimeAgo(alert.createdAt)}
                        </span>
                      </div>
                      <p className="text-xs sm:text-sm text-slate-600 leading-relaxed whitespace-pre-line">
                        {alert.body}
                      </p>
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md">
                          <MapPin className="w-3 h-3" />
                          <span>{alert.city}</span>
                        </span>
                        {hasLink && (
                          <a
                            href={alert.url}
                            rel={alert.url?.startsWith('https://') ? 'noopener noreferrer' : undefined}
                            target={alert.url?.startsWith('https://') ? '_blank' : undefined}
                            className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 hover:text-emerald-800 hover:underline"
                          >
                            <span>{isUr ? 'تفصیل دیکھیں' : 'Open Link'}</span>
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
