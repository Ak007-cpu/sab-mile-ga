import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Crown,
  ExternalLink,
  Eye,
  Heart,
  ImageOff,
  MapPin,
  Share2,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { formatPKR, formatTimeAgo } from '../i18n/translations';
import { copyTextToClipboard, getAdShareUrl, shareAdViaNative } from '../lib/shareUtils';
import type { Advertisement } from '../types/marketplace';
import { AdCard } from './AdCard';

interface PaidFeaturedSliderProps {
  ads: Advertisement[];
}

function getSafeExternalUrl(raw?: string): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!/^https:\/\//i.test(trimmed)) return null;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' ? parsed.toString() : null;
  } catch {
    return null;
  }
}

function SinglePaidSpotlightSlider({ ad }: { ad: Advertisement }) {
  const { favoriteIds, toggleFavorite, navigate, notify, t } = useApp();
  const images = useMemo(
    () => (Array.isArray(ad.images) ? ad.images.filter((u): u is string => typeof u === 'string' && u.length > 0) : []),
    [ad.images]
  );
  const [imgIndex, setImgIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  const total = images.length;
  const safeIdx = total > 0 ? imgIndex % total : 0;
  const isFav = favoriteIds.includes(ad.id);
  const safeExtUrl = getSafeExternalUrl(ad.externalUrl);

  useEffect(() => {
    setImgIndex(0);
  }, [ad.id, total]);

  useEffect(() => {
    if (total <= 1 || paused) return;
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      return;
    }
    const timer = window.setInterval(() => {
      setImgIndex((prev) => (prev + 1) % total);
    }, 3500);
    return () => window.clearInterval(timer);
  }, [total, paused]);

  const handleOpen = () => navigate('ad-detail', { ad });

  const handleShare = async (e: React.MouseEvent) => {
    e.stopPropagation();
    const sharedNatively = await shareAdViaNative(ad);
    if (sharedNatively) return;
    const ok = await copyTextToClipboard(getAdShareUrl(ad.id));
    notify(ok ? t('linkCopied') : 'Could not copy link.', ok ? 'success' : 'error');
  };

  return (
    <article
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={() => setPaused(true)}
      onTouchEnd={() => setPaused(false)}
      className="grid grid-cols-1 lg:grid-cols-12 bg-white border-2 border-amber-400/90 rounded-2xl overflow-hidden shadow-sm"
      role="region"
      aria-roledescription="carousel"
      aria-label={`${ad.title} featured photos`}
    >
      {/* Full-Height 4:3 Image Auto-Slider */}
      <div className="lg:col-span-7 relative aspect-[4/3] bg-slate-900 overflow-hidden group">
        {total > 0 ? (
          <div onClick={handleOpen} className="relative w-full h-full cursor-pointer">
            {images.map((src, idx) => (
              <img
                key={`${ad.id}-spot-${idx}`}
                src={src}
                alt={`${ad.title} — photo ${idx + 1}`}
                referrerPolicy="no-referrer"
                className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-500 ${
                  idx === safeIdx ? 'opacity-100' : 'opacity-0 pointer-events-none'
                }`}
              />
            ))}
          </div>
        ) : (
          <div
            onClick={handleOpen}
            className="w-full h-full bg-slate-100 flex flex-col items-center justify-center p-6 text-slate-400 cursor-pointer"
          >
            <ImageOff className="w-10 h-10 mb-2" />
            <span className="text-sm font-medium">{ad.title}</span>
          </div>
        )}

        {/* Top Badges */}
        <div className="absolute top-3 left-3 flex flex-wrap items-center gap-2 pointer-events-none">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-amber-950/95 border border-amber-400/70 text-amber-200 text-xs font-bold shadow-xs">
            <Crown className="w-3.5 h-3.5 text-amber-300" />
            <span>{t('paidFeaturedBadge')}</span>
          </span>
          {total > 1 && (
            <span className="px-2.5 py-1 rounded-md bg-slate-900/70 text-white text-[11px] font-semibold tabular-nums backdrop-blur-xs">
              {safeIdx + 1} / {total}
            </span>
          )}
        </div>

        {/* Share & Favorite */}
        <div className="absolute top-3 right-3 flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleShare}
            aria-label="Share advertisement link"
            title={t('copyLink')}
            className="w-9 h-9 rounded-full bg-white/95 border border-slate-200 shadow-xs flex items-center justify-center text-slate-700 hover:text-emerald-700 transition-colors"
          >
            <Share2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              toggleFavorite(ad.id);
            }}
            aria-label={isFav ? 'Remove from favorites' : 'Save to favorites'}
            className="w-9 h-9 rounded-full bg-white/95 border border-slate-200 shadow-xs flex items-center justify-center text-slate-700 hover:text-rose-600 transition-colors"
          >
            <Heart className={`w-4 h-4 ${isFav ? 'fill-rose-600 text-rose-600' : ''}`} />
          </button>
        </div>

        {/* Left / Right Slide Arrows */}
        {total > 1 && (
          <>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setImgIndex((prev) => (prev - 1 + total) % total);
              }}
              aria-label="Previous photo"
              className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/90 hover:bg-amber-50 border border-amber-300 text-amber-950 shadow-md flex items-center justify-center transition-colors"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setImgIndex((prev) => (prev + 1) % total);
              }}
              aria-label="Next photo"
              className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/90 hover:bg-amber-50 border border-amber-300 text-amber-950 shadow-md flex items-center justify-center transition-colors"
            >
              <ChevronRight className="w-5 h-5" />
            </button>

            {/* Bottom Dot Indicators */}
            <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-900/60 backdrop-blur-xs">
              {images.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  aria-label={`Show photo ${idx + 1} of ${total}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    setImgIndex(idx);
                  }}
                  className={`h-2 rounded-full transition-all ${
                    idx === safeIdx ? 'w-6 bg-amber-300' : 'w-2 bg-white/60 hover:bg-white'
                  }`}
                />
              ))}
            </div>
          </>
        )}
      </div>

      {/* Right Spotlight Details */}
      <div className="lg:col-span-5 p-6 sm:p-7 flex flex-col justify-between gap-5">
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
            <span className="font-bold text-emerald-800">{ad.categoryName}</span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-amber-700" />
              {ad.city}
              {ad.area ? `, ${ad.area}` : ''}
            </span>
          </div>

          <h3
            onClick={handleOpen}
            className="text-2xl sm:text-3xl font-extrabold text-slate-900 leading-tight cursor-pointer hover:text-emerald-800 transition-colors"
          >
            {ad.title}
          </h3>

          {ad.description && (
            <p className="text-sm text-slate-600 leading-relaxed line-clamp-4 whitespace-pre-line">
              {ad.description}
            </p>
          )}

          {/* Thumbnail Strip for instant jumping */}
          {total > 1 && (
            <div className="flex items-center gap-2 pt-1 overflow-x-auto pb-1">
              {images.map((src, idx) => (
                <button
                  key={`${ad.id}-thumb-${idx}`}
                  type="button"
                  onClick={() => setImgIndex(idx)}
                  aria-label={`Select photo ${idx + 1}`}
                  className={`relative w-14 h-11 rounded-lg overflow-hidden shrink-0 border-2 transition-all ${
                    idx === safeIdx
                      ? 'border-amber-500 ring-1 ring-amber-400 scale-[1.03]'
                      : 'border-slate-200 opacity-70 hover:opacity-100'
                  }`}
                >
                  <img src={src} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="pt-4 border-t border-slate-100 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              {ad.price > 0 ? (
                <p className="text-2xl font-extrabold text-emerald-950 tabular-nums">
                  {formatPKR(ad.price)}
                  {ad.negotiable && (
                    <span className="ml-2 text-xs font-semibold text-emerald-700">{t('negotiable')}</span>
                  )}
                </p>
              ) : (
                <p className="text-sm font-bold text-amber-900">
                  {ad.paidPackageName || 'Featured Partner Showcase'}
                </p>
              )}
              <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-1.5">
                <span>{formatTimeAgo(ad.createdAt, ad.sampleDateLabel)}</span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 font-semibold text-slate-600 tabular-nums">
                  <Eye className="w-3.5 h-3.5 text-emerald-700" />
                  {ad.viewsCount || 0}
                </span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleOpen}
              className="flex-1 min-w-[140px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-amber-950 hover:bg-amber-900 text-amber-100 text-xs sm:text-sm font-bold transition-colors"
            >
              <span>View Details</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            {safeExtUrl && (
              <a
                href={safeExtUrl}
                target="_blank"
                rel="noopener noreferrer sponsored"
                className="flex-1 min-w-[140px] inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs sm:text-sm font-bold transition-colors"
              >
                <span>Visit Website</span>
                <ExternalLink className="w-4 h-4" />
              </a>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}

export function PaidFeaturedSlider({ ads }: PaidFeaturedSliderProps) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [visibleCount, setVisibleCount] = useState(3);
  const [paused, setPaused] = useState(false);

  const isSingle = ads.length === 1;
  const isPair = ads.length === 2;

  const updateVisibleCount = useCallback(() => {
    const el = trackRef.current;
    const width = el ? el.clientWidth : typeof window !== 'undefined' ? window.innerWidth : 1024;
    if (isPair) {
      setVisibleCount(width >= 600 ? 2 : 1);
      return;
    }
    if (width >= 960) setVisibleCount(3);
    else if (width >= 600) setVisibleCount(2);
    else setVisibleCount(1);
  }, [isPair]);

  useEffect(() => {
    if (isSingle) return;
    updateVisibleCount();
    const el = trackRef.current;
    if (typeof ResizeObserver !== 'undefined' && el) {
      const ro = new ResizeObserver(updateVisibleCount);
      ro.observe(el);
      return () => ro.disconnect();
    }
    window.addEventListener('resize', updateVisibleCount);
    return () => window.removeEventListener('resize', updateVisibleCount);
  }, [updateVisibleCount, ads.length, isSingle]);

  const maxIndex = Math.max(0, ads.length - visibleCount);
  const canSlide = !isSingle && maxIndex > 0;
  const safeIndex = Math.min(activeIndex, maxIndex);

  useEffect(() => {
    if (activeIndex > maxIndex) {
      setActiveIndex(maxIndex);
    }
  }, [activeIndex, maxIndex]);

  const scrollToSlide = useCallback(
    (nextIndex: number) => {
      const clamped = Math.max(0, Math.min(maxIndex, nextIndex));
      setActiveIndex(clamped);
      const track = trackRef.current;
      if (!track) return;
      const target = track.children[clamped] as HTMLElement | undefined;
      if (target) {
        track.scrollTo({
          left: target.offsetLeft - track.offsetLeft,
          behavior: 'smooth',
        });
      }
    },
    [maxIndex]
  );

  useEffect(() => {
    const track = trackRef.current;
    if (!track || !canSlide) return;
    let rafId = 0;
    const handleScroll = () => {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        const first = track.children[0] as HTMLElement | undefined;
        if (!first) return;
        const step = first.offsetWidth + 24;
        if (step <= 0) return;
        const idx = Math.round(track.scrollLeft / step);
        setActiveIndex(Math.max(0, Math.min(maxIndex, idx)));
      });
    };
    track.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      track.removeEventListener('scroll', handleScroll);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [canSlide, maxIndex]);

  useEffect(() => {
    if (!canSlide || paused) return;
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      return;
    }
    const timer = window.setInterval(() => {
      const next = safeIndex >= maxIndex ? 0 : safeIndex + 1;
      scrollToSlide(next);
    }, 4000);
    return () => window.clearInterval(timer);
  }, [canSlide, paused, safeIndex, maxIndex, scrollToSlide]);

  if (isSingle) {
    return <SinglePaidSpotlightSlider ad={ads[0]} />;
  }

  const handlePrev = () => scrollToSlide(safeIndex <= 0 ? maxIndex : safeIndex - 1);
  const handleNext = () => scrollToSlide(safeIndex >= maxIndex ? 0 : safeIndex + 1);
  const dotCount = maxIndex + 1;

  return (
    <div
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      onTouchStart={() => setPaused(true)}
      onTouchEnd={() => setPaused(false)}
      className="relative group/slider"
      role="region"
      aria-roledescription="carousel"
      aria-label="Featured Paid Ads"
    >
      {canSlide && (
        <>
          <button
            type="button"
            onClick={handlePrev}
            aria-label="Previous featured ad"
            className="flex items-center justify-center w-10 h-10 rounded-full bg-white/95 hover:bg-amber-50 border border-amber-300 text-amber-950 shadow-md transition-all absolute -left-2 sm:-left-3 top-[38%] -translate-y-1/2 z-10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={handleNext}
            aria-label="Next featured ad"
            className="flex items-center justify-center w-10 h-10 rounded-full bg-white/95 hover:bg-amber-50 border border-amber-300 text-amber-950 shadow-md transition-all absolute -right-2 sm:-right-3 top-[38%] -translate-y-1/2 z-10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </>
      )}

      <div
        ref={trackRef}
        className="flex gap-6 overflow-x-auto snap-x snap-mandatory scroll-smooth pb-2 px-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {ads.map((ad) => (
          <div
            key={ad.id}
            className={`snap-start shrink-0 w-full flex flex-col [&>article]:h-full ${
              isPair
                ? 'sm:w-[calc((100%-1.5rem)/2)]'
                : 'sm:w-[calc((100%-1.5rem)/2)] lg:w-[calc((100%-3rem)/3)]'
            }`}
          >
            <AdCard ad={ad} />
          </div>
        ))}
      </div>

      {canSlide && (
        <div className="mt-4 flex items-center justify-center gap-3">
          <div className="flex items-center gap-1.5" role="tablist" aria-label="Featured ad slides">
            {Array.from({ length: dotCount }).map((_, idx) => {
              const isActive = idx === safeIndex;
              return (
                <button
                  key={idx}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  aria-label={`Show slide ${idx + 1} of ${dotCount}`}
                  onClick={() => scrollToSlide(idx)}
                  className={`h-2 rounded-full transition-all ${
                    isActive ? 'w-7 bg-amber-600' : 'w-2 bg-amber-300/80 hover:bg-amber-400'
                  }`}
                />
              );
            })}
          </div>
          <span className="text-[11px] font-semibold text-amber-900/75 tabular-nums">
            {safeIndex + 1} / {dotCount}
          </span>
        </div>
      )}
    </div>
  );
}
