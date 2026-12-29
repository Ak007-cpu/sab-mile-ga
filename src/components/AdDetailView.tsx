import { useEffect, useMemo, useState } from 'react';
import { doc, getDoc } from 'firebase/firestore';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Crown,
  ExternalLink,
  Eye,
  Flag,
  Heart,
  Info,
  MapPin,
  MessageSquare,
  Phone,
  ShieldAlert,
  UserCheck,
  X,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { SPEC_LABELS, type AdDetails } from '../data/categorySpecs';
import { formatPKR, formatTimeAgo } from '../i18n/translations';
import { db } from '../lib/firebase';
import { getYouTubeEmbedUrl } from '../lib/videoUtils';
import {
  demoAdToAdvertisement,
  getOrCreateChatThread,
  incrementAdViewCount,
  paidAdToAdvertisement,
  submitAdReport,
} from '../services/marketplaceService';
import type { Advertisement, DemoAdvertisement, PaidFeaturedAd, ReportReason } from '../types/marketplace';
import { AdCard } from './AdCard';
import { AdOneTimeSponsorPopup, AdsterraBanner320x50, AdsterraBanner468x60 } from './AdsterraManager';
import { ShareAdBar } from './ShareAdBar';

const REPORT_REASONS: ReportReason[] = [
  'Fraud / Scam',
  'Prohibited Item',
  'Duplicate / Spam',
  'Wrong Category',
  'Fake Price / Misleading',
  'Other',
];

