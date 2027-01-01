import { useEffect, useId, useState } from 'react';
import {
  Bike,
  Briefcase,
  Building2,
  Car,
  Download,
  Dumbbell,
  Factory,
  Film,
  Gamepad2,
  Home,
  Laptop,
  Package,
  PawPrint,
  Shirt,
  Smartphone,
  Sofa,
  Truck,
  Tv,
  Wrench,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { DEFAULT_BRAND_LOGO_URL, isSafeLogoUrl } from '../lib/apkUtils';

interface BrandLogoProps {
  showUrdu?: boolean;
  size?: 'header' | 'footer';
  overrideLogoUrl?: string | null;
}

export function BrandLogo({ showUrdu = false, size = 'header', overrideLogoUrl }: BrandLogoProps) {
  const { siteSettings } = useApp();
  const uid = useId().replace(/:/g, '');
  const isFooter = size === 'footer';
  const iconSize = isFooter ? 54 : 44;

  const rawOverride = overrideLogoUrl !== undefined ? overrideLogoUrl : siteSettings.customLogoUrl;
  const trimmedOverride = typeof rawOverride === 'string' ? rawOverride.trim() : '';
  const activeLogoUrl = isSafeLogoUrl(trimmedOverride) ? trimmedOverride : DEFAULT_BRAND_LOGO_URL;
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [activeLogoUrl]);

  const showCustomImage = Boolean(activeLogoUrl) && !imgFailed;

  return (
    <span className="inline-flex items-center gap-2.5 sm:gap-3 whitespace-nowrap shrink-0 select-none">
      {/* Brand Logo Image (defaults to uploaded SabMilega logo, falls back to SVG on error) */}
      {showCustomImage ? (
        <span
          className={`shrink-0 rounded-xl overflow-hidden bg-white border border-slate-200/90 shadow-sm flex items-center justify-center p-0.5 ${
            isFooter ? 'w-16 h-16' : 'w-12 h-12 sm:w-[54px] sm:h-[54px]'
          }`}
        >
          <img
            src={activeLogoUrl}
            alt="SAB MILE GA Logo"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-contain rounded-lg"
          />
        </span>
      ) : (
      <svg
        width={iconSize}
        height={iconSize}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0 drop-shadow-sm"
      >
        <defs>
          <linearGradient id={`bg_${uid}`} x1="4" y1="4" x2="60" y2="60" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#059669" />
            <stop offset="52%" stopColor="#0D9488" />
            <stop offset="100%" stopColor="#0284C7" />
          </linearGradient>
          <linearGradient id={`gold_${uid}`} x1="20" y1="14" x2="50" y2="48" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FDE047" />
            <stop offset="55%" stopColor="#F59E0B" />
            <stop offset="100%" stopColor="#EA580C" />
          </linearGradient>
          <linearGradient id={`bag_${uid}`} x1="16" y1="22" x2="48" y2="54" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="100%" stopColor="#E0F2FE" />
          </linearGradient>
          <linearGradient id={`shine_${uid}`} x1="32" y1="4" x2="32" y2="34" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.34" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Rounded HD Squircle Backdrop */}
        <rect x="3" y="3" width="58" height="58" rx="16" fill={`url(#bg_${uid})`} />
        <rect x="3.75" y="3.75" width="56.5" height="56.5" rx="15.25" stroke="white" strokeOpacity="0.28" strokeWidth="1.5" />
        {/* Top Glossy Specular Highlight */}
        <path d="M18 4H46C53.732 4 60 10.268 60 18V25C48 31 16 31 4 25V18C4 10.268 10.268 4 18 4Z" fill={`url(#shine_${uid})`} />

        {/* Colorful Marketplace Bag / Tag Body */}
        <path
          d="M23 22V18.5C23 13.8056 26.8056 10 31.5 10H32.5C37.1944 10 41 13.8056 41 18.5V22"
          stroke={`url(#gold_${uid})`}
          strokeWidth="3.6"
          strokeLinecap="round"
        />
        <rect x="14" y="21" width="36" height="30" rx="8.5" fill={`url(#bag_${uid})`} />

        {/* Stylized Colorful Ribbon & Star Seal Inside Bag */}
        <path d="M14 31H50" stroke="#0D9488" strokeOpacity="0.16" strokeWidth="2" />
        <circle cx="43.5" cy="28.5" r="5" fill={`url(#gold_${uid})`} />
        <path
          d="M43.5 25.3L44.3 27.6L46.7 28.4L44.3 29.2L43.5 31.5L42.7 29.2L40.3 28.4L42.7 27.6L43.5 25.3Z"
          fill="#FFFBEB"
        />

        {/* Bold Stylized 'S' / Verified Check Wave */}
        <path
          d="M21 38.5L26.5 43.5L36.5 32.5"
          stroke="#059669"
          strokeWidth="3.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="21" cy="29" r="2.3" fill="#F43F5E" />
      </svg>
      )}

      {/* Stylish Multi-Color Wordmark Always Displaying SAB MILE GA */}
      <span className="flex flex-col leading-none">
        <span
          className={`font-display font-extrabold tracking-tight flex items-baseline gap-1.5 ${
            isFooter ? 'text-2xl sm:text-[26px]' : 'text-xl sm:text-2xl'
          }`}
        >
          <span className="bg-gradient-to-r from-emerald-700 via-teal-600 to-sky-600 bg-clip-text text-transparent">
            SAB
          </span>
          <span className="bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500 bg-clip-text text-transparent">
            MILE GA
          </span>
        </span>
        {(showUrdu || isFooter) && (
          <span
            className={`font-urdu text-[11px] font-semibold text-emerald-800/85 mt-0.5 ${
              isFooter ? 'text-xs' : ''
            }`}
          >
            سب ملے گا · Pakistan Marketplace
          </span>
        )}
      </span>
    </span>
  );
}

