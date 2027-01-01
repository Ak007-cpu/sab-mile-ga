import { useState } from 'react';
import { CheckCircle2, Download, ExternalLink, Mail, MapPin, Phone, ShieldCheck } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { getApkAnchorProps, isSafeApkUrl } from '../lib/apkUtils';
import { isAdminNoAdsDevice, isValidAdsterraHttpsUrl } from './AdsterraManager';
import { BrandLogo } from './BrandLogo';

export function Footer() {
  const { lang, t, categories, siteSettings, isAdmin, setFilters, setSelectedCity, navigate } = useApp();

  const popularSearches: Array<{
    label: string;
    categoryId: string;
    city?: string;
    area?: string;
  }> = [
    { label: 'Used Cars in Karachi', categoryId: 'cars', city: 'Karachi' },
    { label: 'Used Cars in Lahore', categoryId: 'cars', city: 'Lahore' },
    { label: 'Mobiles & Tablets Pakistan', categoryId: 'mobiles-tablets' },
    { label: 'Laptops & Computers', categoryId: 'laptops-computers' },
    { label: 'Plots in Scheme 33 Karachi', categoryId: 'property-sale', city: 'Karachi', area: 'Scheme 33' },
    { label: 'Houses for Sale in Pakistan', categoryId: 'property-sale' },
    { label: 'Flats for Rent in Karachi', categoryId: 'property-rent', city: 'Karachi' },
    { label: 'Motorcycles & Bikes', categoryId: 'motorcycles' },
    { label: 'Electronics & Appliances', categoryId: 'electronics-appliances' },
    { label: 'Jobs in Pakistan', categoryId: 'jobs' },
    { label: 'Furniture & Home Decor', categoryId: 'furniture-decor' },
    { label: 'Services in Islamabad', categoryId: 'services', city: 'Islamabad' },
  ];

  return (
    <footer className="bg-gradient-to-b from-white to-slate-100/80 border-t border-slate-200 mt-16">
      <div className="h-0.5 w-full bg-gradient-to-r from-emerald-600/70 via-teal-500/70 to-amber-500/70" aria-hidden="true" />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          <div className="space-y-3.5">
            <BrandLogo showUrdu={lang === 'ur'} size="footer" />
            <p className="text-xs text-slate-600 leading-relaxed">
              Pakistan&apos;s community classifieds marketplace for verified buyers and sellers across Karachi, Lahore,
              Islamabad, Rawalpindi, and nationwide.
            </p>
            <p className="text-xs text-slate-500">Currency: PKR · Pakistan</p>
          </div>

          <div>
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-3">Top Categories</h3>
            <ul className="space-y-2 text-xs text-slate-600">
              {categories.slice(0, 6).map((cat) => (
                <li key={cat.id}>
                  <button
                    type="button"
                    onClick={() => navigate('browse', { categoryId: cat.id })}
                    className="hover:text-emerald-800 hover:underline"
                  >
                    {lang === 'ur' ? cat.nameUr : cat.name}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-3">Company &amp; Downloads</h3>
            <ul className="space-y-2 text-xs text-slate-600">
              <li>
                <button type="button" onClick={() => navigate('games')} className="font-semibold text-emerald-800 hover:underline">
                  {t('navGames')} Download Hub
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('software')} className="font-semibold text-sky-800 hover:underline">
                  {t('navSoftware')} Download Hub
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('movies')} className="font-semibold text-rose-700 hover:underline">
                  {lang === 'ur' ? 'موویز ڈاؤن لوڈ پینل' : 'Movies Download Hub'}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('alerts')} className="font-semibold text-emerald-700 hover:underline">
                  {lang === 'ur' ? 'شہر وار نیوز الرٹس' : 'News Alerts'}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('about')} className="hover:text-emerald-800 hover:underline">
                  {t('footerAbout')}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('contact')} className="hover:text-emerald-800 hover:underline">
                  {t('footerContact')}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('privacy')} className="hover:text-emerald-800 hover:underline">
                  {t('footerPrivacy')}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('terms')} className="hover:text-emerald-800 hover:underline">
                  {t('footerTerms')}
                </button>
              </li>
              {isAdmin && (
                <li>
                  <button
                    type="button"
                    data-no-ads="true"
                    title="Admin Portal (Shortcut: Alt + A)"
                    onClick={(e) => {
                      e.stopPropagation();
                      navigate('admin');
                    }}
                    className="hover:text-emerald-800 hover:underline"
                  >
                    {t('adminPortal')}
                  </button>
                </li>
              )}
            </ul>
          </div>

          <div className="space-y-2 text-xs text-slate-600">
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-3">Support</h3>
            <p className="flex items-center gap-2">
              <Mail className="w-3.5 h-3.5 text-emerald-700" />
              <span>{siteSettings.supportEmail || 'imran007khi@gmail.com'}</span>
            </p>
            <p className="flex items-center gap-2">
              <Phone className="w-3.5 h-3.5 text-emerald-700" />
              <span>{siteSettings.supportPhone || '03312268497'}</span>
            </p>
            <p className="flex items-center gap-2">
              <MapPin className="w-3.5 h-3.5 text-emerald-700" />
              <span>Karachi · Lahore · Islamabad</span>
            </p>
            {siteSettings.apkEnabled &&
              isSafeApkUrl(siteSettings.apkUrl) &&
              (() => {
                const anchorProps = getApkAnchorProps(siteSettings.apkUrl as string, siteSettings.apkFileName);
                if (!anchorProps) return null;
                return (
                  <div className="pt-2">
                    <a
                      href={anchorProps.href}
                      download={anchorProps.download}
                      target={anchorProps.target}
                      rel={anchorProps.rel}
                      data-no-ads="true"
                      onClick={(e) => e.stopPropagation()}
                      className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold transition-colors"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>
                        {lang === 'ur' ? 'اینڈرائیڈ ایپ ڈاؤن لوڈ کریں' : 'Download Android App'}
                        {siteSettings.apkVersion ? ` (${siteSettings.apkVersion})` : ''}
                      </span>
                    </a>
                  </div>
                );
              })()}
            {!isAdmin &&
              !isAdminNoAdsDevice() &&
              siteSettings.adsterraEnabled !== false &&
              siteSettings.adsterraSmartlinkEnabled !== false &&
              isValidAdsterraHttpsUrl(siteSettings.adsterraSmartlinkUrl) && (
                <div className="pt-1">
                  <a
                    href={isValidAdsterraHttpsUrl(siteSettings.adsterraSmartlinkUrl) as string}
                    target="_blank"
                    rel="noopener noreferrer sponsored"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 hover:text-amber-800 hover:underline"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>{lang === 'ur' ? 'اسپانسرڈ آفرز دیکھیں' : 'Sponsored Partner Deals'}</span>
                  </a>
                </div>
              )}
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-slate-200/70">
          <h3 className="text-[11px] font-bold text-slate-800 uppercase tracking-wider mb-3">
            {lang === 'ur' ? 'پاکستان میں مقبول تلاشیں' : 'Popular Searches in Pakistan'}
          </h3>
          <div className="flex flex-wrap gap-x-4 gap-y-2 text-[11px] text-slate-600">
            {popularSearches.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => {
                  setSelectedCity(item.city || '');
                  setFilters({
                    keyword: '',
                    categoryId: item.categoryId,
                    subcategory: '',
                    make: '',
                    city: item.city || '',
                    area: item.area || '',
                  });
                  navigate('browse', { categoryId: item.categoryId });
                }}
                className="hover:text-emerald-800 hover:underline transition-colors"
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-6 pt-5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500">
          <p>© {new Date().getFullYear()} SAB MILE GA. All rights reserved.</p>
          <p>Made for Pakistan · All transactions in PKR</p>
        </div>
      </div>
    </footer>
  );
}

