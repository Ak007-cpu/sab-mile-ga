import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Bell,
  BellRing,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  ImagePlus,
  KeyRound,
  Loader2,
  MapPin,
  RotateCcw,
  Send,
  ShieldCheck,
  Trash2,
  Upload,
  Users,
} from 'lucide-react';
import { formatTimeAgo } from '../i18n/translations';
import { auth } from '../lib/firebase';
import { uploadMarketplaceMedia } from '../lib/mediaUpload';
import {
  DEFAULT_NEWS_ALERT_ICON,
  DEFAULT_NEWS_ALERT_TITLE,
  isSafeAlertIconUrl,
  isSafeAlertTargetUrl,
  resolveNewsAlertIcon,
} from '../lib/pushAlerts';
import { copyTextToClipboard } from '../lib/shareUtils';
import {
  adminCreateNewsAlert,
  adminDeleteNewsAlert,
  adminDeletePushSubscription,
  adminSaveWebsiteSettings,
  subscribeAllPushSubscriptionsAdmin,
  subscribePublicNewsAlerts,
} from '../services/marketplaceService';
import { NEWS_ALERT_CITIES, type NewsAlert, type WebsiteSettings } from '../types/marketplace';

interface AdminNewsAlertsTabProps {
  adminUid: string;
  adminName: string;
  siteSettings: WebsiteSettings;
  notify: (msg: string, tone?: 'success' | 'error' | 'info') => void;
}

interface SubRow {
  id: string;
  city: string;
  isActive: boolean;
  endpoint: string;
}

interface PushConfigState {
  loaded: boolean;
  configured: boolean;
  publicKey: string;
}

interface GeneratedVapidKeys {
  publicKey: string;
  privateKey: string;
  subject: string;
}

const ALLOWED_SITE_SETTINGS_KEYS = [
  'siteName',
  'customLogoUrl',
  'topSliderImages',
  'heroSliderImages',
  'announcementText',
  'announcementTextUr',
  'showAnnouncement',
  'supportEmail',
  'supportPhone',
  'apkEnabled',
  'apkUrl',
  'apkVersion',
  'apkFileName',
  'apkFileSize',
  'apkReleaseNotes',
  'apkUpdatedAt',
  'demoListingsEnabled',
  'demoSeeded',
  'easypaisaTitle',
  'easypaisaNumber',
  'bankName',
  'bankAccountTitle',
  'bankAccountNumber',
  'bankIban',
  'jazzcashNumber',
  'paymentInstructions',
  'adsterraEnabled',
  'adsterraPopunderEnabled',
  'adsterraPopunderUrl',
  'adsterraSocialBarEnabled',
  'adsterraSocialBarUrl',
  'adsterraSmartlinkEnabled',
  'adsterraSmartlinkUrl',
  'infolinksEnabled',
  'infolinksPid',
  'infolinksWsid',
  'gaEnabled',
  'gaMeasurementId',
  'newsAlertsEnabled',
  'newsAlertsTitle',
  'newsAlertsIconUrl',
] as const;

function buildCleanSettingsPayload(
  current: WebsiteSettings,
  overrides: {
    newsAlertsEnabled: boolean;
    newsAlertsTitle: string;
    newsAlertsIconUrl: string;
  }
): Omit<WebsiteSettings, 'updatedAt'> {
  const source = current as unknown as Record<string, unknown>;
  const cleaned: Record<string, unknown> = {};
  for (const key of ALLOWED_SITE_SETTINGS_KEYS) {
    if (source[key] !== undefined) {
      cleaned[key] = source[key];
    }
  }
  const siteName = typeof cleaned.siteName === 'string' && cleaned.siteName.trim().length >= 2
    ? cleaned.siteName.trim().slice(0, 80)
    : 'SAB MILE GA';
  cleaned.siteName = siteName;
  cleaned.showAnnouncement = Boolean(cleaned.showAnnouncement);
  cleaned.newsAlertsEnabled = overrides.newsAlertsEnabled;
  cleaned.newsAlertsTitle = overrides.newsAlertsTitle.trim().slice(0, 80);
  cleaned.newsAlertsIconUrl = overrides.newsAlertsIconUrl.trim().slice(0, 600);
  return cleaned as unknown as Omit<WebsiteSettings, 'updatedAt'>;
}

