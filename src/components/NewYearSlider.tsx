import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Plus, Search, Sparkles } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { isSafeLogoUrl } from '../lib/apkUtils';

interface CelebrationSlide {
  id: string;
  image: string;
  imageAlt: string;
  kickerEn: string;
  kickerUr: string;
  titleEn: string;
  titleUr: string;
  subtitleEn: string;
  subtitleUr: string;
  ctaLabelEn: string;
  ctaLabelUr: string;
  ctaType: 'post' | 'browse' | 'cars';
  accentGradient: string;
}

export function NewYearSlider() {
  const { lang, siteSettings, firebaseUser, navigate, openAuthModal } = useApp();
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  const customImages = useMemo(() => {
    const raw = siteSettings.topSliderImages;
    if (!Array.isArray(raw)) return [];
    return raw.map((u) => (typeof u === 'string' ? u.trim() : '')).filter((u) => u && isSafeLogoUrl(u)).slice(0, 10);
  }, [siteSettings.topSliderImages]);

  const announcementEn =
    siteSettings.showAnnouncement && siteSettings.announcementText
      ? siteSettings.announcementText
      : 'Post your classified advertisement for free across Pakistan — reviewed promptly by our moderation team.';
  const announcementUr =
    siteSettings.showAnnouncement && siteSettings.announcementTextUr
      ? siteSettings.announcementTextUr
      : 'پاکستان بھر میں اپنا کلاسیفائیڈ اشتہار مفت پوسٹ کریں۔';

  const defaultSlides: CelebrationSlide[] = [
    {
      id: 'ny-2027-fireworks',
      image: '/src/assets/images/newyear_2027_fireworks_1797596765898.jpg',
      imageAlt: 'Happy New Year 2027 colorful fireworks celebration banner',
      kickerEn: 'HAPPY NEW YEAR 2027 · SAB MILE GA',
      kickerUr: 'نیا سال مبارک 2027 · سب ملے گا',
      titleEn: 'Happy New Year 2027! Post Your Free Ad Across Pakistan',
      titleUr: 'نیا سال مبارک 2027! پاکستان بھر میں مفت اشتہار لگائیں',
      subtitleEn: announcementEn,
      subtitleUr: announcementUr,
      ctaLabelEn: 'Post Free Ad',
      ctaLabelUr: 'مفت اشتہار لگائیں',
      ctaType: 'post',
      accentGradient: 'from-amber-300 via-yellow-200 to-emerald-300',
    },
    {
      id: 'ny-2027-confetti',
      image: '/src/assets/images/newyear_2027_confetti_1797596767251.jpg',
      imageAlt: 'Colorful 2027 celebration ornaments and golden ribbons',
      kickerEn: 'CELEBRATE 2027 · VERIFIED PKR CLASSIFIEDS',
      kickerUr: 'جشنِ سالِ نو 2027 · تصدیق شدہ اشتہارات',
      titleEn: 'New Year 2027 Deals — Cars, Bikes, Mobiles & Property',
      titleUr: 'نئے سال 2027 کی بہترین ڈیلز — گاڑیاں، بائیکس اور موبائل',
      subtitleEn: 'Upload HD photos & product videos with complete OLX-style make, model, and city details.',
      subtitleUr: 'ایچ ڈی تصاویر اور ویڈیو کے ساتھ گاڑی، بائیک اور موبائل کی مکمل تفصیلات شامل کریں۔',
      ctaLabelEn: 'Browse All Ads',
      ctaLabelUr: 'تمام اشتہارات دیکھیں',
      ctaType: 'browse',
      accentGradient: 'from-rose-300 via-amber-200 to-cyan-300',
    },
    {
      id: 'ny-2027-skyline',
      image: '/src/assets/images/newyear_2027_skyline_1797596765622.jpg',
      imageAlt: 'Pakistan New Year 2027 skyline fireworks panorama',
      kickerEn: 'WELCOME 2027 · KARACHI · LAHORE · ISLAMABAD',
      kickerUr: 'خوش آمدید 2027 · کراچی · لاہور · اسلام آباد',
      titleEn: 'Start 2027 Smart — Buy & Sell Direct in Every City',
      titleUr: '2027 کا شاندار آغاز — اپنے شہر میں براہ راست خرید و فروخت کریں',
      subtitleEn: 'Zero commission · Direct call, WhatsApp & live marketplace chat with verified sellers.',
      subtitleUr: 'زیرو کمیشن · فروخت کنندہ سے براہ راست کال، واٹس ایپ اور لائیو چیٹ۔',
      ctaLabelEn: 'Explore Cars & Bikes',
      ctaLabelUr: 'گاڑیاں اور بائیکس دیکھیں',
      ctaType: 'cars',
      accentGradient: 'from-emerald-300 via-teal-200 to-amber-300',
    },
  ];

  const useCustom = customImages.length > 0;
  const totalSlides = useCustom ? customImages.length : defaultSlides.length;
  const safeIndex = totalSlides > 0 ? activeIndex % totalSlides : 0;

  useEffect(() => {
    setActiveIndex(0);
  }, [totalSlides, useCustom]);

  useEffect(() => {
    if (paused || totalSlides <= 1) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % totalSlides);
    }, 4200);
    return () => window.clearInterval(timer);
  }, [paused, totalSlides]);

  const handleCta = (ctaType: CelebrationSlide['ctaType']) => {
    if (ctaType === 'post') {
      if (!firebaseUser) {
        openAuthModal('post-ad');
      } else {
        navigate('post-ad');
      }
      return;
    }
    if (ctaType === 'cars') {
      navigate('browse', { categoryId: 'cars' });
      return;
    }
    navigate('browse');
  };

  return (
    <section
      aria-label="Homepage Featured Top Slider"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="relative w-full overflow-hidden bg-slate-950 border-b border-emerald-900/40 shadow-lg"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-20 h-1 bg-gradient-to-r from-amber-400 via-rose-500 to-emerald-400"
      />

      {/* Horizontal Sliding HD Carousel Track */}
      <div
        className="flex transition-transform duration-700 ease-out"
        style={{ transform: `translateX(-${safeIndex * 100}%)` }}
      >
        {useCustom
          ? customImages.map((imgUrl, idx) => (
              <div
                key={`custom-top-${idx}-${imgUrl}`}
                className="relative w-full shrink-0 h-[240px] sm:h-[340px] lg:h-[420px] flex items-center justify-center overflow-hidden bg-slate-950"
              >
                <img
                  src={imgUrl}
                  alt={`Featured Banner ${idx + 1}`}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover object-center"
                />
                {totalSlides > 1 && (
                  <span className="absolute top-3 right-3 z-10 px-2.5 py-1 rounded-md bg-slate-950/70 backdrop-blur-xs text-white/95 text-xs font-semibold tabular-nums">
                    {idx + 1} / {totalSlides}
                  </span>
                )}
              </div>
            ))
          : defaultSlides.map((slide) => (
              <div
                key={slide.id}
                className="relative w-full shrink-0 min-h-[240px] sm:min-h-[340px] lg:min-h-[420px] flex items-center overflow-hidden"
              >
                <img
                  src={slide.image}
                  alt={slide.imageAlt}
                  referrerPolicy="no-referrer"
                  className="absolute inset-0 w-full h-full object-cover object-center scale-[1.02]"
                />

                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-r from-slate-950/90 via-emerald-950/70 to-slate-950/20"
                />

                <div className="relative z-10 max-w-7xl mx-auto w-full px-12 sm:px-16 py-8 sm:py-12 flex flex-col sm:flex-row sm:items-center justify-between gap-4 sm:gap-8">
                  <div className="min-w-0 max-w-2xl">
                    <div className="inline-flex items-center gap-2 text-xs sm:text-sm font-extrabold tracking-wider uppercase mb-2">
                      <span className="inline-flex items-center justify-center w-6 h-6 rounded-md bg-gradient-to-br from-amber-400 via-orange-500 to-rose-500 text-white shadow-xs shrink-0">
                        <Sparkles className="w-3.5 h-3.5" />
                      </span>
                      <span className={`bg-gradient-to-r ${slide.accentGradient} bg-clip-text text-transparent ${lang === 'ur' ? 'font-urdu' : ''}`}>
                        {lang === 'ur' ? slide.kickerUr : slide.kickerEn}
                      </span>
                    </div>

                    <h2
                      className={`font-display text-2xl sm:text-3xl lg:text-4xl font-extrabold text-white tracking-tight leading-tight drop-shadow-sm ${
                        lang === 'ur' ? 'font-urdu' : ''
                      }`}
                    >
                      {lang === 'ur' ? slide.titleUr : slide.titleEn}
                    </h2>

                    <p
                      className={`text-sm sm:text-base text-emerald-100/95 mt-2.5 line-clamp-2 max-w-xl ${
                        lang === 'ur' ? 'font-urdu' : ''
                      }`}
                    >
                      {lang === 'ur' ? slide.subtitleUr : slide.subtitleEn}
                    </p>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleCta(slide.ctaType)}
                      className="inline-flex items-center gap-2 px-5 sm:px-6 py-2.5 sm:py-3 rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 hover:from-amber-300 hover:to-orange-400 text-slate-950 text-xs sm:text-sm font-extrabold shadow-lg shadow-amber-500/25 transition-all whitespace-nowrap"
                    >
                      {slide.ctaType === 'post' ? <Plus className="w-4 h-4" /> : <Search className="w-4 h-4" />}
                      <span>{lang === 'ur' ? slide.ctaLabelUr : slide.ctaLabelEn}</span>
                    </button>
                  </div>
                </div>
              </div>
            ))}
      </div>

      {/* Previous / Next Controls */}
      {totalSlides > 1 && (
        <>
          <button
            type="button"
            onClick={() => setActiveIndex((prev) => (prev - 1 + totalSlides) % totalSlides)}
            aria-label="Previous slide"
            className="absolute left-3 sm:left-4 top-1/2 -translate-y-1/2 z-20 w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-slate-950/65 hover:bg-slate-950/90 border border-white/25 text-white flex items-center justify-center transition-colors shadow-md"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => setActiveIndex((prev) => (prev + 1) % totalSlides)}
            aria-label="Next slide"
            className="absolute right-3 sm:right-4 top-1/2 -translate-y-1/2 z-20 w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-slate-950/65 hover:bg-slate-950/90 border border-white/25 text-white flex items-center justify-center transition-colors shadow-md"
          >
            <ChevronRight className="w-5 h-5" />
          </button>

          {/* Slide Indicator Dots */}
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2" role="tablist" aria-label="Top slider slides">
            {Array.from({ length: totalSlides }).map((_, idx) => (
              <button
                key={`dot-${idx}`}
                type="button"
                role="tab"
                aria-selected={idx === safeIndex}
                aria-label={`Go to slide ${idx + 1}`}
                onClick={() => setActiveIndex(idx)}
                className={`h-2 rounded-full transition-all shadow-xs ${
                  idx === safeIndex
                    ? 'w-8 bg-gradient-to-r from-amber-300 to-emerald-400'
                    : 'w-2.5 bg-white/50 hover:bg-white/80'
                }`}
              />
            ))}
          </div>
        </>
      )}
    </section>
  );
}
