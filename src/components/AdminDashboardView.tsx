import { useEffect, useMemo, useState } from 'react';
import { GoogleAuthProvider, signInWithEmailAndPassword, signInWithPopup } from 'firebase/auth';
import {
  Activity,
  AlertTriangle,
  Ban,
  BarChart3,
  Check,
  CheckCircle2,
  Copy,
  Crown,
  Database,
  Download,
  Edit3,
  ExternalLink,
  Eye,
  FolderKanban,
  ImagePlus,
  LayoutDashboard,
  Link2,
  Loader2,
  Megaphone,
  Plus,
  RotateCcw,
  Search,
  Share2,
  Shield,
  Smartphone,
  Star,
  Trash2,
  Upload,
  UserCheck,
  Users,
  Video,
  X,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { DEFAULT_CATEGORIES, PAKISTAN_CITIES } from '../data/categoriesAndCities';
import type { AdDetails } from '../data/categorySpecs';
import { formatPKR, formatTimeAgo } from '../i18n/translations';
import {
  getApkAnchorProps,
  getLocalApkFilename,
  isLocalServerApkUrl,
  isSafeApkUrl,
  isSafeLogoUrl,
  normalizeApkDownloadUrl,
  sanitizeApkFileName,
} from '../lib/apkUtils';
import { auth } from '../lib/firebase';
import { deleteAdminApkFile, uploadAdminApk, uploadMarketplaceMedia } from '../lib/mediaUpload';
import { copyTextToClipboard, getAdShareUrl, getWhatsAppShareUrl } from '../lib/shareUtils';
import { BrandLogo } from './BrandLogo';
import { CategorySpecsFields, sanitizeAdDetails } from './CategorySpecsFields';
import { AdminDemoTab } from './AdminDemoTab';
import { AdminPaidFeaturedTab } from './AdminPaidFeaturedTab';
import { AdminSliderImagesCard } from './AdminSliderImagesCard';
import { isValidGaMeasurementId, normalizeGaMeasurementId } from './GoogleAnalyticsManager';
import {
  adminDeleteBanner,
  adminDeleteCategory,
  adminModerateAd,
  adminSaveBanner,
  adminSaveCategory,
  adminSaveWebsiteSettings,
  adminSetUserStatus,
  adminToggleFeatured,
  adminUpdateAdFull,
  adminUpdateReport,
  createAdvertisement,
  deleteAdvertisement,
  getPakistanDateKey,
  grantAdminRole,
  listAdmins,
  logActivity,
  revokeAdminRole,
  subscribeActivityAdmin,
  subscribeAllAdsAdmin,
  subscribeAllBannersAdmin,
  subscribeAllCategoriesAdmin,
  subscribeAllDemoAdsAdmin,
  subscribeAllPaidFeaturedAdsAdmin,
  subscribeAllUsersAdmin,
  subscribeReportsAdmin,
  subscribeVisitorStatsAdmin,
} from '../services/marketplaceService';
import {
  BOOTSTRAP_ADMIN_EMAIL,
  FIELD_LIMITS,
  type ActivityLog,
  type AdminRole,
  type AdStatus,
  type Advertisement,
  type Banner,
  type Category,
  type DemoAdvertisement,
  type PaidFeaturedAd,
  type Report,
  type SiteStat,
  type UserPublic,
} from '../types/marketplace';

type AdminTab = 'overview' | 'ads' | 'paid' | 'demo' | 'users' | 'categories' | 'reports' | 'banners' | 'apk';

export function AdminDashboardView() {
  const { authReady, firebaseUser, userProfile, isAdmin, siteSettings, handleLogout, refreshProfile, notify } = useApp();
  const [tab, setTab] = useState<AdminTab>('overview');

  // Admin Login Form state (separate portal login)
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState('');

  // Admin Data Streams
  const [allAds, setAllAds] = useState<Advertisement[]>([]);
  const [allPaidAds, setAllPaidAds] = useState<PaidFeaturedAd[]>([]);
  const [allDemoAds, setAllDemoAds] = useState<DemoAdvertisement[]>([]);
  const [allUsers, setAllUsers] = useState<UserPublic[]>([]);
  const [adminCats, setAdminCats] = useState<Category[]>([]);
  const [reports, setReports] = useState<Report[]>([]);
  const [banners, setBanners] = useState<Banner[]>([]);
  const [activityLogs, setActivityLogs] = useState<ActivityLog[]>([]);
  const [adminsList, setAdminsList] = useState<AdminRole[]>([]);
  const [visitorStats, setVisitorStats] = useState<SiteStat[]>([]);

  // Filters & Modals
  const [adSearch, setAdSearch] = useState('');
  const [adStatusFilter, setAdStatusFilter] = useState<'all' | AdStatus>('all');
  const [userSearch, setUserSearch] = useState('');
  const [inspectUser, setInspectUser] = useState<UserPublic | null>(null);
  const [rejectModalAd, setRejectModalAd] = useState<Advertisement | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [editAdModal, setEditAdModal] = useState<Advertisement | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editPrice, setEditPrice] = useState('');
  const [editStatus, setEditStatus] = useState<AdStatus>('approved');

  // Category Form
  const [catName, setCatName] = useState('');
  const [catNameUr, setCatNameUr] = useState('');
  const [catIcon, setCatIcon] = useState('Package');
  const [catSubs, setCatSubs] = useState('');
  const [catOrder, setCatOrder] = useState('16');
  const [editingCatId, setEditingCatId] = useState<string | null>(null);

  // Banner & Settings Form
  const [bannerTitle, setBannerTitle] = useState('');
  const [bannerTitleUr, setBannerTitleUr] = useState('');
  const [bannerSub, setBannerSub] = useState('');
  const [bannerSubUr, setBannerSubUr] = useState('');
  const [bannerCta, setBannerCta] = useState('Browse Ads');
  const [bannerCtaUr, setBannerCtaUr] = useState('اشتہارات دیکھیں');
  const [bannerImageUrl, setBannerImageUrl] = useState('');
  const [bannerExternalUrl, setBannerExternalUrl] = useState('');
  const [bannerImgUploading, setBannerImgUploading] = useState(false);
  const [announcementText, setAnnouncementText] = useState(siteSettings.announcementText || '');
  const [announcementTextUr, setAnnouncementTextUr] = useState(siteSettings.announcementTextUr || '');
  const [showAnnouncement, setShowAnnouncement] = useState(siteSettings.showAnnouncement);
  const [supportEmail, setSupportEmail] = useState(siteSettings.supportEmail || 'imran007khi@gmail.com');
  const [supportPhone, setSupportPhone] = useState(siteSettings.supportPhone || '03312268497');

  // Admin Sponsored / Partner Ad Publisher Modal
  const [partnerModalOpen, setPartnerModalOpen] = useState(false);
  const [partnerSellerName, setPartnerSellerName] = useState('');
  const [partnerTitle, setPartnerTitle] = useState('');
  const [partnerCategoryId, setPartnerCategoryId] = useState(DEFAULT_CATEGORIES[0].id);
  const [partnerSubcategory, setPartnerSubcategory] = useState(DEFAULT_CATEGORIES[0].subcategories[0]);
  const [partnerCondition, setPartnerCondition] = useState<'New' | 'Used'>('New');
  const [partnerPrice, setPartnerPrice] = useState('');
  const [partnerNegotiable, setPartnerNegotiable] = useState(true);
  const [partnerCity, setPartnerCity] = useState(PAKISTAN_CITIES[0].name);
  const [partnerArea, setPartnerArea] = useState(PAKISTAN_CITIES[0].areas[0]);
  const [partnerPhone, setPartnerPhone] = useState('03312268497');
  const [partnerDesc, setPartnerDesc] = useState('');
  const [partnerExternalUrl, setPartnerExternalUrl] = useState('');
  const [partnerImageInput, setPartnerImageInput] = useState('');
  const [partnerImages, setPartnerImages] = useState<string[]>([]);
  const [partnerVideoUrl, setPartnerVideoUrl] = useState('');
  const [partnerVideoUploading, setPartnerVideoUploading] = useState(false);
  const [partnerDetails, setPartnerDetails] = useState<AdDetails>({});
  const [partnerFeatured, setPartnerFeatured] = useState(true);
  const [partnerUploading, setPartnerUploading] = useState(false);
  const [partnerSubmitting, setPartnerSubmitting] = useState(false);

  // Adsterra & Infolinks Monetization Settings
  const [adsterraEnabled, setAdsterraEnabled] = useState(siteSettings.adsterraEnabled !== false);
  const [adsterraPopunderEnabled, setAdsterraPopunderEnabled] = useState(siteSettings.adsterraPopunderEnabled === true);
  const [adsterraPopunderUrl, setAdsterraPopunderUrl] = useState(
    siteSettings.adsterraPopunderUrl ?? 'https://abscloud.org/1/5eeac2774631944f269b5872d10bca9a'
  );
  const [adsterraSocialBarEnabled, setAdsterraSocialBarEnabled] = useState(
    siteSettings.adsterraSocialBarEnabled !== false
  );
  const [adsterraSocialBarUrl, setAdsterraSocialBarUrl] = useState(
    siteSettings.adsterraSocialBarUrl ?? 'https://bauval.org/14/ee4d2d7e334504e53d699387123c3f5a'
  );
  const [adsterraSmartlinkEnabled, setAdsterraSmartlinkEnabled] = useState(
    siteSettings.adsterraSmartlinkEnabled !== false
  );
  const [adsterraSmartlinkUrl, setAdsterraSmartlinkUrl] = useState(
    siteSettings.adsterraSmartlinkUrl ?? 'https://araplhn.org/4/135f8fd934759ed5657e3ed9c864c3d6'
  );
  const [infolinksEnabled, setInfolinksEnabled] = useState(siteSettings.infolinksEnabled !== false);
  const [infolinksPid, setInfolinksPid] = useState(siteSettings.infolinksPid ?? '3450798');
  const [infolinksWsid, setInfolinksWsid] = useState(siteSettings.infolinksWsid ?? '0');
  const [savingAdsterra, setSavingAdsterra] = useState(false);

  // Google Analytics (GA4) Settings
  const [gaEnabled, setGaEnabled] = useState(siteSettings.gaEnabled === true);
  const [gaMeasurementId, setGaMeasurementId] = useState(siteSettings.gaMeasurementId || '');
  const [savingGa, setSavingGa] = useState(false);

  // Website Brand Logo Form
  const [customLogoUrl, setCustomLogoUrl] = useState(siteSettings.customLogoUrl || '');
  const [logoUploading, setLogoUploading] = useState(false);
  const [savingLogo, setSavingLogo] = useState(false);

  // Android APK Management Form
  const [apkEnabled, setApkEnabled] = useState(Boolean(siteSettings.apkEnabled));
  const [apkUrl, setApkUrl] = useState(siteSettings.apkUrl || '');
  const [apkVersion, setApkVersion] = useState(siteSettings.apkVersion || 'v1.0.0');
  const [apkFileName, setApkFileName] = useState(siteSettings.apkFileName || 'SAB-MILE-GA.apk');
  const [apkFileSize, setApkFileSize] = useState(siteSettings.apkFileSize || '');
  const [apkReleaseNotes, setApkReleaseNotes] = useState(siteSettings.apkReleaseNotes || '');
  const [apkUploading, setApkUploading] = useState(false);
  const [apkProgress, setApkProgress] = useState(0);
  const [apkServerStatus, setApkServerStatus] = useState<{
    state: 'idle' | 'checking' | 'ok' | 'missing' | 'external';
    sizeLabel?: string;
  }>({ state: 'idle' });

  // Keep settings form synchronized when live Firestore settings load or update
  useEffect(() => {
    setAnnouncementText(siteSettings.announcementText || '');
    setAnnouncementTextUr(siteSettings.announcementTextUr || '');
    setShowAnnouncement(Boolean(siteSettings.showAnnouncement));
    setSupportEmail(siteSettings.supportEmail || 'imran007khi@gmail.com');
    setSupportPhone(siteSettings.supportPhone || '03312268497');
    setCustomLogoUrl(siteSettings.customLogoUrl || '');
    setAdsterraEnabled(siteSettings.adsterraEnabled !== false);
    setAdsterraPopunderEnabled(siteSettings.adsterraPopunderEnabled === true);
    setAdsterraPopunderUrl(
      siteSettings.adsterraPopunderUrl ?? 'https://abscloud.org/1/5eeac2774631944f269b5872d10bca9a'
    );
    setAdsterraSocialBarEnabled(siteSettings.adsterraSocialBarEnabled !== false);
    setAdsterraSocialBarUrl(
      siteSettings.adsterraSocialBarUrl ?? 'https://bauval.org/14/ee4d2d7e334504e53d699387123c3f5a'
    );
    setAdsterraSmartlinkEnabled(siteSettings.adsterraSmartlinkEnabled !== false);
    setAdsterraSmartlinkUrl(
      siteSettings.adsterraSmartlinkUrl ?? 'https://araplhn.org/4/135f8fd934759ed5657e3ed9c864c3d6'
    );
    setInfolinksEnabled(siteSettings.infolinksEnabled !== false);
    setInfolinksPid(siteSettings.infolinksPid ?? '3450798');
    setInfolinksWsid(siteSettings.infolinksWsid ?? '0');
    setGaEnabled(siteSettings.gaEnabled === true);
    setGaMeasurementId(siteSettings.gaMeasurementId || '');
    setApkEnabled(Boolean(siteSettings.apkEnabled));
    setApkUrl(siteSettings.apkUrl || '');
    setApkVersion(siteSettings.apkVersion || 'v1.0.0');
    setApkFileName(siteSettings.apkFileName || 'SAB-MILE-GA.apk');
    setApkFileSize(siteSettings.apkFileSize || '');
    setApkReleaseNotes(siteSettings.apkReleaseNotes || '');
  }, [siteSettings]);

  // Verify whether a server-stored APK file actually exists on this server's disk
  useEffect(() => {
    const trimmed = apkUrl.trim();
    if (!trimmed) {
      setApkServerStatus({ state: 'idle' });
      return;
    }
    if (!isLocalServerApkUrl(trimmed)) {
      setApkServerStatus({ state: isSafeApkUrl(trimmed) ? 'external' : 'idle' });
      return;
    }
    const storedFile = getLocalApkFilename(trimmed);
    if (!storedFile) {
      setApkServerStatus({ state: 'missing' });
      return;
    }
    let cancelled = false;
    setApkServerStatus({ state: 'checking' });
    fetch(`/api/apk/exists/${encodeURIComponent(storedFile)}`, { cache: 'no-store' })
      .then((res) => res.json())
      .then((data: { exists?: boolean; sizeLabel?: string }) => {
        if (cancelled) return;
        if (data?.exists) {
          setApkServerStatus({ state: 'ok', sizeLabel: data.sizeLabel });
        } else {
          setApkServerStatus({ state: 'missing' });
        }
      })
      .catch(() => {
        if (!cancelled) setApkServerStatus({ state: 'missing' });
      });
    return () => {
      cancelled = true;
    };
  }, [apkUrl, tab]);

  // Subscribe only when verified Admin
  useEffect(() => {
    if (!authReady || !firebaseUser || !isAdmin) return;
    const u1 = subscribeAllAdsAdmin(setAllAds);
    const uPaid = subscribeAllPaidFeaturedAdsAdmin(setAllPaidAds);
    const uDemo = subscribeAllDemoAdsAdmin(setAllDemoAds);
    const u2 = subscribeAllUsersAdmin(setAllUsers);
    const u3 = subscribeAllCategoriesAdmin(setAdminCats);
    const u4 = subscribeReportsAdmin(setReports);
    const u5 = subscribeAllBannersAdmin(setBanners);
    const u6 = subscribeActivityAdmin(setActivityLogs);
    const u7 = subscribeVisitorStatsAdmin(setVisitorStats);
    listAdmins().then(setAdminsList);
    return () => {
      u1();
      uPaid();
      uDemo();
      u2();
      u3();
      u4();
      u5();
      u6();
      u7();
    };
  }, [authReady, firebaseUser, isAdmin]);

  const visitorMetrics = useMemo(() => {
    const todayKey = getPakistanDateKey();
    const statMap = new Map<string, number>();
    for (const item of visitorStats) {
      statMap.set(item.id, item.count || 0);
    }

    const days: Array<{ dateKey: string; label: string; count: number }> = [];
    const now = new Date();
    for (let offset = 6; offset >= 0; offset--) {
      const d = new Date(now.getTime() - offset * 24 * 60 * 60 * 1000);
      const key = getPakistanDateKey(d);
      const shortLabel = new Intl.DateTimeFormat('en-PK', {
        timeZone: 'Asia/Karachi',
        month: 'short',
        day: 'numeric',
      }).format(d);
      days.push({
        dateKey: key,
        label: offset === 0 ? `${shortLabel} (Today)` : shortLabel,
        count: statMap.get(key) ?? 0,
      });
    }

    const totalVisits = statMap.get('total') ?? 0;
    const todayVisits = statMap.get(todayKey) ?? 0;
    const last7DaysVisits = days.reduce((sum, day) => sum + day.count, 0);
    const maxDailyCount = Math.max(1, ...days.map((day) => day.count));
    const totalAdViews = allAds.reduce((sum, ad) => sum + (ad.viewsCount || 0), 0);

    return {
      totalVisits,
      todayVisits,
      last7DaysVisits,
      totalAdViews,
      maxDailyCount,
      days,
    };
  }, [visitorStats, allAds]);

  const stats = useMemo(() => {
    return {
      totalUsers: allUsers.length,
      totalAds: allAds.length,
      pendingAds: allAds.filter((a) => a.status === 'pending').length,
      approvedAds: allAds.filter((a) => a.status === 'approved').length,
      rejectedAds: allAds.filter((a) => a.status === 'rejected').length,
      reportedAds: reports.filter((r) => r.status === 'open').length,
      totalCategories: adminCats.length > 0 ? adminCats.length : DEFAULT_CATEGORIES.length,
    };
  }, [allUsers, allAds, reports, adminCats]);

  const filteredAds = useMemo(() => {
    const q = adSearch.trim().toLowerCase();
    return allAds
      .filter((a) => {
        if (adStatusFilter !== 'all' && a.status !== adStatusFilter) return false;
        if (q) {
          const hay = `${a.id} ${a.title} ${a.ownerName} ${a.city} ${a.categoryName}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const aTime = (a.createdAt as { toMillis?: () => number })?.toMillis?.() ?? 0;
        const bTime = (b.createdAt as { toMillis?: () => number })?.toMillis?.() ?? 0;
        return bTime - aTime;
      });
  }, [allAds, adSearch, adStatusFilter]);

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    return allUsers.filter((u) => {
      if (!q) return true;
      return `${u.uid} ${u.displayName} ${u.city || ''}`.toLowerCase().includes(q);
    });
  }, [allUsers, userSearch]);

  const handleAdminGoogleLogin = async () => {
    setLoginError('');
    setLoginLoading(true);
    try {
      await signInWithPopup(auth, new GoogleAuthProvider());
      await refreshProfile();
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : 'Admin sign-in failed.');
    } finally {
      setLoginLoading(false);
    }
  };

  const handleAdminEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    setLoginLoading(true);
    try {
      await signInWithEmailAndPassword(auth, adminEmail.trim(), adminPassword);
      await refreshProfile();
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : 'Invalid administrator credentials.');
    } finally {
      setLoginLoading(false);
    }
  };

  // Dedicated Separate Admin Security Portal Gate
  if (!authReady) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center text-sm text-slate-500">
        Verifying administrator session...
      </div>
    );
  }

  if (!firebaseUser || !isAdmin) {
    return (
      <div className="max-w-md mx-auto px-4 py-14">
        <div className="bg-white border border-slate-200 rounded-2xl p-8 space-y-5">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-slate-900 text-white flex items-center justify-center">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-slate-900">Admin Security Portal</h1>
              <p className="text-xs text-slate-500">Restricted role-based control center</p>
            </div>
          </div>

          {firebaseUser && !isAdmin ? (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 text-xs space-y-1">
                <p className="font-bold">Access Denied: Administrator Privileges Required</p>
                <p>
                  Signed in as <span className="font-semibold">{firebaseUser.email || firebaseUser.phoneNumber}</span>, which
                  does not have an administrator role in Firestore.
                </p>
                <p className="pt-1 text-rose-700">
                  Authorized admin account: {BOOTSTRAP_ADMIN_EMAIL} (or UID added to /admins collection).
                </p>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="w-full py-2.5 rounded-lg border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Sign Out &amp; Switch Account
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {loginError && (
                <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs">
                  {loginError}
                </div>
              )}

              <button
                type="button"
                disabled={loginLoading}
                onClick={handleAdminGoogleLogin}
                className="w-full py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold transition-colors disabled:opacity-60"
              >
                {loginLoading ? 'Authenticating...' : 'Admin Sign In with Google'}
              </button>

              <div className="relative text-center">
                <span className="text-[11px] text-slate-400 bg-white px-2 relative z-10">or Admin Email</span>
                <div className="border-t border-slate-200 absolute inset-x-0 top-1/2" />
              </div>

              <form onSubmit={handleAdminEmailLogin} className="space-y-3">
                <input
                  type="email"
                  required
                  value={adminEmail}
                  onChange={(e) => setAdminEmail(e.target.value)}
                  placeholder="Admin email"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg"
                />
                <input
                  type="password"
                  required
                  value={adminPassword}
                  onChange={(e) => setAdminPassword(e.target.value)}
                  placeholder="Password"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg"
                />
                <button
                  type="submit"
                  disabled={loginLoading}
                  className="w-full py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-900 text-sm font-semibold"
                >
                  Sign In to Admin Panel
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    );
  }

  const adminName = userProfile?.displayName || firebaseUser.email || 'Administrator';

  const handleSyncDefaultCategories = async () => {
    try {
      for (const cat of DEFAULT_CATEGORIES) {
        await adminSaveCategory(cat, true);
      }
      notify(`All ${DEFAULT_CATEGORIES.length} default categories synced to Firestore.`, 'success');
    } catch {
      notify('Failed to sync categories.', 'error');
    }
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    const id =
      editingCatId ||
      catName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
    if (!id) return;
    try {
      await adminSaveCategory(
        {
          id,
          name: catName.trim(),
          nameUr: catNameUr.trim() || catName.trim(),
          iconName: catIcon,
          subcategories: catSubs
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
          order: Number(catOrder) || 1,
          isActive: true,
        },
        !editingCatId
      );
      setCatName('');
      setCatNameUr('');
      setCatSubs('');
      setEditingCatId(null);
      notify('Category saved.', 'success');
    } catch {
      notify('Could not save category.', 'error');
    }
  };

  const handleBannerImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const inputEl = e.target;
    const file = inputEl.files?.[0];
    if (!file) return;
    setBannerImgUploading(true);
    try {
      const url = await uploadMarketplaceMedia(file, 'ads');
      setBannerImageUrl(url);
      notify('Banner image uploaded.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Banner image upload failed.', 'error');
    } finally {
      setBannerImgUploading(false);
      inputEl.value = '';
    }
  };

  const handleSaveBanner = async (e: React.FormEvent) => {
    e.preventDefault();
    const id = `banner_${Date.now()}`;
    const trimmedExt = bannerExternalUrl.trim();
    if (trimmedExt && !/^https?:\/\//i.test(trimmedExt)) {
      notify('External link must start with https:// or http://', 'error');
      return;
    }
    try {
      await adminSaveBanner(
        {
          id,
          title: bannerTitle.trim(),
          titleUr: bannerTitleUr.trim() || bannerTitle.trim(),
          subtitle: bannerSub.trim(),
          subtitleUr: bannerSubUr.trim() || bannerSub.trim(),
          ctaText: bannerCta.trim() || 'Visit Link',
          ctaTextUr: bannerCtaUr.trim() || 'دیکھیں',
          imageUrl: bannerImageUrl.trim() || undefined,
          externalUrl: trimmedExt || undefined,
          isActive: true,
          order: banners.length + 1,
        },
        true
      );
      setBannerTitle('');
      setBannerTitleUr('');
      setBannerSub('');
      setBannerSubUr('');
      setBannerImageUrl('');
      setBannerExternalUrl('');
      notify('Partner banner published.', 'success');
    } catch {
      notify('Could not save banner.', 'error');
    }
  };

  const activePartnerCategories = adminCats.length > 0 ? adminCats : DEFAULT_CATEGORIES;
  const currentPartnerCat = activePartnerCategories.find((c) => c.id === partnerCategoryId) || activePartnerCategories[0];
  const currentPartnerCity = PAKISTAN_CITIES.find((c) => c.name === partnerCity) || PAKISTAN_CITIES[0];

  const handlePartnerPhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    const remaining = FIELD_LIMITS.AD_IMAGES_MAX - partnerImages.length;
    if (remaining <= 0) {
      notify(`Maximum ${FIELD_LIMITS.AD_IMAGES_MAX} photos allowed.`, 'info');
      return;
    }
    setPartnerUploading(true);
    try {
      for (const file of Array.from(files).slice(0, remaining)) {
        const url = await uploadMarketplaceMedia(file, 'ads');
        setPartnerImages((prev) => (prev.length < FIELD_LIMITS.AD_IMAGES_MAX ? [...prev, url] : prev));
      }
      notify('Photo(s) added.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Photo upload failed.', 'error');
    } finally {
      setPartnerUploading(false);
      e.target.value = '';
    }
  };

  const handleAddPartnerImageUrl = () => {
    const clean = partnerImageInput.trim();
    if (!/^https?:\/\//i.test(clean) && !clean.startsWith('/uploads/')) {
      notify('Enter a valid https:// image URL.', 'error');
      return;
    }
    if (partnerImages.length >= FIELD_LIMITS.AD_IMAGES_MAX) {
      notify(`Maximum ${FIELD_LIMITS.AD_IMAGES_MAX} photos allowed.`, 'info');
      return;
    }
    setPartnerImages((prev) => [...prev, clean]);
    setPartnerImageInput('');
  };

  const handlePartnerVideoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setPartnerVideoUploading(true);
    try {
      const url = await uploadMarketplaceMedia(file, 'ads');
      setPartnerVideoUrl(url);
      notify('Partner ad video uploaded.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Video upload failed.', 'error');
    } finally {
      setPartnerVideoUploading(false);
    }
  };

  const handleCreatePartnerAd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (partnerTitle.trim().length < FIELD_LIMITS.AD_TITLE_MIN) {
      notify('Title must be at least 3 characters.', 'error');
      return;
    }
    if (partnerDesc.trim().length < FIELD_LIMITS.AD_DESC_MIN) {
      notify('Description must be at least 10 characters.', 'error');
      return;
    }
    if (partnerImages.length === 0) {
      notify('Please upload or add at least 1 photo URL.', 'error');
      return;
    }
    const cleanExtUrl = partnerExternalUrl.trim();
    if (cleanExtUrl && !/^https?:\/\//i.test(cleanExtUrl)) {
      notify('Partner Website URL must start with https:// or http://', 'error');
      return;
    }

    setPartnerSubmitting(true);
    try {
      await createAdvertisement(
        {
          uid: firebaseUser.uid,
          displayName: partnerSellerName.trim() || adminName,
          isAdmin: true,
        },
        {
          title: partnerTitle.trim(),
          description: partnerDesc.trim(),
          categoryId: currentPartnerCat.id,
          categoryName: currentPartnerCat.name,
          subcategory: partnerSubcategory || currentPartnerCat.subcategories?.[0] || 'General',
          price: Math.max(0, Math.round(Number(partnerPrice) || 0)),
          negotiable: partnerNegotiable,
          condition: partnerCondition,
          city: partnerCity,
          area: partnerArea,
          contactPhone: partnerPhone.trim() || '03312268497',
          images: partnerImages,
          videoUrl: partnerVideoUrl.trim() || undefined,
          externalUrl: cleanExtUrl || undefined,
          details: sanitizeAdDetails(partnerDetails),
          featured: partnerFeatured,
        }
      );
      setPartnerModalOpen(false);
      setPartnerSellerName('');
      setPartnerTitle('');
      setPartnerPrice('');
      setPartnerDesc('');
      setPartnerExternalUrl('');
      setPartnerImages([]);
      setPartnerVideoUrl('');
      setPartnerDetails({});
      notify('Partner / Sponsored advertisement published live!', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not publish partner advertisement.', 'error');
    } finally {
      setPartnerSubmitting(false);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await adminSaveWebsiteSettings({
        siteName: 'SAB MILE GA',
        announcementText: announcementText.trim(),
        announcementTextUr: announcementTextUr.trim(),
        showAnnouncement,
        supportEmail: supportEmail.trim(),
        supportPhone: supportPhone.trim(),
      });
      notify('Website settings saved.', 'success');
    } catch {
      notify('Could not save settings.', 'error');
    }
  };

  const handleSaveAdsterraSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    const popUrl = adsterraPopunderUrl.trim().slice(0, 600);
    const barUrl = adsterraSocialBarUrl.trim().slice(0, 600);
    const smartUrl = adsterraSmartlinkUrl.trim().slice(0, 600);
    const cleanPid = infolinksPid.trim().slice(0, 20);
    const cleanWsid = infolinksWsid.trim().slice(0, 10) || '0';

    for (const [label, val] of [
      ['Popunder URL', popUrl],
      ['SocialBar URL', barUrl],
      ['Smartlink URL', smartUrl],
    ] as const) {
      if (val && !val.startsWith('https://')) {
        notify(`${label} must start with https://`, 'error');
        return;
      }
    }

    if (cleanPid && !/^[0-9]+$/.test(cleanPid)) {
      notify('Infolinks Publisher ID must contain digits only.', 'error');
      return;
    }
    if (cleanWsid && !/^[0-9]+$/.test(cleanWsid)) {
      notify('Infolinks Website ID must contain digits only.', 'error');
      return;
    }

    setSavingAdsterra(true);
    try {
      await adminSaveWebsiteSettings({
        siteName: 'SAB MILE GA',
        showAnnouncement,
        adsterraEnabled,
        adsterraPopunderEnabled,
        adsterraPopunderUrl: popUrl,
        adsterraSocialBarEnabled,
        adsterraSocialBarUrl: barUrl,
        adsterraSmartlinkEnabled,
        adsterraSmartlinkUrl: smartUrl,
        infolinksEnabled,
        infolinksPid: cleanPid,
        infolinksWsid: cleanWsid,
      });
      await logActivity(
        firebaseUser.uid,
        adminName,
        'ad_networks_updated',
        'settings',
        'site',
        `Updated ads (Adsterra=${adsterraEnabled}, Popunder=${adsterraPopunderEnabled}, SocialBar=${adsterraSocialBarEnabled}, Smartlink=${adsterraSmartlinkEnabled}, Infolinks=${infolinksEnabled})`
      );
      notify('Adsterra & Infolinks settings saved!', 'success');
    } catch {
      notify('Could not save ad network settings.', 'error');
    } finally {
      setSavingAdsterra(false);
    }
  };

  const handleSaveGoogleAnalytics = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = normalizeGaMeasurementId(gaMeasurementId);
    if (gaEnabled && !isValidGaMeasurementId(cleaned)) {
      notify('Enter a valid GA4 Measurement ID (example: G-ABC123DEF4).', 'error');
      return;
    }
    if (cleaned && !isValidGaMeasurementId(cleaned)) {
      notify('GA4 Measurement ID must look like G-XXXXXXXXXX.', 'error');
      return;
    }

    setSavingGa(true);
    try {
      await adminSaveWebsiteSettings({
        siteName: 'SAB MILE GA',
        showAnnouncement,
        gaEnabled,
        gaMeasurementId: cleaned,
      });
      await logActivity(
        firebaseUser.uid,
        adminName,
        'ga_settings_updated',
        'settings',
        'site',
        `Updated Google Analytics (Enabled=${gaEnabled}, ID=${cleaned || 'none'})`
      );
      setGaMeasurementId(cleaned);
      notify(gaEnabled ? 'Google Analytics (GA4) saved and active live!' : 'Google Analytics disabled.', 'success');
    } catch {
      notify('Could not save Google Analytics settings.', 'error');
    } finally {
      setSavingGa(false);
    }
  };

  const handleLogoFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const inputEl = e.target;
    const file = inputEl.files?.[0];
    if (!file) return;
    setLogoUploading(true);
    try {
      const url = await uploadMarketplaceMedia(file, 'ads');
      setCustomLogoUrl(url);
      await adminSaveWebsiteSettings({
        siteName: 'SAB MILE GA',
        showAnnouncement,
        customLogoUrl: url,
      });
      await logActivity(
        firebaseUser.uid,
        adminName,
        'brand_logo_updated',
        'settings',
        'site',
        'Uploaded and published new website brand logo'
      );
      notify('Website logo uploaded and saved live!', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Logo upload failed.', 'error');
    } finally {
      setLogoUploading(false);
      inputEl.value = '';
    }
  };

  const handleSaveLogoUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = customLogoUrl.trim();
    if (cleaned && !isSafeLogoUrl(cleaned)) {
      notify('Logo URL must be an uploaded /api/media/... image or a valid https:// link.', 'error');
      return;
    }
    setSavingLogo(true);
    try {
      await adminSaveWebsiteSettings({
        siteName: 'SAB MILE GA',
        showAnnouncement,
        customLogoUrl: cleaned,
      });
      await logActivity(
        firebaseUser.uid,
        adminName,
        'brand_logo_updated',
        'settings',
        'site',
        cleaned ? 'Updated website brand logo URL' : 'Reset website brand logo to default'
      );
      notify(cleaned ? 'Website logo updated live!' : 'Default SAB MILE GA logo restored.', 'success');
    } catch {
      notify('Could not save website logo.', 'error');
    } finally {
      setSavingLogo(false);
    }
  };

  const handleResetLogo = async () => {
    setSavingLogo(true);
    try {
      setCustomLogoUrl('');
      await adminSaveWebsiteSettings({
        siteName: 'SAB MILE GA',
        showAnnouncement,
        customLogoUrl: '',
      });
      notify('Restored default SAB MILE GA logo.', 'info');
    } catch {
      notify('Could not reset logo.', 'error');
    } finally {
      setSavingLogo(false);
    }
  };

  const handleSaveTopSliderImages = async (nextImages: string[]) => {
    await adminSaveWebsiteSettings({
      siteName: 'SAB MILE GA',
      showAnnouncement,
      topSliderImages: nextImages.slice(0, 10),
    });
    await logActivity(
      firebaseUser.uid,
      adminName,
      'top_slider_updated',
      'settings',
      'site',
      `Updated top big slider (${nextImages.length} custom image(s))`
    );
  };

  const handleSaveHeroSliderImages = async (nextImages: string[]) => {
    await adminSaveWebsiteSettings({
      siteName: 'SAB MILE GA',
      showAnnouncement,
      heroSliderImages: nextImages.slice(0, 10),
    });
    await logActivity(
      firebaseUser.uid,
      adminName,
      'hero_slider_updated',
      'settings',
      'site',
      `Updated small hero slider (${nextImages.length} custom image(s))`
    );
  };

  const isSafeApkLink = (url: string) => isSafeApkUrl(url);

  const handleApkFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const previousUrl = apkUrl;
    setApkUploading(true);
    setApkProgress(0);
    try {
      const uploaded = await uploadAdminApk(file, setApkProgress);
      const nextFileName = sanitizeApkFileName(uploaded.originalName || apkFileName || 'SAB-MILE-GA.apk').slice(0, 120);
      const nextVersion = apkVersion.trim().slice(0, 40) || 'v1.0.0';
      const nextNotes = apkReleaseNotes.trim().slice(0, 500);
      const nowIso = new Date().toISOString();

      await adminSaveWebsiteSettings({
        siteName: 'SAB MILE GA',
        announcementText: announcementText.trim(),
        announcementTextUr: announcementTextUr.trim(),
        showAnnouncement,
        supportEmail: supportEmail.trim(),
        supportPhone: supportPhone.trim(),
        apkEnabled: true,
        apkUrl: uploaded.url,
        apkVersion: nextVersion,
        apkFileName: nextFileName,
        apkFileSize: uploaded.sizeLabel,
        apkReleaseNotes: nextNotes,
        apkUpdatedAt: nowIso,
      });

      if (previousUrl && previousUrl !== uploaded.url && previousUrl.startsWith('/api/apk/download/')) {
        await deleteAdminApkFile(previousUrl).catch(() => undefined);
      }

      setApkUrl(uploaded.url);
      setApkFileName(nextFileName);
      setApkFileSize(uploaded.sizeLabel);
      setApkEnabled(true);
      setApkServerStatus({ state: 'ok', sizeLabel: uploaded.sizeLabel });

      await logActivity(
        firebaseUser.uid,
        adminName,
        'apk_uploaded',
        'settings',
        'site',
        `Uploaded Android APK ${nextFileName} (${uploaded.sizeLabel})`
      );
      notify('Android APK uploaded and published for download!', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'APK upload failed.', 'error');
    } finally {
      setApkUploading(false);
    }
  };

  const handleSaveApkSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    const rawUrl = apkUrl.trim();
    const cleanFileName = sanitizeApkFileName(apkFileName || 'SAB-MILE-GA.apk').slice(0, 120);
    // Keep local server URL without query string in Firestore; normalize Google Drive/Dropbox links
    const normalizedUrl = isLocalServerApkUrl(rawUrl)
      ? `/api/apk/download/${getLocalApkFilename(rawUrl) || ''}`
      : normalizeApkDownloadUrl(rawUrl, cleanFileName);

    if (rawUrl && !isSafeApkLink(normalizedUrl)) {
      notify('APK URL must be an uploaded /api/apk/download/... file or a valid https:// link.', 'error');
      return;
    }
    if (apkEnabled && !normalizedUrl) {
      notify('Upload an .apk file or enter a valid https:// APK download link before enabling.', 'error');
      return;
    }

    try {
      await adminSaveWebsiteSettings({
        siteName: 'SAB MILE GA',
        announcementText: announcementText.trim(),
        announcementTextUr: announcementTextUr.trim(),
        showAnnouncement,
        supportEmail: supportEmail.trim(),
        supportPhone: supportPhone.trim(),
        apkEnabled,
        apkUrl: normalizedUrl,
        apkVersion: (apkVersion.trim() || 'v1.0.0').slice(0, 40),
        apkFileName: cleanFileName,
        apkFileSize: apkFileSize.trim().slice(0, 40),
        apkReleaseNotes: apkReleaseNotes.trim().slice(0, 500),
        apkUpdatedAt: new Date().toISOString(),
      });
      setApkUrl(normalizedUrl);
      setApkFileName(cleanFileName);
      await logActivity(
        firebaseUser.uid,
        adminName,
        'apk_settings_updated',
        'settings',
        'site',
        `Updated Android APK settings (${apkEnabled ? 'Enabled' : 'Disabled'})`
      );
      notify(
        rawUrl !== normalizedUrl && rawUrl.includes('drive.google.com')
          ? 'Google Drive link converted to Direct Download & saved!'
          : 'Android APK settings saved.',
        'success'
      );
    } catch {
      notify('Could not save APK settings.', 'error');
    }
  };

  const handleRemoveApk = async () => {
    const existingUrl = apkUrl;
    try {
      await adminSaveWebsiteSettings({
        siteName: 'SAB MILE GA',
        announcementText: announcementText.trim(),
        announcementTextUr: announcementTextUr.trim(),
        showAnnouncement,
        supportEmail: supportEmail.trim(),
        supportPhone: supportPhone.trim(),
        apkEnabled: false,
        apkUrl: '',
        apkVersion: 'v1.0.0',
        apkFileName: 'SAB-MILE-GA.apk',
        apkFileSize: '',
        apkReleaseNotes: '',
        apkUpdatedAt: '',
      });
      if (existingUrl.startsWith('/api/apk/download/')) {
        await deleteAdminApkFile(existingUrl).catch(() => undefined);
      }
      setApkEnabled(false);
      setApkUrl('');
      setApkFileSize('');
      setApkReleaseNotes('');
      await logActivity(firebaseUser.uid, adminName, 'apk_removed', 'settings', 'site', 'Removed Android APK download');
      notify('Android APK removed from website.', 'info');
    } catch {
      notify('Could not remove APK.', 'error');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      {/* Admin Top Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-slate-200 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Admin Control Center</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Signed in as {adminName} · Role-based Firestore authorization active
          </p>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="px-4 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700"
        >
          Sign Out
        </button>
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 rounded-xl mb-8">
        {(
          [
            { key: 'overview', label: 'Overview', icon: LayoutDashboard },
            { key: 'ads', label: `Ads (${stats.pendingAds} Pending)`, icon: Activity },
            { key: 'paid', label: `Paid Featured (${allPaidAds.length})`, icon: Crown },
            { key: 'demo', label: `Demo Listings (${allDemoAds.length})`, icon: Database },
            { key: 'users', label: `Users (${stats.totalUsers})`, icon: Users },
            { key: 'categories', label: 'Categories', icon: FolderKanban },
            { key: 'reports', label: `Reports (${stats.reportedAds})`, icon: AlertTriangle },
            { key: 'banners', label: 'Logo & Sliders', icon: Megaphone },
            { key: 'apk', label: 'Android APK', icon: Smartphone },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => setTab(item.key)}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                tab === item.key ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB: OVERVIEW */}
      {tab === 'overview' && (
        <div className="space-y-8">
          {/* Visitor Counter & Traffic Summary */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-5 grid grid-cols-2 gap-3">
              <div className="bg-emerald-950 text-white rounded-xl p-4">
                <p className="text-[11px] font-medium text-emerald-200">Total Website Visits</p>
                <p className="text-3xl font-bold tabular-nums mt-1">
                  {visitorMetrics.totalVisits.toLocaleString()}
                </p>
                <p className="text-[11px] text-emerald-300/80 mt-1">All-time site visits</p>
              </div>
              <div className="bg-white border border-slate-200 rounded-xl p-4">
                <p className="text-[11px] font-medium text-slate-500">Today&apos;s Visits (PKT)</p>
                <p className="text-3xl font-bold tabular-nums text-emerald-700 mt-1">
                  {visitorMetrics.todayVisits.toLocaleString()}
                </p>
                <p className="text-[11px] text-slate-400 mt-1">Unique tab sessions</p>
              </div>
              <div className="bg-white border border-slate-200 rounded-xl p-4">
                <p className="text-[11px] font-medium text-slate-500">Last 7 Days Visits</p>
                <p className="text-2xl font-bold tabular-nums text-slate-900 mt-1">
                  {visitorMetrics.last7DaysVisits.toLocaleString()}
                </p>
              </div>
              <div className="bg-white border border-slate-200 rounded-xl p-4">
                <p className="text-[11px] font-medium text-slate-500">Total Listing Views</p>
                <p className="text-2xl font-bold tabular-nums text-slate-900 mt-1">
                  {visitorMetrics.totalAdViews.toLocaleString()}
                </p>
              </div>
            </div>

            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-sm font-bold text-slate-900">Daily Visitors (Last 7 Days · PKT)</h2>
                <span className="text-xs text-slate-500 tabular-nums">
                  {visitorMetrics.last7DaysVisits.toLocaleString()} total
                </span>
              </div>
              <div className="space-y-2.5">
                {visitorMetrics.days.map((day) => {
                  const pct = Math.round((day.count / visitorMetrics.maxDailyCount) * 100);
                  return (
                    <div key={day.dateKey} className="grid grid-cols-12 items-center gap-3 text-xs">
                      <span className="col-span-4 sm:col-span-3 text-slate-600 truncate">{day.label}</span>
                      <div className="col-span-6 sm:col-span-7 h-2.5 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-emerald-700 rounded-full transition-all duration-300"
                          style={{ width: `${day.count > 0 ? Math.max(pct, 4) : 0}%` }}
                        />
                      </div>
                      <span className="col-span-2 text-right font-semibold tabular-nums text-slate-900">
                        {day.count.toLocaleString()}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
            {[
              { label: 'Total Users', val: stats.totalUsers, tone: 'text-slate-900' },
              { label: 'Total Ads', val: stats.totalAds, tone: 'text-slate-900' },
              { label: 'Pending Ads', val: stats.pendingAds, tone: 'text-amber-700' },
              { label: 'Approved Ads', val: stats.approvedAds, tone: 'text-emerald-700' },
              { label: 'Rejected Ads', val: stats.rejectedAds, tone: 'text-rose-700' },
              { label: 'Open Reports', val: stats.reportedAds, tone: 'text-rose-700' },
              { label: 'Categories', val: stats.totalCategories, tone: 'text-slate-900' },
            ].map((kpi) => (
              <div key={kpi.label} className="bg-white border border-slate-200 rounded-xl p-4">
                <p className="text-[11px] font-medium text-slate-500">{kpi.label}</p>
                <p className={`text-2xl font-bold tabular-nums mt-1 ${kpi.tone}`}>{kpi.val}</p>
              </div>
            ))}
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900">Recent User &amp; Moderation Activity</h2>
              <span className="text-xs text-slate-400 tabular-nums">{activityLogs.length} events</span>
            </div>
            <div className="divide-y divide-slate-100">
              {activityLogs.length === 0 ? (
                <p className="p-6 text-xs text-slate-500 text-center">No recent activity logged yet.</p>
              ) : (
                activityLogs.slice(0, 15).map((log) => (
                  <div key={log.id} className="px-5 py-3 flex items-center justify-between gap-4 text-xs">
                    <div className="min-w-0">
                      <span className="font-semibold text-slate-900">{log.actorName}</span>{' '}
                      <span className="text-slate-600">{log.summary}</span>
                    </div>
                    <span className="text-slate-400 shrink-0 tabular-nums">{formatTimeAgo(log.createdAt)}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB: ADVERTISEMENTS */}
      {tab === 'ads' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative flex-1 min-w-[240px] max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={adSearch}
                onChange={(e) => setAdSearch(e.target.value)}
                placeholder="Search ads by title, ID, owner, or city..."
                className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                {(['all', 'pending', 'approved', 'rejected', 'sold'] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setAdStatusFilter(st)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md capitalize ${
                      adStatusFilter === st ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setPartnerModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold"
              >
                <Plus className="w-4 h-4" />
                <span>Post Partner / Sponsored Ad</span>
              </button>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <tr>
                  <th className="py-3 px-4 font-semibold">Advertisement</th>
                  <th className="py-3 px-4 font-semibold">Seller</th>
                  <th className="py-3 px-4 font-semibold">Price</th>
                  <th className="py-3 px-4 font-semibold">Views</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                  <th className="py-3 px-4 font-semibold text-right">Moderation Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredAds.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-slate-500">
                      No advertisements match your filter.
                    </td>
                  </tr>
                ) : (
                  filteredAds.map((ad) => (
                    <tr key={ad.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <img src={ad.images?.[0]} alt="" className="w-12 h-10 rounded object-cover border border-slate-200 shrink-0" />
                          <div className="min-w-0 max-w-xs">
                            <p className="font-semibold text-slate-900 truncate">{ad.title}</p>
                            <p className="text-[11px] text-slate-500 truncate">
                              {ad.categoryName} · {ad.city}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-slate-700">{ad.ownerName}</td>
                      <td className="py-3 px-4 font-semibold tabular-nums text-slate-900">{formatPKR(ad.price)}</td>
                      <td className="py-3 px-4">
                        <span className="inline-flex items-center gap-1 font-semibold text-emerald-800 tabular-nums">
                          <Eye className="w-3.5 h-3.5" />
                          {ad.viewsCount || 0}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <span className="font-semibold uppercase">{ad.status}</span>
                        {ad.featured && <span className="ml-1.5 text-amber-700 font-semibold">· Featured</span>}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center justify-end gap-1.5">
                          {ad.status !== 'approved' && (
                            <button
                              type="button"
                              onClick={async () => {
                                await adminModerateAd(firebaseUser.uid, adminName, ad.id, 'approved');
                                notify('Advertisement approved and published.', 'success');
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-emerald-700 text-white font-semibold hover:bg-emerald-800"
                            >
                              <Check className="w-3.5 h-3.5" />
                              <span>Approve</span>
                            </button>
                          )}

                          {ad.status !== 'rejected' && (
                            <button
                              type="button"
                              onClick={() => {
                                setRejectModalAd(ad);
                                setRejectReason(ad.rejectionReason || '');
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-rose-300 text-rose-700 font-semibold hover:bg-rose-50"
                            >
                              <X className="w-3.5 h-3.5" />
                              <span>Reject</span>
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={async () => {
                              const ok = await copyTextToClipboard(getAdShareUrl(ad.id));
                              notify(ok ? 'Ad link copied! Paste on WhatsApp or Facebook.' : 'Could not copy link.', ok ? 'success' : 'error');
                            }}
                            title="Copy Shareable Ad Link"
                            className="p-1.5 rounded-md border border-slate-200 text-slate-600 hover:bg-slate-100"
                          >
                            <Link2 className="w-3.5 h-3.5" />
                          </button>

                          <a
                            href={getWhatsAppShareUrl(ad)}
                            target="_blank"
                            rel="noopener noreferrer"
                            title="Share Ad on WhatsApp"
                            className="p-1.5 rounded-md border border-emerald-200 text-emerald-700 hover:bg-emerald-50"
                          >
                            <Share2 className="w-3.5 h-3.5" />
                          </a>

                          <button
                            type="button"
                            onClick={async () => {
                              await adminToggleFeatured(ad.id, !ad.featured);
                              notify(ad.featured ? 'Removed from Featured.' : 'Promoted to Featured!', 'success');
                            }}
                            title="Toggle Featured"
                            className={`p-1.5 rounded-md border ${
                              ad.featured ? 'border-amber-400 bg-amber-50 text-amber-700' : 'border-slate-200 text-slate-500'
                            }`}
                          >
                            <Star className="w-3.5 h-3.5" />
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setEditAdModal(ad);
                              setEditTitle(ad.title);
                              setEditPrice(String(ad.price));
                              setEditStatus(ad.status);
                            }}
                            title="Edit Ad"
                            className="p-1.5 rounded-md border border-slate-200 text-slate-600 hover:bg-slate-100"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>

                          <button
                            type="button"
                            onClick={async () => {
                              await deleteAdvertisement(ad.id);
                              notify('Advertisement permanently deleted.', 'info');
                            }}
                            title="Delete Permanently"
                            className="p-1.5 rounded-md border border-rose-200 text-rose-700 hover:bg-rose-50"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB: PAID FEATURED ADS PANEL */}
      {tab === 'paid' && (
        <AdminPaidFeaturedTab
          adminUid={firebaseUser.uid}
          adminName={adminName}
          paidAds={allPaidAds}
          approvedUserAds={allAds}
          categories={adminCats}
          siteSettings={siteSettings}
          supportPhone={siteSettings.supportPhone}
          notify={notify}
        />
      )}

      {/* TAB: DEMO LISTINGS */}
      {tab === 'demo' && (
        <AdminDemoTab
          adminUid={firebaseUser.uid}
          adminName={adminName}
          demoAds={allDemoAds}
          categories={adminCats}
          siteSettings={siteSettings}
          notify={notify}
        />
      )}

      {/* TAB: USERS */}
      {tab === 'users' && (
        <div className="space-y-6">
          <div className="relative max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={userSearch}
              onChange={(e) => setUserSearch(e.target.value)}
              placeholder="Search users by name, UID, or city..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
            />
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <tr>
                  <th className="py-3 px-4 font-semibold">User</th>
                  <th className="py-3 px-4 font-semibold">Location</th>
                  <th className="py-3 px-4 font-semibold">Ads</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                  <th className="py-3 px-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredUsers.map((u) => {
                  const userAdsCount = allAds.filter((a) => a.ownerId === u.uid).length;
                  const isAdm = adminsList.some((adm) => adm.uid === u.uid);
                  return (
                    <tr key={u.uid} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4">
                        <p className="font-semibold text-slate-900">{u.displayName}</p>
                        <p className="text-[11px] text-slate-400 font-mono">{u.uid}</p>
                      </td>
                      <td className="py-3 px-4 text-slate-600">{u.city || '—'}</td>
                      <td className="py-3 px-4 tabular-nums font-medium">{userAdsCount}</td>
                      <td className="py-3 px-4">
                        <span className={u.status === 'suspended' ? 'text-rose-700 font-bold' : 'text-emerald-700 font-semibold'}>
                          {(u.status || 'active').toUpperCase()}
                        </span>
                        {isAdm && <span className="ml-2 text-slate-800 font-semibold">· Admin</span>}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setInspectUser(u)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-slate-200 text-slate-700 hover:bg-slate-100"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>View Ads</span>
                          </button>

                          {u.status === 'active' ? (
                            <button
                              type="button"
                              onClick={async () => {
                                await adminSetUserStatus(firebaseUser.uid, adminName, u.uid, 'suspended');
                                notify(`Suspended ${u.displayName}.`, 'info');
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-rose-300 text-rose-700 font-semibold hover:bg-rose-50"
                            >
                              <Ban className="w-3.5 h-3.5" />
                              <span>Suspend</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={async () => {
                                await adminSetUserStatus(firebaseUser.uid, adminName, u.uid, 'active');
                                notify(`Activated ${u.displayName}.`, 'success');
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-emerald-700 text-white font-semibold hover:bg-emerald-800"
                            >
                              <UserCheck className="w-3.5 h-3.5" />
                              <span>Activate</span>
                            </button>
                          )}

                          {u.uid !== firebaseUser.uid && (
                            <button
                              type="button"
                              onClick={async () => {
                                if (isAdm) {
                                  await revokeAdminRole(u.uid);
                                  notify('Admin role revoked.', 'info');
                                } else {
                                  await grantAdminRole(u.uid, `${u.uid}@sabmilega.pk`, 'moderator');
                                  notify('Moderator admin role granted.', 'success');
                                }
                                listAdmins().then(setAdminsList);
                              }}
                              className="px-2.5 py-1.5 rounded-md border border-slate-200 text-slate-600 hover:bg-slate-100"
                            >
                              {isAdm ? 'Revoke Admin' : 'Make Admin'}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB: CATEGORIES */}
      {tab === 'categories' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <form onSubmit={handleSaveCategory} className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl p-5 space-y-4 h-fit">
            <h2 className="text-sm font-bold text-slate-900">{editingCatId ? 'Edit Category' : 'Add Category'}</h2>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Category Name (English)</label>
              <input
                type="text"
                required
                value={catName}
                onChange={(e) => setCatName(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Category Name (Urdu)</label>
              <input
                type="text"
                required
                value={catNameUr}
                onChange={(e) => setCatNameUr(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Icon</label>
                <select value={catIcon} onChange={(e) => setCatIcon(e.target.value)} className="w-full px-2.5 py-2 text-sm border border-slate-300 rounded-lg">
                  {['Smartphone', 'Laptop', 'Tv', 'Car', 'Bike', 'Home', 'Building2', 'Sofa', 'Briefcase', 'Wrench', 'Package'].map((ic) => (
                    <option key={ic} value={ic}>
                      {ic}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Sort Order</label>
                <input
                  type="number"
                  value={catOrder}
                  onChange={(e) => setCatOrder(e.target.value)}
                  className="w-full px-2.5 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Subcategories (comma-separated)</label>
              <textarea
                rows={2}
                value={catSubs}
                onChange={(e) => setCatSubs(e.target.value)}
                placeholder="Smartphones, Tablets, Accessories"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <button type="submit" className="w-full py-2.5 rounded-lg bg-emerald-700 text-white text-xs font-semibold">
              {editingCatId ? 'Update Category' : 'Save Category'}
            </button>
          </form>

          <div className="lg:col-span-8 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900">Firestore Categories ({adminCats.length})</h2>
              <button
                type="button"
                onClick={handleSyncDefaultCategories}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-emerald-700 text-emerald-800 text-xs font-semibold hover:bg-emerald-50"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Sync {DEFAULT_CATEGORIES.length} Default Categories</span>
              </button>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl divide-y divide-slate-100">
              {(adminCats.length > 0 ? adminCats : DEFAULT_CATEGORIES).map((c) => (
                <div key={c.id} className="p-4 flex items-center justify-between gap-4 text-xs">
                  <div>
                    <p className="font-bold text-slate-900">
                      {c.name} · <span className="font-urdu text-slate-600">{c.nameUr}</span>
                    </p>
                    <p className="text-slate-500 mt-0.5">
                      {(Array.isArray(c.subcategories) ? c.subcategories : []).join(', ')}
                    </p>
                  </div>
                  {adminCats.length > 0 && (
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingCatId(c.id);
                          setCatName(c.name);
                          setCatNameUr(c.nameUr);
                          setCatIcon(c.iconName);
                          setCatSubs((Array.isArray(c.subcategories) ? c.subcategories : []).join(', '));
                          setCatOrder(String(c.order));
                        }}
                        className="px-2.5 py-1 rounded border border-slate-200 text-slate-700"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await adminDeleteCategory(c.id);
                          notify('Category removed.', 'info');
                        }}
                        className="px-2.5 py-1 rounded border border-rose-200 text-rose-700"
                      >
                        Delete
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB: REPORTS */}
      {tab === 'reports' && (
        <div className="bg-white border border-slate-200 rounded-2xl divide-y divide-slate-100">
          {reports.length === 0 ? (
            <p className="p-8 text-center text-sm text-slate-500">No user reports submitted.</p>
          ) : (
            reports.map((rep) => (
              <div key={rep.id} className="p-5 flex flex-wrap items-center justify-between gap-4 text-xs">
                <div className="space-y-1 max-w-xl">
                  <p className="font-bold text-slate-900">
                    {rep.adTitle} · <span className="text-rose-700">{rep.reason}</span>
                  </p>
                  <p className="text-slate-600">{rep.details || 'No extra details provided.'}</p>
                  <p className="text-slate-400">
                    Reported by {rep.reporterName} · Status: <span className="font-semibold uppercase">{rep.status}</span>
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      await adminModerateAd(firebaseUser.uid, adminName, rep.adId, 'rejected', `Removed following report: ${rep.reason}`);
                      await adminUpdateReport(rep.id, 'reviewed', 'Ad rejected');
                      notify('Ad rejected and report marked reviewed.', 'success');
                    }}
                    className="px-3 py-1.5 rounded-lg bg-rose-700 text-white font-semibold"
                  >
                    Reject Ad
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await adminUpdateReport(rep.id, 'dismissed', 'No violation');
                      notify('Report dismissed.', 'info');
                    }}
                    className="px-3 py-1.5 rounded-lg border border-slate-300 text-slate-700 font-semibold"
                  >
                    Dismiss
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB: BANNERS & SITE SETTINGS */}
      {tab === 'banners' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-5 order-2 lg:order-1 space-y-6">
            {/* Website Brand Logo Editor */}
            <form onSubmit={handleSaveLogoUrl} className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-sm font-bold text-slate-900">Website Brand Logo</h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Change the header &amp; footer logo anytime — stored persistently in the database.
                  </p>
                </div>
                {customLogoUrl && (
                  <button
                    type="button"
                    disabled={savingLogo}
                    onClick={handleResetLogo}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-[11px] font-semibold text-slate-700 shrink-0"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Default</span>
                  </button>
                )}
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-center">
                <BrandLogo size="header" overrideLogoUrl={customLogoUrl} />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold cursor-pointer">
                  {logoUploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ImagePlus className="w-3.5 h-3.5" />}
                  <span>{logoUploading ? 'Uploading Logo...' : 'Upload Logo Image'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    disabled={logoUploading}
                    onChange={handleLogoFileUpload}
                    className="sr-only"
                  />
                </label>
                <span className="text-[11px] text-slate-500">Square PNG/WebP recommended</span>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-700">Or paste Logo HTTPS URL</label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={customLogoUrl}
                    onChange={(e) => setCustomLogoUrl(e.target.value)}
                    placeholder="https://... or /api/media/..."
                    maxLength={600}
                    className="flex-1 min-w-0 px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg"
                  />
                  <button
                    type="submit"
                    disabled={savingLogo || logoUploading}
                    className="px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold whitespace-nowrap disabled:opacity-60"
                  >
                    {savingLogo ? 'Saving...' : 'Save Logo'}
                  </button>
                </div>
              </div>

              <p className="text-[11px] text-amber-900 bg-amber-50 border border-amber-200 rounded-xl p-3 leading-relaxed">
                <strong>Mobile App Icon Note:</strong> This changes the <strong>website logo</strong> instantly. The installed Android phone home-screen icon is packed inside the <span className="font-mono">.apk</span> file itself — to change that icon later, replace the app icon when rebuilding your <span className="font-mono">.apk</span>.
              </p>
            </form>

            <form onSubmit={handleSaveSettings} className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
              <h2 className="text-sm font-bold text-slate-900">Site Announcement &amp; Support Settings</h2>
              <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={showAnnouncement}
                  onChange={(e) => setShowAnnouncement(e.target.checked)}
                  className="rounded border-slate-300 text-emerald-700"
                />
                <span>Show top announcement bar</span>
              </label>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Announcement (English)</label>
                <input
                  type="text"
                  value={announcementText}
                  onChange={(e) => setAnnouncementText(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Announcement (Urdu)</label>
                <input
                  type="text"
                  value={announcementTextUr}
                  onChange={(e) => setAnnouncementTextUr(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Support Email</label>
                  <input
                    type="email"
                    value={supportEmail}
                    onChange={(e) => setSupportEmail(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Support Phone</label>
                  <input
                    type="text"
                    value={supportPhone}
                    onChange={(e) => setSupportPhone(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
              </div>
              <button type="submit" className="px-5 py-2 rounded-lg bg-emerald-700 text-white text-xs font-semibold">
                Save Website Settings
              </button>
            </form>

            <form onSubmit={handleSaveAdsterraSettings} className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
              <div>
                <h2 className="text-sm font-bold text-slate-900">Adsterra &amp; Infolinks Monetization</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Ads only load on public browse/home pages — never on <span className="font-mono">/admin</span>, post-ad, dashboard, or messages. Shortcut to open Admin anytime: <span className="font-semibold text-slate-800">Alt + A</span> (or open <span className="font-mono">/admin</span> directly).
                </p>
              </div>

              <label className="flex items-center gap-2.5 p-3 rounded-xl bg-emerald-50/70 border border-emerald-200 text-xs font-bold text-emerald-950 cursor-pointer">
                <input
                  type="checkbox"
                  checked={adsterraEnabled}
                  onChange={(e) => setAdsterraEnabled(e.target.checked)}
                  className="rounded border-slate-300 text-emerald-700"
                />
                <span>Master Switch: Enable Adsterra Ads (Pub ID 3601607)</span>
              </label>

              <div className="space-y-3 border-t border-slate-100 pt-3">
                <div className="space-y-1.5">
                  <label className="flex items-center gap-2 text-xs font-semibold text-slate-800 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={adsterraSocialBarEnabled}
                      onChange={(e) => setAdsterraSocialBarEnabled(e.target.checked)}
                      className="rounded border-slate-300 text-emerald-700"
                    />
                    <span>SocialBar_1 (Placement 32917093)</span>
                  </label>
                  <input
                    type="url"
                    value={adsterraSocialBarUrl}
                    onChange={(e) => setAdsterraSocialBarUrl(e.target.value)}
                    placeholder="https://bauval.org/..."
                    maxLength={600}
                    className="w-full px-3 py-1.5 text-xs font-mono border border-slate-300 rounded-lg"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="flex items-center gap-2 text-xs font-semibold text-slate-800 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={adsterraSmartlinkEnabled}
                      onChange={(e) => setAdsterraSmartlinkEnabled(e.target.checked)}
                      className="rounded border-slate-300 text-emerald-700"
                    />
                    <span>Smartlink_1 Sponsored Deals (Placement 32917096)</span>
                  </label>
                  <input
                    type="url"
                    value={adsterraSmartlinkUrl}
                    onChange={(e) => setAdsterraSmartlinkUrl(e.target.value)}
                    placeholder="https://araplhn.org/..."
                    maxLength={600}
                    className="w-full px-3 py-1.5 text-xs font-mono border border-slate-300 rounded-lg"
                  />
                </div>

                <div className="p-3 rounded-xl bg-amber-50/80 border border-amber-200 space-y-1.5">
                  <label className="flex items-center gap-2 text-xs font-bold text-amber-950 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={adsterraPopunderEnabled}
                      onChange={(e) => setAdsterraPopunderEnabled(e.target.checked)}
                      className="rounded border-slate-300 text-amber-700"
                    />
                    <span>Popunder_1 (Placement 32917095) — Recommended OFF</span>
                  </label>
                  <input
                    type="url"
                    value={adsterraPopunderUrl}
                    onChange={(e) => setAdsterraPopunderUrl(e.target.value)}
                    placeholder="https://abscloud.org/..."
                    maxLength={600}
                    className="w-full px-3 py-1.5 text-xs font-mono bg-white border border-amber-300 rounded-lg"
                  />
                  <p className="text-[11px] text-amber-900 leading-relaxed">
                    Warning: Popunder hijacks clicks (even Admin clicks) and on mobile/iframes can redirect the same tab so pressing Back does not return to SAB MILE GA. Keep unchecked for smooth buyer/admin navigation.
                  </p>
                </div>
              </div>

              {/* Infolinks Controls */}
              <div className="space-y-3 border-t border-slate-200 pt-4">
                <label className="flex items-center gap-2.5 p-3 rounded-xl bg-sky-50/80 border border-sky-200 text-xs font-bold text-sky-950 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={infolinksEnabled}
                    onChange={(e) => setInfolinksEnabled(e.target.checked)}
                    className="rounded border-slate-300 text-sky-700"
                  />
                  <span>Enable Infolinks Ads (InText &amp; InFold)</span>
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Infolinks PID
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={infolinksPid}
                      onChange={(e) => setInfolinksPid(e.target.value.replace(/[^0-9]/g, ''))}
                      placeholder="3450798"
                      maxLength={20}
                      className="w-full px-3 py-1.5 text-xs font-mono border border-slate-300 rounded-lg tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Infolinks WSID
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={infolinksWsid}
                      onChange={(e) => setInfolinksWsid(e.target.value.replace(/[^0-9]/g, ''))}
                      placeholder="0"
                      maxLength={10}
                      className="w-full px-3 py-1.5 text-xs font-mono border border-slate-300 rounded-lg tabular-nums"
                    />
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={savingAdsterra}
                className="px-5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold disabled:opacity-60"
              >
                {savingAdsterra ? 'Saving...' : 'Save Adsterra & Infolinks Settings'}
              </button>
            </form>

            <form onSubmit={handleSaveGoogleAnalytics} className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
              <div className="flex items-start gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-indigo-50 border border-indigo-200 text-indigo-700 flex items-center justify-center shrink-0">
                  <BarChart3 className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-slate-900">Google Analytics (GA4)</h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Track live visitors and ad views on both website &amp; APK (excluded on <span className="font-mono">/admin</span>).
                  </p>
                </div>
              </div>

              <label className="flex items-center gap-2.5 p-3 rounded-xl bg-indigo-50/70 border border-indigo-200 text-xs font-bold text-indigo-950 cursor-pointer">
                <input
                  type="checkbox"
                  checked={gaEnabled}
                  onChange={(e) => setGaEnabled(e.target.checked)}
                  className="rounded border-slate-300 text-indigo-700"
                />
                <span>Enable Google Analytics (GA4) Tracking</span>
              </label>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Measurement ID (from Google Analytics → Admin → Data Streams)
                </label>
                <input
                  type="text"
                  value={gaMeasurementId}
                  onChange={(e) => setGaMeasurementId(e.target.value.toUpperCase().replace(/\s+/g, ''))}
                  placeholder="G-XXXXXXXXXX"
                  maxLength={32}
                  className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600"
                />
              </div>

              <button
                type="submit"
                disabled={savingGa}
                className="px-5 py-2 rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white text-xs font-semibold disabled:opacity-60"
              >
                {savingGa ? 'Saving...' : 'Save Google Analytics'}
              </button>
            </form>
          </div>

          <div className="lg:col-span-7 order-1 lg:order-2 space-y-5">
            <AdminSliderImagesCard
              title="Top Big Slider Images"
              description="Full-width slider at the very top of the homepage — upload or paste links for the images you want to run here."
              recommendedSize="Wide banner recommended (1600×500px)"
              aspectClass="aspect-[16/6]"
              images={Array.isArray(siteSettings.topSliderImages) ? siteSettings.topSliderImages : []}
              maxImages={10}
              onSaveImages={handleSaveTopSliderImages}
              notify={notify}
            />

            <AdminSliderImagesCard
              title="Small Hero Screen Slider Images"
              description="The smaller showcase screen card inside the hero section — exact same upload, URL, reorder & delete controls."
              recommendedSize="Landscape/square recommended (1000×680px)"
              aspectClass="aspect-[16/10]"
              images={Array.isArray(siteSettings.heroSliderImages) ? siteSettings.heroSliderImages : []}
              maxImages={10}
              onSaveImages={handleSaveHeroSliderImages}
              notify={notify}
            />

            <form onSubmit={handleSaveBanner} className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3">
              <h2 className="text-sm font-bold text-slate-900">Add Homepage Hero or External Partner Banner</h2>
              <p className="text-xs text-slate-500">
                Add a promotional headline, optional banner image, and optional external website link to showcase partner websites.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  value={bannerTitle}
                  onChange={(e) => setBannerTitle(e.target.value)}
                  placeholder="Headline (English) *"
                  className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
                <input
                  type="text"
                  value={bannerTitleUr}
                  onChange={(e) => setBannerTitleUr(e.target.value)}
                  placeholder="Headline (Urdu)"
                  className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
                <input
                  type="text"
                  value={bannerSub}
                  onChange={(e) => setBannerSub(e.target.value)}
                  placeholder="Subtitle (English)"
                  className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
                <input
                  type="text"
                  value={bannerSubUr}
                  onChange={(e) => setBannerSubUr(e.target.value)}
                  placeholder="Subtitle (Urdu)"
                  className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
                <input
                  type="text"
                  value={bannerCta}
                  onChange={(e) => setBannerCta(e.target.value)}
                  placeholder="Button text (e.g., Visit Partner)"
                  className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
                <input
                  type="url"
                  value={bannerExternalUrl}
                  onChange={(e) => setBannerExternalUrl(e.target.value)}
                  placeholder="External Website Link (https://... optional)"
                  className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <input
                  type="text"
                  value={bannerImageUrl}
                  onChange={(e) => setBannerImageUrl(e.target.value)}
                  placeholder="Banner Image URL (or upload image)"
                  className="flex-1 min-w-[200px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
                <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700 cursor-pointer">
                  {bannerImgUploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ImagePlus className="w-3.5 h-3.5" />}
                  <span>{bannerImgUploading ? 'Uploading...' : 'Upload Image'}</span>
                  <input type="file" accept="image/*" disabled={bannerImgUploading} onChange={handleBannerImageUpload} className="sr-only" />
                </label>
              </div>
              <button type="submit" className="px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold">
                Publish Banner
              </button>
            </form>

            <div className="bg-white border border-slate-200 rounded-2xl divide-y divide-slate-100">
              {banners.map((b) => (
                <div key={b.id} className="p-4 flex items-center justify-between gap-4 text-xs">
                  <div className="flex items-center gap-3 min-w-0">
                    {b.imageUrl && (
                      <img src={b.imageUrl} alt={b.title} className="w-16 h-12 rounded-lg object-cover border border-slate-200 shrink-0" />
                    )}
                    <div className="min-w-0">
                      <p className="font-bold text-slate-900 truncate">{b.title}</p>
                      <p className="text-slate-500 truncate">{b.subtitle}</p>
                      {b.externalUrl && (
                        <p className="text-emerald-700 font-medium truncate flex items-center gap-1 mt-0.5">
                          <ExternalLink className="w-3 h-3 shrink-0" />
                          <span>{b.externalUrl}</span>
                        </p>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await adminDeleteBanner(b.id);
                      notify('Banner deleted.', 'info');
                    }}
                    className="px-2.5 py-1 rounded border border-rose-200 text-rose-700 shrink-0"
                  >
                    Delete
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB: ANDROID APK UPLOAD & DOWNLOAD SETUP */}
      {tab === 'apk' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-5 space-y-5">
            <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
                  <Smartphone className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-slate-900">Upload Android App (.apk)</h2>
                  <p className="text-xs text-slate-500">Max 150 MB · Visitors can download directly from homepage &amp; footer</p>
                </div>
              </div>

              <label className="block border-2 border-dashed border-slate-300 hover:border-emerald-600 rounded-xl p-6 text-center cursor-pointer transition-colors bg-slate-50/70">
                <Upload className="w-6 h-6 text-emerald-700 mx-auto mb-2" />
                <p className="text-xs font-semibold text-slate-900">
                  {apkUploading ? `Uploading APK... ${apkProgress}%` : 'Click to select your .apk file'}
                </p>
                <p className="text-[11px] text-slate-500 mt-1">
                  Only valid Android .apk packages are accepted
                </p>
                <input
                  type="file"
                  accept=".apk,application/vnd.android.package-archive"
                  disabled={apkUploading}
                  onChange={handleApkFileSelect}
                  className="hidden"
                />
              </label>

              {apkUploading && (
                <div className="space-y-1.5">
                  <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-emerald-700 transition-all duration-150"
                      style={{ width: `${apkProgress}%` }}
                    />
                  </div>
                  <p className="text-[11px] text-slate-600 text-right tabular-nums">{apkProgress}% uploaded</p>
                </div>
              )}

              {apkUrl && isSafeApkLink(apkUrl) && (() => {
                const anchorProps = getApkAnchorProps(apkUrl, apkFileName);
                const fullShareLink = anchorProps?.href
                  ? anchorProps.href.startsWith('http')
                    ? anchorProps.href
                    : `${window.location.origin}${anchorProps.href}`
                  : '';
                const isMissing = apkServerStatus.state === 'missing';
                return (
                  <div
                    className={`p-4 rounded-xl border space-y-3 ${
                      isMissing
                        ? 'bg-rose-50 border-rose-300'
                        : apkServerStatus.state === 'external'
                        ? 'bg-sky-50/70 border-sky-200'
                        : 'bg-emerald-50/70 border-emerald-200'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-bold text-slate-900 truncate">{apkFileName || 'SAB-MILE-GA.apk'}</span>
                      <span className="font-semibold text-slate-700 tabular-nums shrink-0">
                        {apkVersion} {apkServerStatus.sizeLabel || apkFileSize ? `· ${apkServerStatus.sizeLabel || apkFileSize}` : ''}
                      </span>
                    </div>

                    {apkServerStatus.state === 'checking' && (
                      <p className="text-[11px] font-semibold text-slate-600 flex items-center gap-1.5">
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Checking if APK file exists on this server...</span>
                      </p>
                    )}

                    {apkServerStatus.state === 'ok' && (
                      <p className="text-[11px] font-bold text-emerald-800 flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                        <span>File verified on server &amp; ready to download!</span>
                      </p>
                    )}

                    {apkServerStatus.state === 'external' && (
                      <p className="text-[11px] font-bold text-sky-900 flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                        <span>Using permanent external HTTPS link (recommended for Render).</span>
                      </p>
                    )}

                    {isMissing && (
                      <div className="text-[11px] text-rose-900 space-y-1 leading-relaxed">
                        <p className="font-bold flex items-center gap-1.5">
                          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                          <span>APK file NOT found on this server disk!</span>
                        </p>
                        <p>
                          Cloud hosts like Render erase uploaded local files whenever the server restarts or redeploys (or if it was uploaded on a different preview link). For permanent downloads that never break, upload your APK to <strong>Google Drive</strong> (Share: Anyone with link), <strong>GitHub Releases</strong>, or <strong>Firebase Storage</strong> and paste the HTTPS link on the right.
                        </p>
                      </div>
                    )}

                    <p className="text-[11px] text-slate-700 break-all font-mono">{anchorProps?.href || apkUrl}</p>
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      {anchorProps && !isMissing && (
                        <a
                          href={anchorProps.href}
                          download={anchorProps.download}
                          target={anchorProps.target}
                          rel={anchorProps.rel}
                          data-no-ads="true"
                          onClick={(e) => e.stopPropagation()}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Test Download</span>
                        </a>
                      )}
                      {fullShareLink && !isMissing && (
                        <button
                          type="button"
                          onClick={async () => {
                            const ok = await copyTextToClipboard(fullShareLink);
                            notify(ok ? 'Download link copied!' : 'Could not copy link.', ok ? 'success' : 'error');
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold"
                        >
                          <Copy className="w-3.5 h-3.5" />
                          <span>Copy Link</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={handleRemoveApk}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-rose-300 bg-white hover:bg-rose-50 text-rose-700 text-xs font-semibold"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Remove APK</span>
                      </button>
                    </div>
                  </div>
                );
              })()}

              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-950 space-y-1 leading-relaxed">
                <p className="font-bold">Permanent Download Tip (Recommended for sabmilega.live)</p>
                <p>
                  Because Render&apos;s free server resets local disk files on every restart/redeploy, uploading an <span className="font-mono">.apk</span> directly here is temporary. Upload the APK to <strong>Google Drive</strong> (Share: &ldquo;Anyone with the link&rdquo;), <strong>GitHub Releases</strong>, or <strong>MediaFire</strong> and paste that <span className="font-mono">https://</span> link in the box on the right — Google Drive links auto-convert to direct download!
                </p>
              </div>
            </div>
          </div>

          <form onSubmit={handleSaveApkSettings} className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 space-y-4 h-fit">
            <h2 className="text-sm font-bold text-slate-900">APK Release Details &amp; Public Visibility</h2>

            <label className="flex items-center gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={apkEnabled}
                onChange={(e) => setApkEnabled(e.target.checked)}
                className="rounded border-slate-300 text-emerald-700"
              />
              <span>Enable public &ldquo;Download Android App (APK)&rdquo; banner &amp; footer link on website</span>
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">App Version</label>
                <input
                  type="text"
                  value={apkVersion}
                  onChange={(e) => setApkVersion(e.target.value)}
                  placeholder="v1.0.0"
                  maxLength={40}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Download File Name</label>
                <input
                  type="text"
                  value={apkFileName}
                  onChange={(e) => setApkFileName(e.target.value)}
                  placeholder="SAB-MILE-GA.apk"
                  maxLength={120}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                APK Download URL (Google Drive share link, GitHub Release, or /api/apk/download/...)
              </label>
              <input
                type="text"
                value={apkUrl}
                onChange={(e) => setApkUrl(e.target.value)}
                placeholder="https://drive.google.com/file/d/... or https://github.com/.../SAB-MILE-GA.apk"
                maxLength={1000}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">File Size Label (optional)</label>
                <input
                  type="text"
                  value={apkFileSize}
                  onChange={(e) => setApkFileSize(e.target.value)}
                  placeholder="e.g. 14.5 MB"
                  maxLength={40}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div className="flex items-end pb-2 text-xs text-slate-500">
                {siteSettings.apkUpdatedAt ? (
                  <span>Last updated: {new Date(siteSettings.apkUpdatedAt).toLocaleDateString()}</span>
                ) : (
                  <span>No APK published yet</span>
                )}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Release Notes (shown to visitors)</label>
              <textarea
                rows={3}
                value={apkReleaseNotes}
                onChange={(e) => setApkReleaseNotes(e.target.value)}
                placeholder="Fast browsing, instant ad posting, and real-time buyer chat on Android."
                maxLength={500}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="submit"
                disabled={apkUploading}
                className="px-5 py-2.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold disabled:opacity-60"
              >
                Save APK Settings
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Reject Reason Modal */}
      {rejectModalAd && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 max-w-md w-full space-y-4">
            <h3 className="text-base font-bold text-slate-900">Reject Advertisement</h3>
            <p className="text-xs text-slate-600">{rejectModalAd.title}</p>
            <textarea
              rows={3}
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="Explain why this ad was rejected..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setRejectModalAd(null)} className="px-3 py-2 text-xs text-slate-600">
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  await adminModerateAd(firebaseUser.uid, adminName, rejectModalAd.id, 'rejected', rejectReason);
                  setRejectModalAd(null);
                  notify('Advertisement rejected.', 'info');
                }}
                className="px-4 py-2 rounded-lg bg-rose-700 text-white text-xs font-semibold"
              >
                Confirm Reject
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Admin Edit Ad Modal */}
      {editAdModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 max-w-md w-full space-y-4">
            <h3 className="text-base font-bold text-slate-900">Edit Advertisement (Admin)</h3>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Title</label>
              <input
                type="text"
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Price (PKR)</label>
              <input
                type="number"
                value={editPrice}
                onChange={(e) => setEditPrice(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Status</label>
              <select
                value={editStatus}
                onChange={(e) => setEditStatus(e.target.value as AdStatus)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              >
                <option value="pending">Pending</option>
                <option value="approved">Approved</option>
                <option value="rejected">Rejected</option>
                <option value="sold">Sold</option>
              </select>
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setEditAdModal(null)} className="px-3 py-2 text-xs text-slate-600">
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  await adminUpdateAdFull(firebaseUser.uid, adminName, editAdModal.id, {
                    title: editTitle.trim(),
                    price: Number(editPrice) || 0,
                    status: editStatus,
                  });
                  setEditAdModal(null);
                  notify('Advertisement updated.', 'success');
                }}
                className="px-4 py-2 rounded-lg bg-emerald-700 text-white text-xs font-semibold"
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Inspect User Profile & Ads Modal */}
      {inspectUser && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 max-w-lg w-full space-y-4 max-h-[80vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">{inspectUser.displayName}</h3>
                <p className="text-xs text-slate-500">
                  {inspectUser.city || 'Pakistan'} · Status: {inspectUser.status}
                </p>
              </div>
              <button type="button" onClick={() => setInspectUser(null)} className="p-1.5 rounded-lg hover:bg-slate-100">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="divide-y divide-slate-100">
              {allAds.filter((a) => a.ownerId === inspectUser.uid).length === 0 ? (
                <p className="py-4 text-xs text-slate-500">No ads submitted by this user.</p>
              ) : (
                allAds
                  .filter((a) => a.ownerId === inspectUser.uid)
                  .map((a) => (
                    <div key={a.id} className="py-3 flex items-center justify-between text-xs">
                      <div>
                        <p className="font-semibold text-slate-900">{a.title}</p>
                        <p className="text-slate-500 tabular-nums">
                          {formatPKR(a.price)} · {a.status}
                        </p>
                      </div>
                    </div>
                  ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Post Sponsored / Partner Ad Modal */}
      {partnerModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleCreatePartnerAd}
            className="bg-white border border-slate-200 rounded-2xl p-6 max-w-2xl w-full space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">Publish Partner / Sponsored Advertisement</h3>
                <p className="text-xs text-slate-500">
                  Post genuine partner or store listings with a custom seller name and optional website link — goes live immediately.
                </p>
              </div>
              <button type="button" onClick={() => setPartnerModalOpen(false)} className="p-1.5 rounded-lg hover:bg-slate-100">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Seller / Business Name *</label>
                <input
                  type="text"
                  required
                  maxLength={80}
                  value={partnerSellerName}
                  onChange={(e) => setPartnerSellerName(e.target.value)}
                  placeholder="e.g., Karachi Mobile Center"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Contact Phone *</label>
                <input
                  type="tel"
                  required
                  maxLength={25}
                  value={partnerPhone}
                  onChange={(e) => setPartnerPhone(e.target.value)}
                  placeholder="03312268497"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Advertisement Title *</label>
              <input
                type="text"
                required
                minLength={3}
                maxLength={120}
                value={partnerTitle}
                onChange={(e) => setPartnerTitle(e.target.value)}
                placeholder="e.g., Samsung Galaxy S24 Ultra PTA Approved — Official Warranty"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Category *</label>
                <select
                  value={partnerCategoryId}
                  onChange={(e) => {
                    const nextId = e.target.value;
                    setPartnerCategoryId(nextId);
                    const found = activePartnerCategories.find((c) => c.id === nextId);
                    setPartnerSubcategory(found?.subcategories?.[0] || 'General');
                    setPartnerDetails({});
                  }}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                >
                  {activePartnerCategories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Subcategory *</label>
                <select
                  value={partnerSubcategory}
                  onChange={(e) => setPartnerSubcategory(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                >
                  {(currentPartnerCat.subcategories?.length ? currentPartnerCat.subcategories : ['General']).map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Price (PKR) *</label>
                <input
                  type="number"
                  required
                  min={0}
                  value={partnerPrice}
                  onChange={(e) => setPartnerPrice(e.target.value)}
                  placeholder="250000"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg tabular-nums"
                />
              </div>
            </div>

            <CategorySpecsFields
              categoryId={currentPartnerCat.id}
              subcategory={partnerSubcategory}
              details={partnerDetails}
              onChange={setPartnerDetails}
            />

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">City *</label>
                <select
                  value={partnerCity}
                  onChange={(e) => {
                    const nextCity = e.target.value;
                    setPartnerCity(nextCity);
                    const found = PAKISTAN_CITIES.find((c) => c.name === nextCity);
                    setPartnerArea(found?.areas?.[0] || 'Main City');
                  }}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                >
                  {PAKISTAN_CITIES.map((c) => (
                    <option key={c.name} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Area *</label>
                <select
                  value={partnerArea}
                  onChange={(e) => setPartnerArea(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                >
                  {(currentPartnerCity.areas?.length ? currentPartnerCity.areas : ['Main City']).map((a) => (
                    <option key={a} value={a}>
                      {a}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Condition</label>
                <select
                  value={partnerCondition}
                  onChange={(e) => setPartnerCondition(e.target.value as 'New' | 'Used')}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                >
                  <option value="New">New</option>
                  <option value="Used">Used</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Partner / Original Website Link (optional https://...)
              </label>
              <input
                type="url"
                value={partnerExternalUrl}
                onChange={(e) => setPartnerExternalUrl(e.target.value)}
                placeholder="https://partner-store.pk/product"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Description *</label>
              <textarea
                rows={3}
                required
                minLength={10}
                maxLength={4000}
                value={partnerDesc}
                onChange={(e) => setPartnerDesc(e.target.value)}
                placeholder="Write authentic product details, specs, warranty, and pickup location..."
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>

            {/* Photos Upload or External Image URL */}
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-slate-700">Photos (Upload or paste https:// image URL) *</label>
              <div className="flex flex-wrap gap-2">
                <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700 cursor-pointer">
                  {partnerUploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ImagePlus className="w-3.5 h-3.5" />}
                  <span>{partnerUploading ? 'Uploading...' : 'Upload Photo'}</span>
                  <input type="file" accept="image/*" multiple disabled={partnerUploading} onChange={handlePartnerPhotoUpload} className="sr-only" />
                </label>
                <input
                  type="text"
                  value={partnerImageInput}
                  onChange={(e) => setPartnerImageInput(e.target.value)}
                  placeholder="Or paste https://... photo URL"
                  className="flex-1 min-w-[180px] px-3 py-2 text-xs border border-slate-300 rounded-lg"
                />
                <button
                  type="button"
                  onClick={handleAddPartnerImageUrl}
                  className="px-3 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Add URL
                </button>
              </div>
              {partnerImages.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {partnerImages.map((img, i) => (
                    <div key={`${img}_${i}`} className="relative w-20 h-16 rounded-lg overflow-hidden border border-slate-200">
                      <img src={img} alt="" className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() => setPartnerImages((prev) => prev.filter((_, idx) => idx !== i))}
                        className="absolute top-1 right-1 p-1 rounded-full bg-slate-900/80 text-white"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Optional Video Upload or URL */}
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-slate-700">Optional Video (Upload MP4/MOV up to 25 MB or paste YouTube link)</label>
              <div className="flex flex-wrap gap-2">
                <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700 cursor-pointer">
                  {partnerVideoUploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Video className="w-3.5 h-3.5" />}
                  <span>{partnerVideoUploading ? 'Uploading video...' : 'Upload Video'}</span>
                  <input type="file" accept="video/*" disabled={partnerVideoUploading} onChange={handlePartnerVideoUpload} className="sr-only" />
                </label>
                <input
                  type="url"
                  value={partnerVideoUrl}
                  onChange={(e) => setPartnerVideoUrl(e.target.value)}
                  placeholder="Or paste YouTube / MP4 video URL"
                  maxLength={FIELD_LIMITS.URL_MAX}
                  className="flex-1 min-w-[180px] px-3 py-2 text-xs border border-slate-300 rounded-lg"
                />
                {partnerVideoUrl && (
                  <button
                    type="button"
                    onClick={() => setPartnerVideoUrl('')}
                    className="px-3 py-2 rounded-lg border border-rose-200 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-5 pt-1 text-xs font-medium text-slate-700">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={partnerNegotiable}
                  onChange={(e) => setPartnerNegotiable(e.target.checked)}
                  className="rounded border-slate-300 text-emerald-700"
                />
                <span>Price Negotiable</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={partnerFeatured}
                  onChange={(e) => setPartnerFeatured(e.target.checked)}
                  className="rounded border-slate-300 text-emerald-700"
                />
                <span>Publish as Featured Ad</span>
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setPartnerModalOpen(false)}
                className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={partnerSubmitting || partnerUploading || partnerVideoUploading}
                className="px-5 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold disabled:opacity-60"
              >
                {partnerSubmitting ? 'Publishing...' : 'Publish Live Now'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