export function AdminNewsAlertsTab({ adminUid, adminName, siteSettings, notify }: AdminNewsAlertsTabProps) {
  const [pushConfig, setPushConfig] = useState<PushConfigState>({ loaded: false, configured: false, publicKey: '' });
  const [generatedKeys, setGeneratedKeys] = useState<GeneratedVapidKeys | null>(null);
  const [generatingKeys, setGeneratingKeys] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string>('');

  const [subscribers, setSubscribers] = useState<SubRow[]>([]);
  const [alerts, setAlerts] = useState<NewsAlert[]>([]);

  // Branding state
  const [enabled, setEnabled] = useState<boolean>(siteSettings.newsAlertsEnabled !== false);
  const [channelTitle, setChannelTitle] = useState<string>(siteSettings.newsAlertsTitle || DEFAULT_NEWS_ALERT_TITLE);
  const [iconUrl, setIconUrl] = useState<string>(siteSettings.newsAlertsIconUrl || '');
  const [uploadingIcon, setUploadingIcon] = useState(false);
  const [savingBranding, setSavingBranding] = useState(false);

  // Send Alert state
  const [targetCity, setTargetCity] = useState<string>('All Pakistan');
  const [alertTitle, setAlertTitle] = useState<string>('');
  const [alertBody, setAlertBody] = useState<string>('');
  const [alertUrl, setAlertUrl] = useState<string>('/alerts');
  const [alertIconOverride, setAlertIconOverride] = useState<string>('');
  const [uploadingAlertIcon, setUploadingAlertIcon] = useState(false);
  const [sendingAlert, setSendingAlert] = useState(false);

  useEffect(() => {
    setEnabled(siteSettings.newsAlertsEnabled !== false);
    setChannelTitle(siteSettings.newsAlertsTitle || DEFAULT_NEWS_ALERT_TITLE);
    setIconUrl(siteSettings.newsAlertsIconUrl || '');
  }, [siteSettings.newsAlertsEnabled, siteSettings.newsAlertsTitle, siteSettings.newsAlertsIconUrl]);

  useEffect(() => {
    let active = true;
    fetch('/api/push/config', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : { configured: false, publicKey: '' }))
      .then((data: { configured?: boolean; publicKey?: string }) => {
        if (!active) return;
        setPushConfig({
          loaded: true,
          configured: Boolean(data.configured && data.publicKey),
          publicKey: typeof data.publicKey === 'string' ? data.publicKey : '',
        });
      })
      .catch(() => {
        if (!active) return;
        setPushConfig({ loaded: true, configured: false, publicKey: '' });
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const unsubSubs = subscribeAllPushSubscriptionsAdmin(setSubscribers);
    const unsubAlerts = subscribePublicNewsAlerts(setAlerts);
    return () => {
      unsubSubs();
      unsubAlerts();
    };
  }, []);

  const activeSubscribers = useMemo(() => subscribers.filter((s) => s.isActive), [subscribers]);

  const cityCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const s of activeSubscribers) {
      map.set(s.city, (map.get(s.city) || 0) + 1);
    }
    return map;
  }, [activeSubscribers]);

  const getReachForCity = (city: string): number => {
    if (city === 'All Pakistan') return activeSubscribers.length;
    return activeSubscribers.filter(
      (s) => s.city === 'All Pakistan' || s.city.toLowerCase() === city.toLowerCase()
    ).length;
  };

  const cityBreakdownRows = useMemo(() => {
    return Array.from(cityCounts.entries())
      .sort((a, b) => b[1] - a[1]);
  }, [cityCounts]);

  const publicAlertsUrl = useMemo(() => {
    if (typeof window === 'undefined') return '/alerts';
    return `${window.location.origin}/alerts`;
  }, []);

  const previewBrandIcon = resolveNewsAlertIcon(iconUrl);
  const previewSendIcon = resolveNewsAlertIcon(alertIconOverride || iconUrl);

  const handleCopy = async (label: string, text: string) => {
    const ok = await copyTextToClipboard(text);
    if (ok) {
      setCopiedKey(label);
      notify(`${label} copied.`, 'success');
      window.setTimeout(() => setCopiedKey((prev) => (prev === label ? '' : prev)), 2000);
    } else {
      notify('Could not copy automatically.', 'error');
    }
  };

  const handleGenerateKeys = async () => {
    const user = auth.currentUser;
    if (!user) {
      notify('Please sign in as admin first.', 'error');
      return;
    }
    setGeneratingKeys(true);
    try {
      const idToken = await user.getIdToken();
      const resp = await fetch('/api/push/generate-keys', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${idToken}`,
          'Content-Type': 'application/json',
        },
      });
      const data = (await resp.json()) as Partial<GeneratedVapidKeys> & { error?: string };
      if (!resp.ok || !data.publicKey || !data.privateKey) {
        throw new Error(data.error || 'Could not generate VAPID keys.');
      }
      setGeneratedKeys({
        publicKey: data.publicKey,
        privateKey: data.privateKey,
        subject: data.subject || 'mailto:imran007khi@gmail.com',
      });
      notify('Fresh VAPID keys generated. Copy them into Render Environment Variables.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to generate keys.', 'error');
    } finally {
      setGeneratingKeys(false);
    }
  };

  const handleUploadBrandIcon = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const input = e.target;
    const file = input.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      notify('Please choose an image file (PNG, JPG, or WebP).', 'error');
      input.value = '';
      return;
    }
    setUploadingIcon(true);
    try {
      const url = await uploadMarketplaceMedia(file, 'ads');
      setIconUrl(url);
      notify('Custom icon uploaded. Click "Save Branding" to apply it everywhere.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Icon upload failed.', 'error');
    } finally {
      setUploadingIcon(false);
      input.value = '';
    }
  };

  const handleSaveBranding = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = channelTitle.trim() || DEFAULT_NEWS_ALERT_TITLE;
    const cleanIcon = iconUrl.trim();
    if (cleanIcon && !isSafeAlertIconUrl(cleanIcon)) {
      notify('Icon URL must be an uploaded image or a valid https:// image URL.', 'error');
      return;
    }
    setSavingBranding(true);
    try {
      const payload = buildCleanSettingsPayload(siteSettings, {
        newsAlertsEnabled: enabled,
        newsAlertsTitle: cleanTitle,
        newsAlertsIconUrl: cleanIcon,
      });
      await adminSaveWebsiteSettings(payload);
      notify('News Alerts icon & branding saved!', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not save branding settings.', 'error');
    } finally {
      setSavingBranding(false);
    }
  };

  const handleUploadAlertIcon = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const input = e.target;
    const file = input.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      notify('Please choose an image file (PNG, JPG, or WebP).', 'error');
      input.value = '';
      return;
    }
    setUploadingAlertIcon(true);
    try {
      const url = await uploadMarketplaceMedia(file, 'ads');
      setAlertIconOverride(url);
      notify('One-time alert icon uploaded.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Alert icon upload failed.', 'error');
    } finally {
      setUploadingAlertIcon(false);
      input.value = '';
    }
  };

  const handleSendAlert = async (e: React.FormEvent) => {
    e.preventDefault();
    const title = alertTitle.trim();
    const body = alertBody.trim();
    const url = alertUrl.trim() || '/alerts';
    const overrideIcon = alertIconOverride.trim();

    if (title.length < 2 || title.length > 100) {
      notify('Alert title must be 2 to 100 characters.', 'error');
      return;
    }
    if (body.length < 2 || body.length > 300) {
      notify('Alert message must be 2 to 300 characters.', 'error');
      return;
    }
    if (!isSafeAlertTargetUrl(url)) {
      notify('Click link must be a relative path (like /alerts) or start with https://', 'error');
      return;
    }
    if (overrideIcon && !isSafeAlertIconUrl(overrideIcon)) {
      notify('Alert icon must be an uploaded image or https:// URL.', 'error');
      return;
    }

    const user = auth.currentUser;
    if (!user) {
      notify('Please sign in as admin first.', 'error');
      return;
    }

    setSendingAlert(true);
    try {
      const idToken = await user.getIdToken();
      const resp = await fetch('/api/push/send', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${idToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          city: targetCity,
          title,
          body,
          url,
          iconUrl: overrideIcon || iconUrl.trim() || '',
        }),
      });
      const result = (await resp.json()) as {
        ok?: boolean;
        error?: string;
        totalTargeted?: number;
        sent?: number;
        failed?: number;
        expiredIds?: string[];
        iconUsed?: string;
      };
      if (!resp.ok || !result.ok) {
        throw new Error(result.error || 'Failed to send news alert.');
      }

      const sentCount = Number(result.sent) || 0;
      const failedCount = Number(result.failed) || 0;

      await adminCreateNewsAlert(adminUid, adminName, {
        title,
        body,
        city: targetCity,
        url,
        iconUrl: overrideIcon || iconUrl.trim() || undefined,
        sentCount,
        failedCount,
      });

      const expired = Array.isArray(result.expiredIds) ? result.expiredIds : [];
      if (expired.length > 0) {
        await Promise.allSettled(expired.map((id) => adminDeletePushSubscription(id)));
      }

      setAlertTitle('');
      setAlertBody('');
      setAlertUrl('/alerts');
      setAlertIconOverride('');
      notify(
        `Alert published to ${targetCity}: ${sentCount} delivered${failedCount > 0 ? `, ${failedCount} failed` : ''}${
          expired.length > 0 ? ` (${expired.length} expired cleaned)` : ''
        }.`,
        'success'
      );
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not send alert.', 'error');
    } finally {
      setSendingAlert(false);
    }
  };

  const handleDeleteAlert = async (alertId: string) => {
    try {
      await adminDeleteNewsAlert(adminUid, adminName, alertId);
      notify('Alert removed from history.', 'info');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not delete alert.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Overview Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-5 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-slate-500 font-medium">Active Subscribers</p>
            <p className="text-2xl font-extrabold text-slate-900">{activeSubscribers.length}</p>
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-5 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-sky-50 text-sky-700 flex items-center justify-center shrink-0">
            <MapPin className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-slate-500 font-medium">Active Cities</p>
            <p className="text-2xl font-extrabold text-slate-900">{cityBreakdownRows.length}</p>
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-5 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
            <BellRing className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-slate-500 font-medium">Alerts Sent</p>
            <p className="text-2xl font-extrabold text-slate-900">{alerts.length}</p>
          </div>
        </div>
      </div>

      {/* Card 1: Server Setup Status & Generate VAPID Keys */}
      <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-emerald-700" />
              <span>1. Web Push Server Setup (VAPID Keys)</span>
            </h2>
            <p className="text-xs text-slate-600">
              Isolated from Adsterra &amp; main site service worker (scoped strictly to <code className="px-1 py-0.5 rounded bg-slate-100">/alerts</code>).
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {pushConfig.loaded ? (
              pushConfig.configured ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Live &amp; Configured
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold">
                  <AlertCircle className="w-3.5 h-3.5" />
                  Keys Not Set
                </span>
              )
            ) : (
              <Loader2 className="w-4 h-4 animate-spin text-slate-400" />
            )}
            <button
              type="button"
              disabled={generatingKeys}
              onClick={handleGenerateKeys}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white text-xs font-semibold"
            >
              {generatingKeys ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <KeyRound className="w-3.5 h-3.5" />}
              <span>Generate VAPID Keys</span>
            </button>
          </div>
        </div>

        {generatedKeys && (
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
            <p className="text-xs font-semibold text-slate-800 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-700" />
              <span>Copy these 3 Environment Variables into Render → Environment (never commit private key to GitHub):</span>
            </p>
            {(
              [
                { name: 'VAPID_PUBLIC_KEY', val: generatedKeys.publicKey },
                { name: 'VAPID_PRIVATE_KEY', val: generatedKeys.privateKey },
                { name: 'VAPID_SUBJECT', val: generatedKeys.subject },
              ] as const
            ).map((row) => (
              <div key={row.name} className="grid grid-cols-1 sm:grid-cols-[170px_1fr_auto] gap-2 items-center">
                <span className="text-xs font-mono font-bold text-slate-700">{row.name}</span>
                <input
                  type="text"
                  readOnly
                  value={row.val}
                  className="w-full px-3 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-lg text-slate-800"
                />
                <button
                  type="button"
                  onClick={() => handleCopy(row.name, row.val)}
                  className="inline-flex items-center justify-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-xs font-semibold text-slate-700"
                >
                  {copiedKey === row.name ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>Copy</span>
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Card 2: Custom Icon Upload & Channel Branding */}
      <section className="bg-white border border-slate-200 rounded-2xl p-6">
        <form onSubmit={handleSaveBranding} className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <ImagePlus className="w-4 h-4 text-emerald-700" />
                <span>2. Custom Icon &amp; Branding (/alerts)</span>
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                Upload your own icon — it appears on the /alerts page, mobile home screen shortcut, and every notification.
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => handleCopy('Alerts URL', publicAlertsUrl)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700"
              >
                {copiedKey === 'Alerts URL' ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
                <span>Copy /alerts Link</span>
              </button>
              <a
                href="/alerts"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-xs font-semibold text-emerald-800"
              >
                <span>Open</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-6 items-start">
            <div className="space-y-4">
              {/* Icon Upload Box */}
              <div className="flex flex-wrap items-center gap-4 p-4 rounded-xl bg-slate-50 border border-slate-200">
                <img
                  src={previewBrandIcon}
                  alt="Custom Alerts Icon"
                  className="w-16 h-16 rounded-2xl object-cover border border-slate-200 bg-white shadow-2xs"
                />
                <div className="space-y-2 min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold cursor-pointer transition-colors">
                      {uploadingIcon ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                      <span>{iconUrl ? 'Change Icon' : 'Upload My Icon'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleUploadBrandIcon}
                        disabled={uploadingIcon}
                        className="sr-only"
                      />
                    </label>
                    {iconUrl && (
                      <button
                        type="button"
                        onClick={() => setIconUrl('')}
                        className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-xs font-semibold text-slate-700"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Reset Default</span>
                      </button>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-500">
                    Recommended: square PNG or JPG (512×512). Stored persistently so it stays after every deploy.
                  </p>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Channel Title</label>
                <input
                  type="text"
                  maxLength={80}
                  value={channelTitle}
                  onChange={(e) => setChannelTitle(e.target.value)}
                  placeholder="SAB MILE GA News Alerts"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>

              <label className="inline-flex items-center gap-2.5 text-xs font-semibold text-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={enabled}
                  onChange={(e) => setEnabled(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 text-emerald-700 focus:ring-emerald-600"
                />
                <span>Enable public News Alerts signups on /alerts</span>
              </label>

              <div>
                <button
                  type="submit"
                  disabled={savingBranding || uploadingIcon}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white text-xs font-bold"
                >
                  {savingBranding ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                  <span>Save Branding &amp; Icon</span>
                </button>
              </div>
            </div>

            {/* Live Icon Preview */}
            <div className="p-4 rounded-2xl bg-slate-900 text-white space-y-3">
              <p className="text-[11px] uppercase tracking-wider text-slate-400 font-bold">
                Live Mobile Preview
              </p>
              <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-800/90 border border-slate-700">
                <img
                  src={previewBrandIcon}
                  alt="Preview icon"
                  className="w-11 h-11 rounded-xl object-cover bg-white shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-bold text-white truncate">{channelTitle || DEFAULT_NEWS_ALERT_TITLE}</p>
                    <span className="text-[10px] text-slate-400 shrink-0">now</span>
                  </div>
                  <p className="text-[11px] text-slate-300 truncate">Your city update will appear with this icon.</p>
                </div>
              </div>
              <div className="flex items-center gap-4 pt-1">
                <div className="flex flex-col items-center gap-1">
                  <img
                    src={previewBrandIcon}
                    alt="Home screen icon"
                    className="w-12 h-12 rounded-2xl object-cover bg-white border border-slate-700"
                  />
                  <span className="text-[10px] text-slate-400">App Icon</span>
                </div>
                <div className="flex flex-col items-center gap-1">
                  <img
                    src={previewBrandIcon}
                    alt="Circular badge icon"
                    className="w-12 h-12 rounded-full object-cover bg-white border border-slate-700"
                  />
                  <span className="text-[10px] text-slate-400">Badge</span>
                </div>
              </div>
            </div>
          </div>
        </form>
      </section>

      {/* Card 3: Send City-Wise News Alert */}
      <section className="bg-white border border-slate-200 rounded-2xl p-6">
        <form onSubmit={handleSendAlert} className="space-y-5">
          <div>
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Send className="w-4 h-4 text-emerald-700" />
              <span>3. Send City-Wise News Alert</span>
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Choose a city (or All Pakistan) and deliver an instant push notification to subscribed phones.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-6 items-start">
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Target City</label>
                  <select
                    value={targetCity}
                    onChange={(e) => setTargetCity(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  >
                    {NEWS_ALERT_CITIES.map((city) => (
                      <option key={city} value={city}>
                        {city} ({getReachForCity(city)} active)
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Click Link (Optional)</label>
                  <input
                    type="text"
                    maxLength={600}
                    value={alertUrl}
                    onChange={(e) => setAlertUrl(e.target.value)}
                    placeholder="/alerts or https://sabmilega.live/..."
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Alert Title ({alertTitle.length}/100)
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={100}
                  value={alertTitle}
                  onChange={(e) => setAlertTitle(e.target.value)}
                  placeholder="e.g., Karachi Breaking Update"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Message ({alertBody.length}/300)
                </label>
                <textarea
                  rows={3}
                  required
                  minLength={2}
                  maxLength={300}
                  value={alertBody}
                  onChange={(e) => setAlertBody(e.target.value)}
                  placeholder="Write a short, clear update for subscribers..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>

              {/* Optional Per-Alert Icon Override */}
              <div className="flex flex-wrap items-center gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200">
                <img
                  src={previewSendIcon}
                  alt="Alert icon"
                  className="w-10 h-10 rounded-lg object-cover border border-slate-200 bg-white"
                />
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold text-slate-800">
                    {alertIconOverride ? 'Using custom icon for this alert only' : 'Using your default channel icon'}
                  </p>
                  <p className="text-[11px] text-slate-500">Optional: upload a different icon for just this notification.</p>
                </div>
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-xs font-semibold text-slate-700 cursor-pointer">
                  {uploadingAlertIcon ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                  <span>Override Icon</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleUploadAlertIcon}
                    disabled={uploadingAlertIcon}
                    className="sr-only"
                  />
                </label>
                {alertIconOverride && (
                  <button
                    type="button"
                    onClick={() => setAlertIconOverride('')}
                    className="text-xs font-semibold text-rose-700 hover:underline"
                  >
                    Remove
                  </button>
                )}
              </div>

              <button
                type="submit"
                disabled={sendingAlert || uploadingAlertIcon || !pushConfig.configured}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-55 text-white text-sm font-bold"
              >
                {sendingAlert ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                <span>
                  Send Alert Now ({getReachForCity(targetCity)} {targetCity === 'All Pakistan' ? 'devices' : 'reached'})
                </span>
              </button>
              {!pushConfig.configured && (
                <p className="text-xs text-amber-800">
                  Set <code className="px-1 bg-amber-50 rounded">VAPID_PUBLIC_KEY</code> and{' '}
                  <code className="px-1 bg-amber-50 rounded">VAPID_PRIVATE_KEY</code> on the server first to enable sending.
                </p>
              )}
            </div>

            {/* Live Notification Preview */}
            <div className="p-4 rounded-2xl bg-slate-100 border border-slate-200 space-y-2.5">
              <p className="text-[11px] uppercase tracking-wider text-slate-500 font-bold">
                Notification Preview · {targetCity}
              </p>
              <div className="p-3.5 rounded-xl bg-white border border-slate-200 shadow-sm flex items-start gap-3">
                <img
                  src={previewSendIcon}
                  alt="Send preview"
                  className="w-11 h-11 rounded-xl object-cover border border-slate-100 shrink-0"
                />
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-bold text-slate-900 truncate">
                      {alertTitle.trim() || 'Breaking News Title'}
                    </p>
                    <span className="text-[10px] text-slate-400 shrink-0">now</span>
                  </div>
                  <p className="text-[11px] text-slate-600 line-clamp-3 whitespace-pre-line">
                    {alertBody.trim() || 'Your news update message will display here on mobile phones.'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </form>
      </section>

      {/* Card 4: City Breakdown + Sent Alerts History */}
      <div className="grid grid-cols-1 lg:grid-cols-[320px_1fr] gap-6">
        {/* City Breakdown */}
        <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <MapPin className="w-4 h-4 text-emerald-700" />
              <span>Subscribers by City</span>
            </h3>
            <span className="text-xs font-semibold text-slate-500">{activeSubscribers.length} total</span>
          </div>
          {cityBreakdownRows.length === 0 ? (
            <p className="p-5 text-xs text-slate-500">No active subscribers yet. Share /alerts to collect opt-ins.</p>
          ) : (
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 border-b border-slate-100">
                <tr>
                  <th className="py-2.5 px-4 font-semibold">City</th>
                  <th className="py-2.5 px-4 font-semibold text-right">Active</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {cityBreakdownRows.map(([city, count]) => (
                  <tr key={city}>
                    <td className="py-2.5 px-4 font-medium text-slate-800">{city}</td>
                    <td className="py-2.5 px-4 text-right font-bold text-emerald-700">{count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>

        {/* Sent Alerts History */}
        <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Bell className="w-4 h-4 text-emerald-700" />
              <span>Sent Alerts History</span>
            </h3>
            <span className="text-xs font-semibold text-slate-500">{alerts.length}</span>
          </div>
          {alerts.length === 0 ? (
            <p className="p-5 text-xs text-slate-500">No alerts sent yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-600 border-b border-slate-100">
                  <tr>
                    <th className="py-2.5 px-4 font-semibold">Alert</th>
                    <th className="py-2.5 px-4 font-semibold">City</th>
                    <th className="py-2.5 px-4 font-semibold text-right">Delivered</th>
                    <th className="py-2.5 px-4 font-semibold text-right">Time</th>
                    <th className="py-2.5 px-4 font-semibold text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {alerts.map((item) => (
                    <tr key={item.id} className="align-top">
                      <td className="py-3 px-4">
                        <div className="flex items-start gap-2.5">
                          <img
                            src={resolveNewsAlertIcon(item.iconUrl || iconUrl || DEFAULT_NEWS_ALERT_ICON)}
                            alt={item.title}
                            className="w-8 h-8 rounded-lg object-cover border border-slate-200 shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="font-bold text-slate-900">{item.title}</p>
                            <p className="text-[11px] text-slate-500 line-clamp-2">{item.body}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 font-medium text-slate-700 whitespace-nowrap">{item.city}</td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <span className="font-bold text-emerald-700">{item.sentCount}</span>
                        {item.failedCount > 0 && (
                          <span className="text-rose-600 ml-1">({item.failedCount} failed)</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right text-slate-500 whitespace-nowrap">
                        {formatTimeAgo(item.createdAt)}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => handleDeleteAlert(item.id)}
                          aria-label="Delete alert"
                          className="p-1.5 rounded-lg text-slate-500 hover:text-rose-700 hover:bg-rose-50"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