interface CategoryTheme {
  gradient: string;
  ring: string;
  shadow: string;
  accentDot: string;
}

const CATEGORY_THEMES: Record<string, CategoryTheme> = {
  Smartphone: {
    gradient: 'from-indigo-600 via-blue-600 to-cyan-500',
    ring: 'ring-blue-500/20',
    shadow: 'shadow-blue-500/25',
    accentDot: '#38BDF8',
  },
  Laptop: {
    gradient: 'from-blue-600 via-indigo-600 to-violet-600',
    ring: 'ring-indigo-500/20',
    shadow: 'shadow-indigo-500/25',
    accentDot: '#A5B4FC',
  },
  Tv: {
    gradient: 'from-violet-600 via-purple-600 to-fuchsia-500',
    ring: 'ring-purple-500/20',
    shadow: 'shadow-purple-500/25',
    accentDot: '#E879F9',
  },
  Truck: {
    gradient: 'from-teal-600 via-emerald-600 to-green-500',
    ring: 'ring-emerald-500/20',
    shadow: 'shadow-emerald-500/25',
    accentDot: '#34D399',
  },
  Car: {
    gradient: 'from-sky-600 via-blue-600 to-indigo-700',
    ring: 'ring-sky-500/20',
    shadow: 'shadow-sky-500/25',
    accentDot: '#FBBF24',
  },
  Bike: {
    gradient: 'from-rose-600 via-red-500 to-amber-500',
    ring: 'ring-rose-500/20',
    shadow: 'shadow-rose-500/25',
    accentDot: '#FDE047',
  },
  Home: {
    gradient: 'from-emerald-600 via-teal-500 to-lime-500',
    ring: 'ring-emerald-500/20',
    shadow: 'shadow-emerald-500/25',
    accentDot: '#FBBF24',
  },
  Building2: {
    gradient: 'from-cyan-600 via-sky-600 to-blue-700',
    ring: 'ring-cyan-500/20',
    shadow: 'shadow-cyan-500/25',
    accentDot: '#FDE047',
  },
  Sofa: {
    gradient: 'from-amber-500 via-orange-500 to-rose-500',
    ring: 'ring-amber-500/20',
    shadow: 'shadow-amber-500/25',
    accentDot: '#FEF08A',
  },
  Shirt: {
    gradient: 'from-pink-600 via-rose-500 to-orange-400',
    ring: 'ring-pink-500/20',
    shadow: 'shadow-pink-500/25',
    accentDot: '#FDE047',
  },
  Briefcase: {
    gradient: 'from-slate-700 via-indigo-700 to-blue-600',
    ring: 'ring-indigo-500/20',
    shadow: 'shadow-indigo-500/25',
    accentDot: '#FBBF24',
  },
  Wrench: {
    gradient: 'from-teal-500 via-cyan-600 to-blue-600',
    ring: 'ring-teal-500/20',
    shadow: 'shadow-teal-500/25',
    accentDot: '#FDE047',
  },
  PawPrint: {
    gradient: 'from-orange-500 via-amber-500 to-yellow-500',
    ring: 'ring-orange-500/20',
    shadow: 'shadow-orange-500/25',
    accentDot: '#FFFBEB',
  },
  Dumbbell: {
    gradient: 'from-emerald-600 via-green-500 to-teal-500',
    ring: 'ring-green-500/20',
    shadow: 'shadow-green-500/25',
    accentDot: '#FDE047',
  },
  Factory: {
    gradient: 'from-indigo-700 via-slate-700 to-amber-600',
    ring: 'ring-slate-500/20',
    shadow: 'shadow-slate-600/25',
    accentDot: '#FBBF24',
  },
  Package: {
    gradient: 'from-purple-600 via-indigo-600 to-amber-500',
    ring: 'ring-purple-500/20',
    shadow: 'shadow-purple-500/25',
    accentDot: '#FDE047',
  },
  Gamepad2: {
    gradient: 'from-fuchsia-600 via-purple-600 to-indigo-600',
    ring: 'ring-fuchsia-500/25',
    shadow: 'shadow-fuchsia-500/25',
    accentDot: '#38BDF8',
  },
  Download: {
    gradient: 'from-cyan-600 via-sky-600 to-emerald-500',
    ring: 'ring-sky-500/25',
    shadow: 'shadow-sky-500/25',
    accentDot: '#FDE047',
  },
  Film: {
    gradient: 'from-rose-600 via-red-600 to-amber-500',
    ring: 'ring-rose-500/25',
    shadow: 'shadow-rose-500/25',
    accentDot: '#FDE047',
  },
};

