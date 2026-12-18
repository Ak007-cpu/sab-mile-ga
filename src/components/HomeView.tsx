import { useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Crown,
  Download,
  ExternalLink,
  MapPin,
  Phone,
  Search,
  SlidersHorizontal,
  Smartphone,
  X,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { PAKISTAN_CITIES } from '../data/categoriesAndCities';
import { formatPKR } from '../i18n/translations';
import { PAID_FEATURED_PACKAGES } from '../types/marketplace';
import { AdCard } from './AdCard';
import { CategoryHdLogo } from './BrandLogo';
import { HeroShowcaseSlider } from './HeroShowcaseSlider';
import { NewYearSlider } from './NewYearSlider';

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
    navigate,
  } = useApp();

  const [heroKeyword, setHeroKeyword] = useState(filters.keyword);
  const [heroCategory, setHeroCategory] = useState(filters.categoryId);
  const [heroCity, setHeroCity] = useState(selectedCity || filters.city);
  const [showAllCats, setShowAllCats] = useState(false);
  const [paidBookingOpen, setPaidBookingOpen] = useState(false);

  const demosGloballyEnabled = siteSettings.demoListingsEnabled !== false;
  const showDemos = demosGloballyEnabled && filters.includeSamples;

  const visiblePool = useMemo(() => {
    const base = showDemos ? allVisibleAds : liveAds;
    return [...base].sort((a, b) => Number(Boolean(a.isDemo || a.isSample)) - Number(Boolean(b.isDemo || b.isSample)));
  }, [allVisibleAds, liveAds, showDemos]);

  const paidPanelAds = useMemo(() => {
    return paidFeaturedAds.slice(0, 6);
  }, [paidFeaturedAds]);

  const bookingPhone = (siteSettings.supportPhone || '03312268497').trim();
  const bookingDigits = bookingPhone.replace(/[^0-9]/g, '');
  const bookingWaNumber = bookingDigits.startsWith('0') ? `92${bookingDigits.slice(1)}` : bookingDigits;

  const latestLiveAds = useMemo(() => {
    return liveAds.slice(0, 6);
  }, [liveAds]);

  const locationAds = useMemo(() => {
    const targetCity = selectedCity || 'Lahore';
    const matching = visiblePool.filter((ad) => (ad.city || '').toLowerCase() === targetCity.toLowerCase());
    return matching.length > 0 ? matching.slice(0, 6) : visiblePool.slice(0, 6);
  }, [visiblePool, selectedCity]);

  const recommendedAds = useMemo(() => {
    return visiblePool.slice(0, 6);
  }, [visiblePool]);

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setSelectedCity(heroCity);
    setFilters({
      keyword: heroKeyword,
      categoryId: heroCategory,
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
  const displayedCategories = showAllCats ? categories : categories.slice(0, 10);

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

      {/* Exclusive Paid Featured Ads Panel (Paid Ads Only) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="bg-gradient-to-br from-amber-50/85 via-white to-amber-50/45 border border-amber-300/80 rounded-3xl p-5 sm:p-7 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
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
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {paidPanelAds.map((ad) => (
                <AdCard key={ad.id} ad={ad} />
              ))}
            </div>
          ) : (
            <div className="bg-white/95 border border-amber-200 rounded-2xl p-8 text-center">
              <p className="text-sm font-bold text-slate-900 mb-1">
                {lang === 'ur' ? 'پیڈ فیچرڈ پینل دستیاب ہے' : 'Exclusive Paid Featured Panel'}
              </p>
              <p className="text-xs text-slate-600 max-w-xl mx-auto mb-4 leading-relaxed">
                {t('paidOnlyNotice')} Showcase your business, vehicle, property, or electronics at the very top of SAB MILE GA.
              </p>
              <button
                type="button"
                onClick={() => setPaidBookingOpen(true)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-950 hover:bg-amber-900 text-white text-xs font-bold"
              >
                <Crown className="w-3.5 h-3.5 text-amber-300" />
                <span>{t('bookPaidSlot')}</span>
              </button>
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
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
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

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {(selectedCity ? locationAds : recommendedAds).map((ad) => (
            <AdCard key={`${ad.id}_rec`} ad={ad} />
          ))}
        </div>
      </section>

      {/* Android App APK Download Banner (Controlled by Admin) */}
      {siteSettings.apkEnabled &&
        typeof siteSettings.apkUrl === 'string' &&
        (siteSettings.apkUrl.startsWith('/api/apk/download/') || siteSettings.apkUrl.startsWith('https://')) && (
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
                href={
                  siteSettings.apkUrl.startsWith('/api/apk/download/')
                    ? `${siteSettings.apkUrl}?name=${encodeURIComponent(siteSettings.apkFileName || 'SAB-MILE-GA.apk')}`
                    : siteSettings.apkUrl
                }
                download={siteSettings.apkFileName || 'SAB-MILE-GA.apk'}
                className="inline-flex items-center gap-2.5 px-6 py-3 rounded-xl bg-white text-emerald-950 hover:bg-emerald-50 text-sm font-bold transition-colors whitespace-nowrap shrink-0"
              >
                <Download className="w-4 h-4" />
                <span>{lang === 'ur' ? 'APK ڈاؤن لوڈ کریں' : 'Download APK'}</span>
              </a>
            </div>
          </section>
        )}

      {/* Modal: Paid Featured Slot Packages & Booking */}
      {paidBookingOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white border border-slate-200 rounded-2xl shadow-2xl w-full max-w-2xl p-6 space-y-5 my-auto">
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-3">
              <div>
                <div className="flex items-center gap-2 text-amber-800 text-xs font-bold uppercase tracking-wider">
                  <Crown className="w-4 h-4" />
                  <span>Paid Featured Panel Packages</span>
                </div>
                <h3 className="text-lg font-bold text-slate-900 mt-0.5">Book a Paid Featured Advertisement Slot</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Only verified Paid Ads appear in the homepage Featured Panel above free &amp; demo listings.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPaidBookingOpen(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {PAID_FEATURED_PACKAGES.map((pkg) => (
                <div
                  key={pkg.id}
                  className="rounded-xl border border-amber-200 bg-amber-50/50 p-4 flex flex-col justify-between gap-3"
                >
                  <div>
                    <p className="text-xs font-bold text-amber-900 uppercase">{pkg.badgeText}</p>
                    <p className="text-sm font-bold text-slate-900 mt-1">{pkg.name}</p>
                    <p className="text-2xl font-extrabold text-amber-950 tabular-nums mt-2">{formatPKR(pkg.pricePkr)}</p>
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
                </div>
              ))}
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
              <p className="text-xs font-bold text-slate-900">How to Activate Your Paid Featured Ad:</p>
              <p className="text-xs text-slate-600 leading-relaxed">
                Send your product photos, title, price, city, and EasyPaisa / JazzCash / Bank receipt directly to our Paid Ads desk ({bookingPhone}). Admin verifies payment and publishes your Paid Featured Ad immediately.
              </p>
              <div className="flex flex-wrap items-center gap-2.5">
                <a
                  href={`tel:${bookingPhone}`}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold"
                >
                  <Phone className="w-3.5 h-3.5" />
                  <span>Call Booking Desk ({bookingPhone})</span>
                </a>
                {bookingWaNumber && (
                  <a
                    href={`https://wa.me/${bookingWaNumber}?text=${encodeURIComponent(
                      'Assalam-o-Alaikum, I want to book a Paid Featured Ad slot on SAB MILE GA.'
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-950 hover:bg-amber-900 text-amber-100 text-xs font-bold"
                  >
                    <span>WhatsApp for Paid Booking</span>
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
