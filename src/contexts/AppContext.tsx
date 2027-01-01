import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import { DEFAULT_CATEGORIES } from '../data/categoriesAndCities';
import { DEFAULT_BANNERS } from '../data/sampleAds';
import { TRANSLATIONS } from '../i18n/translations';
import { auth, testConnection } from '../lib/firebase';
import {
  checkIsAdmin,
  getPakistanDateKey,
  getUserPrivateInfo,
  recordSiteVisit,
  seedDemoListingsInFirestore,
  subscribeActiveDemoAds,
  subscribeActivePaidFeaturedAds,
  subscribeApprovedAds,
  subscribeBanners,
  subscribeCategories,
  subscribeFavorites,
  subscribeWebsiteSettings,
  syncUserProfileOnLogin,
  toggleFavoriteAd,
} from '../services/marketplaceService';
import type {
  Advertisement,
  Banner,
  Category,
  Language,
  PageView,
  SortOption,
  UserPrivate,
  UserPublic,
  WebsiteSettings,
} from '../types/marketplace';

export interface SearchFilters {
  keyword: string;
  categoryId: string;
  subcategory: string;
  make: string;
  city: string;
  area: string;
  minPrice: string;
  maxPrice: string;
  condition: 'All' | 'New' | 'Used';
  sort: SortOption;
  featuredOnly: boolean;
  includeSamples: boolean;
}

export interface ToastItem {
  id: string;
  message: string;
  tone: 'success' | 'error' | 'info';
}

const DEFAULT_FILTERS: SearchFilters = {
  keyword: '',
  categoryId: '',
  subcategory: '',
  make: '',
  city: '',
  area: '',
  minPrice: '',
  maxPrice: '',
  condition: 'All',
  sort: 'latest',
  featuredOnly: false,
  includeSamples: true,
};

interface AppContextValue {
  authReady: boolean;
  firebaseUser: User | null;
  userProfile: UserPublic | null;
  userPrivate: UserPrivate | null;
  isAdmin: boolean;
  lang: Language;
  setLang: (lang: Language) => void;
  t: (key: string) => string;
  selectedCity: string;
  setSelectedCity: (city: string) => void;
  view: PageView;
  selectedAdId: string | null;
  selectedAdObj: Advertisement | null;
  editingAd: Advertisement | null;
  activeChatId: string | null;
  filters: SearchFilters;
  setFilters: (updater: Partial<SearchFilters> | ((prev: SearchFilters) => SearchFilters)) => void;
  resetFilters: () => void;
  navigate: (nextView: PageView, opts?: { ad?: Advertisement; adId?: string; chatId?: string; categoryId?: string }) => void;
  goBack: () => void;
  categories: Category[];
  banners: Banner[];
  siteSettings: WebsiteSettings;
  liveAds: Advertisement[];
  paidFeaturedAds: Advertisement[];
  demoAds: Advertisement[];
  allVisibleAds: Advertisement[];
  favoriteIds: string[];
  toggleFavorite: (adId: string) => Promise<void>;
  authModalOpen: boolean;
  openAuthModal: (redirectAfterLogin?: PageView) => void;
  closeAuthModal: () => void;
  handleLogout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  toasts: ToastItem[];
  notify: (message: string, tone?: 'success' | 'error' | 'info') => void;
  dismissToast: (id: string) => void;
}

const DEFAULT_SITE_SETTINGS: WebsiteSettings = {
  siteName: 'SAB MILE GA',
  customLogoUrl: '',
  topSliderImages: [],
  heroSliderImages: [],
  announcementText: 'Post your classified advertisement for free across Pakistan — reviewed promptly by our moderation team.',
  announcementTextUr: 'پاکستان بھر میں اپنا مفت اشتہار پوسٹ کریں — تصدیق کے بعد فوراً شائع ہوگا۔',
  showAnnouncement: true,
  supportEmail: 'imran007khi@gmail.com',
  supportPhone: '03312268497',
  demoListingsEnabled: true,
  demoSeeded: false,
  easypaisaTitle: 'Muhammad Imran',
  easypaisaNumber: '03312268497',
  bankName: '',
  bankAccountTitle: 'Muhammad Imran',
  bankAccountNumber: '',
  bankIban: '',
  jazzcashNumber: '',
  paymentInstructions:
    'Send your Paid Featured package amount to EasyPaisa or Bank Account below, then WhatsApp the payment screenshot with your ad details for immediate activation.',
  adsterraEnabled: true,
  adsterraPopunderEnabled: false,
  adsterraPopunderUrl: 'https://afders.org/1/1c8f68835861f40feb81b970f049d0c5',
  adsterraSocialBarEnabled: true,
  adsterraSocialBarUrl: 'https://bicea.org/14/bbca7ff0e66489f107dbef7a4d9bf822',
  adsterraSmartlinkEnabled: true,
  adsterraSmartlinkUrl: 'https://arwf.org/4/053fa96c95ae16054556e993559b5f53',
  gaEnabled: false,
  gaMeasurementId: '',
};

