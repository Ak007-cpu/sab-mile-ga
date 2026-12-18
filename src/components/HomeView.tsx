import { useMemo, useState } from 'react';
import { ArrowRight, Download, ExternalLink, MapPin, Search, SlidersHorizontal, Smartphone } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { PAKISTAN_CITIES } from '../data/categoriesAndCities';
import { HERO_BANNER_IMAGE } from '../data/sampleAds';
import { AdCard } from './AdCard';
import { CategoryHdLogo } from './BrandLogo';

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
    allVisibleAds,
    filters,
    setFilters,
    navigate,
  } = useApp();

  const [heroKeyword, setHeroKeyword] = useState(filters.keyword);
  const [heroCategory, setHeroCategory] = useState(filters.categoryId);
  const [heroCity, setHeroCity] = useState(selectedCity || filters.city);
  const [showAllCats, setShowAllCats] = useState(false);

  const visiblePool = useMemo(() => {
    const base = filters.includeSamples ? allVisibleAds : liveAds;
    if (!selectedCity) return base;
    return base;
  }, [allVisibleAds, liveAds, filters.includeSamples, selectedCity]);

  const featuredAds = useMemo(() => {
    return visiblePool.filter((ad) => ad.featured).slice(0, 6);
  }, [visiblePool]);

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
      {/* Slim Admin-Managed Announcement Strip */}
      {siteSettings.showAnnouncement && (siteSettings.announcementText || siteSettings.announcementTextUr) && (
        <div className="bg-emerald-900 text-emerald-50 text-xs py-2 px-4 text-center">
          <p className={lang === 'ur' ? 'font-urdu' : ''}>
            {lang === 'ur' ? siteSettings.announcementTextUr || siteSettings.announcementText : siteSettings.announcementText}
          </p>
        </div>
      )}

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

                <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={filters.includeSamples}
                    onChange={(e) => setFilters({ includeSamples: e.target.checked })}
                    className="rounded border-slate-300 text-emerald-700 focus:ring-emerald-600"
                  />
                  <span>{t('includeSamples')}</span>
                </label>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="relative h-full min-h-[240px] rounded-2xl overflow-hidden border border-white/80 shadow-xl shadow-emerald-950/10 bg-slate-100">
                <img
                  src={HERO_BANNER_IMAGE}
                  alt="SAB MILE GA curated marketplace essentials"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/75 via-slate-950/25 to-transparent p-4">
                  <p className="text-xs font-semibold text-white tracking-wide">
                    Karachi · Lahore · Islamabad · Rawalpindi
                  </p>
                  <p className="text-[11px] text-emerald-200 mt-0.5">
                    Mobiles, Cars, Bikes, Property &amp; Home Essentials in PKR
                  </p>
                </div>
              </div>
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

      {/* Featured Advertisements */}
      {featuredAds.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex items-center justify-between gap-4 mb-6">
            <div className="flex items-center gap-3">
              <span className="w-1.5 h-7 rounded-full bg-gradient-to-b from-amber-500 to-rose-500" aria-hidden="true" />
              <div>
                <h2 className="text-xl sm:text-2xl font-bold text-slate-900">{t('featuredAds')}</h2>
                <p className="text-xs text-slate-500 mt-0.5">Handpicked listings promoted across Pakistan</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setFilters({ featuredOnly: true });
                navigate('browse');
              }}
              className="inline-flex items-center gap-1 text-sm font-semibold text-emerald-800 hover:underline whitespace-nowrap"
            >
              <span>View all</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {featuredAds.map((ad) => (
              <AdCard key={ad.id} ad={ad} />
            ))}
          </div>
        </section>
      )}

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
                {filters.includeSamples ? 'Includes clearly labeled Sample Preview Listings' : 'Showing verified live listings only'}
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
    </div>
  );
}
