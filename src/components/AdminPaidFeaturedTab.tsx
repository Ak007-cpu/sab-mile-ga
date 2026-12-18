import { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Building2,
  CheckCircle2,
  Crown,
  Edit3,
  Eye,
  EyeOff,
  ImagePlus,
  Link2,
  Loader2,
  Plus,
  Search,
  Share2,
  Smartphone,
  Trash2,
  Video,
  Wallet,
  X,
} from 'lucide-react';
import { DEFAULT_CATEGORIES, PAKISTAN_CITIES } from '../data/categoriesAndCities';
import type { AdDetails } from '../data/categorySpecs';
import { HD_PRODUCT_IMAGES } from '../data/demoSeedData';
import { formatPKR } from '../i18n/translations';
import { uploadMarketplaceMedia } from '../lib/mediaUpload';
import { copyTextToClipboard, getAdShareUrl, getWhatsAppShareUrl } from '../lib/shareUtils';
import {
  adminCreatePaidFeaturedAd,
  adminDeletePaidFeaturedAd,
  adminPromoteUserAdToPaidFeatured,
  adminSaveWebsiteSettings,
  adminUpdatePaidFeaturedAd,
  computeExpiryDateKey,
  getPakistanDateKey,
  logActivity,
} from '../services/marketplaceService';
import {
  FIELD_LIMITS,
  PAID_FEATURED_PACKAGES,
  type AdCondition,
  type Advertisement,
  type Category,
  type PaidFeaturedAd,
  type PaidPaymentMethod,
  type WebsiteSettings,
} from '../types/marketplace';
import { CategorySpecsFields, sanitizeAdDetails } from './CategorySpecsFields';
import { ShareAdBar } from './ShareAdBar';

interface AdminPaidFeaturedTabProps {
  adminUid: string;
  adminName: string;
  paidAds: PaidFeaturedAd[];
  approvedUserAds: Advertisement[];
  categories: Category[];
  siteSettings: WebsiteSettings;
  supportPhone?: string;
  notify: (message: string, tone?: 'success' | 'error' | 'info') => void;
}

const PAYMENT_METHODS: PaidPaymentMethod[] = ['EasyPaisa', 'JazzCash', 'Bank Transfer', 'Cash', 'Card'];

const PRESET_HD_IMAGES: Array<{ label: string; url: string }> = [
  { label: 'Honda Civic / Car', url: HD_PRODUCT_IMAGES.civic },
  { label: 'Compact Hatchback', url: HD_PRODUCT_IMAGES.compactCar },
  { label: 'Motorcycle', url: HD_PRODUCT_IMAGES.bike },
  { label: 'iPhone / Smartphone', url: HD_PRODUCT_IMAGES.iphone },
  { label: 'Laptop / Tech', url: HD_PRODUCT_IMAGES.laptop },
  { label: 'Home Appliance', url: HD_PRODUCT_IMAGES.appliance },
  { label: 'House / Property', url: HD_PRODUCT_IMAGES.villa },
  { label: 'Sofa / Furniture', url: HD_PRODUCT_IMAGES.sofa },
  { label: 'Watch / Fashion', url: HD_PRODUCT_IMAGES.fashion },
];