function renderHdCategorySvg(name: string, uid: string) {
  switch (name) {
    case 'Smartphone':
      return (
        <svg viewBox="0 0 48 48" className="w-9 h-9 drop-shadow-sm" fill="none" aria-hidden="true">
          <defs>
            <linearGradient id={`scr_${uid}`} x1="15" y1="8" x2="33" y2="38" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#67E8F9" />
              <stop offset="55%" stopColor="#38BDF8" />
              <stop offset="100%" stopColor="#818CF8" />
            </linearGradient>
          </defs>
          <rect x="13" y="5" width="22" height="38" rx="5" fill="#FFFFFF" />
          <rect x="15.5" y="9" width="17" height="28" rx="2.5" fill={`url(#scr_${uid})`} />
          <rect x="20.5" y="6.6" width="7" height="1.6" rx="0.8" fill="#1E293B" />
          <circle cx="24" cy="39.8" r="1.5" fill="#0284C7" />
          <circle cx="29" cy="14" r="3" fill="#FDE047" />
          <path d="M18 30L23 23L27 27L30.5 22.5" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'Laptop':
      return (
        <svg viewBox="0 0 48 48" className="w-9 h-9 drop-shadow-sm" fill="none" aria-hidden="true">
          <defs>
            <linearGradient id={`lap_${uid}`} x1="10" y1="12" x2="38" y2="30" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#93C5FD" />
              <stop offset="50%" stopColor="#6366F1" />
              <stop offset="100%" stopColor="#C084FC" />
            </linearGradient>
          </defs>
          <rect x="8" y="10" width="32" height="22" rx="3.5" fill="#FFFFFF" />
          <rect x="10.5" y="12.5" width="27" height="17" rx="1.8" fill={`url(#lap_${uid})`} />
          <path d="M15 24L20 19L24 22.5L31 16" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="32.5" cy="24.5" r="2.2" fill="#FDE047" />
          <path d="M4 33.5H44L41.5 38.5H6.5L4 33.5Z" fill="#E2E8F0" />
          <rect x="19" y="34.7" width="10" height="1.6" rx="0.8" fill="#64748B" />
        </svg>
      );
    case 'Tv':
      return (
        <svg viewBox="0 0 48 48" className="w-9 h-9 drop-shadow-sm" fill="none" aria-hidden="true">
          <defs>
            <linearGradient id={`tv_${uid}`} x1="8" y1="10" x2="40" y2="32" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#F0ABFC" />
              <stop offset="50%" stopColor="#818CF8" />
              <stop offset="100%" stopColor="#38BDF8" />
            </linearGradient>
          </defs>
          <rect x="6" y="9" width="36" height="25" rx="4" fill="#FFFFFF" />
          <rect x="8.5" y="11.5" width="31" height="20" rx="2" fill={`url(#tv_${uid})`} />
          <path d="M19 34L17 39H31L29 34" fill="#E0E7FF" />
          <rect x="14" y="38.5" width="20" height="2.6" rx="1.3" fill="#FFFFFF" />
          <circle cx="15" cy="17" r="2.8" fill="#FDE047" />
          <path d="M12 28C16 23 21 26 25 21C29 17 33 20 37 24" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'Truck':
      return (
        <svg viewBox="0 0 48 48" className="w-9 h-9 drop-shadow-sm" fill="none" aria-hidden="true">
          <rect x="5" y="13" width="24" height="19" rx="3.5" fill="#FFFFFF" />
          <path d="M29 18H37.5C39.2 18 40.7 19 41.4 20.6L43.5 25.5V32H29V18Z" fill="#FEF08A" />
          <path d="M31.5 20.5H37.2L39.8 25.5H31.5V20.5Z" fill="#0284C7" />
          <rect x="8" y="17" width="16" height="3" rx="1.5" fill="#10B981" />
          <rect x="8" y="22" width="11" height="2.5" rx="1.25" fill="#34D399" />
          <circle cx="14" cy="34" r="4.5" fill="#0F172A" stroke="#FFFFFF" strokeWidth="2" />
          <circle cx="36" cy="34" r="4.5" fill="#0F172A" stroke="#FFFFFF" strokeWidth="2" />
          <circle cx="14" cy="34" r="1.4" fill="#FDE047" />
          <circle cx="36" cy="34" r="1.4" fill="#FDE047" />
        </svg>
      );
    case 'Car':
      return (
        <svg viewBox="0 0 48 48" className="w-9 h-9 drop-shadow-sm" fill="none" aria-hidden="true">
          <path
            d="M11 21L15.2 13.5C16.1 11.9 17.8 11 19.6 11H28.4C30.2 11 31.9 11.9 32.8 13.5L37 21H11Z"
            fill="#BAE6FD"
          />
          <rect x="5.5" y="20.5" width="37" height="12.5" rx="5.5" fill="#FFFFFF" />
          <path d="M14.5 20.5L17.2 14H30.8L33.5 20.5H14.5Z" fill="#0284C7" />
          <rect x="9" y="24" width="6" height="3" rx="1.5" fill="#FDE047" />
          <rect x="33" y="24" width="6" height="3" rx="1.5" fill="#FDE047" />
          <rect x="19" y="25.5" width="10" height="2.4" rx="1.2" fill="#38BDF8" />
          <circle cx="13.5" cy="33.5" r="4.6" fill="#0F172A" stroke="#FFFFFF" strokeWidth="2" />
          <circle cx="34.5" cy="33.5" r="4.6" fill="#0F172A" stroke="#FFFFFF" strokeWidth="2" />
          <circle cx="13.5" cy="33.5" r="1.5" fill="#E2E8F0" />
          <circle cx="34.5" cy="33.5" r="1.5" fill="#E2E8F0" />
        </svg>
      );
    case 'Bike':
      return (
        <svg viewBox="0 0 48 48" className="w-9 h-9 drop-shadow-sm" fill="none" aria-hidden="true">
          <circle cx="12" cy="32" r="7" stroke="#FFFFFF" strokeWidth="3.2" fill="#0F172A" fillOpacity="0.35" />
          <circle cx="36" cy="32" r="7" stroke="#FFFFFF" strokeWidth="3.2" fill="#0F172A" fillOpacity="0.35" />
          <path d="M12 32L21 20H30L36 32" stroke="#FEF08A" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M19 20L24 14H31" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M17 18.5H25C26.5 18.5 28 19.5 28.5 21L26 24H18.5L17 18.5Z" fill="#FFFFFF" />
          <circle cx="34" cy="18" r="2.5" fill="#FDE047" />
          <circle cx="12" cy="32" r="2" fill="#FDE047" />
          <circle cx="36" cy="32" r="2" fill="#FDE047" />
        </svg>
      );
    case 'Home':
      return (
        <svg viewBox="0 0 48 48" className="w-9 h-9 drop-shadow-sm" fill="none" aria-hidden="true">
          <path d="M7 22L24 8L41 22" stroke="#FEF08A" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M11 21V38C11 39.1 11.9 40 13 40H35C36.1 40 37 39.1 37 38V21L24 10.5L11 21Z" fill="#FFFFFF" />
          <rect x="20" y="27" width="8" height="13" rx="2" fill="#059669" />
          <rect x="14.5" y="21" width="5.5" height="5" rx="1.2" fill="#FBBF24" />
          <rect x="28" y="21" width="5.5" height="5" rx="1.2" fill="#38BDF8" />
          <circle cx="25.8" cy="33.5" r="1" fill="#FDE047" />
        </svg>
      );
    case 'Building2':
      return (
        <svg viewBox="0 0 48 48" className="w-9 h-9 drop-shadow-sm" fill="none" aria-hidden="true">
          <rect x="9" y="8" width="18" height="33" rx="2.5" fill="#FFFFFF" />
          <rect x="27" y="16" width="12" height="25" rx="2" fill="#BAE6FD" />
          <rect x="13" y="13" width="4" height="4" rx="0.8" fill="#0284C7" />
          <rect x="19" y="13" width="4" height="4" rx="0.8" fill="#FBBF24" />
          <rect x="13" y="20" width="4" height="4" rx="0.8" fill="#FBBF24" />
          <rect x="19" y="20" width="4" height="4" rx="0.8" fill="#0284C7" />
          <rect x="13" y="27" width="4" height="4" rx="0.8" fill="#0284C7" />
          <rect x="19" y="27" width="4" height="4" rx="0.8" fill="#0284C7" />
          <rect x="30.5" y="20" width="5" height="4" rx="0.8" fill="#0369A1" />
          <rect x="30.5" y="27" width="5" height="4" rx="0.8" fill="#FDE047" />
          <rect x="16" y="34" width="4" height="7" rx="1" fill="#0F172A" />
        </svg>
      );
    case 'Sofa':
      return (
        <svg viewBox="0 0 48 48" className="w-9 h-9 drop-shadow-sm" fill="none" aria-hidden="true">
          <rect x="10" y="12" width="28" height="15" rx="4" fill="#FEF3C7" />
          <rect x="7" y="21" width="7" height="12" rx="3" fill="#FFFFFF" />
          <rect x="34" y="21" width="7" height="12" rx="3" fill="#FFFFFF" />
          <rect x="12" y="24" width="24" height="9" rx="2.5" fill="#FFFFFF" />
          <rect x="15" y="17" width="7" height="6" rx="1.5" fill="#FB923C" />
          <rect x="26" y="17" width="7" height="6" rx="1.5" fill="#F43F5E" />
          <path d="M12 33V37M36 33V37" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
    case 'Shirt':
      return (
        <svg viewBox="0 0 48 48" className="w-9 h-9 drop-shadow-sm" fill="none" aria-hidden="true">
          <path
            d="M17 10L9 15L12.5 23L16 21V38H32V21L35.5 23L39 15L31 10C29.5 13 26.8 14.5 24 14.5C21.2 14.5 18.5 13 17 10Z"
            fill="#FFFFFF"
          />
          <path d="M19.5 11.5C20.5 14 22.1 15.2 24 15.2C25.9 15.2 27.5 14 28.5 11.5" stroke="#EC4899" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="35" cy="11" r="3" fill="#FDE047" />
          <rect x="21" y="20" width="6" height="4" rx="1" fill="#F43F5E" />
        </svg>
      );
    case 'Briefcase':
      return (
        <svg viewBox="0 0 48 48" className="w-9 h-9 drop-shadow-sm" fill="none" aria-hidden="true">
          <path d="M18 15V12C18 10.3 19.3 9 21 9H27C28.7 9 30 10.3 30 12V15" stroke="#FDE047" strokeWidth="3" />
          <rect x="7" y="15" width="34" height="24" rx="5" fill="#FFFFFF" />
          <path d="M7 24H41" stroke="#3B82F6" strokeWidth="2.5" />
          <rect x="21" y="21.5" width="6" height="5" rx="1.5" fill="#F59E0B" />
        </svg>
      );
    case 'Wrench':
      return (
        <svg viewBox="0 0 48 48" className="w-9 h-9 drop-shadow-sm" fill="none" aria-hidden="true">
          <circle cx="16" cy="32" r="7" fill="#FEF08A" />
          <circle cx="16" cy="32" r="3" fill="#0F766E" />
          <path
            d="M35.5 10.5C32.5 9.5 29 10.3 26.8 12.6C24.8 14.6 24.3 17.5 25.2 20L12.6 32.6C11.4 33.8 11.4 35.8 12.6 37C13.8 38.2 15.8 38.2 17 37L29.6 24.4C32.1 25.3 35 24.8 37 22.8C39.3 20.5 40.1 17 39.1 14L34.5 18.6L30.9 15L35.5 10.5Z"
            fill="#FFFFFF"
          />
        </svg>
      );
    case 'PawPrint':
      return (
        <svg viewBox="0 0 48 48" className="w-9 h-9 drop-shadow-sm" fill="none" aria-hidden="true">
          <ellipse cx="13" cy="18" rx="3.4" ry="4.5" transform="rotate(-18 13 18)" fill="#FFFFFF" />
          <ellipse cx="20.5" cy="12.5" rx="3.2" ry="4.5" transform="rotate(-6 20.5 12.5)" fill="#FEF08A" />
          <ellipse cx="28.5" cy="12.5" rx="3.2" ry="4.5" transform="rotate(6 28.5 12.5)" fill="#FEF08A" />
          <ellipse cx="35.5" cy="18" rx="3.4" ry="4.5" transform="rotate(18 35.5 18)" fill="#FFFFFF" />
          <path
            d="M24 21C18.5 21 13.5 26 14 31.5C14.3 35 17.2 37 20.5 36.2C22 35.8 23.1 35.4 24 35.4C24.9 35.4 26 35.8 27.5 36.2C30.8 37 33.7 35 34 31.5C34.5 26 29.5 21 24 21Z"
            fill="#FFFFFF"
          />
          <circle cx="24" cy="29" r="2.6" fill="#F97316" />
        </svg>
      );
    case 'Dumbbell':
      return (
        <svg viewBox="0 0 48 48" className="w-9 h-9 drop-shadow-sm" fill="none" aria-hidden="true">
          <rect x="13" y="21.5" width="22" height="5" rx="2.5" fill="#FEF08A" />
          <rect x="7" y="15" width="6" height="18" rx="2.5" fill="#FFFFFF" />
          <rect x="35" y="15" width="6" height="18" rx="2.5" fill="#FFFFFF" />
          <rect x="11.5" y="12.5" width="5" height="23" rx="2.2" fill="#CCFBF1" />
          <rect x="31.5" y="12.5" width="5" height="23" rx="2.2" fill="#CCFBF1" />
        </svg>
      );
    case 'Factory':
      return (
        <svg viewBox="0 0 48 48" className="w-9 h-9 drop-shadow-sm" fill="none" aria-hidden="true">
          <path d="M8 39V22L18 28V22L28 28V16H39V39H8Z" fill="#FFFFFF" />
          <rect x="31" y="9" width="5" height="9" rx="1.2" fill="#FBBF24" />
          <rect x="13" y="31" width="4" height="4" rx="0.8" fill="#475569" />
          <rect x="20" y="31" width="4" height="4" rx="0.8" fill="#475569" />
          <rect x="27" y="31" width="4" height="4" rx="0.8" fill="#F59E0B" />
          <circle cx="34" cy="6.5" r="2" fill="#FEF08A" />
        </svg>
      );
    case 'Gamepad2':
      return (
        <svg viewBox="0 0 48 48" className="w-9 h-9 drop-shadow-sm" fill="none" aria-hidden="true">
          <path
            d="M14 17H34C38.4 17 41.8 20.8 41.2 25.2L40 33.4C39.6 36.2 36.3 37.5 34.1 35.6L29.6 31.6H18.4L13.9 35.6C11.7 37.5 8.4 36.2 8 33.4L6.8 25.2C6.2 20.8 9.6 17 14 17Z"
            fill="#FFFFFF"
          />
          <rect x="13.5" y="23.5" width="7" height="2.6" rx="1.3" fill="#7C3AED" />
          <rect x="15.7" y="21.3" width="2.6" height="7" rx="1.3" fill="#7C3AED" />
          <circle cx="31.5" cy="22.8" r="2" fill="#F43F5E" />
          <circle cx="35.2" cy="26.2" r="2" fill="#F59E0B" />
          <circle cx="28.2" cy="26.2" r="2" fill="#0EA5E9" />
          <circle cx="31.5" cy="29.4" r="1.8" fill="#10B981" />
        </svg>
      );
    case 'Download':
      return (
        <svg viewBox="0 0 48 48" className="w-9 h-9 drop-shadow-sm" fill="none" aria-hidden="true">
          <rect x="8" y="9" width="32" height="26" rx="4.5" fill="#FFFFFF" />
          <path d="M8 13.5C8 11 10 9 12.5 9H35.5C38 9 40 11 40 13.5V16H8V13.5Z" fill="#BAE6FD" />
          <circle cx="13" cy="12.5" r="1.4" fill="#F43F5E" />
          <circle cx="17.5" cy="12.5" r="1.4" fill="#F59E0B" />
          <circle cx="22" cy="12.5" r="1.4" fill="#10B981" />
          <path d="M24 20V31" stroke="#0284C7" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M18.5 26L24 31.5L29.5 26" stroke="#0284C7" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="13" y="37" width="22" height="3.2" rx="1.6" fill="#FDE047" />
        </svg>
      );
    case 'Film':
      return (
        <svg viewBox="0 0 48 48" className="w-9 h-9 drop-shadow-sm" fill="none" aria-hidden="true">
          <rect x="7" y="16" width="34" height="23" rx="4.5" fill="#FFFFFF" />
          <path d="M7.5 17.5L39.5 10L41 16L9 23.5L7.5 17.5Z" fill="#FEF08A" />
          <path d="M14 16L17 21.6M22 14.1L25 19.7M30 12.2L33 17.8" stroke="#E11D48" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M20.5 23.5L30.5 29L20.5 34.5V23.5Z" fill="#E11D48" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 48 48" className="w-9 h-9 drop-shadow-sm" fill="none" aria-hidden="true">
          <path d="M24 8L39 16.5V31.5L24 40L9 31.5V16.5L24 8Z" fill="#FFFFFF" />
          <path d="M24 8L39 16.5L24 24.5L9 16.5L24 8Z" fill="#FEF08A" />
          <path d="M24 24.5V40L39 31.5V16.5L24 24.5Z" fill="#DDD6FE" />
          <path d="M16 12.5L31 20.8" stroke="#F59E0B" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
  }
}

export function CategoryHdLogo({ name, size = 'lg' }: { name: string; size?: 'md' | 'lg' }) {
  const uid = useId().replace(/:/g, '');
  const theme = CATEGORY_THEMES[name] || CATEGORY_THEMES.Package;
  const dims = size === 'lg' ? 'w-14 h-14 sm:w-16 sm:h-16 rounded-2xl' : 'w-12 h-12 rounded-xl';

  return (
    <div
      className={`relative ${dims} bg-gradient-to-br ${theme.gradient} ring-1 ${theme.ring} shadow-md ${theme.shadow} flex items-center justify-center shrink-0 overflow-hidden transition-transform duration-200 group-hover:scale-105`}
    >
      {/* Top Glossy HD Specular Sheen */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/30 to-transparent"
      />
      <div className="relative z-10 flex items-center justify-center">
        {renderHdCategorySvg(name, uid)}
      </div>
    </div>
  );
}

export function CategoryIcon({ name, className = 'w-5 h-5' }: { name: string; className?: string }) {
  switch (name) {
    case 'Smartphone':
      return <Smartphone className={className} />;
    case 'Laptop':
      return <Laptop className={className} />;
    case 'Tv':
      return <Tv className={className} />;
    case 'Truck':
      return <Truck className={className} />;
    case 'Car':
      return <Car className={className} />;
    case 'Bike':
      return <Bike className={className} />;
    case 'Home':
      return <Home className={className} />;
    case 'Building2':
      return <Building2 className={className} />;
    case 'Sofa':
      return <Sofa className={className} />;
    case 'Shirt':
      return <Shirt className={className} />;
    case 'Briefcase':
      return <Briefcase className={className} />;
    case 'Wrench':
      return <Wrench className={className} />;
    case 'PawPrint':
      return <PawPrint className={className} />;
    case 'Dumbbell':
      return <Dumbbell className={className} />;
    case 'Factory':
      return <Factory className={className} />;
    case 'Gamepad2':
      return <Gamepad2 className={className} />;
    case 'Download':
      return <Download className={className} />;
    case 'Film':
      return <Film className={className} />;
    default:
      return <Package className={className} />;
  }
}
