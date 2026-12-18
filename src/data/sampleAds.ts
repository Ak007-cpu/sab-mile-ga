import type { Advertisement, Banner } from '../types/marketplace';

export const HERO_BANNER_IMAGE = '/src/assets/images/hero_marketplace_pak_1797242991163.jpg';

export const DEFAULT_BANNERS: Banner[] = [
  {
    id: 'banner-spring-deals',
    title: 'Buy & Sell Directly Across Pakistan',
    titleUr: 'پاکستان بھر میں براہ راست خریدیں اور بیچیں',
    subtitle: 'Verified community listings in Karachi, Lahore, Islamabad, and 10+ cities in PKR.',
    subtitleUr: 'کراچی، لاہور، اسلام آباد اور دیگر شہروں میں تصدیق شدہ اشتہارات۔',
    ctaText: 'Browse Featured Ads',
    ctaTextUr: 'نمایاں اشتہارات دیکھیں',
    targetCategory: '',
    isActive: true,
    order: 1,
  },
];

// Demo listings are stored in and served from Firestore (/demo_ads) rather than hardcoded frontend cards.
export const SAMPLE_ADS: Advertisement[] = [];