export function AdminPaidFeaturedTab({
  adminUid,
  adminName,
  paidAds,
  approvedUserAds,
  categories,
  siteSettings,
  supportPhone,
  notify,
}: AdminPaidFeaturedTabProps) {
  const activeCategories = categories.length > 0 ? categories : DEFAULT_CATEGORIES;
  const todayPK = getPakistanDateKey();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'paused' | 'expired'>('all');
  const [lastPublishedAd, setLastPublishedAd] = useState<PaidFeaturedAd | null>(null);

  // Payment Receiving Accounts (EasyPaisa & Bank)
  const [paymentEditorOpen, setPaymentEditorOpen] = useState(false);
  const [easypaisaTitle, setEasypaisaTitle] = useState(siteSettings.easypaisaTitle || 'Muhammad Imran');
  const [easypaisaNumber, setEasypaisaNumber] = useState(siteSettings.easypaisaNumber || supportPhone || '03312268497');
  const [bankName, setBankName] = useState(siteSettings.bankName || '');
  const [bankAccountTitle, setBankAccountTitle] = useState(siteSettings.bankAccountTitle || 'Muhammad Imran');
  const [bankAccountNumber, setBankAccountNumber] = useState(siteSettings.bankAccountNumber || '');
  const [bankIban, setBankIban] = useState(siteSettings.bankIban || '');
  const [jazzcashNumber, setJazzcashNumber] = useState(siteSettings.jazzcashNumber || '');
  const [paymentInstructions, setPaymentInstructions] = useState(siteSettings.paymentInstructions || '');
  const [savingAccounts, setSavingAccounts] = useState(false);

  useEffect(() => {
    setEasypaisaTitle(siteSettings.easypaisaTitle || 'Muhammad Imran');
    setEasypaisaNumber(siteSettings.easypaisaNumber || supportPhone || '03312268497');
    setBankName(siteSettings.bankName || '');
    setBankAccountTitle(siteSettings.bankAccountTitle || 'Muhammad Imran');
    setBankAccountNumber(siteSettings.bankAccountNumber || '');
    setBankIban(siteSettings.bankIban || '');
    setJazzcashNumber(siteSettings.jazzcashNumber || '');
    setPaymentInstructions(siteSettings.paymentInstructions || '');
  }, [siteSettings, supportPhone]);

  // Create / Edit Paid Ad Modal
  const [formOpen, setFormOpen] = useState(false);
  const [editingPaidAd, setEditingPaidAd] = useState<PaidFeaturedAd | null>(null);

  const [packageName, setPackageName] = useState(PAID_FEATURED_PACKAGES[0].name);
  const [paidAmountPkr, setPaidAmountPkr] = useState(String(PAID_FEATURED_PACKAGES[0].pricePkr));
  const [durationDays, setDurationDays] = useState(String(PAID_FEATURED_PACKAGES[0].durationDays));
  const [paymentMethod, setPaymentMethod] = useState<string>('EasyPaisa');
  const [paymentReference, setPaymentReference] = useState('');
  const [expiresDate, setExpiresDate] = useState(() => computeExpiryDateKey(PAID_FEATURED_PACKAGES[0].durationDays));

  const [clientName, setClientName] = useState('');
  const [contactPhone, setContactPhone] = useState(supportPhone || '03312268497');
  const [title, setTitle] = useState('');
  const [categoryId, setCategoryId] = useState(activeCategories[0].id);
  const [subcategory, setSubcategory] = useState(activeCategories[0].subcategories?.[0] || 'General');
  const [condition, setCondition] = useState<AdCondition>('New');
  const [price, setPrice] = useState('');
  const [negotiable, setNegotiable] = useState(true);
  const [city, setCity] = useState(PAKISTAN_CITIES[0].name);
  const [area, setArea] = useState(PAKISTAN_CITIES[0].areas[0]);
  const [description, setDescription] = useState('');
  const [images, setImages] = useState<string[]>([HD_PRODUCT_IMAGES.iphone]);
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [externalUrl, setExternalUrl] = useState('');
  const [details, setDetails] = useState<AdDetails>({});
  const [isActive, setIsActive] = useState(true);
  const [uploadingImg, setUploadingImg] = useState(false);
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const [savingForm, setSavingForm] = useState(false);

  // Promote Approved User Ad Modal
  const [promoteOpen, setPromoteOpen] = useState(false);
  const [promoteSearch, setPromoteSearch] = useState('');
  const [promoteTargetId, setPromoteTargetId] = useState('');
  const [promotePkgName, setPromotePkgName] = useState(PAID_FEATURED_PACKAGES[0].name);
  const [promotePaidFee, setPromotePaidFee] = useState(String(PAID_FEATURED_PACKAGES[0].pricePkr));
  const [promoteDuration, setPromoteDuration] = useState(String(PAID_FEATURED_PACKAGES[0].durationDays));
  const [promotePayMethod, setPromotePayMethod] = useState<string>('EasyPaisa');
  const [promotePayRef, setPromotePayRef] = useState('');
  const [promoteSubmitting, setPromoteSubmitting] = useState(false);

  const selectedCatObj = useMemo(
    () => activeCategories.find((c) => c.id === categoryId) || activeCategories[0],
    [activeCategories, categoryId]
  );

  const selectedCityObj = useMemo(
    () => PAKISTAN_CITIES.find((c) => c.name === city) || PAKISTAN_CITIES[0],
    [city]
  );

  const stats = useMemo(() => {
    let activeLive = 0;
    let pausedOrExpired = 0;
    let revenuePkr = 0;
    for (const item of paidAds) {
      revenuePkr += Number(item.paidAmountPkr) || 0;
      const isExpired = Boolean(item.expiresDate && item.expiresDate < todayPK);
      if (item.isActive !== false && !isExpired) {
        activeLive += 1;
      } else {
        pausedOrExpired += 1;
      }
    }
    return { total: paidAds.length, activeLive, pausedOrExpired, revenuePkr };
  }, [paidAds, todayPK]);

  const filteredPaidAds = useMemo(() => {
    const q = search.trim().toLowerCase();
    return paidAds.filter((item) => {
      const isExpired = Boolean(item.expiresDate && item.expiresDate < todayPK);
      if (statusFilter === 'active' && (item.isActive === false || isExpired)) return false;
      if (statusFilter === 'paused' && (item.isActive !== false || isExpired)) return false;
      if (statusFilter === 'expired' && !isExpired) return false;
      if (q) {
        const hay = `${item.id} ${item.title} ${item.clientName} ${item.contactPhone} ${item.city} ${item.packageName} ${item.paymentReference || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [paidAds, search, statusFilter, todayPK]);

  const promotableAds = useMemo(() => {
    const alreadyPromotedIds = new Set(paidAds.map((p) => p.sourceAdId).filter(Boolean));
    const q = promoteSearch.trim().toLowerCase();
    return approvedUserAds.filter((ad) => {
      if (ad.status !== 'approved' || ad.isDemo) return false;
      if (alreadyPromotedIds.has(ad.id)) return false;
      if (q) {
        const hay = `${ad.title} ${ad.ownerName} ${ad.city} ${ad.categoryName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [approvedUserAds, paidAds, promoteSearch]);

  const openCreateModal = () => {
    const defPkg = PAID_FEATURED_PACKAGES[0];
    setEditingPaidAd(null);
    setPackageName(defPkg.name);
    setPaidAmountPkr(String(defPkg.pricePkr));
    setDurationDays(String(defPkg.durationDays));
    setPaymentMethod('EasyPaisa');
    setPaymentReference('');
    setExpiresDate(computeExpiryDateKey(defPkg.durationDays));
    setClientName('');
    setContactPhone(supportPhone || '03312268497');
    setTitle('');
    setCategoryId(activeCategories[0].id);
    setSubcategory(activeCategories[0].subcategories?.[0] || 'General');
    setCondition('New');
    setPrice('');
    setNegotiable(true);
    setCity(PAKISTAN_CITIES[0].name);
    setArea(PAKISTAN_CITIES[0].areas[0]);
    setDescription('');
    setImages([HD_PRODUCT_IMAGES.iphone]);
    setImageUrlInput('');
    setVideoUrl('');
    setExternalUrl('');
    setDetails({});
    setIsActive(true);
    setFormOpen(true);
  };

  const openEditModal = (item: PaidFeaturedAd) => {
    setEditingPaidAd(item);
    setPackageName(item.packageName);
    setPaidAmountPkr(String(item.paidAmountPkr));
    setDurationDays(String(item.durationDays));
    setPaymentMethod(item.paymentMethod || 'EasyPaisa');
    setPaymentReference(item.paymentReference || '');
    setExpiresDate(item.expiresDate || computeExpiryDateKey(item.durationDays || 7));
    setClientName(item.clientName);
    setContactPhone(item.contactPhone);
    setTitle(item.title);
    setCategoryId(item.categoryId);
    setSubcategory(item.subcategory);
    setCondition(item.condition);
    setPrice(String(item.price));
    setNegotiable(item.negotiable);
    setCity(item.city);
    setArea(item.area);
    setDescription(item.description);
    setImages(item.images.length > 0 ? item.images : [HD_PRODUCT_IMAGES.iphone]);
    setImageUrlInput('');
    setVideoUrl(item.videoUrl || '');
    setExternalUrl(item.externalUrl || '');
    setDetails(item.details || {});
    setIsActive(item.isActive !== false);
    setFormOpen(true);
  };

  const handleSelectPackage = (pkgId: string) => {
    const found = PAID_FEATURED_PACKAGES.find((p) => p.id === pkgId);
    if (!found) return;
    setPackageName(found.name);
    setPaidAmountPkr(String(found.pricePkr));
    setDurationDays(String(found.durationDays));
    setExpiresDate(computeExpiryDateKey(found.durationDays));
  };

  const handleImageFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (!files.length) return;
    const remaining = FIELD_LIMITS.AD_IMAGES_MAX - images.length;
    if (remaining <= 0) {
      notify(`Maximum ${FIELD_LIMITS.AD_IMAGES_MAX} photos allowed.`, 'info');
      return;
    }
    setUploadingImg(true);
    try {
      const uploaded: string[] = [];
      for (const file of files.slice(0, remaining)) {
        const uploadedUrl = await uploadMarketplaceMedia(file, 'ads');
        uploaded.push(uploadedUrl);
      }
      setImages((prev) => [...prev, ...uploaded]);
      notify(`Uploaded ${uploaded.length} HD photo(s).`, 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Photo upload failed.', 'error');
    } finally {
      setUploadingImg(false);
    }
  };

  const handleVideoFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingVideo(true);
    try {
      const uploadedUrl = await uploadMarketplaceMedia(file, 'ads');
      setVideoUrl(uploadedUrl);
      notify('Product video uploaded.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Video upload failed.', 'error');
    } finally {
      setUploadingVideo(false);
    }
  };

  const handleAddImageUrl = () => {
    const trimmed = imageUrlInput.trim();
    if (!trimmed) return;
    if (images.length >= FIELD_LIMITS.AD_IMAGES_MAX) {
      notify(`Maximum ${FIELD_LIMITS.AD_IMAGES_MAX} photos allowed.`, 'info');
      return;
    }
    setImages((prev) => [...prev, trimmed]);
    setImageUrlInput('');
  };

  const handleSavePaidAd = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericPaid = Math.round(Number(paidAmountPkr) || 0);
    if (numericPaid < 1) {
      notify('Paid Featured Panel strictly accepts Paid Ads only (minimum PKR 1).', 'error');
      return;
    }
    if (title.trim().length < 3) {
      notify('Title must be at least 3 characters.', 'error');
      return;
    }
    if (description.trim().length < 10) {
      notify('Description must be at least 10 characters.', 'error');
      return;
    }
    if (!clientName.trim()) {
      notify('Client / Advertiser name is required.', 'error');
      return;
    }
    if (contactPhone.trim().length < 7) {
      notify('Contact phone number must be at least 7 characters.', 'error');
      return;
    }
    if (images.length === 0) {
      notify('Please attach at least 1 HD image.', 'error');
      return;
    }
    const cleanExt = externalUrl.trim();
    if (cleanExt && !/^https?:\/\//i.test(cleanExt)) {
      notify('External URL must start with https:// or http://', 'error');
      return;
    }

    setSavingForm(true);
    try {
      const cat = selectedCatObj;
      const numericDays = Math.max(1, Math.min(365, Math.round(Number(durationDays) || 7)));
      const numericPrice = Math.max(0, Math.round(Number(price) || 0));
      const cleanDetails = sanitizeAdDetails(details);

      const payload = {
        title: title.trim(),
        description: description.trim(),
        categoryId: cat.id,
        categoryName: cat.name,
        subcategory: subcategory || cat.subcategories?.[0] || 'General',
        price: numericPrice,
        negotiable,
        condition,
        city,
        area,
        clientName: clientName.trim(),
        contactPhone: contactPhone.trim(),
        images,
        videoUrl: videoUrl.trim() || undefined,
        externalUrl: cleanExt || undefined,
        details: cleanDetails,
        packageName: packageName.trim() || 'Paid Featured',
        paidAmountPkr: numericPaid,
        durationDays: numericDays,
        paymentMethod: paymentMethod.trim() || 'EasyPaisa',
        paymentReference: paymentReference.trim() || undefined,
        expiresDate: expiresDate.trim() || computeExpiryDateKey(numericDays),
        isActive,
      };

      if (editingPaidAd) {
        await adminUpdatePaidFeaturedAd(adminUid, adminName, editingPaidAd.id, payload);
        notify('Paid Featured Ad updated.', 'success');
      } else {
        const created = await adminCreatePaidFeaturedAd(adminUid, adminName, payload);
        setLastPublishedAd(created);
        notify('Paid Featured Ad published to Featured Panel!', 'success');
      }
      setFormOpen(false);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not save Paid Featured Ad.', 'error');
    } finally {
      setSavingForm(false);
    }
  };

  const handlePromoteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetAd = approvedUserAds.find((a) => a.id === promoteTargetId);
    if (!targetAd) {
      notify('Please select an approved user listing to promote.', 'error');
      return;
    }
    const fee = Math.round(Number(promotePaidFee) || 0);
    if (fee < 1) {
      notify('Paid fee must be at least PKR 1 to enter Paid Featured Panel.', 'error');
      return;
    }
    const days = Math.max(1, Math.min(365, Math.round(Number(promoteDuration) || 7)));
    setPromoteSubmitting(true);
    try {
      const promoted = await adminPromoteUserAdToPaidFeatured(
        { uid: adminUid, displayName: adminName },
        targetAd,
        {
          packageName: promotePkgName.trim() || 'Paid Featured',
          paidAmountPkr: fee,
          durationDays: days,
          paymentMethod: promotePayMethod,
          paymentReference: promotePayRef.trim() || undefined,
          expiresDate: computeExpiryDateKey(days),
        }
      );
      setLastPublishedAd(promoted);
      setPromoteOpen(false);
      setPromoteTargetId('');
      setPromotePayRef('');
      notify(`"${targetAd.title}" verified as Paid & added to Featured Panel!`, 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not promote listing.', 'error');
    } finally {
      setPromoteSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-amber-950 text-white rounded-2xl p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
        <div>
          <div className="flex items-center gap-2 text-amber-300 text-xs font-bold uppercase tracking-wider">
            <Crown className="w-4 h-4" />
            <span>Paid-Only Featured Panel Control</span>
          </div>
          <h2 className="text-xl font-bold mt-1">Paid Featured Ads Manager</h2>
          <p className="text-xs text-amber-100/85 mt-1 max-w-2xl leading-relaxed">
            Strictly reserved for verified Paid Ads only (minimum PKR 1 billing required). Free user ads and demo
            listings never appear inside the public Paid Featured Ads Panel unless promoted after payment confirmation.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              setPromoteSearch('');
              setPromoteTargetId(promotableAds[0]?.id || '');
              setPromoteOpen(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-800 hover:bg-amber-700 text-white text-xs font-semibold border border-amber-600/60 whitespace-nowrap"
          >
            <ArrowUpRight className="w-4 h-4" />
            <span>Promote User Ad (Paid)</span>
          </button>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white hover:bg-amber-50 text-amber-950 text-xs font-bold shadow-xs whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>Post Paid Featured Ad</span>
          </button>
        </div>
      </div>

      {lastPublishedAd && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-sm font-bold text-emerald-950">
                Shareable Link Ready: &quot;{lastPublishedAd.title}&quot;
              </p>
              <p className="text-xs text-emerald-800">
                Copy this link or post directly to WhatsApp &amp; Facebook.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setLastPublishedAd(null)}
              className="p-1.5 rounded-lg text-emerald-800 hover:bg-emerald-100"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <ShareAdBar compact ad={lastPublishedAd} />
        </div>
      )}

      {/* Receiving Payment Accounts Card (Bank & EasyPaisa) */}
      <div className="bg-white border border-amber-200 rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-900 flex items-center justify-center shrink-0">
              <Wallet className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Receiving Payment Accounts (Bank &amp; EasyPaisa for Featured Ads)
              </h3>
              <p className="text-xs text-slate-500">
                These exact Bank &amp; EasyPaisa details are displayed publicly to advertisers inside &quot;Book Paid Slot&quot;.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setPaymentEditorOpen((prev) => !prev)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-950 text-xs font-bold"
          >
            <Edit3 className="w-3.5 h-3.5" />
            <span>{paymentEditorOpen ? 'Close Editor' : 'Edit Bank & EasyPaisa'}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-3.5 space-y-1">
            <div className="flex items-center gap-1.5 font-bold text-emerald-900">
              <Smartphone className="w-4 h-4" />
              <span>EasyPaisa Account</span>
            </div>
            <p className="text-slate-800">
              Title: <span className="font-semibold">{easypaisaTitle || 'Not set'}</span>
            </p>
            <p className="text-slate-800 tabular-nums">
              Number: <span className="font-bold text-emerald-950">{easypaisaNumber || 'Not set'}</span>
            </p>
            {jazzcashNumber && (
              <p className="text-slate-700 tabular-nums">
                JazzCash: <span className="font-semibold">{jazzcashNumber}</span>
              </p>
            )}
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3.5 space-y-1">
            <div className="flex items-center gap-1.5 font-bold text-slate-900">
              <Building2 className="w-4 h-4 text-amber-800" />
              <span>Bank Account Transfer</span>
            </div>
            {bankAccountNumber || bankIban ? (
              <>
                <p className="text-slate-800">
                  Bank: <span className="font-semibold">{bankName || 'Bank Account'}</span> · Title:{' '}
                  <span className="font-semibold">{bankAccountTitle || '—'}</span>
                </p>
                {bankAccountNumber && (
                  <p className="text-slate-800 tabular-nums">
                    Account No: <span className="font-bold text-slate-950">{bankAccountNumber}</span>
                  </p>
                )}
                {bankIban && (
                  <p className="text-slate-700 font-mono text-[11px]">
                    IBAN: <span className="font-semibold">{bankIban}</span>
                  </p>
                )}
              </>
            ) : (
              <p className="text-amber-800 font-medium">
                Bank account number not entered yet — click &quot;Edit Bank &amp; EasyPaisa&quot; to add your bank name, account number &amp; IBAN.
              </p>
            )}
          </div>
        </div>

        {paymentEditorOpen && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setSavingAccounts(true);
              try {
                await adminSaveWebsiteSettings({
                  siteName: siteSettings.siteName || 'SAB MILE GA',
                  showAnnouncement: siteSettings.showAnnouncement !== false,
                  easypaisaTitle: easypaisaTitle.trim().slice(0, 80),
                  easypaisaNumber: easypaisaNumber.trim().slice(0, 30),
                  bankName: bankName.trim().slice(0, 80),
                  bankAccountTitle: bankAccountTitle.trim().slice(0, 80),
                  bankAccountNumber: bankAccountNumber.trim().slice(0, 40),
                  bankIban: bankIban.trim().slice(0, 45),
                  jazzcashNumber: jazzcashNumber.trim().slice(0, 30),
                  paymentInstructions: paymentInstructions.trim().slice(0, 500),
                });
                await logActivity(
                  adminUid,
                  adminName,
                  'payment_accounts_updated',
                  'settings',
                  'site',
                  'Updated Featured Ads Bank & EasyPaisa receiving accounts'
                );
                setPaymentEditorOpen(false);
                notify('Bank & EasyPaisa payment details saved and updated live!', 'success');
              } catch (err) {
                notify(err instanceof Error ? err.message : 'Could not save payment accounts.', 'error');
              } finally {
                setSavingAccounts(false);
              }
            }}
            className="pt-4 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3"
          >
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">EasyPaisa Account Title</label>
              <input
                type="text"
                maxLength={80}
                value={easypaisaTitle}
                onChange={(e) => setEasypaisaTitle(e.target.value)}
                placeholder="e.g. Muhammad Imran"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">EasyPaisa Account Number</label>
              <input
                type="text"
                maxLength={30}
                value={easypaisaNumber}
                onChange={(e) => setEasypaisaNumber(e.target.value)}
                placeholder="03312268497"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">JazzCash Number (Optional)</label>
              <input
                type="text"
                maxLength={30}
                value={jazzcashNumber}
                onChange={(e) => setJazzcashNumber(e.target.value)}
                placeholder="03XX-XXXXXXX"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Bank Name</label>
              <input
                type="text"
                maxLength={80}
                value={bankName}
                onChange={(e) => setBankName(e.target.value)}
                placeholder="e.g. Meezan Bank / HBL / UBL"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Bank Account Title</label>
              <input
                type="text"
                maxLength={80}
                value={bankAccountTitle}
                onChange={(e) => setBankAccountTitle(e.target.value)}
                placeholder="e.g. Muhammad Imran"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Bank Account Number</label>
              <input
                type="text"
                maxLength={40}
                value={bankAccountNumber}
                onChange={(e) => setBankAccountNumber(e.target.value)}
                placeholder="Account Number"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Bank IBAN (Optional)</label>
              <input
                type="text"
                maxLength={45}
                value={bankIban}
                onChange={(e) => setBankIban(e.target.value)}
                placeholder="PKXX XXXX XXXX XXXX XXXX XXXX"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">Payment Instructions for Advertisers</label>
              <input
                type="text"
                maxLength={500}
                value={paymentInstructions}
                onChange={(e) => setPaymentInstructions(e.target.value)}
                placeholder="Send payment and WhatsApp screenshot to activate..."
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div className="sm:col-span-2 lg:col-span-3 flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setPaymentEditorOpen(false)}
                className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingAccounts}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold disabled:opacity-60"
              >
                {savingAccounts && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Save Bank &amp; EasyPaisa Details</span>
              </button>
            </div>
          </form>
        )}
      </div>

      {/* KPI Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs font-medium text-slate-500">Total Paid Slots</p>
          <p className="text-2xl font-bold text-slate-900 tabular-nums mt-1">{stats.total}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs font-medium text-slate-500">Active Live Paid Ads</p>
          <p className="text-2xl font-bold text-emerald-700 tabular-nums mt-1">{stats.activeLive}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs font-medium text-slate-500">Paused / Expired</p>
          <p className="text-2xl font-bold text-slate-700 tabular-nums mt-1">{stats.pausedOrExpired}</p>
        </div>
        <div className="bg-white border border-amber-200 rounded-xl p-4">
          <p className="text-xs font-medium text-amber-800">Total Featured Revenue</p>
          <p className="text-2xl font-bold text-amber-900 tabular-nums mt-1">{formatPKR(stats.revenuePkr)}</p>
        </div>
      </div>

      {/* Search & Status Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search paid ads by title, client, phone, city, ref..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
          />
        </div>
        <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-lg">
          {(
            [
              { key: 'all', label: 'All' },
              { key: 'active', label: 'Active' },
              { key: 'paused', label: 'Paused' },
              { key: 'expired', label: 'Expired' },
            ] as const
          ).map((tabItem) => (
            <button
              key={tabItem.key}
              type="button"
              onClick={() => setStatusFilter(tabItem.key)}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                statusFilter === tabItem.key ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tabItem.label}
            </button>
          ))}
        </div>
      </div>

      {/* Management Table */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
            <tr>
              <th className="py-3 px-4 font-semibold">Paid Advertisement</th>
              <th className="py-3 px-4 font-semibold">Client & Phone</th>
              <th className="py-3 px-4 font-semibold">Package & Expiry</th>
              <th className="py-3 px-4 font-semibold">Paid Fee</th>
              <th className="py-3 px-4 font-semibold">Status</th>
              <th className="py-3 px-4 font-semibold text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredPaidAds.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-12 px-4 text-center text-slate-500">
                  No paid featured advertisements match your filter yet. Click &quot;Post Paid Featured Ad&quot; or promote an approved user ad after payment confirmation.
                </td>
              </tr>
            ) : (
              filteredPaidAds.map((item) => {
                const isExpired = Boolean(item.expiresDate && item.expiresDate < todayPK);
                return (
                  <tr key={item.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3 min-w-[220px]">
                        <img
                          src={item.images[0] || HD_PRODUCT_IMAGES.iphone}
                          alt={item.title}
                          referrerPolicy="no-referrer"
                          className="w-12 h-12 rounded-lg object-cover bg-slate-100 shrink-0 border border-slate-200"
                        />
                        <div className="min-w-0">
                          <p className="font-semibold text-slate-900 truncate max-w-[240px]">{item.title}</p>
                          <p className="text-[11px] text-slate-500 truncate">
                            {item.categoryName} · {item.city} · {formatPKR(item.price)}
                          </p>
                          {item.sourceAdId && (
                            <p className="text-[10px] text-amber-800 font-semibold">Promoted from #{item.sourceAdId}</p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-medium text-slate-900">{item.clientName}</p>
                      <p className="text-[11px] text-slate-500 tabular-nums">{item.contactPhone}</p>
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-medium text-slate-800">{item.packageName}</p>
                      <p className={`text-[11px] tabular-nums ${isExpired ? 'text-rose-700 font-semibold' : 'text-slate-500'}`}>
                        {item.expiresDate ? `Expires ${item.expiresDate}` : `${item.durationDays} days`}
                      </p>
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-bold text-amber-900 tabular-nums">{formatPKR(item.paidAmountPkr)}</p>
                      <p className="text-[11px] text-slate-500">
                        {item.paymentMethod}
                        {item.paymentReference ? ` · ${item.paymentReference}` : ''}
                      </p>
                    </td>
                    <td className="py-3 px-4">
                      {isExpired ? (
                        <span className="inline-block px-2 py-0.5 rounded-md bg-rose-100 text-rose-800 font-semibold">
                          Expired
                        </span>
                      ) : item.isActive ? (
                        <span className="inline-block px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 font-semibold">
                          Live Paid
                        </span>
                      ) : (
                        <span className="inline-block px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-semibold">
                          Paused
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={async () => {
                            const ok = await copyTextToClipboard(getAdShareUrl(item.id));
                            notify(ok ? 'Paid ad link copied! Paste on WhatsApp or Facebook.' : 'Could not copy link.', ok ? 'success' : 'error');
                          }}
                          title="Copy Shareable Ad Link"
                          className="p-1.5 rounded-md border border-slate-200 text-slate-700 hover:bg-slate-100"
                        >
                          <Link2 className="w-3.5 h-3.5" />
                        </button>
                        <a
                          href={getWhatsAppShareUrl(item)}
                          target="_blank"
                          rel="noopener noreferrer"
                          title="Share on WhatsApp"
                          className="p-1.5 rounded-md border border-emerald-200 text-emerald-700 hover:bg-emerald-50"
                        >
                          <Share2 className="w-3.5 h-3.5" />
                        </a>
                        <button
                          type="button"
                          onClick={async () => {
                            await adminUpdatePaidFeaturedAd(adminUid, adminName, item.id, {
                              isActive: !item.isActive,
                            });
                            notify(item.isActive ? 'Paid ad paused.' : 'Paid ad activated live.', 'info');
                          }}
                          title={item.isActive ? 'Pause Ad' : 'Activate Ad'}
                          className="p-1.5 rounded-md border border-slate-200 text-slate-700 hover:bg-slate-100"
                        >
                          {item.isActive ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal(item)}
                          title="Edit Paid Ad"
                          className="p-1.5 rounded-md border border-slate-200 text-slate-700 hover:bg-slate-100"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await adminDeletePaidFeaturedAd(adminUid, adminName, item.id);
                            notify('Paid Featured Ad deleted.', 'info');
                          }}
                          title="Delete Paid Ad"
                          className="p-1.5 rounded-md border border-rose-200 text-rose-700 hover:bg-rose-50"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Modal: Post or Edit Paid Featured Ad */}
      {formOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4 overflow-y-auto">
          <form
            onSubmit={handleSavePaidAd}
            className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-3xl max-h-[92vh] overflow-y-auto p-6 space-y-5 my-auto"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  {editingPaidAd ? 'Edit Paid Featured Ad' : 'Post Paid Featured Ad (Paid Panel Only)'}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Payment confirmation is required. Only active Paid Ads appear in the Featured Panel.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Billing & Package Box */}
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-amber-900 uppercase tracking-wide">
                  1. Paid Package & Receipt Details
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {PAID_FEATURED_PACKAGES.map((pkg) => (
                    <button
                      key={pkg.id}
                      type="button"
                      onClick={() => handleSelectPackage(pkg.id)}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-semibold border transition-colors ${
                        packageName === pkg.name
                          ? 'bg-amber-900 text-white border-amber-900'
                          : 'bg-white text-amber-950 border-amber-300 hover:bg-amber-100'
                      }`}
                    >
                      {pkg.name} · {formatPKR(pkg.pricePkr)}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Package Label *</label>
                  <input
                    type="text"
                    required
                    value={packageName}
                    onChange={(e) => setPackageName(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Paid Fee (PKR) *</label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={paidAmountPkr}
                    onChange={(e) => setPaidAmountPkr(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg tabular-nums font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Duration (Days) *</label>
                  <input
                    type="number"
                    min={1}
                    max={365}
                    required
                    value={durationDays}
                    onChange={(e) => {
                      setDurationDays(e.target.value);
                      const n = Math.max(1, Math.min(365, Math.round(Number(e.target.value) || 7)));
                      setExpiresDate(computeExpiryDateKey(n));
                    }}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Payment Method *</label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                  >
                    {PAYMENT_METHODS.map((pm) => (
                      <option key={pm} value={pm}>
                        {pm}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Transaction / Receipt ID</label>
                  <input
                    type="text"
                    value={paymentReference}
                    onChange={(e) => setPaymentReference(e.target.value)}
                    placeholder="e.g. EP-928371"
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Expiry Date (PKT)</label>
                  <input
                    type="date"
                    value={expiresDate}
                    onChange={(e) => setExpiresDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg tabular-nums"
                  />
                </div>
              </div>
            </div>

            {/* Advertiser & Product Info */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Client / Business Name *</label>
                <input
                  type="text"
                  required
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                  placeholder="e.g. Al-Madina Motors Karachi"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Contact Phone / WhatsApp *</label>
                <input
                  type="text"
                  required
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  placeholder="03XX-XXXXXXX"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">Advertisement Title *</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Toyota Corolla Altis 1.6 Automatic 2023"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Category *</label>
                <select
                  value={categoryId}
                  onChange={(e) => {
                    const nextId = e.target.value;
                    setCategoryId(nextId);
                    const cat = activeCategories.find((c) => c.id === nextId);
                    setSubcategory(cat?.subcategories?.[0] || 'General');
                    setDetails({});
                  }}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                >
                  {activeCategories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Subcategory *</label>
                <select
                  value={subcategory}
                  onChange={(e) => setSubcategory(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                >
                  {(selectedCatObj.subcategories || ['General']).map((sub) => (
                    <option key={sub} value={sub}>
                      {sub}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Product / Service Price (PKR) *</label>
                <input
                  type="number"
                  min={0}
                  required
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg tabular-nums"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Condition</label>
                  <select
                    value={condition}
                    onChange={(e) => setCondition(e.target.value as AdCondition)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  >
                    <option value="New">New</option>
                    <option value="Used">Used</option>
                  </select>
                </div>
                <label className="flex items-center gap-2 text-xs font-medium text-slate-700 mt-6">
                  <input
                    type="checkbox"
                    checked={negotiable}
                    onChange={(e) => setNegotiable(e.target.checked)}
                    className="w-4 h-4 text-amber-800 rounded"
                  />
                  <span>Negotiable</span>
                </label>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">City *</label>
                <select
                  value={city}
                  onChange={(e) => {
                    const nextCity = e.target.value;
                    setCity(nextCity);
                    const cObj = PAKISTAN_CITIES.find((c) => c.name === nextCity);
                    setArea(cObj?.areas[0] || 'Main City');
                  }}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                >
                  {PAKISTAN_CITIES.map((c) => (
                    <option key={c.name} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Area *</label>
                <select
                  value={area}
                  onChange={(e) => setArea(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                >
                  {(selectedCityObj.areas || ['Main City']).map((a) => (
                    <option key={a} value={a}>
                      {a}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <CategorySpecsFields
              categoryId={categoryId}
              subcategory={subcategory}
              details={details}
              onChange={setDetails}
            />

            {/* Images & Video */}
            <div className="space-y-3 border border-slate-200 rounded-xl p-4 bg-slate-50/70">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-slate-800">
                  HD Photos ({images.length}/{FIELD_LIMITS.AD_IMAGES_MAX})
                </span>
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold cursor-pointer hover:bg-slate-800">
                  {uploadingImg ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ImagePlus className="w-3.5 h-3.5" />}
                  <span>Upload Photos</span>
                  <input type="file" accept="image/*" multiple onChange={handleImageFileUpload} className="hidden" />
                </label>
              </div>

              <div className="flex flex-wrap gap-2">
                {images.map((url, idx) => (
                  <div key={`${url}-${idx}`} className="relative w-16 h-16 rounded-lg overflow-hidden border border-slate-200 bg-white">
                    <img src={url} alt="" referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => setImages((prev) => prev.filter((_, i) => i !== idx))}
                      className="absolute top-0.5 right-0.5 w-5 h-5 rounded-full bg-slate-900/80 text-white flex items-center justify-center"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap gap-2">
                <input
                  type="url"
                  value={imageUrlInput}
                  onChange={(e) => setImageUrlInput(e.target.value)}
                  placeholder="Paste HD image URL (https://...)"
                  className="flex-1 min-w-[200px] px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
                />
                <button
                  type="button"
                  onClick={handleAddImageUrl}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold hover:bg-slate-100"
                >
                  Add URL
                </button>
                <select
                  value=""
                  onChange={(e) => {
                    if (e.target.value && images.length < FIELD_LIMITS.AD_IMAGES_MAX) {
                      setImages((prev) => [...prev, e.target.value]);
                    }
                  }}
                  className="px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
                >
                  <option value="">+ Preset HD Photo</option>
                  {PRESET_HD_IMAGES.map((opt) => (
                    <option key={opt.label} value={opt.url}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-200">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-semibold text-slate-700">Optional Video / YouTube Link</label>
                    <label className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-800 cursor-pointer">
                      {uploadingVideo ? <Loader2 className="w-3 h-3 animate-spin" /> : <Video className="w-3 h-3" />}
                      <span>Upload Clip</span>
                      <input type="file" accept="video/mp4,video/webm" onChange={handleVideoFileUpload} className="hidden" />
                    </label>
                  </div>
                  <input
                    type="text"
                    value={videoUrl}
                    onChange={(e) => setVideoUrl(e.target.value)}
                    placeholder="https://youtube.com/... or /api/media/..."
                    className="w-full px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Partner / Business Website URL</label>
                  <input
                    type="url"
                    value={externalUrl}
                    onChange={(e) => setExternalUrl(e.target.value)}
                    placeholder="https://yourbusiness.pk"
                    className="w-full px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Description *</label>
              <textarea
                rows={4}
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe full product features, warranty, and contact instructions..."
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-slate-200">
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="w-4 h-4 text-emerald-700 rounded"
                />
                <span>Active & Visible in Paid Featured Panel</span>
              </label>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingForm || uploadingImg || uploadingVideo}
                  className="inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-amber-900 hover:bg-amber-800 text-white text-xs font-bold disabled:opacity-60"
                >
                  {savingForm && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{editingPaidAd ? 'Save Changes' : 'Publish to Paid Panel'}</span>
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* Modal: Promote Approved User Ad after Payment Verification */}
      {promoteOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4 overflow-y-auto">
          <form
            onSubmit={handlePromoteSubmit}
            className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-xl p-6 space-y-4 my-auto"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">Promote Approved Ad to Paid Featured Panel</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Only promote user listings after verifying their Paid Featured package payment.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPromoteOpen(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Find Approved User Listing</label>
              <input
                type="text"
                value={promoteSearch}
                onChange={(e) => setPromoteSearch(e.target.value)}
                placeholder="Filter approved ads by title, seller, city..."
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg mb-2"
              />
              <select
                required
                value={promoteTargetId}
                onChange={(e) => setPromoteTargetId(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              >
                {promotableAds.length === 0 ? (
                  <option value="">No eligible approved user ads available</option>
                ) : (
                  promotableAds.map((ad) => (
                    <option key={ad.id} value={ad.id}>
                      {ad.title} · {ad.ownerName} ({ad.city}) — {formatPKR(ad.price)}
                    </option>
                  ))
                )}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-amber-50 border border-amber-200 rounded-xl p-4">
              <div className="sm:col-span-2 flex flex-wrap gap-1.5">
                {PAID_FEATURED_PACKAGES.map((pkg) => (
                  <button
                    key={pkg.id}
                    type="button"
                    onClick={() => {
                      setPromotePkgName(pkg.name);
                      setPromotePaidFee(String(pkg.pricePkr));
                      setPromoteDuration(String(pkg.durationDays));
                    }}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-semibold border ${
                      promotePkgName === pkg.name
                        ? 'bg-amber-900 text-white border-amber-900'
                        : 'bg-white text-amber-950 border-amber-300'
                    }`}
                  >
                    {pkg.name} ({formatPKR(pkg.pricePkr)})
                  </button>
                ))}
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Paid Fee (PKR) *</label>
                <input
                  type="number"
                  min={1}
                  required
                  value={promotePaidFee}
                  onChange={(e) => setPromotePaidFee(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg tabular-nums font-semibold"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Duration (Days) *</label>
                <input
                  type="number"
                  min={1}
                  max={365}
                  required
                  value={promoteDuration}
                  onChange={(e) => setPromoteDuration(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Payment Method *</label>
                <select
                  value={promotePayMethod}
                  onChange={(e) => setPromotePayMethod(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                >
                  {PAYMENT_METHODS.map((pm) => (
                    <option key={pm} value={pm}>
                      {pm}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Receipt / Reference ID</label>
                <input
                  type="text"
                  value={promotePayRef}
                  onChange={(e) => setPromotePayRef(e.target.value)}
                  placeholder="e.g. JC-48102"
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setPromoteOpen(false)}
                className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={promoteSubmitting || !promoteTargetId}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-amber-900 hover:bg-amber-800 text-white text-xs font-bold disabled:opacity-60"
              >
                {promoteSubmitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                <span>Verify Payment & Publish</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