export function StaticInfoView({ page }: { page: 'about' | 'contact' | 'privacy' | 'terms' }) {
  const { siteSettings, notify } = useApp();
  const [sent, setSent] = useState(false);

  if (page === 'about') {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-6">
        <h1 className="text-3xl font-bold text-slate-900">About SAB MILE GA</h1>
        <p className="text-base text-slate-600 leading-relaxed">
          SAB MILE GA is a Pakistani online classifieds marketplace built to connect buyers and sellers directly across
          major cities including Karachi, Lahore, Islamabad, Rawalpindi, Faisalabad, Multan, Peshawar, and Quetta.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 pt-4">
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <ShieldCheck className="w-6 h-6 text-emerald-700 mb-3" />
            <h2 className="text-sm font-bold text-slate-900 mb-1">Admin-Moderated Listings</h2>
            <p className="text-xs text-slate-600">Every submitted ad enters a moderation queue before publishing to keep fraud out.</p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <MapPin className="w-6 h-6 text-emerald-700 mb-3" />
            <h2 className="text-sm font-bold text-slate-900 mb-1">Nationwide Coverage</h2>
            <p className="text-xs text-slate-600">Search by city, local area, category, and PKR budget with English and Urdu support.</p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <Mail className="w-6 h-6 text-emerald-700 mb-3" />
            <h2 className="text-sm font-bold text-slate-900 mb-1">Direct Buyer-Seller Chat</h2>
            <p className="text-xs text-slate-600">Message sellers securely inside the marketplace without exposing private emails.</p>
          </div>
        </div>
      </div>
    );
  }

  if (page === 'contact') {
    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-12 space-y-6">
        <h1 className="text-3xl font-bold text-slate-900">Contact Support</h1>
        <p className="text-sm text-slate-600">
          Reach our moderation and support team at {siteSettings.supportEmail || 'imran007khi@gmail.com'} or{' '}
          {siteSettings.supportPhone || '03312268497'}.
        </p>

        {sent ? (
          <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-6 flex items-center gap-3 text-emerald-900">
            <CheckCircle2 className="w-5 h-5 shrink-0" />
            <p className="text-sm font-medium">Thank you! Our support desk has logged your inquiry.</p>
          </div>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setSent(true);
              notify('Inquiry received by support desk.', 'success');
            }}
            className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4"
          >
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Your Name</label>
              <input type="text" required className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Email or Phone</label>
              <input type="text" required className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Message</label>
              <textarea rows={4} required className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            </div>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold"
            >
              Send Message
            </button>
          </form>
        )}
      </div>
    );
  }

  if (page === 'privacy') {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-4">
        <h1 className="text-3xl font-bold text-slate-900">Privacy Policy</h1>
        <p className="text-sm text-slate-600 leading-relaxed">
          SAB MILE GA isolates your account email and personal phone number in protected private user records accessible
          only to you and authorized platform administrators. Only the contact phone number you explicitly enter on a
          published advertisement is shown to buyers.
        </p>
        <p className="text-sm text-slate-600 leading-relaxed">
          Uploaded photos and videos are stored securely in cloud media storage. You may edit or permanently delete your
          advertisements at any time from your personal dashboard.
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-4">
      <h1 className="text-3xl font-bold text-slate-900">Terms &amp; Conditions</h1>
      <p className="text-sm text-slate-600 leading-relaxed">
        All advertisements submitted on SAB MILE GA must accurately describe lawful goods, property, vehicles, jobs, or
        services permitted under Pakistani law. Counterfeit products, illegal items, misleading prices, and duplicate spam
        listings are subject to immediate rejection and account suspension.
      </p>
      <p className="text-sm text-slate-600 leading-relaxed">
        Every new or edited advertisement enters a Pending status and is reviewed by authorized administrators before
        appearing publicly on the marketplace.
      </p>
    </div>
  );
}
