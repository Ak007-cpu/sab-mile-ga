import { useState } from 'react';
import { Heart, ImageOff } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { formatPKR, formatTimeAgo } from '../i18n/translations';
import type { Advertisement } from '../types/marketplace';

interface AdCardProps {
  ad: Advertisement;
  onSelect?: (ad: Advertisement) => void;
}

export function AdCard({ ad, onSelect }: AdCardProps) {
  const { favoriteIds, toggleFavorite, navigate, t } = useApp();
  const [imgError, setImgError] = useState(false);
  const isFav = favoriteIds.includes(ad.id);

  const handleOpen = () => {
    if (onSelect) {
      onSelect(ad);
    } else {
      navigate('ad-detail', { ad });
    }
  };

  return (
    <article className="group bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col transition-transform duration-150 hover:-translate-y-0.5 hover:border-slate-300">
      <div className="relative aspect-[4/3] bg-slate-100 overflow-hidden">
        {!imgError && ad.images?.[0] ? (
          <img
            src={ad.images[0]}
            alt={ad.title}
            referrerPolicy="no-referrer"
            onClick={handleOpen}
            onError={() => setImgError(true)}
            className="w-full h-full object-cover cursor-pointer transition-transform duration-300 group-hover:scale-[1.02]"
          />
        ) : (
          <div
            onClick={handleOpen}
            className="w-full h-full bg-gradient-to-br from-slate-100 to-slate-200 flex flex-col items-center justify-center p-4 text-center cursor-pointer"
          >
            <ImageOff className="w-7 h-7 text-slate-400 mb-2" />
            <span className="text-xs font-medium text-slate-500 line-clamp-2">{ad.title}</span>
          </div>
        )}

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            toggleFavorite(ad.id);
          }}
          aria-label={isFav ? 'Remove from favorites' : 'Save to favorites'}
          className="absolute top-2.5 right-2.5 w-10 h-10 rounded-full bg-white/95 border border-slate-200 flex items-center justify-center text-slate-700 hover:text-rose-600 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
        >
          <Heart className={`w-4 h-4 ${isFav ? 'fill-rose-600 text-rose-600' : ''}`} />
        </button>
      </div>

      <div onClick={handleOpen} className="p-4 flex-1 flex flex-col justify-between cursor-pointer">
        <div>
          {/* Clean unboxed metadata kicker */}
          <div className="flex items-center gap-1.5 text-xs text-slate-500 mb-1.5 truncate">
            <span className="font-medium text-slate-700 truncate">{ad.categoryName}</span>
            {ad.featured && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-semibold text-amber-700">{t('featuredLabel')}</span>
              </>
            )}
            {ad.isSample && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-slate-400">{t('previewNotice')}</span>
              </>
            )}
          </div>

          <h3 className="text-[15px] font-semibold text-slate-900 leading-snug line-clamp-2 mb-2 group-hover:text-emerald-800 transition-colors">
            {ad.title}
          </h3>
        </div>

        <div className="pt-2 border-t border-slate-100">
          <div className="flex items-baseline justify-between gap-2 mb-1">
            <span className="text-base font-bold text-slate-900 tabular-nums">{formatPKR(ad.price)}</span>
            {ad.negotiable && <span className="text-xs text-emerald-700 font-medium">{t('negotiable')}</span>}
          </div>
          <div className="flex items-center gap-1.5 text-xs text-slate-500 truncate">
            <span className="truncate">
              {ad.city}, {ad.area}
            </span>
            <span aria-hidden="true">·</span>
            <span className="shrink-0">{formatTimeAgo(ad.createdAt, ad.sampleDateLabel)}</span>
            <span aria-hidden="true">·</span>
            <span className="shrink-0">{ad.condition}</span>
          </div>
        </div>
      </div>
    </article>
  );
}
