import { useMemo, useState } from 'react';
import { Filter, RotateCcw, Search } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { PAKISTAN_CITIES } from '../data/categoriesAndCities';
import {
  BIKE_MAKES_MODELS,
  CAR_MAKES_MODELS,
  MOBILE_MAKES_MODELS,
  OTHER_VEHICLE_MAKES_MODELS,
  resolveSpecProfile,
} from '../data/categorySpecs';
import type { SortOption } from '../types/marketplace';
import { AdCard } from './AdCard';
import { AdsterraBanner320x50 } from './AdsterraManager';
import { CategoryHdLogo } from './BrandLogo';

export function BrowseView() {
  const { lang, t, categories, siteSettings, liveAds, paidFeaturedAds, allVisibleAds, filters, setFilters, resetFilters } = useApp();
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [areaSearch, setAreaSearch] = useState('');
  const demosGloballyEnabled = siteSettings.demoListingsEnabled !== false;

  const selectedCategoryObj = useMemo(
    () => categories.find((c) => c.id === filters.categoryId),
    [categories, filters.categoryId]
  );

  const selectedCityObj = useMemo(
    () => PAKISTAN_CITIES.find((c) => c.name === filters.city),
    [filters.city]
  );

  const filteredCityAreas = useMemo(() => {
    const all = selectedCityObj?.areas || [];
    const q = areaSearch.trim().toLowerCase();
    if (!q) return all;
    const matches = all.filter((a) => a.toLowerCase().includes(q));
    if (filters.area && !matches.includes(filters.area) && all.includes(filters.area)) {
      return [filters.area, ...matches];
    }
    return matches;
  }, [selectedCityObj, areaSearch, filters.area]);

  const activeSpecProfile = useMemo(
    () => resolveSpecProfile(filters.categoryId, filters.subcategory),
    [filters.categoryId, filters.subcategory]
  );

  const availableMakes = useMemo(() => {
    if (activeSpecProfile === 'car') return Object.keys(CAR_MAKES_MODELS);
    if (activeSpecProfile === 'bike') return Object.keys(BIKE_MAKES_MODELS);
    if (activeSpecProfile === 'mobile') return Object.keys(MOBILE_MAKES_MODELS);
    if (activeSpecProfile === 'vehicle_other') return Object.keys(OTHER_VEHICLE_MAKES_MODELS);
    return [];
  }, [activeSpecProfile]);

  const filteredAds = useMemo(() => {
    const pool = filters.featuredOnly
      ? paidFeaturedAds
      : demosGloballyEnabled && filters.includeSamples
        ? allVisibleAds
        : [...paidFeaturedAds, ...liveAds];
    const kw = filters.keyword.trim().toLowerCase();
    const minP = filters.minPrice ? Number(filters.minPrice) : null;
    const maxP = filters.maxPrice ? Number(filters.maxPrice) : null;

    const matched = pool.filter((ad) => {
      if (kw) {
        const detailsText = ad.details ? Object.values(ad.details).filter(Boolean).join(' ') : '';
        const hay = `${ad.title} ${ad.description} ${ad.categoryName} ${ad.subcategory} ${ad.city} ${ad.area} ${detailsText}`.toLowerCase();
        if (!hay.includes(kw)) return false;
      }
      if (filters.categoryId && ad.categoryId !== filters.categoryId) return false;
      if (filters.subcategory && ad.subcategory !== filters.subcategory) return false;
      if (filters.make) {
        const makeLower = filters.make.toLowerCase();
        const adMake = (ad.details?.make || '').toLowerCase();
        const adText = `${ad.title} ${ad.description}`.toLowerCase();
        if (adMake !== makeLower && !adText.includes(makeLower.split(' ')[0])) return false;
      }
      if (filters.city && (ad.city || '').toLowerCase() !== filters.city.toLowerCase()) return false;
      if (filters.area && (ad.area || '').toLowerCase() !== filters.area.toLowerCase()) return false;
      if (minP !== null && Number.isFinite(minP) && ad.price < minP) return false;
      if (maxP !== null && Number.isFinite(maxP) && ad.price > maxP) return false;
      if (filters.condition !== 'All' && ad.condition !== filters.condition) return false;
      if (filters.featuredOnly && !ad.isPaidFeatured) return false;
      return true;
    });

    // Requirement #9: Real user & Paid Featured listings ALWAYS lead ahead of demo listings
    const sorted = [...matched].sort((a, b) => {
      const aPaid = a.isPaidFeatured ? 1 : 0;
      const bPaid = b.isPaidFeatured ? 1 : 0;
      const aDemo = a.isDemo || a.isSample ? 1 : 0;
      const bDemo = b.isDemo || b.isSample ? 1 : 0;
      if (aDemo !== bDemo) return aDemo - bDemo;

      if (filters.sort === 'lowest') {
        return a.price - b.price;
      }
      if (filters.sort === 'highest') {
        return b.price - a.price;
      }
      if (filters.sort === 'featured') {
        if (aPaid !== bPaid) return bPaid - aPaid;
        return Number(b.featured) - Number(a.featured);
      }
      if (aPaid !== bPaid) return bPaid - aPaid;
      const aTime = (a.createdAt as { toMillis?: () => number })?.toMillis?.() ?? 0;
      const bTime = (b.createdAt as { toMillis?: () => number })?.toMillis?.() ?? 0;
      return bTime - aTime;
    });
    return sorted;
  }, [allVisibleAds, liveAds, paidFeaturedAds, filters, demosGloballyEnabled]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      {/* Page Title & Sort Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-slate-200 mb-6">
        <div className="flex items-center gap-3.5">
          {selectedCategoryObj && <CategoryHdLogo name={selectedCategoryObj.iconName} size="md" />}
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              {selectedCategoryObj ? (lang === 'ur' ? selectedCategoryObj.nameUr : selectedCategoryObj.name) : t('navBrowse')}
            </h1>
            <p className="text-xs text-slate-500 mt-1 tabular-nums">
              {filteredAds.length} advertisement{filteredAds.length === 1 ? '' : 's'} found
              {filters.city ? ` · ${filters.city}` : ' · All Pakistan'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileFiltersOpen((prev) => !prev)}
            className="lg:hidden inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700"
          >
            <Filter className="w-4 h-4" />
            <span>{t('filters')}</span>
          </button>

          <div className="flex items-center gap-2">
            <label htmlFor="sort-ads" className="text-xs font-medium text-slate-600 whitespace-nowrap">
              {t('sortBy')}:
            </label>
            <select
              id="sort-ads"
              value={filters.sort}
              onChange={(e) => setFilters({ sort: e.target.value as SortOption })}
              className="px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-600"
            >
              <option value="latest">{t('sortLatest')}</option>
              <option value="lowest">{t('sortLowest')}</option>
              <option value="highest">{t('sortHighest')}</option>
              <option value="featured">{t('sortFeatured')}</option>
            </select>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Filter Sidebar */}
        <aside className={`lg:col-span-3 space-y-5 ${mobileFiltersOpen ? 'block' : 'hidden lg:block'}`}>
          <div className="bg-white border border-slate-200/90 rounded-2xl p-5 space-y-4 shadow-2xs">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900">{t('filters')}</h2>
              <button
                type="button"
                onClick={() => {
                  setAreaSearch('');
                  resetFilters();
                }}
                className="inline-flex items-center gap-1 text-xs font-medium text-emerald-800 hover:underline"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{t('clearFilters')}</span>
              </button>
            </div>

            {/* Keyword */}
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Keyword</label>
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={filters.keyword}
                  onChange={(e) => setFilters({ keyword: e.target.value })}
                  placeholder="Search ads..."
                  className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>
            </div>

            {/* Category */}
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">{t('categoryLabel')}</label>
              <select
                value={filters.categoryId}
                onChange={(e) => setFilters({ categoryId: e.target.value, subcategory: '', make: '' })}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
              >
                <option value="">{t('allCategories')}</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {lang === 'ur' ? cat.nameUr : cat.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Subcategory */}
            {selectedCategoryObj && Array.isArray(selectedCategoryObj.subcategories) && selectedCategoryObj.subcategories.length > 0 && (
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">{t('subcategoryLabel')}</label>
                <select
                  value={filters.subcategory}
                  onChange={(e) => setFilters({ subcategory: e.target.value, make: '' })}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
                >
                  <option value="">All Subcategories</option>
                  {selectedCategoryObj.subcategories.map((sub) => (
                    <option key={sub} value={sub}>
                      {sub}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Make / Brand Filter for Cars, Bikes, Vehicles & Mobiles */}
            {availableMakes.length > 0 && (
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Make / Brand</label>
                <select
                  value={filters.make}
                  onChange={(e) => setFilters({ make: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
                >
                  <option value="">All Brands</option>
                  {availableMakes.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* City */}
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">{t('cityLabel')}</label>
              <select
                value={filters.city}
                onChange={(e) => {
                  setAreaSearch('');
                  setFilters({ city: e.target.value, area: '' });
                }}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
              >
                <option value="">{t('allPakistan')}</option>
                {PAKISTAN_CITIES.map((c) => (
                  <option key={c.name} value={c.name}>
                    {lang === 'ur' ? c.nameUr : c.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Area */}
            {selectedCityObj && (
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">{t('areaLabel')}</label>
                {selectedCityObj.areas.length > 20 && (
                  <input
                    type="text"
                    value={areaSearch}
                    onChange={(e) => setAreaSearch(e.target.value)}
                    placeholder="Search area or Scheme 33..."
                    className="w-full mb-2 px-2.5 py-1.5 text-xs border border-slate-200 bg-slate-50 rounded-lg focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                )}
                <select
                  value={filters.area}
                  onChange={(e) => setFilters({ area: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
                >
                  <option value="">{t('allAreas')}</option>
                  {filteredCityAreas.map((area) => (
                    <option key={area} value={area}>
                      {area}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Price Range */}
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">{t('minPrice')}</label>
                <input
                  type="number"
                  min={0}
                  value={filters.minPrice}
                  onChange={(e) => setFilters({ minPrice: e.target.value })}
                  placeholder="0"
                  className="w-full px-2.5 py-2 text-sm border border-slate-200 rounded-lg tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">{t('maxPrice')}</label>
                <input
                  type="number"
                  min={0}
                  value={filters.maxPrice}
                  onChange={(e) => setFilters({ maxPrice: e.target.value })}
                  placeholder="Any"
                  className="w-full px-2.5 py-2 text-sm border border-slate-200 rounded-lg tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>
            </div>

            {/* Condition */}
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">{t('condition')}</label>
              <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-lg">
                {(['All', 'New', 'Used'] as const).map((cond) => (
                  <button
                    key={cond}
                    type="button"
                    onClick={() => setFilters({ condition: cond })}
                    className={`py-1.5 text-xs font-semibold rounded-md transition-colors ${
                      filters.condition === cond ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                    }`}
                  >
                    {cond}
                  </button>
                ))}
              </div>
            </div>

            {/* Toggles */}
            <div className="space-y-2 pt-2 border-t border-slate-100 text-xs text-slate-700">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={filters.featuredOnly}
                  onChange={(e) => setFilters({ featuredOnly: e.target.checked })}
                  className="rounded border-slate-300 text-emerald-700 focus:ring-emerald-600"
                />
                <span>Paid Featured Ads Only</span>
              </label>

              {demosGloballyEnabled && (
                <label className="flex items-center gap-2 cursor-pointer">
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
        </aside>

        {/* Results Grid */}
        <div className="lg:col-span-9 space-y-5">
          {selectedCategoryObj && Array.isArray(selectedCategoryObj.subcategories) && selectedCategoryObj.subcategories.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 pb-1">
              <button
                type="button"
                onClick={() => setFilters({ subcategory: '', make: '' })}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                  !filters.subcategory
                    ? 'bg-emerald-700 border-emerald-700 text-white shadow-2xs'
                    : 'bg-white border-slate-200 text-slate-700 hover:border-emerald-400 hover:text-emerald-800'
                }`}
              >
                All {lang === 'ur' ? selectedCategoryObj.nameUr : selectedCategoryObj.name}
              </button>
              {selectedCategoryObj.subcategories.map((sub) => {
                const active = filters.subcategory === sub;
                return (
                  <button
                    key={sub}
                    type="button"
                    onClick={() => setFilters({ subcategory: active ? '' : sub, make: '' })}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                      active
                        ? 'bg-emerald-700 border-emerald-700 text-white shadow-2xs'
                        : 'bg-white border-slate-200 text-slate-700 hover:border-emerald-400 hover:text-emerald-800'
                    }`}
                  >
                    {sub}
                  </button>
                );
              })}
            </div>
          )}

          {filteredAds.length > 0 ? (
            <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4">
              {filteredAds.map((ad) => (
                <AdCard key={ad.id} ad={ad} />
              ))}
            </div>
          ) : (
            <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
              <p className="text-base font-semibold text-slate-900 mb-2">{t('noAdsFound')}</p>
              <p className="text-sm text-slate-500 mb-5">
                Try adjusting your price range, city, or clearing active filters.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold transition-colors"
              >
                {t('clearFilters')}
              </button>
            </div>
          )}
          <AdsterraBanner320x50 compact />
        </div>
      </div>
    </div>
  );
}
