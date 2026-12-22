import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { HD_PRODUCT_IMAGES } from '../data/demoSeedData';
import { HERO_BANNER_IMAGE } from '../data/sampleAds';
import { isSafeLogoUrl } from '../lib/apkUtils';

interface HeroSlide {
  id: string;
  image: string;
  alt: string;
  tagEn: string;
  tagUr: string;
  titleEn: string;
  titleUr: string;
  subtitleEn: string;
  subtitleUr: string;
  categoryId: string;
}

const HERO_SLIDES: HeroSlide[] = [
  {
    id: 'slide-essentials',
    image: HERO_BANNER_IMAGE,
    alt: 'iPhone, wristwatch, wallet and headphones marketplace showcase',
    tagEn: 'Mobiles · Watches · Accessories',
    tagUr: 'موبائل · گھڑیاں · لوازمات',
    titleEn: 'Karachi · Lahore · Islamabad · Rawalpindi',
    titleUr: 'کراچی · لاہور · اسلام آباد · راولپنڈی',
    subtitleEn: 'iPhone, Smart Watches, Accessories & Everyday Essentials in PKR',
    subtitleUr: 'آئی فون، گھڑیاں اور روزمرہ اشیاء پاکستانی روپے میں',
    categoryId: 'mobiles-tablets',
  },
  {
    id: 'slide-iphone',
    image: HD_PRODUCT_IMAGES.iphone,
    alt: 'Apple iPhone Pro smartphone deals in Pakistan',
    tagEn: 'Mobiles & Smartphones',
    tagUr: 'موبائل اور اسمارٹ فونز',
    titleEn: 'iPhone, Samsung & PTA Approved Phones',
    titleUr: 'آئی فون، سام سنگ اور PTA منظور شدہ موبائل',
    subtitleEn: 'Compare PTA status, storage, battery health & box details across Pakistan',
    subtitleUr: 'PTA اسٹیٹس، اسٹوریج اور بیٹری ہیلتھ کی مکمل تفصیلات کے ساتھ خریدیں',
    categoryId: 'mobiles-tablets',
  },
  {
    id: 'slide-cars',
    image: HD_PRODUCT_IMAGES.civic,
    alt: 'Cars and sedans for sale in Pakistan',
    tagEn: 'Vehicles & Cars',
    tagUr: 'گاڑیاں اور کاریں',
    titleEn: 'Honda Civic, Corolla, Mehran & Wagon R',
    titleUr: 'ہونڈا سوک، کرولا، مہران اور ویگن آر',
    subtitleEn: 'Browse inspected cars with model year, mileage, fuel & registration city',
    subtitleUr: 'ماڈل، مائلیج، فیول اور رجسٹریشن تفصیلات کے ساتھ گاڑیاں دیکھیں',
    categoryId: 'cars',
  },
  {
    id: 'slide-bikes',
    image: HD_PRODUCT_IMAGES.bike,
    alt: 'Motorcycles and bikes for sale in Pakistan',
    tagEn: 'Motorcycles & Bikes',
    tagUr: 'موٹرسائیکلز اور بائیکس',
    titleEn: 'Honda CD 70, CG 125 & Yamaha YBR',
    titleUr: 'ہونڈا CD 70، CG 125 اور یاماہا YBR',
    subtitleEn: 'New & used bikes with engine CC, mileage & registration city in PKR',
    subtitleUr: 'نئی اور استعمال شدہ بائیکس انجن اور رجسٹریشن تفصیل کے ساتھ',
    categoryId: 'motorcycles',
  },
  {
    id: 'slide-electronics',
    image: HD_PRODUCT_IMAGES.laptop,
    alt: 'Laptops and electronics across Pakistan',
    tagEn: 'Laptops & Computers',
    tagUr: 'لیپ ٹاپ اور کمپیوٹرز',
    titleEn: 'MacBooks, Laptops & Home Electronics',
    titleUr: 'میک بک، لیپ ٹاپس اور ہوم الیکٹرانکس',
    subtitleEn: 'Verified sellers across major Pakistani cities with cash & direct deals',
    subtitleUr: 'پاکستان کے بڑے شہروں میں قابل اعتماد فروخت کنندگان',
    categoryId: 'laptops-computers',
  },
];

