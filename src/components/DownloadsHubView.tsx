import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  Download,
  ExternalLink,
  Film,
  Gamepad2,
  HardDrive,
  Info,
  Laptop,
  Lock,
  Monitor,
  Search,
  ShieldCheck,
  Smartphone,
  Star,
  Tag,
  X,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { formatTimeAgo } from '../i18n/translations';
import {
  formatDownloadCount,
  getDownloadAnchorProps,
  isSafeDownloadUrl,
  isSafeThumbnailUrl,
} from '../lib/downloadUtils';
import { incrementDownloadCount, subscribePublicDownloads } from '../services/marketplaceService';
import {
  AdsterraBanner320x50,
  AdsterraBanner468x60,
  AdsterraSmartlinkBanner,
  GameDownloadAdGateModal,
  GameOneTimeSponsorPopup,
  MovieOneTimeSponsorPopup,
  SoftwareOneTimeSponsorPopup,
  getActiveAdsterraSmartlinkUrl,
  getMoviePopupStorageKey,
  getSoftwarePopupStorageKey,
  hasSeenSponsorPopup,
  isGameDownloadUnlocked,
} from './AdsterraManager';
import {
  DOWNLOAD_PLATFORMS,
  GAME_CATEGORIES,
  MOVIE_CATEGORIES,
  SOFTWARE_CATEGORIES,
  type DownloadItem,
  type DownloadPlatform,
  type DownloadType,
} from '../types/marketplace';

interface DownloadsHubViewProps {
  type: DownloadType;
}

function getPlatformIcon(platform: DownloadPlatform) {
  switch (platform) {
    case 'Android':
      return Smartphone;
    case 'Windows':
    case 'Mac':
    case 'Linux':
      return Monitor;
    default:
      return Laptop;
  }
}

