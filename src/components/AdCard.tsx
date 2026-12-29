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
      className={`group bg-white rounded-2xl overflow-hidden flex flex-col shadow-2xs transition-all duration-200 hover:-translate-y-1 hover:shadow-lg hover:shadow-slate-900/5 ${
        isPaidFeatured
          ? 'border-2 border-amber-400/90 hover:border-amber-500'
          : 'border border-slate-200/90 hover:border-emerald-300'
      }`}
    >
      <div className="relative aspect-[4/3] bg-slate-100 overflow-hidden">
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
          <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 flex items-center gap-1.5 px-2 py-1 rounded-full bg-slate-900/55 backdrop-blur-xs">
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
                  idx === activeImgIdx ? 'w-4 bg-amber-300' : 'w-1.5 bg-white/65 hover:bg-white'
                }`}
              />
            ))}
          </div>
        )}

        <div className="absolute top-2.5 left-2.5 flex flex-col items-start gap-1.5 pointer-events-none">
          {isPaidFeatured && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-amber-950/95 border border-amber-400/70 text-amber-200 text-[11px] font-bold tracking-wide shadow-xs">
              <Crown className="w-3 h-3 text-amber-300" />
              <span>{t('paidFeaturedBadge')}</span>
            </span>
          )}
          {isDemoAd && !isPaidFeatured && (
            <span className="inline-flex items-center px-2.5 py-1 rounded-md bg-amber-100/95 border border-amber-300 text-amber-950 text-[11px] font-bold tracking-wide shadow-xs">
              {t('previewNotice')}
            </span>
          )}
          {ad.videoUrl && (
            <div className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-slate-900/80 text-white text-[11px] font-medium">
              <Video className="w-3 h-3" />
              <span>Video</span>
            </div>
          )}
        </div>

        <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleShare}
            aria-label="Share advertisement link"
            title={t('copyLink')}
            className="w-9 h-9 rounded-full bg-white/95 border border-slate-200 shadow-xs flex items-center justify-center text-slate-700 hover:text-emerald-700 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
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
            className="w-9 h-9 rounded-full bg-white/95 border border-slate-200 shadow-xs flex items-center justify-center text-slate-700 hover:text-rose-600 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
          >
            <Heart className={`w-4 h-4 ${isFav ? 'fill-rose-600 text-rose-600' : ''}`} />
          </button>
        </div>
      </div>

      <div onClick={handleOpen} className="p-4 flex-1 flex flex-col justify-between cursor-pointer">
        <div>
          {/* Clean unboxed metadata kicker */}
          <div className="flex items-center gap-1.5 text-xs text-slate-500 mb-1.5 truncate">
            <span className="font-semibold text-emerald-800 truncate">{ad.categoryName}</span>
            {isPaidFeatured && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-bold text-amber-800">{t('paidFeaturedBadge')}</span>
              </>
            )}
            {isDemoAd && !isPaidFeatured && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-semibold text-amber-800">{t('previewNotice')}</span>
              </>
            )}
          </div>

          <h3 className="text-[15px] font-bold text-slate-900 leading-snug line-clamp-2 mb-1.5 group-hover:text-emerald-800 transition-colors">
            {ad.title}
          </h3>
          {ad.details && formatDetailsSummary(ad.details).length > 0 && (
            <p className="text-xs text-slate-600 truncate mb-2">
              {formatDetailsSummary(ad.details).join(' · ')}
            </p>
          )}
        </div>

        <div className="pt-2.5 border-t border-slate-100">
          <div className="flex items-baseline justify-between gap-2 mb-1">
            <span className="text-lg font-extrabold text-emerald-950 tabular-nums">{formatPKR(ad.price)}</span>
            {ad.negotiable && <span className="text-xs text-emerald-700 font-semibold">{t('negotiable')}</span>}
          </div>
          <div className="flex items-center gap-1.5 text-xs text-slate-500 truncate">
            <span className="truncate">
              {ad.city}, {ad.area}
            </span>
            <span aria-hidden="true">·</span>
            <span className="shrink-0">{isDemoAd ? t('previewNotice') : formatTimeAgo(ad.createdAt, ad.sampleDateLabel)}</span>
            {!isDemoAd && (
              <>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 shrink-0 font-semibold text-slate-600 tabular-nums" title="Live views">
                  <Eye className="w-3.5 h-3.5 text-emerald-700" />
                  {ad.viewsCount || 0}
                </span>
              </>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