export function HeroShowcaseSlider() {
  const { lang, siteSettings, navigate } = useApp();
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  const customImages = useMemo(() => {
    const raw = siteSettings.heroSliderImages;
    if (!Array.isArray(raw)) return [];
    return raw.map((u) => (typeof u === 'string' ? u.trim() : '')).filter((u) => u && isSafeLogoUrl(u)).slice(0, 10);
  }, [siteSettings.heroSliderImages]);

  const useCustom = customImages.length > 0;
  const totalSlides = useCustom ? customImages.length : HERO_SLIDES.length;
  const safeIndex = totalSlides > 0 ? activeIndex % totalSlides : 0;

  useEffect(() => {
    setActiveIndex(0);
  }, [totalSlides, useCustom]);

  useEffect(() => {
    if (paused || totalSlides <= 1) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % totalSlides);
    }, 3600);
    return () => window.clearInterval(timer);
  }, [paused, totalSlides]);

  const current = HERO_SLIDES[safeIndex] || HERO_SLIDES[0];
  const goPrev = () => setActiveIndex((prev) => (prev - 1 + totalSlides) % totalSlides);
  const goNext = () => setActiveIndex((prev) => (prev + 1) % totalSlides);

  return (
    <div
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="relative h-full min-h-[260px] sm:min-h-[320px] rounded-2xl overflow-hidden border border-white/80 shadow-xl shadow-emerald-950/10 bg-slate-900 group"
    >
      {/* Smooth Crossfade Images */}
      {useCustom
        ? customImages.map((imgUrl, idx) => (
            <img
              key={`custom-hero-${idx}-${imgUrl}`}
              src={imgUrl}
              alt={`Showcase Slide ${idx + 1}`}
              referrerPolicy="no-referrer"
              className={`absolute inset-0 w-full h-full object-cover object-center transition-opacity duration-700 ${
                idx === safeIndex ? 'opacity-100 scale-100' : 'opacity-0 scale-[1.02] pointer-events-none'
              }`}
            />
          ))
        : HERO_SLIDES.map((slide, idx) => (
            <img
              key={slide.id}
              src={slide.image}
              alt={slide.alt}
              referrerPolicy="no-referrer"
              className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-700 ${
                idx === safeIndex ? 'opacity-100 scale-100' : 'opacity-0 scale-[1.02] pointer-events-none'
              }`}
            />
          ))}

      {!useCustom && (
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/20 to-slate-950/25" />
      )}

      {/* Top Tag / Slide Counter */}
      <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2 z-10">
        {!useCustom ? (
          <span className="inline-flex items-center px-2.5 py-1 rounded-md bg-slate-950/75 backdrop-blur-xs border border-white/15 text-[11px] font-bold text-amber-300">
            {lang === 'ur' ? current.tagUr : current.tagEn}
          </span>
        ) : (
          <span />
        )}
        {totalSlides > 1 && (
          <span className="px-2 py-0.5 rounded-md bg-slate-950/70 text-white/90 text-[11px] font-semibold tabular-nums">
            {safeIndex + 1} / {totalSlides}
          </span>
        )}
      </div>

      {/* Previous / Next Buttons */}
      {totalSlides > 1 && (
        <>
          <button
            type="button"
            onClick={goPrev}
            aria-label="Previous showcase slide"
            className="absolute left-2.5 top-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full bg-slate-950/60 hover:bg-slate-950/85 text-white border border-white/20 flex items-center justify-center opacity-85 group-hover:opacity-100 transition-opacity"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={goNext}
            aria-label="Next showcase slide"
            className="absolute right-2.5 top-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full bg-slate-950/60 hover:bg-slate-950/85 text-white border border-white/20 flex items-center justify-center opacity-85 group-hover:opacity-100 transition-opacity"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </>
      )}

      {/* Bottom Caption + Controls */}
      <div className="absolute inset-x-0 bottom-0 p-4 z-10 flex flex-col gap-2.5">
        {!useCustom && (
          <div className="flex items-end justify-between gap-3">
            <div className="min-w-0">
              <p className={`text-xs sm:text-sm font-bold text-white tracking-wide truncate ${lang === 'ur' ? 'font-urdu' : ''}`}>
                {lang === 'ur' ? current.titleUr : current.titleEn}
              </p>
              <p className={`text-[11px] text-emerald-200 mt-0.5 line-clamp-1 ${lang === 'ur' ? 'font-urdu' : ''}`}>
                {lang === 'ur' ? current.subtitleUr : current.subtitleEn}
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('browse', { categoryId: current.categoryId })}
              className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold transition-colors whitespace-nowrap"
            >
              <span>{lang === 'ur' ? 'دیکھیں' : 'Explore'}</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>
        )}

        {/* Slide Indicator Dots */}
        {totalSlides > 1 && (
          <div className={`flex items-center gap-1.5 ${useCustom ? 'justify-center' : ''}`}>
            {Array.from({ length: totalSlides }).map((_, idx) => (
              <button
                key={`hero-dot-${idx}`}
                type="button"
                onClick={() => setActiveIndex(idx)}
                aria-label={`Show slide ${idx + 1}`}
                className={`h-1.5 rounded-full transition-all ${
                  idx === safeIndex ? 'w-6 bg-amber-300' : 'w-2 bg-white/50 hover:bg-white/80'
                }`}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
