import { useEffect, useState } from 'react';
import { Crown, Eye, Heart, ImageOff, Share2, Video } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { formatDetailsSummary } from '../data/categorySpecs';
import { formatPKR, formatTimeAgo } from '../i18n/translations';
import { copyTextToClipboard, getAdShareUrl, shareAdViaNative } from '../lib/shareUtils';
import type { Advertisement } from '../types/marketplace';

interface AdCardProps {
  ad: Advertisement;
  onSelect?: (ad: Advertisement) => void;
}

export function AdCard({ ad, onSelect }: AdCardProps) {
  const { favoriteIds, toggleFavorite, navigate, notify, t } = useApp();
  const [imgError, setImgError] = useState(false);
  const [slideIdx, setSlideIdx] = useState(0);
  const [cardHovered, setCardHovered] = useState(false);
  const isFav = favoriteIds.includes(ad.id);
  const isDemoAd = Boolean(ad.isDemo || ad.isSample);
  const isPaidFeatured = Boolean(ad.isPaidFeatured);
  const images = Array.isArray(ad.images) ? ad.images.filter((u): u is string => Boolean(u)) : [];
  const shouldAutoSlideImages = isPaidFeatured && images.length > 1;
  const activeImgIdx = images.length > 0 ? slideIdx % images.length : 0;

  useEffect(() => {
    setSlideIdx(0);
    setImgError(false);
  }, [ad.id, images.length]);

  useEffect(() => {
    if (!shouldAutoSlideImages || cardHovered) return;
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      return;
    }
    const timer = window.setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % images.length);
    }, 3500);
    return () => window.clearInterval(timer);
  }, [shouldAutoSlideImages, cardHovered, images.length]);

  const handleShare = async (e: React.MouseEvent) => {
    e.stopPropagation();
    const sharedNatively = await shareAdViaNative(ad);
    if (sharedNatively) return;
    const ok = await copyTextToClipboard(getAdShareUrl(ad.id));
    notify(ok ? t('linkCopied') : 'Could not copy link.', ok ? 'success' : 'error');
  };

  const handleOpen = () => {
    if (onSelect) {
      onSelect(ad);
    } else {
      navigate('ad-detail', { ad });
    }
  };

  return (
    <article
      onMouseEnter={() => setCardHovered(true)}
      onMouseLeave={() => setCardHovered(false)}
      className={`group bg-white rounded-xl overflow-hidden flex flex-col shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md hover:shadow-slate-900/5 ${
        isPaidFeatured
          ? 'border-2 border-amber-400/90 hover:border-amber-500'
          : 'border border-slate-200 hover:border-emerald-400'
      }`}
    >
      <div className="relative aspect-[4/3] max-h-[175px] bg-slate-100 overflow-hidden">
        {!imgError && images.length > 0 ? (
          shouldAutoSlideImages ? (
            <div onClick={handleOpen} className="relative w-full h-full cursor-pointer">
              {images.map((src, idx) => (
                <img
                  key={`${ad.id}-${idx}`}
                  src={src}
                  alt={`${ad.title} — ${idx + 1}`}
                  referrerPolicy="no-referrer"
                  onError={() => {
                    if (idx === 0 && images.length === 1) setImgError(true);
                  }}
                  className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-500 ${
                    idx === activeImgIdx ? 'opacity-100' : 'opacity-0 pointer-events-none'
                  }`}
                />
              ))}
            </div>
          ) : (
            <img
              src={images[0]}
              alt={ad.title}
              referrerPolicy="no-referrer"
              onClick={handleOpen}
              onError={() => setImgError(true)}
              className="w-full h-full object-cover cursor-pointer transition-transform duration-300 group-hover:scale-[1.03]"
            />
          )
        ) : (
          <div
            onClick={handleOpen}
            className="w-full h-full bg-gradient-to-br from-slate-100 to-slate-200 flex flex-col items-center justify-center p-4 text-center cursor-pointer"
          >
            <ImageOff className="w-7 h-7 text-slate-400 mb-2" />
            <span className="text-xs font-medium text-slate-500 line-clamp-2">{ad.title}</span>
          </div>
        )}

        {shouldAutoSlideImages && (
          <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-900/55 backdrop-blur-xs">
            {images.map((_, idx) => (
              <button
                key={idx}
                type="button"
                aria-label={`View photo ${idx + 1}`}
                onClick={(e) => {
                  e.stopPropagation();
                  setSlideIdx(idx);
                }}
                className={`h-1.5 rounded-full transition-all ${
                  idx === activeImgIdx ? 'w-3.5 bg-amber-300' : 'w-1.5 bg-white/65 hover:bg-white'
                }`}
              />
            ))}
          </div>
        )}

        <div className="absolute top-2 left-2 flex flex-col items-start gap-1 pointer-events-none">
          {isPaidFeatured && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-950/95 border border-amber-400/70 text-amber-200 text-[10px] font-bold tracking-wide shadow-xs">
              <Crown className="w-2.5 h-2.5 text-amber-300" />
              <span>{t('paidFeaturedBadge')}</span>
            </span>
          )}
          {isDemoAd && !isPaidFeatured && (
            <span className="inline-flex items-center px-2 py-0.5 rounded bg-amber-100/95 border border-amber-300 text-amber-950 text-[10px] font-bold tracking-wide shadow-xs">
              {t('previewNotice')}
            </span>
          )}
          {ad.videoUrl && (
            <div className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-900/80 text-white text-[10px] font-medium">
              <Video className="w-2.5 h-2.5" />
              <span>Video</span>
            </div>
          )}
        </div>

        <div className="absolute top-2 right-2 flex items-center gap-1">
          <button
            type="button"
            onClick={handleShare}
            aria-label="Share advertisement link"
            title={t('copyLink')}
            className="w-7 h-7 rounded-full bg-white/95 border border-slate-200 shadow-xs flex items-center justify-center text-slate-700 hover:text-emerald-700 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
          >
            <Share2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              toggleFavorite(ad.id);
            }}
            aria-label={isFav ? 'Remove from favorites' : 'Save to favorites'}
            className="w-7 h-7 rounded-full bg-white/95 border border-slate-200 shadow-xs flex items-center justify-center text-slate-700 hover:text-rose-600 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
          >
            <Heart className={`w-3.5 h-3.5 ${isFav ? 'fill-rose-600 text-rose-600' : ''}`} />
          </button>
        </div>
      </div>

      <div onClick={handleOpen} className="p-2.5 sm:p-3 flex-1 flex flex-col justify-between gap-1.5 cursor-pointer">
        <div className="space-y-1">
          {/* OLX-style bold price first */}
          <div className="flex items-baseline justify-between gap-1.5">
            <span className="text-[15px] sm:text-base font-extrabold text-slate-900 tabular-nums truncate">
              {ad.price > 0 ? formatPKR(ad.price) : ad.categoryName}
            </span>
            {ad.negotiable && ad.price > 0 && (
              <span className="text-[10px] text-emerald-700 font-semibold shrink-0">{t('negotiable')}</span>
            )}
          </div>

          <h3 className="text-[13px] font-medium text-slate-800 leading-snug line-clamp-2 group-hover:text-emerald-800 transition-colors">
            {ad.title}
          </h3>
          {ad.details && formatDetailsSummary(ad.details).length > 0 && (
            <p className="text-[11px] text-slate-500 truncate">
              {formatDetailsSummary(ad.details).join(' · ')}
            </p>
          )}
        </div>

        <div className="pt-1.5 border-t border-slate-100 flex items-center justify-between gap-1.5 text-[11px] text-slate-500">
          <span className="truncate">
            {ad.city}
            {ad.area ? `, ${ad.area}` : ''}
          </span>
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="hidden sm:inline">{isDemoAd ? t('previewNotice') : formatTimeAgo(ad.createdAt, ad.sampleDateLabel)}</span>
            {!isDemoAd && (
              <span className="inline-flex items-center gap-0.5 font-semibold text-slate-600 tabular-nums" title="Live views">
                <Eye className="w-3 h-3 text-emerald-700" />
                {ad.viewsCount || 0}
              </span>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