const AppContext = createContext<AppContextValue | null>(null);

function parseInitialRoute(): { view: PageView; adId: string | null; categoryId: string; keyword: string } {
  if (typeof window === 'undefined') return { view: 'home', adId: null, categoryId: '', keyword: '' };
  const path = window.location.pathname;
  const keyword = (new URLSearchParams(window.location.search).get('q') || '').trim().slice(0, 120);
  if (path.startsWith('/admin')) return { view: 'admin', adId: null, categoryId: '', keyword: '' };
  if (path.startsWith('/post-ad')) return { view: 'post-ad', adId: null, categoryId: '', keyword: '' };
  if (path.startsWith('/dashboard')) return { view: 'dashboard', adId: null, categoryId: '', keyword: '' };
  if (path.startsWith('/messages')) return { view: 'messages', adId: null, categoryId: '', keyword: '' };
  if (path.startsWith('/browse')) return { view: 'browse', adId: null, categoryId: '', keyword };
  if (path.startsWith('/category/')) {
    return { view: 'browse', adId: null, categoryId: path.replace('/category/', '').trim(), keyword };
  }
  if (path.startsWith('/ad/')) {
    return { view: 'ad-detail', adId: path.replace('/ad/', '').trim(), categoryId: '', keyword: '' };
  }
  if (path.startsWith('/games')) return { view: 'games', adId: null, categoryId: '', keyword: '' };
  if (path.startsWith('/software')) return { view: 'software', adId: null, categoryId: '', keyword: '' };
  if (path.startsWith('/movies')) return { view: 'movies', adId: null, categoryId: '', keyword: '' };
  if (path.startsWith('/property-bot')) return { view: 'property-bot', adId: null, categoryId: '', keyword: '' };
  if (path.startsWith('/alerts')) return { view: 'alerts', adId: null, categoryId: '', keyword: '' };
  if (path.startsWith('/about')) return { view: 'about', adId: null, categoryId: '', keyword: '' };
  if (path.startsWith('/contact')) return { view: 'contact', adId: null, categoryId: '', keyword: '' };
  if (path.startsWith('/privacy')) return { view: 'privacy', adId: null, categoryId: '', keyword: '' };
  if (path.startsWith('/terms')) return { view: 'terms', adId: null, categoryId: '', keyword: '' };
  return { view: 'home', adId: null, categoryId: '', keyword };
}

