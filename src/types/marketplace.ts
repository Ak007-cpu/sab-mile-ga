import type { AdDetails } from '../data/categorySpecs';

export type Language = 'en' | 'ur';

export type AdCondition = 'New' | 'Used';

export type AdStatus = 'pending' | 'approved' | 'rejected' | 'sold';

export type UserStatus = 'active' | 'suspended';

export type ReportReason =
  | 'Fraud / Scam'
  | 'Prohibited Item'
  | 'Duplicate / Spam'
  | 'Wrong Category'
  | 'Fake Price / Misleading'
  | 'Other';

export type ReportStatus = 'open' | 'reviewed' | 'dismissed';

export type SortOption = 'latest' | 'lowest' | 'highest' | 'featured';

export type PageView =
  | 'home'
  | 'browse'
  | 'ad-detail'
  | 'post-ad'
  | 'edit-ad'
  | 'dashboard'
  | 'messages'
  | 'admin'
  | 'games'
  | 'software'
  | 'movies'
  | 'property-bot'
  | 'alerts'
  | 'about'
  | 'contact'
  | 'privacy'
  | 'terms';

/**
 * Validation constants synchronized with firebase-blueprint.json & firestore.rules.
 */
export const FIELD_LIMITS = {
  ID_REGEX: /^[a-zA-Z0-9_-]+$/,
  ID_MAX: 128,
  DISPLAY_NAME_MAX: 80,
  CITY_MAX: 60,
  AREA_MAX: 100,
  PHONE_MIN: 7,
  PHONE_MAX: 25,
  EMAIL_MAX: 160,
  URL_MAX: 600,
  AD_TITLE_MIN: 3,
  AD_TITLE_MAX: 120,
  AD_DESC_MIN: 10,
  AD_DESC_MAX: 4000,
  AD_PRICE_MAX: 10000000000,
  AD_IMAGES_MIN: 1,
  AD_IMAGES_MAX: 8,
  REJECTION_REASON_MAX: 300,
  CHAT_MESSAGE_MAX: 1000,
  REPORT_DETAILS_MAX: 1000,
  BANNER_TITLE_MAX: 120,
  DOWNLOAD_TITLE_MIN: 3,
  DOWNLOAD_TITLE_MAX: 120,
  DOWNLOAD_DESC_MIN: 10,
  DOWNLOAD_DESC_MAX: 3000,
  DOWNLOAD_CATEGORY_MAX: 60,
  DOWNLOAD_VERSION_MAX: 40,
  DOWNLOAD_SIZE_MAX: 40,
  DOWNLOAD_DEVELOPER_MAX: 80,
  DOWNLOAD_URL_MAX: 1000,
  DOWNLOAD_FILENAME_MAX: 160,
} as const;

export const BOOTSTRAP_ADMIN_EMAIL = 'imran007khi@gmail.com';