export function DownloadsHubView({ type }: DownloadsHubViewProps) {
  const { lang, navigate, siteSettings, view, isAdmin } = useApp();
  const isGames = type === 'game';
  const isMovies = type === 'movie';

  const [items, setItems] = useState<DownloadItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [search, setSearch] = useState('');
  const [platformFilter, setPlatformFilter] = useState<'All' | DownloadPlatform>('All');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [selectedItem, setSelectedItem] = useState<DownloadItem | null>(null);
  const [pendingDownloadItem, setPendingDownloadItem] = useState<DownloadItem | null>(null);
  const [unlockedGameIds, setUnlockedGameIds] = useState<Record<string, boolean>>({});

  const smartlinkUrl = getActiveAdsterraSmartlinkUrl(siteSettings, view, isAdmin);
  const enableItemPopup = Boolean(smartlinkUrl);
  const enableGameAdGate = isGames && Boolean(smartlinkUrl);
  const closePendingDownload = useCallback(() => setPendingDownloadItem(null), []);
  const handleGameUnlocked = useCallback((gameId: string) => {
    setUnlockedGameIds((prev) => ({ ...prev, [gameId]: true }));
  }, []);

  useEffect(() => {
    setLoading(true);
    setLoadError('');
    setSearch('');
    setPlatformFilter('All');
    setCategoryFilter('All');
    setSelectedItem(null);
    setPendingDownloadItem(null);

    const unsub = subscribePublicDownloads(
      type,
      (list) => {
        setItems(list);
        setLoading(false);
      },
      (err) => {
        setLoadError(err.message || 'Could not load downloads right now.');
        setLoading(false);
      }
    );
    return unsub;
  }, [type]);

  const categories = useMemo(() => {
    const defaults = isGames ? GAME_CATEGORIES : isMovies ? MOVIE_CATEGORIES : SOFTWARE_CATEGORIES;
    const dynamic = Array.from(new Set(items.map((item) => item.category).filter(Boolean)));
    const merged = [...defaults];
    for (const cat of dynamic) {
      if (!merged.some((c) => c.toLowerCase() === cat.toLowerCase())) {
        merged.push(cat);
      }
    }
    return merged;
  }, [isGames, items]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (platformFilter !== 'All' && item.platform !== platformFilter) return false;
      if (categoryFilter !== 'All' && item.category.toLowerCase() !== categoryFilter.toLowerCase()) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.platform.toLowerCase().includes(q) ||
        (item.developer || '').toLowerCase().includes(q)
      );
    });
  }, [items, search, platformFilter, categoryFilter]);

  const featuredItems = useMemo(
    () => filteredItems.filter((item) => item.featured),
    [filteredItems]
  );

  const handleDownloadTrigger = (item: DownloadItem) => {
    incrementDownloadCount(item.id);
    setItems((prev) =>
      prev.map((row) =>
        row.id === item.id ? { ...row, downloadsCount: (row.downloadsCount || 0) + 1 } : row
      )
    );
    setSelectedItem((prev) =>
      prev && prev.id === item.id ? { ...prev, downloadsCount: (prev.downloadsCount || 0) + 1 } : prev
    );
  };

  const isGameItemLocked = (item: DownloadItem) =>
    enableGameAdGate && !unlockedGameIds[item.id] && !isGameDownloadUnlocked(item.id);

  const handleDownloadClick = (e: React.MouseEvent<HTMLAnchorElement>, item: DownloadItem) => {
    if (isGameItemLocked(item)) {
      e.preventDefault();
      setPendingDownloadItem(item);
      return;
    }
    if (!isGames && enableItemPopup) {
      const popupKey = isMovies
        ? getMoviePopupStorageKey(item.id)
        : getSoftwarePopupStorageKey(item.id);
      if (!hasSeenSponsorPopup(popupKey)) {
        e.preventDefault();
        setPendingDownloadItem(item);
        return;
      }
    }
    handleDownloadTrigger(item);
  };

  const heroGradient = isGames
    ? 'from-slate-950 via-emerald-950 to-teal-950'
    : isMovies
    ? 'from-slate-950 via-rose-950 to-amber-950'
    : 'from-slate-950 via-slate-900 to-sky-950';
  const accentBtn = isGames
    ? 'bg-emerald-700 hover:bg-emerald-800 text-white'
    : isMovies
    ? 'bg-rose-700 hover:bg-rose-800 text-white'
    : 'bg-sky-700 hover:bg-sky-800 text-white';
  const accentSoft = isGames
    ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
    : isMovies
    ? 'bg-rose-50 text-rose-800 border-rose-200'
    : 'bg-sky-50 text-sky-800 border-sky-200';
  const activeTabBg = isGames
    ? 'bg-emerald-700 text-white border-emerald-700'
    : isMovies
    ? 'bg-rose-700 text-white border-rose-700'
    : 'bg-sky-700 text-white border-sky-700';
  const HeroIcon = isGames ? Gamepad2 : isMovies ? Film : Laptop;

  const heading = isGames
    ? lang === 'ur'
      ? 'گیمز ڈاؤن لوڈ پینل'
      : 'Games Download Hub'
    : isMovies
    ? lang === 'ur'
      ? 'موویز ڈاؤن لوڈ پینل'
      : 'Movies Hub'
    : lang === 'ur'
    ? 'سافٹ ویئر ڈاؤن لوڈ پینل'
    : 'Software Download Hub';

  const subtitle = isGames
    ? lang === 'ur'
      ? 'اینڈرائیڈ، ونڈوز اور دیگر پلیٹ فارمز کے لیے بہترین گیمز آسانی سے ڈاؤن لوڈ کریں۔'
      : 'Browse and download verified Android, Windows, and cross-platform games uploaded by our team.'
    : isMovies
    ? lang === 'ur'
      ? 'ہالی ووڈ، بالی ووڈ، لالی ووڈ اور ویب سیریز محفوظ لنکس سے تلاش اور ڈاؤن لوڈ کریں۔'
      : 'Browse and download HD movies, dubbed releases, web series, and classics uploaded by our team.'
    : lang === 'ur'
    ? 'مفید ونڈوز، اینڈرائیڈ، میک اور یوٹیلیٹی سافٹ ویئر محفوظ لنکس سے ڈاؤن لوڈ کریں۔'
    : 'Download trusted utilities, office tools, browsers, and apps for Windows, Android, Mac, and Linux.';

  const renderCard = (item: DownloadItem) => {
    const PlatIcon = getPlatformIcon(item.platform);
    const hasThumb = isSafeThumbnailUrl(item.thumbnailUrl);
    const anchorProps = getDownloadAnchorProps(item.downloadUrl, item.fileName);

    return (
      <article
        key={item.id}
        className="group bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col hover:border-slate-300 hover:shadow-md transition-all"
      >
        {/* Cover */}
        <button
          type="button"
          onClick={() => setSelectedItem(item)}
          className="relative aspect-[16/10] w-full overflow-hidden bg-slate-100 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
        >
          {hasThumb ? (
            <img
              src={item.thumbnailUrl}
              alt={item.title}
              loading="lazy"
              className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
            />
          ) : (
            <div
              className={`w-full h-full flex flex-col items-center justify-center gap-2 bg-gradient-to-br ${
                isGames
                  ? 'from-emerald-900 to-teal-800'
                  : isMovies
                  ? 'from-rose-900 to-amber-900'
                  : 'from-slate-800 to-sky-900'
              } text-white`}
            >
              <HeroIcon className="w-10 h-10 opacity-90" />
              <span className="text-[11px] font-semibold tracking-wider uppercase opacity-80">
                {item.category}
              </span>
            </div>
          )}

          <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-950/75 backdrop-blur-xs text-white text-[11px] font-semibold">
              <PlatIcon className="w-3 h-3" />
              <span>{item.platform}</span>
            </span>
            {item.featured && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-500 text-slate-950 text-[11px] font-bold">
                <Star className="w-3 h-3 fill-current" />
                <span>Featured</span>
              </span>
            )}
          </div>
        </button>

        {/* Body */}
        <div className="p-4 flex-1 flex flex-col">
          <div className="flex items-center justify-between gap-2 text-[11px] font-medium text-slate-500 mb-1.5">
            <span className="truncate">{item.category}</span>
            {item.version && <span className="shrink-0 font-mono text-slate-600">{item.version}</span>}
          </div>

          <button
            type="button"
            onClick={() => setSelectedItem(item)}
            className="text-left focus-visible:outline-none"
          >
            <h3 className="text-base font-bold text-slate-900 leading-snug line-clamp-1 group-hover:text-emerald-800 transition-colors">
              {item.title}
            </h3>
          </button>

          <p className="text-xs text-slate-600 mt-1.5 line-clamp-2 leading-relaxed flex-1">
            {item.description}
          </p>

          <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between gap-2 text-[11px] text-slate-500">
            <div className="flex items-center gap-3 min-w-0">
              {item.fileSize && (
                <span className="inline-flex items-center gap-1 shrink-0">
                  <HardDrive className="w-3 h-3 text-slate-400" />
                  <span>{item.fileSize}</span>
                </span>
              )}
              <span className="inline-flex items-center gap-1 shrink-0">
                <Download className="w-3 h-3 text-slate-400" />
                <span>{formatDownloadCount(item.downloadsCount || 0)}</span>
              </span>
            </div>
            <span className="truncate">{item.developer || 'Verified Upload'}</span>
          </div>

          <div className="mt-3.5 flex items-center gap-2">
            {anchorProps ? (
              <a
                href={anchorProps.href}
                download={anchorProps.download}
                target={anchorProps.target}
                rel={anchorProps.rel}
                onClick={(e) => handleDownloadClick(e, item)}
                className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-colors ${accentBtn}`}
              >
                <Download className="w-3.5 h-3.5" />
                <span>
                  {isGameItemLocked(item)
                    ? lang === 'ur'
                      ? 'ایڈ دیکھیں اور ڈاؤن لوڈ کریں'
                      : 'Unlock Download'
                    : lang === 'ur'
                    ? 'ڈاؤن لوڈ کریں'
                    : 'Download'}
                </span>
                {isGameItemLocked(item) ? (
                  <Lock className="w-3 h-3 opacity-85" />
                ) : (
                  anchorProps.target === '_blank' && <ExternalLink className="w-3 h-3 opacity-80" />
                )}
              </a>
            ) : (
              <span className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-slate-100 text-slate-400">
                Link Unavailable
              </span>
            )}
            <button
              type="button"
              onClick={() => setSelectedItem(item)}
              className="px-3 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 transition-colors"
            >
              {lang === 'ur' ? 'تفصیل' : 'Details'}
            </button>
          </div>
        </div>
      </article>
    );
  };

  return (
    <div className="min-h-[70vh]">
      {/* Hero Banner */}
      <section className={`bg-gradient-to-br ${heroGradient} text-white`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 sm:py-12">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
            <button
              type="button"
              onClick={() => navigate('home')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-white/80 hover:text-white transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>{lang === 'ur' ? 'ہوم پر واپس جائیں' : 'Back to Marketplace'}</span>
            </button>

            <div className="inline-flex items-center bg-white/10 border border-white/15 rounded-xl p-1 gap-1">
              <button
                type="button"
                onClick={() => navigate('games')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  isGames ? 'bg-white text-slate-900' : 'text-white/85 hover:text-white'
                }`}
              >
                <Gamepad2 className="w-3.5 h-3.5" />
                <span>{lang === 'ur' ? 'گیمز' : 'Games'}</span>
              </button>
              <button
                type="button"
                onClick={() => navigate('software')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  type === 'software' ? 'bg-white text-slate-900' : 'text-white/85 hover:text-white'
                }`}
              >
                <Laptop className="w-3.5 h-3.5" />
                <span>{lang === 'ur' ? 'سافٹ ویئر' : 'Software'}</span>
              </button>
              <button
                type="button"
                onClick={() => navigate('movies')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  isMovies ? 'bg-white text-slate-900' : 'text-white/85 hover:text-white'
                }`}
              >
                <Film className="w-3.5 h-3.5" />
                <span>{lang === 'ur' ? 'موویز' : 'Movies'}</span>
              </button>
            </div>
          </div>

          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="space-y-2.5 max-w-2xl">
              <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-300">
                <HeroIcon className="w-4 h-4" />
                <span>
                  {isGames
                    ? 'SAB MILE GA · Games Section'
                    : isMovies
                    ? 'SAB MILE GA · Movies Section'
                    : 'SAB MILE GA · Software Section'}
                </span>
              </div>
              <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight leading-tight">
                {heading}
              </h1>
              <p className="text-sm sm:text-base text-slate-200/90 leading-relaxed">{subtitle}</p>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <div className="bg-white/10 border border-white/15 rounded-xl px-4 py-2.5 text-center min-w-[92px]">
                <p className="text-xl font-extrabold leading-none">{items.length}</p>
                <p className="text-[11px] text-white/75 mt-1">
                  {isGames ? 'Games' : isMovies ? 'Movies' : 'Apps'}
                </p>
              </div>
              <div className="bg-white/10 border border-white/15 rounded-xl px-4 py-2.5 text-center min-w-[104px]">
                <p className="text-xl font-extrabold leading-none">
                  {formatDownloadCount(items.reduce((acc, it) => acc + (it.downloadsCount || 0), 0))}
                </p>
                <p className="text-[11px] text-white/75 mt-1">Downloads</p>
              </div>
            </div>
          </div>

          {/* Search Bar */}
          <div className="mt-7 max-w-2xl">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={
                  isGames
                    ? lang === 'ur'
                      ? 'گیم کا نام، کیٹیگری یا پلیٹ فارم تلاش کریں...'
                      : 'Search games by name, category, or platform...'
                    : isMovies
                    ? lang === 'ur'
                      ? 'مووی، سیریز یا کیٹیگری تلاش کریں...'
                      : 'Search movies by title, genre, or quality...'
                    : lang === 'ur'
                    ? 'سافٹ ویئر کا نام، کیٹیگری یا پلیٹ فارم تلاش کریں...'
                    : 'Search software by name, category, or platform...'
                }
                className="w-full pl-10 pr-4 py-3 rounded-xl bg-white text-slate-900 placeholder:text-slate-400 text-sm font-medium shadow-md focus:outline-none focus:ring-2 focus:ring-emerald-400"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Top Display Banner (Adsterra 468x60) */}
      <div className="pt-6">
        <AdsterraBanner468x60 />
      </div>

      {/* Filters + Grid */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          {/* Platform Filter */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mr-1">
              Platform:
            </span>
            {(['All', ...DOWNLOAD_PLATFORMS] as const).map((plat) => (
              <button
                key={plat}
                type="button"
                onClick={() => setPlatformFilter(plat)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                  platformFilter === plat
                    ? activeTabBg
                    : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                {plat}
              </button>
            ))}
          </div>

          {/* Category Select */}
          <div className="flex items-center gap-2">
            <label htmlFor="dl-cat-filter" className="text-[11px] font-bold uppercase tracking-wider text-slate-500 shrink-0">
              Category:
            </label>
            <select
              id="dl-cat-filter"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-600"
            >
              <option value="All">All Categories</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Loading / Error / Empty States */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {Array.from({ length: 8 }).map((_, idx) => (
              <div key={idx} className="bg-white border border-slate-200 rounded-2xl overflow-hidden animate-pulse">
                <div className="aspect-[16/10] bg-slate-200" />
                <div className="p-4 space-y-2.5">
                  <div className="h-3 bg-slate-200 rounded w-1/3" />
                  <div className="h-4 bg-slate-200 rounded w-3/4" />
                  <div className="h-3 bg-slate-100 rounded w-full" />
                  <div className="h-9 bg-slate-200 rounded-xl w-full mt-2" />
                </div>
              </div>
            ))}
          </div>
        ) : loadError ? (
          <div className="bg-rose-50 border border-rose-200 rounded-2xl p-6 text-center space-y-2">
            <p className="text-sm font-bold text-rose-900">Unable to load downloads</p>
            <p className="text-xs text-rose-700">{loadError}</p>
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl px-6 py-16 text-center space-y-3">
            <div className={`w-14 h-14 rounded-2xl border mx-auto flex items-center justify-center ${accentSoft}`}>
              <HeroIcon className="w-7 h-7" />
            </div>
            <h2 className="text-lg font-bold text-slate-900">
              {items.length === 0
                ? isGames
                  ? lang === 'ur'
                    ? 'ابھی کوئی گیم اپ لوڈ نہیں ہوئی'
                    : 'No games uploaded yet'
                  : isMovies
                  ? lang === 'ur'
                    ? 'ابھی کوئی مووی اپ لوڈ نہیں ہوئی'
                    : 'No movies uploaded yet'
                  : lang === 'ur'
                  ? 'ابھی کوئی سافٹ ویئر اپ لوڈ نہیں ہوا'
                  : 'No software uploaded yet'
                : lang === 'ur'
                ? 'اس تلاش کے مطابق کچھ نہیں ملا'
                : 'No matching items found'}
            </h2>
            <p className="text-xs text-slate-600 max-w-md mx-auto">
              {items.length === 0
                ? isGames
                  ? 'Check back soon! Admins can upload new games from Admin Panel → Games, Software & Movies.'
                  : isMovies
                  ? 'Check back soon! Admins can upload new movies from Admin Panel → Games, Software & Movies.'
                  : 'Check back soon! Admins can upload new software from Admin Panel → Games, Software & Movies.'
                : 'Try clearing your search or switching the platform and category filters.'}
            </p>
            {(search || platformFilter !== 'All' || categoryFilter !== 'All') && (
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setPlatformFilter('All');
                  setCategoryFilter('All');
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Clear Filters
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-8">
            {featuredItems.length > 0 && !search && platformFilter === 'All' && categoryFilter === 'All' && (
              <section className="space-y-4">
                <div className="flex items-center gap-2">
                  <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
                  <h2 className="text-lg font-bold text-slate-900">
                    {isGames ? 'Featured Games' : isMovies ? 'Featured Movies' : 'Featured Software'}
                  </h2>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
                  {featuredItems.map(renderCard)}
                </div>
              </section>
            )}

            <section className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-lg font-bold text-slate-900">
                  {isGames ? 'All Games' : isMovies ? 'All Movies' : 'All Software'}{' '}
                  <span className="text-sm font-medium text-slate-500">({filteredItems.length})</span>
                </h2>
                <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" />
                  <span>Admin Verified Uploads</span>
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
                {filteredItems.map(renderCard)}
              </div>
            </section>
          </div>
        )}
      </div>

      {/* Clean Sponsored Offer Card & Mobile Display Banner */}
      <div className="space-y-6 pb-8">
        <AdsterraSmartlinkBanner />
        <AdsterraBanner320x50 />
      </div>

      {/* Item Detail Modal */}
      {selectedItem && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setSelectedItem(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative aspect-[16/8] bg-slate-100">
              {isSafeThumbnailUrl(selectedItem.thumbnailUrl) ? (
                <img
                  src={selectedItem.thumbnailUrl}
                  alt={selectedItem.title}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div
                  className={`w-full h-full flex items-center justify-center bg-gradient-to-br ${
                    selectedItem.type === 'game'
                      ? 'from-emerald-900 to-teal-800'
                      : selectedItem.type === 'movie'
                      ? 'from-rose-900 to-amber-900'
                      : 'from-slate-800 to-sky-900'
                  } text-white`}
                >
                  {selectedItem.type === 'game' ? (
                    <Gamepad2 className="w-12 h-12 opacity-90" />
                  ) : selectedItem.type === 'movie' ? (
                    <Film className="w-12 h-12 opacity-90" />
                  ) : (
                    <Laptop className="w-12 h-12 opacity-90" />
                  )}
                </div>
              )}
              <button
                type="button"
                onClick={() => setSelectedItem(null)}
                aria-label="Close details"
                className="absolute top-3 right-3 p-2 rounded-lg bg-slate-950/70 hover:bg-slate-950 text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-5">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                  <span className={`px-2.5 py-0.5 rounded-md border ${accentSoft}`}>
                    {selectedItem.platform}
                  </span>
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-slate-100 text-slate-700">
                    <Tag className="w-3 h-3" />
                    {selectedItem.category}
                  </span>
                  {selectedItem.featured && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-amber-100 text-amber-800">
                      <Star className="w-3 h-3 fill-current" />
                      Featured
                    </span>
                  )}
                </div>
                <h2 className="text-2xl font-extrabold text-slate-900">{selectedItem.title}</h2>
                {selectedItem.developer && (
                  <p className="text-xs font-medium text-slate-500">By {selectedItem.developer}</p>
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
                  <p className="text-[10px] uppercase font-bold text-slate-500">Version</p>
                  <p className="text-xs font-bold text-slate-900 mt-0.5">{selectedItem.version || 'Latest'}</p>
                </div>
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
                  <p className="text-[10px] uppercase font-bold text-slate-500">File Size</p>
                  <p className="text-xs font-bold text-slate-900 mt-0.5">{selectedItem.fileSize || 'N/A'}</p>
                </div>
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
                  <p className="text-[10px] uppercase font-bold text-slate-500">Downloads</p>
                  <p className="text-xs font-bold text-slate-900 mt-0.5">
                    {formatDownloadCount(selectedItem.downloadsCount || 0)}
                  </p>
                </div>
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
                  <p className="text-[10px] uppercase font-bold text-slate-500 flex items-center gap-1">
                    <Calendar className="w-3 h-3" /> Updated
                  </p>
                  <p className="text-xs font-bold text-slate-900 mt-0.5">
                    {formatTimeAgo(selectedItem.updatedAt || selectedItem.createdAt)}
                  </p>
                </div>
              </div>

              <div className="space-y-1.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                  <Info className="w-3.5 h-3.5" />
                  Description &amp; Notes
                </h3>
                <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                  {selectedItem.description}
                </p>
              </div>

              <div className="pt-2 flex flex-wrap items-center gap-3">
                {(() => {
                  const anchorProps = getDownloadAnchorProps(selectedItem.downloadUrl, selectedItem.fileName);
                  if (!anchorProps || !isSafeDownloadUrl(selectedItem.downloadUrl)) {
                    return (
                      <span className="px-4 py-2.5 rounded-xl bg-slate-100 text-slate-500 text-sm font-semibold">
                        Download Link Unavailable
                      </span>
                    );
                  }
                  return (
                    <a
                      href={anchorProps.href}
                      download={anchorProps.download}
                      target={anchorProps.target}
                      rel={anchorProps.rel}
                      onClick={(e) => handleDownloadClick(e, selectedItem)}
                      className={`flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-sm font-bold shadow-sm transition-colors ${accentBtn}`}
                    >
                      <Download className="w-4 h-4" />
                      <span>
                        {isGameItemLocked(selectedItem)
                          ? lang === 'ur'
                            ? 'ایڈ دیکھیں اور گیم ڈاؤن لوڈ کریں'
                            : 'View Ad & Download Game'
                          : lang === 'ur'
                          ? 'ابھی ڈاؤن لوڈ کریں'
                          : `Download ${
                              selectedItem.type === 'game'
                                ? 'Game'
                                : selectedItem.type === 'movie'
                                ? 'Movie'
                                : 'Software'
                            }`}
                      </span>
                      {isGameItemLocked(selectedItem) ? (
                        <Lock className="w-3.5 h-3.5 opacity-85" />
                      ) : (
                        anchorProps.target === '_blank' && <ExternalLink className="w-3.5 h-3.5 opacity-80" />
                      )}
                    </a>
                  );
                })()}
                <button
                  type="button"
                  onClick={() => setSelectedItem(null)}
                  className="px-5 py-3 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Mandatory Ad-First Gate for Game Downloads & One-Time Popups for Details / Software */}
      {isGames && pendingDownloadItem ? (
        (() => {
          const pendingAnchor = getDownloadAnchorProps(
            pendingDownloadItem.downloadUrl,
            pendingDownloadItem.fileName
          );
          if (!pendingAnchor || !isSafeDownloadUrl(pendingDownloadItem.downloadUrl)) return null;
          return (
            <GameDownloadAdGateModal
              gameId={pendingDownloadItem.id}
              gameTitle={pendingDownloadItem.title}
              onUnlocked={handleGameUnlocked}
              onClose={closePendingDownload}
              downloadAction={{
                href: pendingAnchor.href,
                download: pendingAnchor.download,
                target: pendingAnchor.target,
                rel: pendingAnchor.rel,
                onDownload: () => handleDownloadTrigger(pendingDownloadItem),
              }}
            />
          );
        })()
      ) : isMovies && pendingDownloadItem ? (
        (() => {
          const pendingAnchor = getDownloadAnchorProps(
            pendingDownloadItem.downloadUrl,
            pendingDownloadItem.fileName
          );
          if (!pendingAnchor || !isSafeDownloadUrl(pendingDownloadItem.downloadUrl)) return null;
          return (
            <MovieOneTimeSponsorPopup
              movieId={pendingDownloadItem.id}
              movieTitle={pendingDownloadItem.title}
              active={true}
              immediate={true}
              onClose={closePendingDownload}
              downloadAction={{
                href: pendingAnchor.href,
                download: pendingAnchor.download,
                target: pendingAnchor.target,
                rel: pendingAnchor.rel,
                labelUr: 'اسکپ کریں اور ڈاؤن لوڈ کریں',
                labelEn: 'Skip & Download',
                readyLabelUr: 'ابھی ڈاؤن لوڈ کریں',
                readyLabelEn: 'Download Now',
                onClick: () => handleDownloadTrigger(pendingDownloadItem),
              }}
            />
          );
        })()
      ) : !isGames && !isMovies && pendingDownloadItem ? (
        (() => {
          const pendingAnchor = getDownloadAnchorProps(
            pendingDownloadItem.downloadUrl,
            pendingDownloadItem.fileName
          );
          if (!pendingAnchor || !isSafeDownloadUrl(pendingDownloadItem.downloadUrl)) return null;
          return (
            <SoftwareOneTimeSponsorPopup
              softwareId={pendingDownloadItem.id}
              softwareTitle={pendingDownloadItem.title}
              active={true}
              immediate={true}
              onClose={closePendingDownload}
              downloadAction={{
                href: pendingAnchor.href,
                download: pendingAnchor.download,
                target: pendingAnchor.target,
                rel: pendingAnchor.rel,
                labelUr: 'اسکپ کریں اور ڈاؤن لوڈ کریں',
                labelEn: 'Skip & Download',
                readyLabelUr: 'ابھی ڈاؤن لوڈ کریں',
                readyLabelEn: 'Download Now',
                onClick: () => handleDownloadTrigger(pendingDownloadItem),
              }}
            />
          );
        })()
      ) : selectedItem && isGames ? (
        <GameOneTimeSponsorPopup
          gameId={selectedItem.id}
          gameTitle={selectedItem.title}
          active={enableItemPopup}
        />
      ) : selectedItem && isMovies ? (
        <MovieOneTimeSponsorPopup
          movieId={selectedItem.id}
          movieTitle={selectedItem.title}
          active={enableItemPopup}
        />
      ) : (
        selectedItem && (
          <SoftwareOneTimeSponsorPopup
            softwareId={selectedItem.id}
            softwareTitle={selectedItem.title}
            active={enableItemPopup}
          />
        )
      )}
    </div>
  );
}