export function AppProvider({ children }: { children: ReactNode }) {
  const initialRoute = parseInitialRoute();
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserPublic | null>(null);
  const [userPrivate, setUserPrivate] = useState<UserPrivate | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);

  const [lang, setLangState] = useState<Language>(() => {
    try {
      return (localStorage.getItem('smg_lang') as Language) === 'ur' ? 'ur' : 'en';
    } catch {
      return 'en';
    }
  });
  const [selectedCity, setSelectedCity] = useState<string>('');

  const [view, setView] = useState<PageView>(initialRoute.view);
  const [selectedAdId, setSelectedAdId] = useState<string | null>(initialRoute.adId);
  const [selectedAdObj, setSelectedAdObj] = useState<Advertisement | null>(null);
  const [editingAd, setEditingAd] = useState<Advertisement | null>(null);
  const [activeChatId, setActiveChatId] = useState<string | null>(null);

  const [filters, setFiltersState] = useState<SearchFilters>({
    ...DEFAULT_FILTERS,
    categoryId: initialRoute.categoryId,
    keyword: initialRoute.keyword,
  });

  const [firestoreCategories, setFirestoreCategories] = useState<Category[]>([]);
  const [firestoreBanners, setFirestoreBanners] = useState<Banner[]>([]);
  const [siteSettings, setSiteSettings] = useState<WebsiteSettings>(DEFAULT_SITE_SETTINGS);
  const [liveAds, setLiveAds] = useState<Advertisement[]>([]);
  const [rawPaidFeaturedAds, setRawPaidFeaturedAds] = useState<Advertisement[]>([]);
  const [demoAds, setDemoAds] = useState<Advertisement[]>([]);
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [postLoginView, setPostLoginView] = useState<PageView | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const autoSeedAttemptedRef = useRef(false);
  const internalNavCountRef = useRef(0);

  const notify = useCallback((message: string, tone: 'success' | 'error' | 'info' = 'info') => {
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-3), { id, message, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 4500);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const setLang = useCallback((next: Language) => {
    setLangState(next);
    try {
      localStorage.setItem('smg_lang', next);
    } catch {
      // ignore storage error
    }
  }, []);

  const t = useCallback(
    (key: string) => {
      return TRANSLATIONS[lang][key] ?? TRANSLATIONS.en[key] ?? key;
    },
    [lang]
  );

  // Boot Firestore connectivity check and record site visit once per session
  useEffect(() => {
    testConnection();
    recordSiteVisit();
  }, []);

  // Auth listener
  const loadUserDetails = useCallback(async (user: User) => {
    try {
      const profile = await syncUserProfileOnLogin(user);
      setUserProfile(profile);
    } catch (err) {
      console.error('Failed to sync user profile:', err);
    }
    try {
      const [priv, adminFlag] = await Promise.all([
        getUserPrivateInfo(user.uid).catch(() => null),
        checkIsAdmin(user).catch(() => false),
      ]);
      setUserPrivate(priv);
      setIsAdmin(adminFlag);
      try {
        if (adminFlag) {
          window.localStorage.setItem('smg_admin_no_ads', '1');
        } else {
          window.localStorage.removeItem('smg_admin_no_ads');
        }
      } catch {
        // ignore storage restriction
      }
    } catch (err) {
      console.error('Failed to load user details:', err);
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user) {
        await loadUserDetails(user);
      } else {
        setUserProfile(null);
        setUserPrivate(null);
        setIsAdmin(false);
        setFavoriteIds([]);
      }
      setAuthReady(true);
    });
    return unsub;
  }, [loadUserDetails]);

  const refreshProfile = useCallback(async () => {
    if (firebaseUser) {
      await loadUserDetails(firebaseUser);
    }
  }, [firebaseUser, loadUserDetails]);

  // Public Firestore listeners
  useEffect(() => {
    const unsubAds = subscribeApprovedAds(
      (ads) => setLiveAds(ads),
      (err) => console.error('Ads subscription error:', err)
    );
    const unsubPaid = subscribeActivePaidFeaturedAds(
      (ads) => setRawPaidFeaturedAds(ads),
      (err) => console.error('Paid featured ads subscription error:', err)
    );
    const unsubCats = subscribeCategories((cats) => setFirestoreCategories(cats));
    const unsubBanners = subscribeBanners((banners) => setFirestoreBanners(banners));
    const unsubSettings = subscribeWebsiteSettings((s) => setSiteSettings({ ...DEFAULT_SITE_SETTINGS, ...s }));
    return () => {
      unsubAds();
      unsubPaid();
      unsubCats();
      unsubBanners();
      unsubSettings();
    };
  }, []);

  // Keep browser tab icon & mobile home-screen icon synced with Admin custom logo
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const rawLogo = (siteSettings.customLogoUrl || '').trim();
    const activeIcon =
      rawLogo && (rawLogo.startsWith('/assets/') || rawLogo.startsWith('/api/media/') || rawLogo.startsWith('/uploads/') || rawLogo.startsWith('https://'))
        ? rawLogo
        : '/assets/aistudio/SabMilega_Marketplace_Logo_a73bca0e.png';
    const iconLink = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
    if (iconLink && iconLink.getAttribute('href') !== activeIcon) {
      iconLink.setAttribute('href', activeIcon);
    }
    const appleLink = document.querySelector<HTMLLinkElement>('link[rel="apple-touch-icon"]');
    if (appleLink && appleLink.getAttribute('href') !== activeIcon) {
      appleLink.setAttribute('href', activeIcon);
    }
  }, [siteSettings.customLogoUrl]);

  // Database-backed Demo Listings listener gated by global setting
  const demosEnabled = siteSettings.demoListingsEnabled !== false;
  useEffect(() => {
    if (!demosEnabled) {
      setDemoAds([]);
      return;
    }
    const unsubDemos = subscribeActiveDemoAds(
      (ads) => setDemoAds(ads),
      (err) => console.error('Demo ads subscription error:', err)
    );
    return unsubDemos;
  }, [demosEnabled]);

  // Automatically populate 100 Demo Listings once when verified admin opens app (never overwrites existing records)
  useEffect(() => {
    if (!authReady || !firebaseUser || !isAdmin) return;
    if (siteSettings.demoSeeded === true || autoSeedAttemptedRef.current) return;
    autoSeedAttemptedRef.current = true;
    const actorName = userProfile?.displayName || firebaseUser.email || 'Administrator';
    seedDemoListingsInFirestore(firebaseUser.uid, actorName)
      .then((res) => {
        if (res.created > 0) {
          notify(`Automatically populated ${res.created} Demo Listings in database.`, 'success');
        }
      })
      .catch((err) => {
        console.error('Auto-seed demo listings error:', err);
      });
  }, [authReady, firebaseUser, isAdmin, siteSettings.demoSeeded, userProfile?.displayName, notify]);

  // Favorites listener gated on authReady + uid
  const uid = firebaseUser?.uid;
  useEffect(() => {
    if (!authReady || !uid) {
      setFavoriteIds([]);
      return;
    }
    const unsubFav = subscribeFavorites(uid, (ids) => setFavoriteIds(ids));
    return unsubFav;
  }, [authReady, uid]);

  // Browser back/forward navigation support (clears stale detail state cleanly)
  useEffect(() => {
    const onPop = () => {
      const parsed = parseInitialRoute();
      setView(parsed.view);
      setSelectedAdId(parsed.adId);
      if (parsed.view !== 'ad-detail') {
        setSelectedAdObj(null);
      }
      if (parsed.categoryId) {
        setFiltersState((prev) => ({ ...prev, categoryId: parsed.categoryId, subcategory: '', make: '' }));
      } else if (parsed.view === 'home') {
        setFiltersState((prev) => ({ ...prev, categoryId: '', subcategory: '', make: '' }));
      }
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  // Global keyboard shortcut to open Admin cleanly without triggering page ad scripts: Alt+A or Ctrl+Alt+A
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!e.altKey || e.metaKey) return;
      if (e.key.toLowerCase() !== 'a') return;
      const target = e.target as HTMLElement | null;
      if (target && target.isContentEditable) return;
      e.preventDefault();
      e.stopPropagation();
      if (!window.location.pathname.startsWith('/admin')) {
        window.location.assign('/admin');
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, []);

  const categories = useMemo(() => {
    return firestoreCategories.length > 0 ? firestoreCategories : DEFAULT_CATEGORIES;
  }, [firestoreCategories]);

  const banners = useMemo(() => {
    return firestoreBanners.length > 0 ? firestoreBanners : DEFAULT_BANNERS;
  }, [firestoreBanners]);

  const paidFeaturedAds = useMemo(() => {
    const todayPK = getPakistanDateKey();
    return rawPaidFeaturedAds.filter((ad) => {
      if (ad.isActive === false) return false;
      if (ad.paidExpiresDate && ad.paidExpiresDate < todayPK) return false;
      return true;
    });
  }, [rawPaidFeaturedAds]);

  // Real user listings ALWAYS lead ahead of demo listings; Paid Featured Ads sit at top priority
  const sortedLiveAds = useMemo(() => {
    return [...liveAds].sort((a, b) => {
      const aTime = (a.createdAt as { toMillis?: () => number })?.toMillis?.() ?? 0;
      const bTime = (b.createdAt as { toMillis?: () => number })?.toMillis?.() ?? 0;
      return bTime - aTime;
    });
  }, [liveAds]);

  const allVisibleAds = useMemo(() => {
    const promotedSourceIds = new Set(
      paidFeaturedAds.map((p) => p.sourceAdId).filter((id): id is string => Boolean(id))
    );
    const nonPromotedLive = sortedLiveAds.filter((ad) => !promotedSourceIds.has(ad.id));
    const realAndPaid = [...paidFeaturedAds, ...nonPromotedLive];
    if (!demosEnabled) return realAndPaid;
    return [...realAndPaid, ...demoAds];
  }, [paidFeaturedAds, sortedLiveAds, demoAds, demosEnabled]);

  const setFilters = useCallback(
    (updater: Partial<SearchFilters> | ((prev: SearchFilters) => SearchFilters)) => {
      setFiltersState((prev) => (typeof updater === 'function' ? updater(prev) : { ...prev, ...updater }));
    },
    []
  );

  const resetFilters = useCallback(() => {
    setFiltersState(DEFAULT_FILTERS);
  }, []);

  const navigate = useCallback(
    (
      nextView: PageView,
      opts?: { ad?: Advertisement; adId?: string; chatId?: string; categoryId?: string }
    ) => {
      // Entering Admin from another route always does a clean reload
      // so third-party ad listeners (Monetag / Adsterra) are completely purged from memory.
      if (nextView === 'admin' && typeof window !== 'undefined' && !window.location.pathname.startsWith('/admin')) {
        window.location.assign('/admin');
        return;
      }

      setView(nextView);
      if (opts?.ad) {
        setSelectedAdObj(opts.ad);
        setSelectedAdId(opts.ad.id);
        if (nextView === 'edit-ad') setEditingAd(opts.ad);
      } else if (opts?.adId) {
        setSelectedAdId(opts.adId);
        setSelectedAdObj(null);
      } else if (nextView !== 'ad-detail') {
        setSelectedAdObj(null);
      }
      if (opts?.chatId !== undefined) {
        setActiveChatId(opts.chatId);
      }
      if (opts?.categoryId !== undefined) {
        setFiltersState((prev) => ({ ...prev, categoryId: opts.categoryId || '', subcategory: '', make: '' }));
      }

      let targetUrl = '/';
      if (nextView === 'browse') targetUrl = opts?.categoryId ? `/category/${opts.categoryId}` : '/browse';
      else if (nextView === 'ad-detail') targetUrl = `/ad/${opts?.ad?.id || opts?.adId || ''}`;
      else if (nextView === 'post-ad') targetUrl = '/post-ad';
      else if (nextView === 'edit-ad') targetUrl = '/post-ad';
      else if (nextView === 'dashboard') targetUrl = '/dashboard';
      else if (nextView === 'messages') targetUrl = '/messages';
      else if (nextView === 'admin') targetUrl = '/admin';
      else if (nextView === 'games') targetUrl = '/games';
      else if (nextView === 'software') targetUrl = '/software';
      else if (nextView === 'movies') targetUrl = '/movies';
      else if (nextView === 'property-bot') targetUrl = '/property-bot';
      else if (nextView === 'alerts') targetUrl = '/alerts';
      else if (nextView === 'about') targetUrl = '/about';
      else if (nextView === 'contact') targetUrl = '/contact';
      else if (nextView === 'privacy') targetUrl = '/privacy';
      else if (nextView === 'terms') targetUrl = '/terms';

      if (window.location.pathname !== targetUrl) {
        try {
          window.history.pushState({ view: nextView }, '', targetUrl);
          internalNavCountRef.current += 1;
        } catch {
          // ignore history restriction
        }
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    []
  );

  const goBack = useCallback(() => {
    if (internalNavCountRef.current > 0 && window.history.length > 1) {
      internalNavCountRef.current = Math.max(0, internalNavCountRef.current - 1);
      window.history.back();
      return;
    }
    navigate('browse');
  }, [navigate]);

  useEffect(() => {
    if (firebaseUser && postLoginView) {
      const target = postLoginView;
      setPostLoginView(null);
      navigate(target);
    }
  }, [firebaseUser, postLoginView, navigate]);

  const toggleFavorite = useCallback(
    async (adId: string) => {
      if (!firebaseUser) {
        setAuthModalOpen(true);
        notify('Please sign in to save advertisements to favorites.', 'info');
        return;
      }
      const isFav = favoriteIds.includes(adId);
      try {
        await toggleFavoriteAd(firebaseUser.uid, adId, isFav);
        notify(isFav ? 'Removed from saved ads.' : 'Saved to your favorites.', 'success');
      } catch {
        notify('Could not update favorites.', 'error');
      }
    },
    [firebaseUser, favoriteIds, notify]
  );

  const handleLogout = useCallback(async () => {
    try {
      window.localStorage.removeItem('smg_admin_no_ads');
    } catch {
      // ignore storage restriction
    }
    await signOut(auth);
    notify('Signed out securely.', 'info');
    if (view === 'dashboard' || view === 'post-ad' || view === 'edit-ad' || view === 'messages') {
      navigate('home');
    }
  }, [notify, view, navigate]);

  const value: AppContextValue = {
    authReady,
    firebaseUser,
    userProfile,
    userPrivate,
    isAdmin,
    lang,
    setLang,
    t,
    selectedCity,
    setSelectedCity,
    view,
    selectedAdId,
    selectedAdObj,
    editingAd,
    activeChatId,
    filters,
    setFilters,
    resetFilters,
    navigate,
    goBack,
    categories,
    banners,
    siteSettings,
    liveAds: sortedLiveAds,
    paidFeaturedAds,
    demoAds,
    allVisibleAds,
    favoriteIds,
    toggleFavorite,
    authModalOpen,
    openAuthModal: (redirectAfterLogin?: PageView) => {
      if (typeof redirectAfterLogin === 'string') setPostLoginView(redirectAfterLogin);
      setAuthModalOpen(true);
    },
    closeAuthModal: () => {
      setAuthModalOpen(false);
    },
    handleLogout,
    refreshProfile,
    toasts,
    notify,
    dismissToast,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