export interface UserPublic {
  uid: string;
  displayName: string;
  photoURL?: string;
  city?: string;
  area?: string;
  status: UserStatus;
  adsCount?: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface UserPrivate {
  uid: string;
  email?: string;
  phone?: string;
  updatedAt?: unknown;
}

export interface AdminRole {
  uid: string;
  email: string;
  role: 'super_admin' | 'moderator';
  createdAt?: unknown;
}

export interface Category {
  id: string;
  name: string;
  nameUr: string;
  iconName: string;
  subcategories: string[];
  order: number;
  isActive: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Advertisement {
  id: string;
  ownerId: string;
  ownerName: string;
  ownerPhoto?: string;
  title: string;
  description: string;
  categoryId: string;
  categoryName: string;
  subcategory: string;
  price: number;
  negotiable: boolean;
  condition: AdCondition;
  city: string;
  area: string;
  contactPhone: string;
  images: string[];
  videoUrl?: string;
  externalUrl?: string;
  details?: AdDetails;
  status: AdStatus;
  featured: boolean;
  rejectionReason?: string;
  viewsCount: number;
  createdAt?: unknown;
  updatedAt?: unknown;
  // Demo / sample flags
  isDemo?: boolean;
  isActive?: boolean;
  isSample?: boolean;
  sampleDateLabel?: string;
  // Paid Featured Panel flags
  isPaidFeatured?: boolean;
  paidPackageName?: string;
  paidAmountPkr?: number;
  paidExpiresDate?: string;
  sourceAdId?: string;
}

export interface DemoAdvertisement {
  id: string;
  title: string;
  description: string;
  categoryId: string;
  categoryName: string;
  subcategory: string;
  price: number;
  negotiable: boolean;
  condition: AdCondition;
  city: string;
  area: string;
  sellerLabel: string;
  images: string[];
  videoUrl?: string;
  details?: AdDetails;
  isActive: boolean;
  featured: boolean;
  isDemo: true;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type PaidPaymentMethod = 'EasyPaisa' | 'JazzCash' | 'Bank Transfer' | 'Cash' | 'Card';

export interface PaidFeaturedPackage {
  id: string;
  name: string;
  durationDays: number;
  pricePkr: number;
  badgeText: string;
}

export const PAID_FEATURED_PACKAGES: PaidFeaturedPackage[] = [
  { id: 'starter_7', name: 'Starter Featured (7 Days)', durationDays: 7, pricePkr: 1500, badgeText: '7 Days Top Panel' },
  { id: 'growth_15', name: 'Growth Featured (15 Days)', durationDays: 15, pricePkr: 2800, badgeText: '15 Days Priority' },
  { id: 'business_30', name: 'Business VIP (30 Days)', durationDays: 30, pricePkr: 5000, badgeText: '30 Days VIP Slot' },
];

export interface PaidFeaturedAd {
  id: string;
  sourceAdId?: string;
  title: string;
  description: string;
  categoryId: string;
  categoryName: string;
  subcategory: string;
  price: number;
  negotiable: boolean;
  condition: AdCondition;
  city: string;
  area: string;
  clientName: string;
  contactPhone: string;
  images: string[];
  videoUrl?: string;
  externalUrl?: string;
  details?: AdDetails;
  packageName: string;
  paidAmountPkr: number;
  durationDays: number;
  paymentMethod: string;
  paymentReference?: string;
  expiresDate?: string;
  isPaidFeatured: true;
  isActive: boolean;
  viewsCount: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Favorite {
  adId: string;
  userId: string;
  createdAt?: unknown;
}

export interface Chat {
  id: string;
  adId: string;
  adTitle: string;
  adImage?: string;
  adPrice: number;
  buyerId: string;
  buyerName: string;
  sellerId: string;
  sellerName: string;
  lastMessage: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  text: string;
  createdAt?: unknown;
}

export interface Report {
  id: string;
  adId: string;
  adTitle: string;
  reporterId: string;
  reporterName: string;
  reason: ReportReason;
  details?: string;
  status: ReportStatus;
  adminNotes?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Banner {
  id: string;
  title: string;
  titleUr: string;
  subtitle: string;
  subtitleUr: string;
  ctaText: string;
  ctaTextUr: string;
  targetCategory?: string;
  imageUrl?: string;
  externalUrl?: string;
  isActive: boolean;
  order: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface WebsiteSettings {
  siteName: string;
  customLogoUrl?: string;
  topSliderImages?: string[];
  heroSliderImages?: string[];
  announcementText?: string;
  announcementTextUr?: string;
  showAnnouncement: boolean;
  supportEmail?: string;
  supportPhone?: string;
  apkEnabled?: boolean;
  apkUrl?: string;
  apkVersion?: string;
  apkFileName?: string;
  apkFileSize?: string;
  apkReleaseNotes?: string;
  apkUpdatedAt?: string;
  demoListingsEnabled?: boolean;
  demoSeeded?: boolean;
  easypaisaTitle?: string;
  easypaisaNumber?: string;
  bankName?: string;
  bankAccountTitle?: string;
  bankAccountNumber?: string;
  bankIban?: string;
  jazzcashNumber?: string;
  paymentInstructions?: string;
  adsterraEnabled?: boolean;
  adsterraPopunderEnabled?: boolean;
  adsterraPopunderUrl?: string;
  adsterraSocialBarEnabled?: boolean;
  adsterraSocialBarUrl?: string;
  adsterraSmartlinkEnabled?: boolean;
  adsterraSmartlinkUrl?: string;
  infolinksEnabled?: boolean;
  infolinksPid?: string;
  infolinksWsid?: string;
  gaEnabled?: boolean;
  gaMeasurementId?: string;
  newsAlertsEnabled?: boolean;
  newsAlertsTitle?: string;
  newsAlertsIconUrl?: string;
  updatedAt?: unknown;
}

export interface ActivityLog {
  id: string;
  actorId: string;
  actorName: string;
  action: string;
  targetType: string;
  targetId: string;
  summary: string;
  createdAt?: unknown;
}

export interface SiteStat {
  id: string;
  count: number;
  updatedAt?: unknown;
}

export type DownloadType = 'game' | 'software' | 'movie';

export type DownloadPlatform = 'Android' | 'Windows' | 'Mac' | 'Linux' | 'Cross-Platform';

export const DOWNLOAD_PLATFORMS: DownloadPlatform[] = [
  'Android',
  'Windows',
  'Mac',
  'Linux',
  'Cross-Platform',
];

export const GAME_CATEGORIES: string[] = [
  'Action',
  'Racing',
  'Sports',
  'Puzzle',
  'Arcade',
  'Adventure',
  'Strategy',
  'Simulation',
  'Multiplayer',
  'Other',
];

export const SOFTWARE_CATEGORIES: string[] = [
  'Utilities',
  'Office & PDF',
  'Browser',
  'Antivirus & Security',
  'Media & Video',
  'Graphics & Design',
  'Developer Tools',
  'Communication',
  'System Tools',
  'Other',
];

export const MOVIE_CATEGORIES: string[] = [
  'Hollywood',
  'Bollywood',
  'Lollywood / Pakistani',
  'South Indian / Dubbed',
  'Action & Thriller',
  'Comedy',
  'Drama',
  'Horror',
  'Sci-Fi & Fantasy',
  'Animated & Kids',
  'Web Series',
  'Documentary',
  'Other',
];

export interface DownloadItem {
  id: string;
  type: DownloadType;
  title: string;
  description: string;
  category: string;
  platform: DownloadPlatform;
  version?: string;
  fileSize?: string;
  developer?: string;
  thumbnailUrl?: string;
  downloadUrl: string;
  fileName?: string;
  isActive: boolean;
  featured: boolean;
  downloadsCount: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export const NEWS_ALERT_CITIES: string[] = [
  'All Pakistan',
  'Karachi',
  'Lahore',
  'Islamabad',
  'Rawalpindi',
  'Peshawar',
  'Quetta',
  'Faisalabad',
  'Multan',
  'Hyderabad',
  'Gujranwala',
  'Sialkot',
  'Sukkur',
  'Bahawalpur',
  'Sargodha',
  'Abbottabad',
  'Mardan',
  'Larkana',
];

export interface PushSubscriptionRecord {
  id: string;
  endpoint: string;
  p256dh: string;
  auth: string;
  city: string;
  isActive: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface NewsAlert {
  id: string;
  title: string;
  body: string;
  city: string;
  url?: string;
  iconUrl?: string;
  sentCount: number;
  failedCount: number;
  createdAt?: unknown;
}
