import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Building2,
  Check,
  CheckCircle2,
  Copy,
  Crown,
  Download,
  ExternalLink,
  MapPin,
  Phone,
  Search,
  SlidersHorizontal,
  Smartphone,
  Wallet,
  X,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { PAKISTAN_CITIES } from '../data/categoriesAndCities';
import { formatPKR } from '../i18n/translations';
import { getApkAnchorProps, isSafeApkUrl } from '../lib/apkUtils';
import { copyTextToClipboard } from '../lib/shareUtils';
import { PAID_FEATURED_PACKAGES } from '../types/marketplace';
import { AdCard } from './AdCard';
import {
  AdsterraBanner320x50,
  AdsterraBanner468x60,
  AdsterraNativeBanner,
  AdsterraSmartlinkBanner,
} from './AdsterraManager';
import { CategoryHdLogo } from './BrandLogo';
import { HeroShowcaseSlider } from './HeroShowcaseSlider';
import { NewYearSlider } from './NewYearSlider';
import { PaidFeaturedSlider } from './PaidFeaturedSlider';

export function HomeView() {
  const {
    lang,
    setLang,
    t,
    selectedCity,
    setSelectedCity,
    categories,
    banners,
    siteSettings,
    liveAds,
    paidFeaturedAds,
    allVisibleAds,
    filters,
    setFilters,
    isAdmin,
    notify,
    navigate,
  } = useApp();

  const [heroKeyword, setHeroKeyword] = useState(filters.keyword);
  const [heroCategory, setHeroCategory] = useState(filters.categoryId);
  const [heroCity, setHeroCity] = useState(selectedCity || filters.city);
  const [showAllCats, setShowAllCats] = useState(false);
  const [paidBookingOpen, setPaidBookingOpen] = useState(false);
  const [selectedPkgId, setSelectedPkgId] = useState(PAID_FEATURED_PACKAGES[0].id);
  const [bookingAdTitle, setBookingAdTitle] = useState('');
  const [bookingPayMethod, setBookingPayMethod] = useState<'EasyPaisa' | 'Bank Transfer' | 'JazzCash'>('EasyPaisa');
  const [bookingTrxRef, setBookingTrxRef] = useState('');
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const demosGloballyEnabled = siteSettings.demoListingsEnabled !== false;
  const showDemos = demosGloballyEnabled && filters.includeSamples;

  const visiblePool = useMemo(() => {
    const base = showDemos ? allVisibleAds : liveAds;
    return [...base].sort((a, b) => Number(Boolean(a.isDemo || a.isSample)) - Number(Boolean(b.isDemo || b.isSample)));
  }, [allVisibleAds, liveAds, showDemos]);

  const paidPanelAds = useMemo(() => {
    return paidFeaturedAds;
  }, [paidFeaturedAds]);

  const bookingPhone = (siteSettings.supportPhone || '03312268497').trim();
  const bookingDigits = bookingPhone.replace(/[^0-9]/g, '');
  const bookingWaNumber = bookingDigits.startsWith('0') ? `92${bookingDigits.slice(1)}` : bookingDigits;

  const selectedPkg = useMemo(
    () => PAID_FEATURED_PACKAGES.find((p) => p.id === selectedPkgId) || PAID_FEATURED_PACKAGES[0],
    [selectedPkgId]
  );

  const easypaisaTitle = (siteSettings.easypaisaTitle || 'Muhammad Imran').trim();
  const easypaisaNumber = (siteSettings.easypaisaNumber || bookingPhone).trim();
  const bankName = (siteSettings.bankName || '').trim();
  const bankAccountTitle = (siteSettings.bankAccountTitle || 'Muhammad Imran').trim();
  const bankAccountNumber = (siteSettings.bankAccountNumber || '').trim();
  const bankIban = (siteSettings.bankIban || '').trim();
  const jazzcashNumber = (siteSettings.jazzcashNumber || '').trim();
  const hasBankDetails = Boolean(bankName || bankAccountNumber || bankIban);

  const handleCopyPaymentField = async (fieldKey: string, label: string, value: string) => {
    const ok = await copyTextToClipboard(value);
    if (ok) {
      setCopiedField(fieldKey);
      notify(`${label} copied: ${value}`, 'success');
      window.setTimeout(() => {
        setCopiedField((prev) => (prev === fieldKey ? null : prev));
      }, 2000);
    } else {
      notify(`Could not copy ${label}`, 'error');
    }
  };

  const bookingWhatsAppMessage = useMemo(() => {
    const lines = [
      'Assalam-o-Alaikum, I want to book a Paid Featured Ad on SAB MILE GA.',
      `Package: ${selectedPkg.name} (${formatPKR(selectedPkg.pricePkr)})`,
      `Payment Method: ${bookingPayMethod}`,
    ];
    if (bookingAdTitle.trim()) {
      lines.push(`Product / Ad Title: ${bookingAdTitle.trim()}`);
    }
    if (bookingTrxRef.trim()) {
      lines.push(`Transaction ID / Ref: ${bookingTrxRef.trim()}`);
    }
    lines.push('Sending payment receipt screenshot and product photos now.');
    return lines.join('\n');
  }, [selectedPkg, bookingPayMethod, bookingAdTitle, bookingTrxRef]);

  const latestLiveAds = useMemo(() => {
    return liveAds.slice(0, 8);
  }, [liveAds]);

  const locationAds = useMemo(() => {
    const targetCity = selectedCity || 'Lahore';
    const matching = visiblePool.filter((ad) => (ad.city || '').toLowerCase() === targetCity.toLowerCase());
    return matching.length > 0 ? matching.slice(0, 8) : visiblePool.slice(0, 8);
  }, [visiblePool, selectedCity]);

  const recommendedAds = useMemo(() => {
    return visiblePool.slice(0, 8);
  }, [visiblePool]);

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setSelectedCity(heroCity);
    setFilters({
      keyword: heroKeyword,
      categoryId: heroCategory,
      subcategory: '',
      make: '',
      city: heroCity,
      area: '',
    });
    navigate('browse');
  };

  const activeBanner = banners[0];
  const partnerBanners = useMemo(
    () => banners.filter((b) => Boolean(b.imageUrl || b.externalUrl)),
    [banners]
  );
  const displayedCategories = showAllCats ? categories : categories.slice(0, 7);

  return (
    <div className="space-y-12 pb-16">
      {/* Continuous Colorful HD Happy New Year 2027 Celebration Slider */}
      <NewYearSlider />

      {/* Hero & Search Anchor */}
      <section className="relative overflow-hidden bg-gradient-to-br from-emerald-50/85 via-white to-amber-50/45 border-b border-slate-200">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 w-96 h-96 rounded-full bg-teal-400/10 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-24 w-96 h-96 rounded-full bg-amber-400/10 blur-3xl"
        />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 py-8 lg:py-12">
          {/* Sub-header Utility Controls (Language & City) */}
          <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
            <div className="flex items-center gap-2 text-xs text-slate-600">
              <MapPin className="w-4 h-4 text-emerald-700 shrink-0" />
              <label htmlFor="global-city-select" className="sr-only">
                Select City
              </label>
              <select
                id="global-city-select"
                value={selectedCity}
                onChange={(e) => {
                  setSelectedCity(e.target.value);
                  setHeroCity(e.target.value);
                }}
                className="bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-xs font-medium text-slate-800 shadow-2xs focus:outline-none focus:ring-2 focus:ring-emerald-600"
              >
                <option value="">{t('allPakistan')}</option>
                {PAKISTAN_CITIES.map((c) => (
                  <option key={c.name} value={c.name}>
                    {lang === 'ur' ? c.nameUr : c.name}
                  </option>
                ))}
              </select>
              <span aria-hidden="true" className="text-slate-300">
                ·
              </span>
              <span className="text-slate-600 font-medium">PKR Currency</span>
            </div>

            <div className="flex items-center gap-3">
              <div className="inline-flex items-center p-0.5 bg-white border border-slate-200 rounded-lg shadow-2xs" role="group" aria-label="Language switch">
                <button
                  type="button"
                  onClick={() => setLang('en')}
                  className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors ${
                    lang === 'en' ? 'bg-emerald-700 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  English
                </button>
                <button
                  type="button"
                  onClick={() => setLang('ur')}
                  className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors ${
                    lang === 'ur' ? 'bg-emerald-700 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  اردو
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            <div className="lg:col-span-7 flex flex-col justify-center">
              <p className="text-xs font-bold uppercase tracking-wider text-emerald-700 mb-2">
                {activeBanner ? (lang === 'ur' ? activeBanner.titleUr : activeBanner.title) : t('tagline')}
              </p>
              <h1
                className={`text-3xl sm:text-4xl lg:text-[44px] font-extrabold text-slate-900 tracking-tight leading-[1.14] text-balance mb-4 ${
                  lang === 'ur' ? 'font-urdu text-right' : ''
                }`}
              >
                {t('heroTitle')}
              </h1>
              <p className={`text-base text-slate-600 max-w-2xl mb-7 ${lang === 'ur' ? 'font-urdu text-right' : ''}`}>
                {activeBanner ? (lang === 'ur' ? activeBanner.subtitleUr : activeBanner.subtitle) : t('heroSubtitle')}
              </p>

              {/* Unified Marketplace Search Bar */}
              <form
                onSubmit={handleHeroSearch}
                className="bg-white border border-slate-200/90 shadow-lg shadow-emerald-950/5 rounded-2xl p-2 grid grid-cols-1 sm:grid-cols-12 gap-2"
              >
                <div className="sm:col-span-5 relative flex items-center">
                  <Search className="w-4 h-4 text-emerald-600 absolute left-3 pointer-events-none" />
                  <input
                    type="text"
                    value={heroKeyword}
                    onChange={(e) => setHeroKeyword(e.target.value)}
                    placeholder={t('searchPlaceholder')}
                    className="w-full pl-9 pr-3 py-2.5 bg-slate-50/80 border border-slate-200 rounded-xl text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>

                <div className="sm:col-span-3">
                  <select
                    value={heroCategory}
                    onChange={(e) => setHeroCategory(e.target.value)}
                    aria-label={t('categoryLabel')}
                    className="w-full px-3 py-2.5 bg-slate-50/80 border border-slate-200 rounded-xl text-sm text-slate-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  >
                    <option value="">{t('allCategories')}</option>
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {lang === 'ur' ? cat.nameUr : cat.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <select
                    value={heroCity}
                    onChange={(e) => setHeroCity(e.target.value)}
                    aria-label={t('cityLabel')}
                    className="w-full px-3 py-2.5 bg-slate-50/80 border border-slate-200 rounded-xl text-sm text-slate-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  >
                    <option value="">{t('allPakistan')}</option>
                    {PAKISTAN_CITIES.map((c) => (
                      <option key={c.name} value={c.name}>
                        {lang === 'ur' ? c.nameUr : c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <button
                    type="submit"
                    className="w-full h-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-emerald-700 to-teal-600 hover:from-emerald-800 hover:to-teal-700 text-white text-sm font-semibold shadow-sm transition-all whitespace-nowrap"
                  >
                    {t('searchBtn')}
                  </button>
                </div>
              </form>

              <div className="flex flex-wrap items-center justify-between gap-4 mt-4 text-xs text-slate-500">
                <div className="flex items-center gap-4">
                  <button
                    type="button"
                    onClick={() => navigate('browse')}
                    className="inline-flex items-center gap-1.5 font-semibold text-slate-700 hover:text-emerald-800"
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5 text-emerald-700" />
                    <span>{t('filters')}</span>
                  </button>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums font-medium text-slate-600">{liveAds.length} Verified Live Ads</span>
                </div>

                {demosGloballyEnabled && (
                  <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={filters.includeSamples}
                      onChange={(e) => setFilters({ includeSamples: e.target.checked })}
                      className="rounded border-slate-300 text-emerald-700 focus:ring-emerald-600"
                    />
                    <span>{t('includeSamples')}</span>
                  </label>
                )}
              </div>
            </div>

            <div className="lg:col-span-5">
              <HeroShowcaseSlider />
            </div>
          </div>
        </div>
      </section>

      {/* Popular Categories with Large HD Colorful Logos */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-3">
            <span className="w-1.5 h-7 rounded-full bg-gradient-to-b from-emerald-600 to-amber-500" aria-hidden="true" />
            <div>
              <h2 className="text-xl sm:text-2xl font-bold text-slate-900">{t('popularCategories')}</h2>
              <p className="text-xs text-slate-500 mt-0.5">Explore cars, bikes, mobiles, property &amp; daily essentials</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowAllCats((prev) => !prev)}
            className="text-sm font-semibold text-emerald-800 hover:text-emerald-950 hover:underline whitespace-nowrap"
          >
            {showAllCats ? 'Show Fewer' : t('viewAllCategories')}
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
          {displayedCategories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => navigate('browse', { categoryId: cat.id })}
              className="group bg-white border border-slate-200/90 hover:border-emerald-400 rounded-2xl p-4 sm:p-5 text-center shadow-2xs hover:shadow-lg hover:shadow-emerald-950/5 hover:-translate-y-1 transition-all duration-200 flex flex-col items-center justify-center gap-3"
            >
              <CategoryHdLogo name={cat.iconName} size="lg" />
              <div className="min-w-0 w-full">
                <p
                  className={`text-sm font-bold text-slate-900 group-hover:text-emerald-800 truncate transition-colors ${
                    lang === 'ur' ? 'font-urdu' : ''
                  }`}
                >
                  {lang === 'ur' ? cat.nameUr : cat.name}
                </p>
                <p className="text-xs text-slate-500 truncate mt-0.5 tabular-nums">
                  {Array.isArray(cat.subcategories) ? cat.subcategories.length : 0} subcategories
                </p>
              </div>
            </button>
          ))}

          {/* Games Download Hub Icon Card */}
          <button
            type="button"
            onClick={() => navigate('games')}
            className="group bg-white border border-slate-200/90 hover:border-fuchsia-400 rounded-2xl p-4 sm:p-5 text-center shadow-2xs hover:shadow-lg hover:shadow-fuchsia-950/10 hover:-translate-y-1 transition-all duration-200 flex flex-col items-center justify-center gap-3"
          >
            <CategoryHdLogo name="Gamepad2" size="lg" />
            <div className="min-w-0 w-full">
              <p
                className={`text-sm font-bold text-slate-900 group-hover:text-fuchsia-700 truncate transition-colors ${
                  lang === 'ur' ? 'font-urdu' : ''
                }`}
              >
                {lang === 'ur' ? 'گیمز' : 'Games'}
              </p>
              <p className={`text-xs text-slate-500 truncate mt-0.5 ${lang === 'ur' ? 'font-urdu' : ''}`}>
                {lang === 'ur' ? 'ڈاؤن لوڈ پینل' : 'Download Hub'}
              </p>
            </div>
          </button>

          {/* Software Download Hub Icon Card */}
          <button
            type="button"
            onClick={() => navigate('software')}
            className="group bg-white border border-slate-200/90 hover:border-sky-400 rounded-2xl p-4 sm:p-5 text-center shadow-2xs hover:shadow-lg hover:shadow-sky-950/10 hover:-translate-y-1 transition-all duration-200 flex flex-col items-center justify-center gap-3"
          >
            <CategoryHdLogo name="Download" size="lg" />
            <div className="min-w-0 w-full">
              <p
                className={`text-sm font-bold text-slate-900 group-hover:text-sky-700 truncate transition-colors ${
                  lang === 'ur' ? 'font-urdu' : ''
                }`}
              >
                {lang === 'ur' ? 'سافٹ ویئر' : 'Software'}
              </p>
              <p className={`text-xs text-slate-500 truncate mt-0.5 ${lang === 'ur' ? 'font-urdu' : ''}`}>
                {lang === 'ur' ? 'ایپس اور ٹولز' : 'Apps & Tools'}
              </p>
            </div>
          </button>

          {/* Movies Hub Icon Card */}
          <button
            type="button"
            onClick={() => navigate('movies')}
            className="group bg-white border border-slate-200/90 hover:border-rose-400 rounded-2xl p-4 sm:p-5 text-center shadow-2xs hover:shadow-lg hover:shadow-rose-950/10 hover:-translate-y-1 transition-all duration-200 flex flex-col items-center justify-center gap-3"
          >
            <CategoryHdLogo name="Film" size="lg" />
            <div className="min-w-0 w-full">
              <p
                className={`text-sm font-bold text-slate-900 group-hover:text-rose-700 truncate transition-colors ${
                  lang === 'ur' ? 'font-urdu' : ''
                }`}
              >
                {lang === 'ur' ? 'موویز' : 'Movies'}
              </p>
              <p className={`text-xs text-slate-500 truncate mt-0.5 ${lang === 'ur' ? 'font-urdu' : ''}`}>
                {lang === 'ur' ? 'فلمیں اور سیریز' : 'HD & Series'}
              </p>
            </div>
          </button>
        </div>
      </section>

      {/* Admin-Published Partner & Promotional Banners */}
      {partnerBanners.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {partnerBanners.map((b) => (
              <div
                key={b.id}
                className="bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col sm:flex-row items-stretch"
              >
                {b.imageUrl && (
                  <div className="sm:w-44 h-40 sm:h-auto bg-slate-100 shrink-0">
                    <img
                      src={b.imageUrl}
                      alt={lang === 'ur' ? b.titleUr : b.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
                <div className="p-5 flex-1 flex flex-col justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-emerald-800 mb-1">
                      Partner Promotion
                    </p>
                    <h3 className={`text-base font-bold text-slate-900 ${lang === 'ur' ? 'font-urdu' : ''}`}>
                      {lang === 'ur' ? b.titleUr || b.title : b.title}
                    </h3>
                    {(b.subtitle || b.subtitleUr) && (
                      <p className={`text-xs text-slate-600 mt-1 ${lang === 'ur' ? 'font-urdu' : ''}`}>
                        {lang === 'ur' ? b.subtitleUr || b.subtitle : b.subtitle}
                      </p>
                    )}
                  </div>
                  {b.externalUrl && /^https?:\/\//i.test(b.externalUrl) ? (
                    <a
                      href={b.externalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-800 hover:underline w-fit"
                    >
                      <span>{lang === 'ur' ? b.ctaTextUr || b.ctaText : b.ctaText || 'Visit Partner'}</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  ) : (
                    <button
                      type="button"
                      onClick={() => navigate('browse', b.targetCategory ? { categoryId: b.targetCategory } : undefined)}
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-800 hover:underline w-fit"
                    >
                      <span>{lang === 'ur' ? b.ctaTextUr || b.ctaText : b.ctaText || 'Explore'}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Sponsored Deals (Adsterra Smartlink_1) */}
      <AdsterraSmartlinkBanner />

      {/* Adsterra Native Banner (sabmilega.live) */}
      <AdsterraNativeBanner />

      {/* Exclusive Paid Featured Ads Panel (Paid Ads Only) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="bg-gradient-to-br from-amber-50/85 via-white to-amber-50/45 border border-amber-300/80 rounded-3xl p-4 sm:p-5 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-amber-950 text-amber-300 flex items-center justify-center shrink-0 shadow-xs">
                <Crown className="w-5 h-5" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-xl sm:text-2xl font-bold text-slate-900">{t('featuredAds')}</h2>
                  <span className="px-2 py-0.5 rounded-md bg-amber-950 text-amber-200 text-[11px] font-bold uppercase tracking-wider">
                    Paid Only
                  </span>
                </div>
                <p className={`text-xs text-slate-600 mt-0.5 ${lang === 'ur' ? 'font-urdu' : ''}`}>
                  {t('paidPanelSubtitle')}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => setPaidBookingOpen(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-950 hover:bg-amber-900 text-amber-100 text-xs font-bold transition-colors whitespace-nowrap"
              >
                <Crown className="w-3.5 h-3.5 text-amber-300" />
                <span>{t('bookPaidSlot')}</span>
              </button>
              <button
                type="button"
                onClick={() => setPaidBookingOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 text-xs font-bold transition-colors whitespace-nowrap"
              >
                <Wallet className="w-3.5 h-3.5 text-emerald-700" />
                <span>{lang === 'ur' ? 'بینک اور ایزی پیسہ تفصیلات' : 'Bank & EasyPaisa Details'}</span>
              </button>
              {paidFeaturedAds.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setFilters({ featuredOnly: true });
                    navigate('browse');
                  }}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-amber-300 bg-white hover:bg-amber-50 text-xs font-semibold text-amber-950 whitespace-nowrap"
                >
                  <span>View all ({paidFeaturedAds.length})</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {paidPanelAds.length > 0 ? (
            <PaidFeaturedSlider ads={paidPanelAds} />
          ) : (
            <div className="bg-white/95 border border-amber-200 rounded-2xl p-8 text-center">
              <p className="text-sm font-bold text-slate-900 mb-1">
                {lang === 'ur' ? 'پیڈ فیچرڈ پینل دستیاب ہے' : 'Exclusive Paid Featured Panel'}
              </p>
              <p className="text-xs text-slate-600 max-w-xl mx-auto mb-4 leading-relaxed">
                {t('paidOnlyNotice')} Showcase your business, vehicle, property, or electronics at the very top of SAB MILE GA.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setPaidBookingOpen(true)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-950 hover:bg-amber-900 text-white text-xs font-bold"
                >
                  <Crown className="w-3.5 h-3.5 text-amber-300" />
                  <span>{t('bookPaidSlot')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPaidBookingOpen(true)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 text-xs font-bold"
                >
                  <Building2 className="w-3.5 h-3.5 text-emerald-700" />
                  <span>{lang === 'ur' ? 'بینک اور ایزی پیسہ اکاؤنٹ' : 'View Bank & EasyPaisa Accounts'}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Latest Live Approved Ads (clearly separated from preview samples) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-3">
            <span className="w-1.5 h-7 rounded-full bg-gradient-to-b from-emerald-600 to-teal-500" aria-hidden="true" />
            <div>
              <h2 className="text-xl sm:text-2xl font-bold text-slate-900">{t('latestAds')}</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Real community advertisements approved by SAB MILE GA administrators
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setFilters({ featuredOnly: false, includeSamples: false });
              navigate('browse');
            }}
            className="inline-flex items-center gap-1 text-sm font-semibold text-emerald-800 hover:underline whitespace-nowrap"
          >
            <span>Browse live ads</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {latestLiveAds.length > 0 ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
            {latestLiveAds.map((ad) => (
              <AdCard key={ad.id} ad={ad} />
            ))}
          </div>
        ) : (
          <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center shadow-2xs">
            <p className="text-sm font-semibold text-slate-900 mb-1">No community ads approved yet</p>
            <p className="text-xs text-slate-500 mb-4">
              Submit the first real listing or explore the curated preview listings below.
            </p>
            <button
              type="button"
              onClick={() => navigate('post-ad')}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-700 to-teal-600 hover:from-emerald-800 hover:to-teal-700 text-white text-xs font-semibold transition-all shadow-sm"
            >
              {t('postAd')}
            </button>
          </div>
        )}
      </section>

      {/* Adsterra 468x60 Display Banner (sabmilega.live) */}
      <AdsterraBanner468x60 />

      {/* Location & Recommended Listings */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-3">
            <span className="w-1.5 h-7 rounded-full bg-gradient-to-b from-sky-600 to-indigo-600" aria-hidden="true" />
            <div>
              <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
                {selectedCity ? `${t('locationAds')} · ${selectedCity}` : t('recommendedAds')}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {showDemos
                  ? 'Real user ads appear first, followed by clearly labeled Demo Listings'
                  : 'Showing verified live user listings only'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => navigate('browse')}
            className="inline-flex items-center gap-1 text-sm font-semibold text-emerald-800 hover:underline whitespace-nowrap"
          >
            <span>Explore all</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
          {(selectedCity ? locationAds : recommendedAds).map((ad) => (
            <AdCard key={`${ad.id}_rec`} ad={ad} />
          ))}
        </div>
      </section>

      {/* Adsterra 320x50 Mobile/Display Banner (sabmilega.live) */}
      <AdsterraBanner320x50 />

      {/* Android App APK Download Banner (Controlled by Admin) */}
      {siteSettings.apkEnabled &&
        isSafeApkUrl(siteSettings.apkUrl) &&
        (() => {
          const anchorProps = getApkAnchorProps(siteSettings.apkUrl as string, siteSettings.apkFileName);
          if (!anchorProps) return null;
          return (
            <section className="max-w-7xl mx-auto px-4 sm:px-6">
              <div className="bg-gradient-to-r from-emerald-950 via-teal-900 to-emerald-900 text-white rounded-2xl p-6 sm:p-8 shadow-lg shadow-emerald-950/15 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-xl bg-white/15 ring-1 ring-white/20 flex items-center justify-center shrink-0">
                    <Smartphone className="w-6 h-6 text-amber-300" />
                  </div>
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-emerald-300">
                      <span>Android App (APK)</span>
                      {siteSettings.apkVersion && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{siteSettings.apkVersion}</span>
                        </>
                      )}
                      {siteSettings.apkFileSize && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">{siteSettings.apkFileSize}</span>
                        </>
                      )}
                    </div>
                    <h2 className={`text-xl font-bold text-white ${lang === 'ur' ? 'font-urdu' : ''}`}>
                      {lang === 'ur'
                        ? 'سب ملے گا اینڈرائیڈ ایپ ڈاؤن لوڈ کریں'
                        : 'Download the SAB MILE GA Android App'}
                    </h2>
                    <p className="text-xs sm:text-sm text-emerald-100/85 max-w-2xl">
                      {siteSettings.apkReleaseNotes ||
                        'Browse listings, upload photos from your phone, and chat with sellers across Pakistan.'}
                    </p>
                  </div>
                </div>

                <a
                  href={anchorProps.href}
                  download={anchorProps.download}
                  target={anchorProps.target}
                  rel={anchorProps.rel}
                  data-no-ads="true"
                  onClick={(e) => e.stopPropagation()}
                  className="inline-flex items-center gap-2.5 px-6 py-3 rounded-xl bg-white text-emerald-950 hover:bg-emerald-50 text-sm font-bold transition-colors whitespace-nowrap shrink-0"
                >
                  <Download className="w-4 h-4" />
                  <span>{lang === 'ur' ? 'APK ڈاؤن لوڈ کریں' : 'Download APK'}</span>
                </a>
              </div>
            </section>
          );
        })()}

      {/* Modal: Paid Featured Slot Packages & Official Payment Accounts */}
      {paidBookingOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/65 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white border border-slate-200 rounded-2xl shadow-2xl w-full max-w-3xl p-5 sm:p-6 space-y-5 my-auto max-h-[92vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-3">
              <div>
                <div className="flex items-center gap-2 text-amber-800 text-xs font-bold uppercase tracking-wider">
                  <Crown className="w-4 h-4" />
                  <span>Paid Featured Ads · Packages &amp; Payment Accounts</span>
                </div>
                <h3 className="text-lg font-bold text-slate-900 mt-0.5">
                  {lang === 'ur'
                    ? 'پیڈ فیچرڈ اشتہار بک کریں اور پیمنٹ بھیجیں'
                    : 'Book Paid Featured Slot & Payment Details'}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Select a package, send the fee to our official EasyPaisa or Bank Account, and share your receipt on WhatsApp for instant activation.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPaidBookingOpen(false)}
                aria-label="Close modal"
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Step 1: Select Package */}
            <div className="space-y-2.5">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-700">
                1. Choose Featured Package
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {PAID_FEATURED_PACKAGES.map((pkg) => {
                  const isSelected = pkg.id === selectedPkg.id;
                  return (
                    <button
                      key={pkg.id}
                      type="button"
                      onClick={() => setSelectedPkgId(pkg.id)}
                      className={`text-left rounded-xl border p-4 flex flex-col justify-between gap-3 transition-all ${
                        isSelected
                          ? 'border-amber-600 bg-amber-50/90 ring-2 ring-amber-500/40 shadow-xs'
                          : 'border-slate-200 bg-slate-50/50 hover:border-amber-300'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-[11px] font-bold text-amber-900 uppercase">{pkg.badgeText}</p>
                          {isSelected && <CheckCircle2 className="w-4 h-4 text-amber-700 shrink-0" />}
                        </div>
                        <p className="text-sm font-bold text-slate-900 mt-1">{pkg.name}</p>
                        <p className="text-2xl font-extrabold text-amber-950 tabular-nums mt-1.5">
                          {formatPKR(pkg.pricePkr)}
                        </p>
                      </div>
                      <ul className="space-y-1 text-[11px] text-slate-700">
                        <li className="flex items-center gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                          <span>Top Paid Featured Panel</span>
                        </li>
                        <li className="flex items-center gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                          <span>Priority Search Placement</span>
                        </li>
                        <li className="flex items-center gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                          <span>Direct Call &amp; WhatsApp</span>
                        </li>
                      </ul>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 2: Official EasyPaisa & Bank Accounts */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-700">
                  2. Send Amount ({formatPKR(selectedPkg.pricePkr)}) To Official Account
                </p>
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => {
                      setPaidBookingOpen(false);
                      navigate('admin');
                    }}
                    className="text-[11px] font-semibold text-emerald-800 hover:underline"
                  >
                    Edit Accounts in Admin
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {/* EasyPaisa Account Card */}
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-lg bg-emerald-700 text-white flex items-center justify-center shrink-0">
                        <Wallet className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-emerald-950">EasyPaisa Account</p>
                        <p className="text-[11px] text-emerald-800">Mobile Wallet Transfer</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopyPaymentField('easypaisa', 'EasyPaisa Number', easypaisaNumber)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-emerald-300 hover:bg-emerald-100 text-[11px] font-semibold text-emerald-900"
                    >
                      {copiedField === 'easypaisa' ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-700" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </div>

                  <div className="bg-white/90 border border-emerald-200/80 rounded-lg p-3 space-y-1.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-500">Account Title</span>
                      <span className="font-bold text-slate-900 text-right">{easypaisaTitle}</span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-500">Account Number</span>
                      <span className="font-mono font-bold text-emerald-900 tabular-nums text-sm">
                        {easypaisaNumber}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Bank Account Card */}
                <div className="rounded-xl border border-slate-200 bg-slate-50/90 p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-lg bg-slate-900 text-amber-300 flex items-center justify-center shrink-0">
                        <Building2 className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-slate-900">Bank Account Transfer</p>
                        <p className="text-[11px] text-slate-500">IBFT / Raast / Online Banking</p>
                      </div>
                    </div>
                  </div>

                  {hasBankDetails ? (
                    <div className="bg-white border border-slate-200 rounded-lg p-3 space-y-1.5 text-xs">
                      {bankName && (
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-slate-500">Bank Name</span>
                          <span className="font-bold text-slate-900 text-right">{bankName}</span>
                        </div>
                      )}
                      {bankAccountTitle && (
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-slate-500">Account Title</span>
                          <span className="font-bold text-slate-900 text-right">{bankAccountTitle}</span>
                        </div>
                      )}
                      {bankAccountNumber && (
                        <div className="flex items-center justify-between gap-2 pt-0.5">
                          <span className="text-slate-500">Account No.</span>
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono font-bold text-slate-900 tabular-nums">
                              {bankAccountNumber}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleCopyPaymentField('bankAcc', 'Bank Account Number', bankAccountNumber)}
                              aria-label="Copy Bank Account Number"
                              className="p-1 rounded border border-slate-200 hover:bg-slate-100 text-slate-700"
                            >
                              {copiedField === 'bankAcc' ? (
                                <Check className="w-3 h-3 text-emerald-700" />
                              ) : (
                                <Copy className="w-3 h-3" />
                              )}
                            </button>
                          </div>
                        </div>
                      )}
                      {bankIban && (
                        <div className="flex items-center justify-between gap-2 pt-0.5">
                          <span className="text-slate-500">IBAN</span>
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono font-semibold text-slate-800 text-[11px] break-all text-right">
                              {bankIban}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleCopyPaymentField('bankIban', 'IBAN', bankIban)}
                              aria-label="Copy IBAN"
                              className="p-1 rounded border border-slate-200 hover:bg-slate-100 text-slate-700 shrink-0"
                            >
                              {copiedField === 'bankIban' ? (
                                <Check className="w-3 h-3 text-emerald-700" />
                              ) : (
                                <Copy className="w-3 h-3" />
                              )}
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="bg-white border border-dashed border-slate-300 rounded-lg p-3 text-xs text-slate-600 space-y-2">
                      <p>
                        Bank Account number is not added yet. You can pay via EasyPaisa above or contact Admin on WhatsApp ({bookingPhone}) for Bank IBAN.
                      </p>
                      {isAdmin && (
                        <button
                          type="button"
                          onClick={() => {
                            setPaidBookingOpen(false);
                            navigate('admin');
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 text-white text-[11px] font-semibold"
                        >
                          <Building2 className="w-3 h-3" />
                          <span>Add Bank Account in Admin -&gt; Paid Featured</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {jazzcashNumber && (
                <div className="rounded-xl border border-amber-200 bg-amber-50/60 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-amber-950">JazzCash Account:</span>
                    <span className="font-mono font-bold text-slate-900 tabular-nums">{jazzcashNumber}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopyPaymentField('jazzcash', 'JazzCash Number', jazzcashNumber)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-amber-300 hover:bg-amber-100 text-[11px] font-semibold text-amber-950"
                  >
                    {copiedField === 'jazzcash' ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-700" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>
              )}

              <p className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 leading-relaxed">
                {siteSettings.paymentInstructions ||
                  'Send payment via EasyPaisa or Bank Transfer, then share your payment screenshot and ad photos on WhatsApp for instant Paid Featured activation.'}
              </p>
            </div>

            {/* Step 3: Send Receipt & Confirm Booking */}
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-800">
                3. Confirm Payment &amp; Send Screenshot
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <input
                  type="text"
                  value={bookingAdTitle}
                  onChange={(e) => setBookingAdTitle(e.target.value)}
                  placeholder="Your Ad / Product Title (optional)"
                  className="px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
                <select
                  value={bookingPayMethod}
                  onChange={(e) => setBookingPayMethod(e.target.value as 'EasyPaisa' | 'Bank Transfer' | 'JazzCash')}
                  aria-label="Payment Method Used"
                  className="px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                >
                  <option value="EasyPaisa">Paid via EasyPaisa</option>
                  <option value="Bank Transfer">Paid via Bank Transfer</option>
                  {jazzcashNumber && <option value="JazzCash">Paid via JazzCash</option>}
                </select>
                <input
                  type="text"
                  value={bookingTrxRef}
                  onChange={(e) => setBookingTrxRef(e.target.value)}
                  placeholder="Transaction ID / TID (optional)"
                  className="px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                {bookingWaNumber && (
                  <a
                    href={`https://wa.me/${bookingWaNumber}?text=${encodeURIComponent(bookingWhatsAppMessage)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold shadow-xs"
                  >
                    <span>Send Payment Proof on WhatsApp</span>
                  </a>
                )}
                <a
                  href={`tel:${bookingPhone}`}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-950 hover:bg-amber-900 text-amber-100 text-xs font-bold"
                >
                  <Phone className="w-3.5 h-3.5 text-amber-300" />
                  <span>Call Paid Ads Desk ({bookingPhone})</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