export function AdDetailView() {
  const {
    selectedAdId,
    selectedAdObj,
    allVisibleAds,
    firebaseUser,
    userProfile,
    favoriteIds,
    toggleFavorite,
    openAuthModal,
    setFilters,
    navigate,
    goBack,
    notify,
    t,
  } = useApp();

  const [ad, setAd] = useState<Advertisement | null>(selectedAdObj);
  const [loading, setLoading] = useState(false);
  const [activePhotoIdx, setActivePhotoIdx] = useState(0);
  const [videoError, setVideoError] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState<ReportReason>('Fraud / Scam');
  const [reportDetails, setReportDetails] = useState('');
  const [submittingReport, setSubmittingReport] = useState(false);
  const [startingChat, setStartingChat] = useState(false);

  useEffect(() => {
    setActivePhotoIdx(0);
    setVideoError(false);
    if (selectedAdObj) {
      setAd(selectedAdObj);
      return;
    }
    if (!selectedAdId) return;
    const fromVisible = allVisibleAds.find((item) => item.id === selectedAdId);
    if (fromVisible) {
      setAd(fromVisible);
      return;
    }
    setLoading(true);
    getDoc(doc(db, 'ads', selectedAdId))
      .then(async (snap) => {
        if (snap.exists()) {
          setAd(snap.data() as Advertisement);
          return;
        }
        const paidSnap = await getDoc(doc(db, 'paid_featured_ads', selectedAdId));
        if (paidSnap.exists()) {
          setAd(paidAdToAdvertisement(paidSnap.data() as Partial<PaidFeaturedAd>, paidSnap.id));
          return;
        }
        const demoSnap = await getDoc(doc(db, 'demo_ads', selectedAdId));
        if (demoSnap.exists()) {
          setAd(demoAdToAdvertisement(demoSnap.data() as Partial<DemoAdvertisement>, demoSnap.id));
        } else {
          setAd(null);
        }
      })
      .catch(() => setAd(null))
      .finally(() => setLoading(false));
  }, [selectedAdId, selectedAdObj, allVisibleAds]);

  useEffect(() => {
    if (!ad?.id || ad.isDemo || ad.isSample) return;
    if (!ad.isPaidFeatured && ad.status !== 'approved') return;
    let active = true;
    incrementAdViewCount(ad).then((counted) => {
      if (active && counted) {
        setAd((prev) => (prev && prev.id === ad.id ? { ...prev, viewsCount: (prev.viewsCount || 0) + 1 } : prev));
      }
    });
    return () => {
      active = false;
    };
  }, [ad?.id, ad?.isDemo, ad?.isSample, ad?.isPaidFeatured, ad?.status]);

  useEffect(() => {
    if (!ad?.id) return;
    const live = allVisibleAds.find((item) => item.id === ad.id);
    if (live && typeof live.viewsCount === 'number' && live.viewsCount > (ad.viewsCount || 0)) {
      setAd((prev) => (prev && prev.id === live.id ? { ...prev, viewsCount: live.viewsCount } : prev));
    }
  }, [allVisibleAds, ad?.id, ad?.viewsCount]);

  const similarAds = useMemo(() => {
    if (!ad) return [];
    return allVisibleAds
      .filter((item) => item.id !== ad.id && item.categoryId === ad.categoryId)
      .sort((a, b) => Number(Boolean(a.isDemo || a.isSample)) - Number(Boolean(b.isDemo || b.isSample)))
      .slice(0, 3);
  }, [ad, allVisibleAds]);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <div className="h-80 bg-slate-200 rounded-2xl animate-pulse" />
      </div>
    );
  }

  if (!ad) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <h1 className="text-xl font-bold text-slate-900 mb-2">Advertisement Not Found</h1>
        <p className="text-sm text-slate-500 mb-6">This listing may have been sold, removed, or is awaiting approval.</p>
        <button
          type="button"
          onClick={() => navigate('browse')}
          className="px-5 py-2.5 rounded-lg bg-emerald-700 text-white text-sm font-semibold"
        >
          Browse Marketplace
        </button>
      </div>
    );
  }

  const isDemoAd = Boolean(ad.isDemo || ad.isSample);
  const isPaidFeatured = Boolean(ad.isPaidFeatured);
  const isFav = favoriteIds.includes(ad.id);
  const safeImages = Array.isArray(ad.images) ? ad.images.filter(Boolean) : [];
  const safePhone = isDemoAd ? '' : ad.contactPhone || '';
  const safeOwnerName = isDemoAd ? ad.ownerName || 'Demo Showcase Seller' : ad.ownerName || 'SAB MILE GA Seller';
  const cleanDigits = safePhone.replace(/[^0-9]/g, '');
  const waNumber = cleanDigits.startsWith('0') ? `92${cleanDigits.slice(1)}` : cleanDigits;
  const waHref = `https://wa.me/${waNumber}?text=${encodeURIComponent(
    `Assalam-o-Alaikum, I saw your listing "${ad.title}" on SAB MILE GA for ${formatPKR(ad.price)}. Is it still available?`
  )}`;

  const handleStartChat = async () => {
    if (isDemoAd) {
      notify('Demo listings are showcase items only and do not represent real sellers.', 'info');
      return;
    }
    if (!firebaseUser || !userProfile) {
      openAuthModal();
      notify('Please sign in to chat with the seller.', 'info');
      return;
    }
    if (ad.ownerId === firebaseUser.uid) {
      notify('This is your own advertisement.', 'info');
      return;
    }
    setStartingChat(true);
    try {
      const chatId = await getOrCreateChatThread(
        { uid: firebaseUser.uid, displayName: userProfile.displayName },
        ad
      );
      navigate('messages', { chatId });
    } catch {
      notify('Could not open chat thread.', 'error');
    } finally {
      setStartingChat(false);
    }
  };

  const handleSubmitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser || !userProfile) {
      openAuthModal();
      return;
    }
    if (isDemoAd) {
      notify('Demo showcase listings cannot be reported.', 'info');
      setReportOpen(false);
      return;
    }
    setSubmittingReport(true);
    try {
      await submitAdReport(
        { uid: firebaseUser.uid, displayName: userProfile.displayName },
        ad,
        reportReason,
        reportDetails
      );
      notify('Thank you. Your report has been sent to administrators.', 'success');
      setReportOpen(false);
      setReportDetails('');
    } catch {
      notify('Failed to submit report.', 'error');
    } finally {
      setSubmittingReport(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <button
        type="button"
        onClick={goBack}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to listings</span>
      </button>

      {isPaidFeatured && (
        <div
          role="status"
          className="bg-amber-950 text-white rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4"
        >
          <div className="flex items-start gap-3">
            <Crown className="w-5 h-5 text-amber-300 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-bold text-amber-200">{t('paidFeaturedBadge')}</p>
              <p className="text-xs text-amber-100/85 mt-0.5">
                {ad.paidPackageName || 'Paid Featured Placement'}
                {ad.paidExpiresDate ? ` · Active until ${ad.paidExpiresDate}` : ''} — Verified Paid Sponsor
              </p>
            </div>
          </div>
        </div>
      )}

      {isDemoAd && (
        <div
          role="status"
          className="bg-amber-50 border border-amber-300 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4 text-amber-950"
        >
          <div className="flex items-start gap-3">
            <Info className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-bold">{t('previewNotice')}</p>
              <p className="text-xs text-amber-900 mt-0.5">{t('demoListingBanner')}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setFilters({ includeSamples: false });
              navigate('browse');
            }}
            className="px-3.5 py-2 rounded-lg bg-amber-900 hover:bg-amber-950 text-white text-xs font-semibold shrink-0"
          >
            View Live Verified Ads
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: HD Gallery & Description */}
        <div className="lg:col-span-8 space-y-6">
          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
            <div className="relative aspect-[16/10] bg-slate-100">
              {safeImages.length > 0 ? (
                <img
                  src={safeImages[activePhotoIdx] || safeImages[0]}
                  alt={`${ad.title} — photo ${activePhotoIdx + 1}`}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain bg-slate-900/5"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-sm text-slate-500">
                  No photo available
                </div>
              )}
              {safeImages.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => setActivePhotoIdx((i) => (i - 1 + safeImages.length) % safeImages.length)}
                    aria-label="Previous photo"
                    className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/90 border border-slate-200 flex items-center justify-center text-slate-800 hover:bg-white"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setActivePhotoIdx((i) => (i + 1) % safeImages.length)}
                    aria-label="Next photo"
                    className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/90 border border-slate-200 flex items-center justify-center text-slate-800 hover:bg-white"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </>
              )}
            </div>

            {safeImages.length > 1 && (
              <div className="flex items-center gap-2 p-3 border-t border-slate-100 overflow-x-auto">
                {safeImages.map((img, idx) => (
                  <button
                    key={`${img}_${idx}`}
                    type="button"
                    onClick={() => setActivePhotoIdx(idx)}
                    className={`w-20 h-16 rounded-lg overflow-hidden border-2 shrink-0 ${
                      idx === activePhotoIdx ? 'border-emerald-700' : 'border-transparent opacity-70 hover:opacity-100'
                    }`}
                  >
                    <img src={img} alt="" referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Optional Video */}
          {ad.videoUrl && (
            <div className="bg-white border border-slate-200 rounded-2xl p-4">
              <h2 className="text-sm font-semibold text-slate-900 mb-3">Product Video</h2>
              {(() => {
                const ytEmbed = getYouTubeEmbedUrl(ad.videoUrl);
                if (ytEmbed) {
                  return (
                    <div className="aspect-video w-full rounded-xl overflow-hidden bg-black">
                      <iframe
                        src={ytEmbed}
                        title={`${ad.title} video`}
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                        className="w-full h-full border-0"
                      />
                    </div>
                  );
                }
                if (videoError) {
                  return (
                    <div className="rounded-xl bg-slate-100 border border-slate-200 p-6 text-center text-xs text-slate-600">
                      This video file could not be loaded or is no longer available.
                    </div>
                  );
                }
                return (
                  <video
                    controls
                    playsInline
                    preload="metadata"
                    src={ad.videoUrl}
                    onError={() => setVideoError(true)}
                    className="w-full max-h-96 rounded-xl bg-black"
                  />
                );
              })()}
            </div>
          )}

          {/* Details & Description */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span className="font-semibold text-emerald-800">{ad.categoryName}</span>
              <span aria-hidden="true">·</span>
              <span>{ad.subcategory}</span>
              <span aria-hidden="true">·</span>
              <span>{ad.condition}</span>
              <span aria-hidden="true">·</span>
              <span>{isDemoAd ? t('previewNotice') : `Posted ${formatTimeAgo(ad.createdAt, ad.sampleDateLabel)}`}</span>
              {!isDemoAd && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 font-semibold text-emerald-800 tabular-nums">
                    <Eye className="w-3.5 h-3.5" />
                    <span>{ad.viewsCount || 0} views</span>
                  </span>
                </>
              )}
              {isDemoAd && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="px-2 py-0.5 rounded bg-amber-100 border border-amber-300 font-bold text-amber-900">
                    {t('previewNotice')}
                  </span>
                </>
              )}
            </div>

            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 leading-tight">{ad.title}</h1>

            {/* Category Specifications (OLX-style Details Grid) */}
            {ad.details && Object.keys(ad.details).length > 0 && (
              <div className="pt-4 border-t border-slate-100">
                <h2 className="text-sm font-bold text-slate-900 mb-3">Details &amp; Specifications</h2>
                <dl className="grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-3 bg-slate-50 border border-slate-200 rounded-xl p-4">
                  {(Object.keys(SPEC_LABELS) as Array<keyof AdDetails>).map((key) => {
                    const val = ad.details?.[key];
                    if (!val) return null;
                    return (
                      <div key={key} className="min-w-0">
                        <dt className="text-[11px] font-medium text-slate-500 truncate">{SPEC_LABELS[key].en}</dt>
                        <dd className="text-xs sm:text-sm font-semibold text-slate-900 truncate">{val}</dd>
                      </div>
                    );
                  })}
                </dl>
              </div>
            )}

            <div className="pt-4 border-t border-slate-100">
              <h2 className="text-sm font-bold text-slate-900 mb-2">{t('description')}</h2>
              <p className="text-sm sm:text-base text-slate-700 whitespace-pre-line leading-relaxed">{ad.description}</p>
            </div>
          </div>
        </div>

        {/* Right: Contiguous Purchase / Seller Action Module */}
        <aside className="lg:col-span-4 space-y-5 lg:sticky lg:top-24">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-2xl sm:text-3xl font-bold text-slate-900 tabular-nums">{formatPKR(ad.price)}</p>
                <p className="text-xs text-slate-500 mt-1">
                  {ad.negotiable ? t('negotiable') : t('fixedPrice')} · {ad.condition}
                </p>
              </div>
              <button
                type="button"
                onClick={() => toggleFavorite(ad.id)}
                aria-label="Save advertisement"
                className="w-10 h-10 rounded-full border border-slate-200 flex items-center justify-center text-slate-700 hover:text-rose-600"
              >
                <Heart className={`w-5 h-5 ${isFav ? 'fill-rose-600 text-rose-600' : ''}`} />
              </button>
            </div>

            <div className="flex items-center gap-2 text-sm text-slate-700 pt-3 border-t border-slate-100">
              <MapPin className="w-4 h-4 text-emerald-700 shrink-0" />
              <span>
                {ad.area}, {ad.city}
              </span>
            </div>

            {/* Seller Info (Public Only) */}
            <div className="pt-3 border-t border-slate-100">
              <p className="text-xs font-medium text-slate-500 mb-2">{t('sellerProfile')}</p>
              <div className="flex items-center gap-3">
                {!isDemoAd && ad.ownerPhoto ? (
                  <img
                    src={ad.ownerPhoto}
                    alt={safeOwnerName}
                    referrerPolicy="no-referrer"
                    className="w-11 h-11 rounded-full object-cover border border-slate-200"
                  />
                ) : (
                  <div
                    className={`w-11 h-11 rounded-full font-bold flex items-center justify-center ${
                      isDemoAd ? 'bg-amber-100 text-amber-900' : 'bg-emerald-100 text-emerald-800'
                    }`}
                  >
                    {safeOwnerName.charAt(0).toUpperCase()}
                  </div>
                )}
                <div>
                  <p className="text-sm font-semibold text-slate-900">{safeOwnerName}</p>
                  {isDemoAd ? (
                    <p className="text-xs text-amber-800 font-medium flex items-center gap-1">
                      <Info className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                      <span>Demo Listing · Not a verified seller</span>
                    </p>
                  ) : (
                    <p className="text-xs text-slate-500 flex items-center gap-1">
                      <UserCheck className="w-3.5 h-3.5 text-emerald-700" />
                      <span>Registered Member</span>
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Primary Seller Contact Actions */}
            {isDemoAd ? (
              <div className="p-4 rounded-xl bg-amber-50/80 border border-amber-200 text-xs text-amber-950 space-y-2">
                <p className="font-bold">{t('previewNotice')} — Showcase Only</p>
                <p className="text-amber-900 leading-relaxed">
                  Contact and purchase options are disabled because this is a sample demonstration listing, not an actual
                  available product or verified seller.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5 pt-2">
                {safePhone && (
                  <a
                    href={`tel:${safePhone}`}
                    className="w-full py-3 px-4 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
                  >
                    <Phone className="w-4 h-4" />
                    <span>
                      {t('callSeller')} ({safePhone})
                    </span>
                  </a>
                )}

                {cleanDigits && (
                  <a
                    href={waHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
                  >
                    <span>{t('whatsappSeller')}</span>
                  </a>
                )}

                {ad.externalUrl && /^https?:\/\//i.test(ad.externalUrl) && (
                  <a
                    href={ad.externalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full py-2.5 px-4 rounded-xl border border-emerald-700 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
                  >
                    <ExternalLink className="w-4 h-4" />
                    <span>Visit Partner Website</span>
                  </a>
                )}

                {!isPaidFeatured && (
                  <button
                    type="button"
                    disabled={startingChat}
                    onClick={handleStartChat}
                    className="w-full py-2.5 px-4 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-sm font-semibold flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
                  >
                    <MessageSquare className="w-4 h-4 text-emerald-700" />
                    <span>{startingChat ? 'Opening chat...' : t('chatWithSeller')}</span>
                  </button>
                )}
              </div>
            )}

            <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
              <span className="text-slate-400">Ad ID: {(ad.id || '').slice(0, 14)}</span>
              {!isDemoAd && !isPaidFeatured && (
                <button
                  type="button"
                  onClick={() => {
                    if (!firebaseUser) {
                      openAuthModal();
                      return;
                    }
                    setReportOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 text-slate-600 hover:text-rose-700 font-medium"
                >
                  <Flag className="w-3.5 h-3.5" />
                  <span>{t('reportAd')}</span>
                </button>
              )}
            </div>
          </div>

          <ShareAdBar ad={ad} />

          <AdsterraBanner320x50 compact />

          <div className="bg-slate-100 border border-slate-200 rounded-xl p-4 text-xs text-slate-600 space-y-1.5">
            <div className="flex items-center gap-1.5 font-semibold text-slate-800">
              <ShieldAlert className="w-4 h-4 text-amber-700" />
              <span>{t('safetyTips')}</span>
            </div>
            <p>Meet in a safe public place during daylight hours.</p>
            <p>Inspect the item thoroughly before paying in cash or bank transfer.</p>
            <p>Never send advance token money without verifying seller identity.</p>
          </div>
        </aside>
      </div>

      {/* Adsterra 468x60 Display Banner (sabmilega.live) */}
      <AdsterraBanner468x60 />

      {/* Similar Ads */}
      {similarAds.length > 0 && (
        <section>
          <h2 className="text-xl font-bold text-slate-900 mb-5">{t('similarAds')}</h2>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
            {similarAds.map((item) => (
              <AdCard key={item.id} ad={item} />
            ))}
          </div>
        </section>
      )}

      {/* Report Modal */}
      {reportOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">{t('reportAd')}</h3>
              <button type="button" onClick={() => setReportOpen(false)} className="p-1.5 rounded-lg hover:bg-slate-100">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSubmitReport} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Reason</label>
                <select
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value as ReportReason)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                >
                  {REPORT_REASONS.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Additional Details</label>
                <textarea
                  rows={3}
                  maxLength={1000}
                  value={reportDetails}
                  onChange={(e) => setReportDetails(e.target.value)}
                  placeholder="Describe why this listing is suspicious or violates guidelines..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setReportOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingReport}
                  className="px-4 py-2 text-xs font-semibold bg-rose-700 hover:bg-rose-800 text-white rounded-lg disabled:opacity-60"
                >
                  {submittingReport ? 'Submitting...' : 'Submit Report'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      <AdOneTimeSponsorPopup adId={ad.id} />
    </div>
  );
}
