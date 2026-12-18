import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Plus, Search, Sparkles } from 'lucide-react';
import { useApp } from '../contexts/AppContext';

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

  const announcementEn =
    siteSettings.showAnnouncement && siteSettings.announcementText
      ? siteSettings.announcementText
      : 'Post your classified advertisement for free across Pakistan — reviewed promptly by our moderation team.';
  const announcementUr =
    siteSettings.showAnnouncement && siteSettings.announcementTextUr
      ? siteSettings.announcementTextUr
      : 'پاکستان بھر میں اپنا کلاسیفائیڈ اشتہار مفت پوسٹ کریں۔';

  const slides: CelebrationSlide[] = [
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

  useEffect(() => {
    if (paused) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % slides.length);
    }, 4200);
    return () => window.clearInterval(timer);
  }, [paused, slides.length]);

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
      aria-label="Happy New Year 2027 Celebration Slider"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="relative w-full overflow-hidden bg-slate-950 border-b border-emerald-900/40 shadow-md"
    >
      {/* Horizontal Sliding HD Carousel Track */}
      <div
        className="flex transition-transform duration-700 ease-out"
        style={{ transform: `translateX(-${activeIndex * 100}%)` }}
      >
        {slides.map((slide) => (
          <div
            key={slide.id}
            className="relative w-full shrink-0 min-h-[126px] sm:min-h-[144px] flex items-center overflow-hidden"
          >
            {/* Full-bleed HD Generated Background Photo */}
            <img
              src={slide.image}
              alt={slide.imageAlt}
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover object-center scale-[1.02]"
            />

            {/* Multi-color Celebratory Scrim Preserving High Contrast & Vibrant Right-Side Fireworks */}
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-r from-slate-950/92 via-emerald-950/75 to-slate-950/20"
            />
            <div
              aria-hidden="true"
              className="absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-amber-400 via-rose-500 to-emerald-400"
            />

            {/* Foreground Content */}
            <div className="relative z-10 max-w-7xl mx-auto w-full px-10 sm:px-14 py-4 sm:py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-6">
              <div className="min-w-0 max-w-2xl">
                <div className="inline-flex items-center gap-2 text-[11px] sm:text-xs font-extrabold tracking-wider uppercase mb-1">
                  <span className="inline-flex items-center justify-center w-5 h-5 rounded-md bg-gradient-to-br from-amber-400 via-orange-500 to-rose-500 text-white shadow-xs shrink-0">
                    <Sparkles className="w-3 h-3" />
                  </span>
                  <span className={`bg-gradient-to-r ${slide.accentGradient} bg-clip-text text-transparent ${lang === 'ur' ? 'font-urdu' : ''}`}>
                    {lang === 'ur' ? slide.kickerUr : slide.kickerEn}
                  </span>
                </div>

                <h2
                  className={`font-display text-base sm:text-xl lg:text-2xl font-extrabold text-white tracking-tight leading-snug drop-shadow-sm ${
                    lang === 'ur' ? 'font-urdu' : ''
                  }`}
                >
                  {lang === 'ur' ? slide.titleUr : slide.titleEn}
                </h2>

                <p
                  className={`text-xs sm:text-[13px] text-emerald-100/90 mt-1 line-clamp-2 ${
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
                  className="inline-flex items-center gap-2 px-4 sm:px-5 py-2 sm:py-2.5 rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 hover:from-amber-300 hover:to-orange-400 text-slate-950 text-xs sm:text-sm font-extrabold shadow-lg shadow-amber-500/25 transition-all whitespace-nowrap"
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
      <button
        type="button"
        onClick={() => setActiveIndex((prev) => (prev - 1 + slides.length) % slides.length)}
        aria-label="Previous New Year slide"
        className="absolute left-2 sm:left-3 top-1/2 -translate-y-1/2 z-20 w-8 h-8 rounded-full bg-slate-950/60 hover:bg-slate-950/90 border border-white/20 text-white flex items-center justify-center transition-colors"
      >
        <ChevronLeft className="w-4 h-4" />
      </button>
      <button
        type="button"
        onClick={() => setActiveIndex((prev) => (prev + 1) % slides.length)}
        aria-label="Next New Year slide"
        className="absolute right-2 sm:right-3 top-1/2 -translate-y-1/2 z-20 w-8 h-8 rounded-full bg-slate-950/60 hover:bg-slate-950/90 border border-white/20 text-white flex items-center justify-center transition-colors"
      >
        <ChevronRight className="w-4 h-4" />
      </button>

      {/* Slide Indicator Dots */}
      <div className="absolute bottom-2 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1.5" role="tablist" aria-label="Celebration slides">
        {slides.map((slide, idx) => (
          <button
            key={slide.id}
            type="button"
            role="tab"
            aria-selected={idx === activeIndex}
            aria-label={`Go to slide ${idx + 1}`}
            onClick={() => setActiveIndex(idx)}
            className={`h-1.5 rounded-full transition-all ${
              idx === activeIndex
                ? 'w-7 bg-gradient-to-r from-amber-300 to-emerald-400'
                : 'w-2 bg-white/40 hover:bg-white/70'
            }`}
          />
        ))}
      </div>
    </section>
  );
}
