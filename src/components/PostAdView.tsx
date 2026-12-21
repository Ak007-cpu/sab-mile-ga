import { useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, ImagePlus, Loader2, Trash2, Video } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { PAKISTAN_CITIES } from '../data/categoriesAndCities';
import type { AdDetails } from '../data/categorySpecs';
import { uploadMarketplaceMedia } from '../lib/mediaUpload';
import { getYouTubeEmbedUrl, isValidAdVideoUrl } from '../lib/videoUtils';
import { createAdvertisement, updateAdvertisementByOwner } from '../services/marketplaceService';
import { FIELD_LIMITS } from '../types/marketplace';
import { CategorySpecsFields, sanitizeAdDetails } from './CategorySpecsFields';

export function PostAdView({ isEditing = false }: { isEditing?: boolean }) {
  const {
    firebaseUser,
    userProfile,
    userPrivate,
    isAdmin,
    categories,
    editingAd,
    openAuthModal,
    navigate,
    notify,
    t,
  } = useApp();

  const [title, setTitle] = useState('');
  const [categoryId, setCategoryId] = useState(categories[0]?.id || 'mobiles-tablets');
  const [subcategory, setSubcategory] = useState(categories[0]?.subcategories?.[0] || 'Smartphones');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [negotiable, setNegotiable] = useState(true);
  const [condition, setCondition] = useState<'New' | 'Used'>('Used');
  const [city, setCity] = useState(PAKISTAN_CITIES[0]?.name || 'Karachi');
  const [area, setArea] = useState(PAKISTAN_CITIES[0]?.areas?.[0] || 'DHA Defence');
  const [areaSearch, setAreaSearch] = useState('');
  const [contactPhone, setContactPhone] = useState(userPrivate?.phone || '+92');
  const [images, setImages] = useState<string[]>([]);
  const [videoUrl, setVideoUrl] = useState('');
  const [videoLinkInput, setVideoLinkInput] = useState('');
  const [details, setDetails] = useState<AdDetails>({});
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [uploadProgressText, setUploadProgressText] = useState('');
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const [videoUploadPercent, setVideoUploadPercent] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const phonePrefilledRef = useRef(false);
  const errorBoxRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isEditing && !phonePrefilledRef.current && userPrivate?.phone) {
      phonePrefilledRef.current = true;
      setContactPhone(userPrivate.phone);
    }
  }, [isEditing, userPrivate?.phone]);

  useEffect(() => {
    if (isEditing && editingAd) {
      setTitle(editingAd.title || '');
      setCategoryId(editingAd.categoryId || categories[0]?.id || 'mobiles-tablets');
      setSubcategory(editingAd.subcategory || 'General');
      setDescription(editingAd.description || '');
      setPrice(editingAd.price !== undefined ? String(editingAd.price) : '');
      setNegotiable(Boolean(editingAd.negotiable));
      setCondition(editingAd.condition === 'New' ? 'New' : 'Used');
      setCity(editingAd.city || PAKISTAN_CITIES[0]?.name || 'Karachi');
      setArea(editingAd.area || PAKISTAN_CITIES[0]?.areas?.[0] || 'Main City');
      setContactPhone(editingAd.contactPhone || '+92');
      setImages(Array.isArray(editingAd.images) ? editingAd.images : []);
      setVideoUrl(editingAd.videoUrl || '');
      setVideoLinkInput(editingAd.videoUrl && /^https?:\/\//i.test(editingAd.videoUrl) ? editingAd.videoUrl : '');
      setDetails(editingAd.details ? { ...editingAd.details } : {});
    }
  }, [isEditing, editingAd, categories]);

  const currentCategory = useMemo(
    () => categories.find((c) => c.id === categoryId) || categories[0],
    [categories, categoryId]
  );

  const currentCategorySubs = useMemo(() => {
    const list = currentCategory?.subcategories;
    return Array.isArray(list) && list.length > 0 ? list : ['General'];
  }, [currentCategory]);

  const currentCity = useMemo(
    () => PAKISTAN_CITIES.find((c) => c.name === city) || PAKISTAN_CITIES[0],
    [city]
  );

  const currentCityAreas = useMemo(() => {
    const list = currentCity?.areas;
    return Array.isArray(list) && list.length > 0 ? list : ['Main City'];
  }, [currentCity]);

  const filteredCityAreas = useMemo(() => {
    const q = areaSearch.trim().toLowerCase();
    if (!q) return currentCityAreas;
    const matches = currentCityAreas.filter((a) => a.toLowerCase().includes(q));
    if (area && !matches.includes(area) && currentCityAreas.includes(area)) {
      return [area, ...matches];
    }
    return matches;
  }, [currentCityAreas, areaSearch, area]);

  useEffect(() => {
    if (!currentCategorySubs.includes(subcategory)) {
      setSubcategory(currentCategorySubs[0] || 'General');
    }
  }, [currentCategorySubs, subcategory]);

  useEffect(() => {
    if (!currentCityAreas.includes(area)) {
      setArea(currentCityAreas[0] || 'Main City');
    }
  }, [currentCityAreas, area]);

  if (!firebaseUser) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center">
        <div className="bg-white border border-slate-200 rounded-2xl p-8 space-y-4">
          <h1 className="text-2xl font-bold text-slate-900">{t('postAdTitle')}</h1>
          <p className="text-sm text-slate-600">Sign in to post your free advertisement and manage responses from buyers.</p>
          <button
            type="button"
            onClick={() => openAuthModal('post-ad')}
            className="px-6 py-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold"
          >
            Sign In / Register
          </button>
        </div>
      </div>
    );
  }

  if (userProfile?.status === 'suspended') {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center">
        <div className="bg-white border border-rose-200 rounded-2xl p-8 space-y-3">
          <h1 className="text-xl font-bold text-rose-900">Account Suspended</h1>
          <p className="text-sm text-slate-600">
            Your account is currently suspended by an administrator and cannot submit new advertisements.
          </p>
        </div>
      </div>
    );
  }

  const formatSubmissionError = (err: unknown): string => {
    const raw = err instanceof Error ? err.message : 'Could not save advertisement.';
    if (raw.startsWith('{') && raw.includes('"error"')) {
      try {
        const parsed = JSON.parse(raw) as { error?: string };
        if (parsed.error) return parsed.error;
      } catch {
        // ignore JSON parse fallback
      }
    }
    return raw;
  };

  const showValidationError = (msg: string) => {
    setFormError(msg);
    notify(msg, 'error');
    setTimeout(() => {
      errorBoxRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 50);
  };

  const handlePhotoFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;
    setFormError('');
    const remaining = FIELD_LIMITS.AD_IMAGES_MAX - images.length;
    if (remaining <= 0) {
      notify(`Maximum ${FIELD_LIMITS.AD_IMAGES_MAX} photos allowed per advertisement.`, 'info');
      return;
    }

    setUploadingPhoto(true);
    const files = Array.from(fileList).slice(0, remaining);
    let successCount = 0;
    try {
      for (let idx = 0; idx < files.length; idx++) {
        setUploadProgressText(`Uploading ${idx + 1}/${files.length}...`);
        const url = await uploadMarketplaceMedia(files[idx], 'ads');
        setImages((prev) => (prev.length < FIELD_LIMITS.AD_IMAGES_MAX ? [...prev, url] : prev));
        successCount += 1;
      }
      if (successCount > 0) {
        notify(`${successCount} photo(s) uploaded.`, 'success');
      }
    } catch (err) {
      const msg = formatSubmissionError(err);
      showValidationError(msg);
    } finally {
      setUploadProgressText('');
      setUploadingPhoto(false);
      e.target.value = '';
    }
  };

  const handleVideoFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFormError('');
    setUploadingVideo(true);
    setVideoUploadPercent(0);
    try {
      const url = await uploadMarketplaceMedia(file, 'ads', (pct) => setVideoUploadPercent(pct));
      setVideoUrl(url);
      setVideoLinkInput('');
      notify('Video uploaded successfully.', 'success');
    } catch (err) {
      const msg = formatSubmissionError(err);
      showValidationError(msg);
    } finally {
      setUploadingVideo(false);
      setVideoUploadPercent(0);
      e.target.value = '';
    }
  };

  const handleAttachVideoLink = () => {
    const clean = videoLinkInput.trim();
    if (!clean) {
      setVideoUrl('');
      return;
    }
    if (!/^https?:\/\//i.test(clean) || clean.length > FIELD_LIMITS.URL_MAX) {
      showValidationError('Please enter a valid https:// video link (YouTube, Shorts, or direct MP4 URL).');
      return;
    }
    setFormError('');
    setVideoUrl(clean);
    notify('Video link attached to advertisement.', 'success');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (uploadingPhoto || uploadingVideo) {
      showValidationError('Please wait — your photo or video is still uploading.');
      return;
    }

    const cleanTitle = title.trim();
    const cleanDesc = description.trim();
    const cleanPhone = contactPhone.trim();
    const numericPrice = Number(price);
    const resolvedVideoUrl = videoUrl.trim() || videoLinkInput.trim();

    if (resolvedVideoUrl && !isValidAdVideoUrl(resolvedVideoUrl)) {
      showValidationError('Video URL must be an uploaded video or a valid https:// link.');
      return;
    }

    if (cleanTitle.length < FIELD_LIMITS.AD_TITLE_MIN) {
      showValidationError('Advertisement title must be at least 3 characters.');
      return;
    }
    if (!price.trim() || !Number.isFinite(numericPrice) || numericPrice < 0 || numericPrice > FIELD_LIMITS.AD_PRICE_MAX) {
      showValidationError('Please enter a valid price in PKR (0 or higher).');
      return;
    }
    if (cleanPhone.length < FIELD_LIMITS.PHONE_MIN || cleanPhone.length > FIELD_LIMITS.PHONE_MAX) {
      showValidationError('Please enter a valid contact phone number (7 to 25 characters, e.g. 03001234567 or +923001234567).');
      return;
    }
    if (cleanDesc.length < FIELD_LIMITS.AD_DESC_MIN) {
      showValidationError('Product description must be at least 10 characters.');
      return;
    }
    if (images.length === 0) {
      showValidationError('Please upload at least 1 product photo before submitting.');
      return;
    }

    const resolvedDisplayName =
      userProfile?.displayName?.trim() ||
      firebaseUser.displayName?.trim() ||
      firebaseUser.email?.split('@')[0] ||
      firebaseUser.phoneNumber ||
      'SAB MILE GA Member';

    setSubmitting(true);
    try {
      const payload = {
        title: cleanTitle,
        description: cleanDesc,
        categoryId: currentCategory?.id || categoryId || 'other-products',
        categoryName: currentCategory?.name || 'Other Products',
        subcategory: subcategory || currentCategorySubs[0] || 'General',
        price: Math.max(0, Math.round(numericPrice) || 0),
        negotiable,
        condition,
        city,
        area,
        contactPhone: cleanPhone,
        images,
        videoUrl: resolvedVideoUrl || undefined,
        details: sanitizeAdDetails(details),
      };

      if (isEditing && editingAd) {
        await updateAdvertisementByOwner(editingAd.id, payload);
        try {
          window.sessionStorage.setItem(
            'smg_just_posted',
            JSON.stringify({ id: editingAd.id, title: cleanTitle, status: 'pending' })
          );
        } catch {
          // ignore storage errors
        }
        notify('Advertisement updated and sent for Admin approval.', 'success');
      } else {
        const created = await createAdvertisement(
          {
            uid: firebaseUser.uid,
            displayName: resolvedDisplayName,
            photoURL: userProfile?.photoURL || firebaseUser.photoURL || undefined,
            isAdmin,
          },
          payload
        );
        try {
          window.sessionStorage.setItem(
            'smg_just_posted',
            JSON.stringify({ id: created.id, title: created.title, status: created.status })
          );
        } catch {
          // ignore storage errors
        }
        notify(
          created.status === 'approved'
            ? 'Advertisement published live on SAB MILE GA!'
            : 'Advertisement submitted! Status is Pending until approved by an Admin.',
          'success'
        );
      }
      navigate('dashboard');
    } catch (err) {
      const msg = formatSubmissionError(err);
      showValidationError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8">
      <div className="mb-6">
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
          {isEditing ? t('editAdTitle') : t('postAdTitle')}
        </h1>
        <p className="text-sm text-slate-600 mt-1">{t('approvalNote')}</p>
      </div>

      {formError && (
        <div
          ref={errorBoxRef}
          className="mb-5 flex items-start gap-2.5 p-4 rounded-xl bg-rose-50 border border-rose-300 text-rose-900 text-sm font-medium"
        >
          <AlertCircle className="w-5 h-5 text-rose-700 shrink-0 mt-0.5" />
          <span>{formError}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
        {/* Title */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">{t('adTitleLabel')} *</label>
          <input
            type="text"
            required
            minLength={FIELD_LIMITS.AD_TITLE_MIN}
            maxLength={FIELD_LIMITS.AD_TITLE_MAX}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., iPhone 15 Pro Max 256GB PTA Approved"
            className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
          />
        </div>

        {/* Category & Subcategory */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">{t('categoryLabel')} *</label>
            <select
              value={categoryId}
              onChange={(e) => {
                const nextId = e.target.value;
                setCategoryId(nextId);
                const found = categories.find((c) => c.id === nextId);
                setSubcategory(found?.subcategories?.[0] || 'General');
                setDetails({});
              }}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
            >
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">{t('subcategoryLabel')} *</label>
            <select
              value={subcategory}
              onChange={(e) => setSubcategory(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
            >
              {currentCategorySubs.map((sub) => (
                <option key={sub} value={sub}>
                  {sub}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Dynamic OLX-style Specifications (Cars, Bikes, Vehicles, Mobiles) */}
        <CategorySpecsFields
          categoryId={currentCategory?.id || categoryId}
          subcategory={subcategory}
          details={details}
          onChange={setDetails}
        />

        {/* Condition & Negotiable */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">{t('condition')} *</label>
            <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg">
              {(['New', 'Used'] as const).map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCondition(c)}
                  className={`py-2 text-xs font-semibold rounded-md transition-colors ${
                    condition === c ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          <label className="flex items-center gap-2.5 p-2.5 border border-slate-200 rounded-lg cursor-pointer text-sm text-slate-800">
            <input
              type="checkbox"
              checked={negotiable}
              onChange={(e) => setNegotiable(e.target.checked)}
              className="rounded border-slate-300 text-emerald-700 focus:ring-emerald-600"
            />
            <span>{t('negotiable')}</span>
          </label>
        </div>

        {/* Price & Phone */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">{t('pricePkrLabel')} *</label>
            <input
              type="number"
              required
              min={0}
              max={FIELD_LIMITS.AD_PRICE_MAX}
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder="e.g., 250000"
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">{t('phoneLabel')} *</label>
            <input
              type="tel"
              required
              minLength={FIELD_LIMITS.PHONE_MIN}
              maxLength={FIELD_LIMITS.PHONE_MAX}
              value={contactPhone}
              onChange={(e) => setContactPhone(e.target.value)}
              placeholder="+923001234567"
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>
        </div>

        {/* City & Area */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">{t('cityLabel')} *</label>
            <select
              value={city}
              onChange={(e) => {
                const nextCity = e.target.value;
                setCity(nextCity);
                setAreaSearch('');
                const found = PAKISTAN_CITIES.find((c) => c.name === nextCity);
                setArea(found?.areas[0] || 'Main City');
              }}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
            >
              {PAKISTAN_CITIES.map((c) => (
                <option key={c.name} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">{t('areaLabel')} *</label>
            {currentCityAreas.length > 20 && (
              <input
                type="text"
                value={areaSearch}
                onChange={(e) => {
                  const val = e.target.value;
                  setAreaSearch(val);
                  const q = val.trim().toLowerCase();
                  if (q) {
                    const firstMatch = currentCityAreas.find((a) => a.toLowerCase().includes(q));
                    if (firstMatch) setArea(firstMatch);
                  }
                }}
                placeholder="Search area or Scheme 33..."
                className="w-full mb-2 px-3 py-1.5 text-xs border border-slate-200 bg-slate-50 rounded-lg focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            )}
            <select
              value={area}
              onChange={(e) => setArea(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
            >
              {filteredCityAreas.length > 0 ? (
                filteredCityAreas.map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))
              ) : (
                <option value={area}>No matching area found</option>
              )}
            </select>
          </div>
        </div>

        {/* Description */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">{t('description')} *</label>
          <textarea
            required
            rows={5}
            minLength={FIELD_LIMITS.AD_DESC_MIN}
            maxLength={FIELD_LIMITS.AD_DESC_MAX}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Include condition details, warranty, model year, accessories, and inspection location..."
            className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
          />
        </div>

        {/* HD Photos Upload */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold text-slate-700">{t('photosLabel')} *</label>
            <span className="text-xs text-slate-500 tabular-nums">
              {images.length} / {FIELD_LIMITS.AD_IMAGES_MAX}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {images.map((url, idx) => (
              <div key={`${url}_${idx}`} className="relative aspect-[4/3] rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
                <img src={url} alt={`Preview ${idx + 1}`} className="w-full h-full object-cover" />
                <button
                  type="button"
                  onClick={() => setImages((prev) => prev.filter((_, i) => i !== idx))}
                  aria-label="Remove photo"
                  className="absolute top-1.5 right-1.5 p-1.5 rounded-full bg-slate-900/80 text-white hover:bg-rose-700"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}

            {images.length < FIELD_LIMITS.AD_IMAGES_MAX && (
              <label className="aspect-[4/3] rounded-xl border-2 border-dashed border-slate-300 hover:border-emerald-600 bg-slate-50 flex flex-col items-center justify-center gap-1.5 cursor-pointer text-slate-600 hover:text-emerald-800 transition-colors text-center px-2">
                {uploadingPhoto ? <Loader2 className="w-5 h-5 animate-spin text-emerald-700" /> : <ImagePlus className="w-5 h-5" />}
                <span className="text-xs font-medium">{uploadingPhoto ? (uploadProgressText || 'Uploading...') : 'Add Photos'}</span>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  disabled={uploadingPhoto}
                  onChange={handlePhotoFiles}
                  className="sr-only"
                />
              </label>
            )}
          </div>
        </div>

        {/* Optional Product Video Upload or Link */}
        <div className="space-y-3 p-4 rounded-xl border border-slate-200 bg-slate-50/70">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="text-xs font-semibold text-slate-800 flex items-center gap-1.5">
              <Video className="w-4 h-4 text-emerald-700" />
              <span>{t('videoLabel')}</span>
            </label>
            {videoUrl && (
              <button
                type="button"
                onClick={() => {
                  setVideoUrl('');
                  setVideoLinkInput('');
                }}
                className="text-xs text-rose-700 hover:underline font-semibold"
              >
                Remove Video
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center">
            <label className="sm:col-span-5 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border-2 border-dashed border-slate-300 hover:border-emerald-600 bg-white text-xs font-semibold text-slate-700 hover:text-emerald-800 cursor-pointer transition-colors">
              {uploadingVideo ? <Loader2 className="w-4 h-4 animate-spin text-emerald-700" /> : <Video className="w-4 h-4" />}
              <span>
                {uploadingVideo
                  ? `Uploading${videoUploadPercent > 0 ? ` ${videoUploadPercent}%` : '...'}`
                  : videoUrl
                  ? 'Replace Video File'
                  : 'Upload Video (Max 25 MB)'}
              </span>
              <input
                type="file"
                accept="video/*"
                disabled={uploadingVideo}
                onChange={handleVideoFile}
                className="sr-only"
              />
            </label>

            <div className="sm:col-span-7 flex items-center gap-2">
              <input
                type="url"
                value={videoLinkInput}
                onChange={(e) => setVideoLinkInput(e.target.value)}
                maxLength={FIELD_LIMITS.URL_MAX}
                placeholder="Or paste YouTube / Shorts / MP4 link (https://...)"
                className="flex-1 px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
              <button
                type="button"
                onClick={handleAttachVideoLink}
                className="px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-xs font-semibold text-slate-700 shrink-0"
              >
                Attach
              </button>
            </div>
          </div>

          {uploadingVideo && (
            <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden">
              <div
                className="bg-emerald-700 h-2 transition-all duration-150"
                style={{ width: `${Math.max(8, videoUploadPercent)}%` }}
              />
            </div>
          )}

          {videoUrl && (() => {
            const ytEmbed = getYouTubeEmbedUrl(videoUrl);
            return ytEmbed ? (
              <div className="aspect-video w-full rounded-xl overflow-hidden bg-black mt-2">
                <iframe
                  src={ytEmbed}
                  title="Product video preview"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  className="w-full h-full border-0"
                />
              </div>
            ) : (
              <video
                controls
                playsInline
                preload="metadata"
                src={videoUrl}
                className="w-full max-h-60 rounded-xl bg-black mt-2"
              />
            );
          })()}
        </div>

        {formError && (
          <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 text-xs">
            <AlertCircle className="w-4 h-4 text-rose-700 shrink-0 mt-0.5" />
            <span>{formError}</span>
          </div>
        )}

        <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={() => navigate('dashboard')}
            className="px-5 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="px-6 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold transition-colors disabled:opacity-60"
          >
            {submitting
              ? 'Submitting...'
              : uploadingPhoto || uploadingVideo
              ? 'Uploading media...'
              : isEditing
              ? t('saveChangesBtn')
              : t('submitAdBtn')}
          </button>
        </div>
      </form>
    </div>
  );
}
