import { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  CheckCircle2,
  Database,
  Edit3,
  Eye,
  EyeOff,
  ImagePlus,
  Loader2,
  Plus,
  Power,
  Search,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { DEFAULT_CATEGORIES, PAKISTAN_CITIES } from '../data/categoriesAndCities';
import type { AdDetails } from '../data/categorySpecs';
import { HD_PRODUCT_IMAGES } from '../data/demoSeedData';
import { formatPKR } from '../i18n/translations';
import { uploadMarketplaceMedia } from '../lib/mediaUpload';
import {
  adminConvertDemoToRealAd,
  adminCreateDemoAd,
  adminDeleteAllDemoAds,
  adminDeleteDemoAd,
  adminToggleAllDemoListings,
  adminUpdateDemoAd,
  seedDemoListingsInFirestore,
} from '../services/marketplaceService';
import {
  FIELD_LIMITS,
  type AdCondition,
  type Category,
  type DemoAdvertisement,
  type WebsiteSettings,
} from '../types/marketplace';
import { CategorySpecsFields, sanitizeAdDetails } from './CategorySpecsFields';

interface AdminDemoTabProps {
  adminUid: string;
  adminName: string;
  demoAds: DemoAdvertisement[];
  categories: Category[];
  siteSettings: WebsiteSettings;
  notify: (message: string, tone?: 'success' | 'error' | 'info') => void;
}

const PRESET_IMAGE_OPTIONS: Array<{ label: string; url: string }> = [
  { label: 'Honda Civic / Sedan', url: HD_PRODUCT_IMAGES.civic },
  { label: 'Compact Hatchback', url: HD_PRODUCT_IMAGES.compactCar },
  { label: 'Motorcycle', url: HD_PRODUCT_IMAGES.bike },
  { label: 'iPhone / Tablet', url: HD_PRODUCT_IMAGES.iphone },
  { label: 'Android Smartphone', url: HD_PRODUCT_IMAGES.android },
  { label: 'Laptop / Electronics', url: HD_PRODUCT_IMAGES.laptop },
  { label: 'Home Appliance', url: HD_PRODUCT_IMAGES.appliance },
  { label: 'House / Villa', url: HD_PRODUCT_IMAGES.villa },
  { label: 'Living Room Sofa', url: HD_PRODUCT_IMAGES.sofa },
  { label: 'Watch & Fashion', url: HD_PRODUCT_IMAGES.fashion },
];

export function AdminDemoTab({
  adminUid,
  adminName,
  demoAds,
  categories,
  siteSettings,
  notify,
}: AdminDemoTabProps) {
  const activeCategories = categories.length > 0 ? categories : DEFAULT_CATEGORIES;
  const demosGloballyEnabled = siteSettings.demoListingsEnabled !== false;

  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'hidden'>('all');

  const [seeding, setSeeding] = useState(false);
  const [togglingGlobal, setTogglingGlobal] = useState(false);
  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const [clearingAll, setClearingAll] = useState(false);

  // Add / Edit Modal state
  const [formOpen, setFormOpen] = useState(false);
  const [editingDemo, setEditingDemo] = useState<DemoAdvertisement | null>(null);
  const [title, setTitle] = useState('');
  const [categoryId, setCategoryId] = useState(activeCategories[0].id);
  const [subcategory, setSubcategory] = useState(activeCategories[0].subcategories?.[0] || 'General');
  const [condition, setCondition] = useState<AdCondition>('Used');
  const [price, setPrice] = useState('');
  const [negotiable, setNegotiable] = useState(true);
  const [city, setCity] = useState(PAKISTAN_CITIES[0].name);
  const [area, setArea] = useState(PAKISTAN_CITIES[0].areas[0]);
  const [sellerLabel, setSellerLabel] = useState('Demo Showcase Seller');
  const [description, setDescription] = useState('');
  const [images, setImages] = useState<string[]>([HD_PRODUCT_IMAGES.iphone]);
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [details, setDetails] = useState<AdDetails>({});
  const [featured, setFeatured] = useState(false);
  const [isActive, setIsActive] = useState(true);
  const [uploadingImg, setUploadingImg] = useState(false);
  const [savingForm, setSavingForm] = useState(false);

  // Convert-to-Real Modal state
  const [convertTarget, setConvertTarget] = useState<DemoAdvertisement | null>(null);
  const [verifiedSellerName, setVerifiedSellerName] = useState('');
  const [verifiedPhone, setVerifiedPhone] = useState(siteSettings.supportPhone || '03312268497');
  const [convertFeatured, setConvertFeatured] = useState(false);
  const [converting, setConverting] = useState(false);

  const selectedCatObj = useMemo(
    () => activeCategories.find((c) => c.id === categoryId) || activeCategories[0],
    [activeCategories, categoryId]
  );

  const selectedCityObj = useMemo(
    () => PAKISTAN_CITIES.find((c) => c.name === city) || PAKISTAN_CITIES[0],
    [city]
  );

  const demoStats = useMemo(() => {
    const active = demoAds.filter((d) => d.isActive !== false).length;
    const hidden = demoAds.length - active;
    const feat = demoAds.filter((d) => d.featured).length;
    return { total: demoAds.length, active, hidden, feat };
  }, [demoAds]);

  const filteredDemos = useMemo(() => {
    const q = search.trim().toLowerCase();
    return demoAds.filter((d) => {
      if (catFilter && d.categoryId !== catFilter) return false;
      if (statusFilter === 'active' && d.isActive === false) return false;
      if (statusFilter === 'hidden' && d.isActive !== false) return false;
      if (q) {
        const hay = `${d.id} ${d.title} ${d.categoryName} ${d.subcategory} ${d.city} ${d.area}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [demoAds, search, catFilter, statusFilter]);

  const openCreateModal = () => {
    setEditingDemo(null);
    setTitle('');
    setCategoryId(activeCategories[0].id);
    setSubcategory(activeCategories[0].subcategories?.[0] || 'General');
    setCondition('Used');
    setPrice('');
    setNegotiable(true);
    setCity(PAKISTAN_CITIES[0].name);
    setArea(PAKISTAN_CITIES[0].areas[0]);
    setSellerLabel('Demo Showcase Seller');
    setDescription('');
    setImages([HD_PRODUCT_IMAGES.iphone]);
    setImageUrlInput('');
    setDetails({});
    setFeatured(false);
    setIsActive(true);
    setFormOpen(true);
  };

  const openEditModal = (demo: DemoAdvertisement) => {
    setEditingDemo(demo);
    setTitle(demo.title);
    setCategoryId(demo.categoryId);
    setSubcategory(demo.subcategory || 'General');
    setCondition(demo.condition);
    setPrice(String(demo.price));
    setNegotiable(Boolean(demo.negotiable));
    setCity(demo.city);
    setArea(demo.area);
    setSellerLabel(demo.sellerLabel || 'Demo Showcase Seller');
    setDescription(demo.description);
    setImages(demo.images?.length ? demo.images : [HD_PRODUCT_IMAGES.iphone]);
    setImageUrlInput('');
    setDetails((demo.details as AdDetails) || {});
    setFeatured(Boolean(demo.featured));
    setIsActive(demo.isActive !== false);
    setFormOpen(true);
  };

  const handleToggleGlobal = async () => {
    setTogglingGlobal(true);
    try {
      const nextEnabled = !demosGloballyEnabled;
      await adminToggleAllDemoListings(
        adminUid,
        adminName,
        nextEnabled,
        siteSettings.siteName || 'SAB MILE GA',
        siteSettings.showAnnouncement !== false
      );
      notify(
        nextEnabled ? 'All active Demo Listings are now visible publicly.' : 'All Demo Listings disabled across the website.',
        'success'
      );
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not toggle Demo Listings.', 'error');
    } finally {
      setTogglingGlobal(false);
    }
  };

  const handlePopulate100 = async () => {
    setSeeding(true);
    try {
      const res = await seedDemoListingsInFirestore(adminUid, adminName, { forceFillMissing: true });
      if (res.created > 0) {
        notify(`Populated ${res.created} Demo Listings in Firestore (Total: ${res.totalExisting}).`, 'success');
      } else {
        notify(`All 100 default Demo Listings are already present (${res.totalExisting} total).`, 'info');
      }
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to populate Demo Listings.', 'error');
    } finally {
      setSeeding(false);
    }
  };

  const handleClearAll = async () => {
    if (demoAds.length === 0) {
      setConfirmClearAll(false);
      return;
    }
    setClearingAll(true);
    try {
      await adminDeleteAllDemoAds(
        adminUid,
        adminName,
        demoAds.map((d) => d.id)
      );
      setConfirmClearAll(false);
      notify('All Demo Listings deleted. Real ads and users were untouched.', 'info');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to delete Demo Listings.', 'error');
    } finally {
      setClearingAll(false);
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    const remaining = FIELD_LIMITS.AD_IMAGES_MAX - images.length;
    if (remaining <= 0) {
      notify(`Maximum ${FIELD_LIMITS.AD_IMAGES_MAX} photos allowed.`, 'info');
      return;
    }
    setUploadingImg(true);
    try {
      for (const file of Array.from(files).slice(0, remaining)) {
        const url = await uploadMarketplaceMedia(file, 'ads');
        setImages((prev) => (prev.length < FIELD_LIMITS.AD_IMAGES_MAX ? [...prev, url] : prev));
      }
      notify('Demo listing photo added.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Photo upload failed.', 'error');
    } finally {
      setUploadingImg(false);
      e.target.value = '';
    }
  };

  const handleSaveDemo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (title.trim().length < FIELD_LIMITS.AD_TITLE_MIN) {
      notify('Title must be at least 3 characters.', 'error');
      return;
    }
    if (description.trim().length < FIELD_LIMITS.AD_DESC_MIN) {
      notify('Description must be at least 10 characters.', 'error');
      return;
    }
    if (images.length === 0) {
      notify('Please select or upload at least 1 image.', 'error');
      return;
    }

    setSavingForm(true);
    try {
      const cleanDetails = sanitizeAdDetails(details);
      const numericPrice = Math.max(0, Math.round(Number(price) || 0));

      if (editingDemo) {
        await adminUpdateDemoAd(adminUid, adminName, editingDemo.id, {
          title: title.trim(),
          description: description.trim(),
          categoryId: selectedCatObj.id,
          categoryName: selectedCatObj.name,
          subcategory: subcategory || selectedCatObj.subcategories?.[0] || 'General',
          price: numericPrice,
          negotiable,
          condition,
          city,
          area,
          sellerLabel: sellerLabel.trim() || 'Demo Showcase Seller',
          images,
          details: cleanDetails,
          featured,
          isActive,
        });
        notify('Demo Listing updated.', 'success');
      } else {
        await adminCreateDemoAd(adminUid, adminName, {
          title: title.trim(),
          description: description.trim(),
          categoryId: selectedCatObj.id,
          categoryName: selectedCatObj.name,
          subcategory: subcategory || selectedCatObj.subcategories?.[0] || 'General',
          price: numericPrice,
          negotiable,
          condition,
          city,
          area,
          sellerLabel: sellerLabel.trim() || 'Demo Showcase Seller',
          images,
          details: cleanDetails,
          featured,
          isActive,
        });
        notify('New Demo Listing created in database.', 'success');
      }
      setFormOpen(false);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not save Demo Listing.', 'error');
    } finally {
      setSavingForm(false);
    }
  };

  const handleConfirmConvert = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!convertTarget) return;
    if (verifiedSellerName.trim().length < 2) {
      notify('Enter verified seller name.', 'error');
      return;
    }
    if (verifiedPhone.trim().length < FIELD_LIMITS.PHONE_MIN) {
      notify('Enter a valid verified seller contact number.', 'error');
      return;
    }
    setConverting(true);
    try {
      await adminConvertDemoToRealAd(
        { uid: adminUid, displayName: adminName },
        convertTarget,
        verifiedSellerName.trim(),
        verifiedPhone.trim(),
        convertFeatured
      );
      setConvertTarget(null);
      notify('Demo Listing verified and converted into a Live Real Advertisement!', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Conversion failed.', 'error');
    } finally {
      setConverting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Global Demo Control & Summary Bar */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <h2 className="text-base font-bold text-slate-900">Database-Backed Demo Listings</h2>
            <span
              className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                demosGloballyEnabled ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-700'
              }`}
            >
              {demosGloballyEnabled ? 'ENABLED GLOBALLY' : 'DISABLED GLOBALLY'}
            </span>
          </div>
          <p className="text-xs text-slate-500">
            Stored separately in <code className="text-slate-700">/demo_ads</code> — real user ads always appear first and are
            never modified or overwritten.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={togglingGlobal}
            onClick={handleToggleGlobal}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors disabled:opacity-60 ${
              demosGloballyEnabled
                ? 'border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-950'
                : 'bg-emerald-700 hover:bg-emerald-800 text-white'
            }`}
          >
            <Power className="w-3.5 h-3.5" />
            <span>{demosGloballyEnabled ? 'Disable All Demo Listings' : 'Enable All Demo Listings'}</span>
          </button>

          <button
            type="button"
            disabled={seeding}
            onClick={handlePopulate100}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-semibold disabled:opacity-60"
          >
            {seeding ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Database className="w-3.5 h-3.5 text-emerald-700" />}
            <span>{seeding ? 'Populating...' : 'Populate 100 Demo Ads'}</span>
          </button>

          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold"
          >
            <Plus className="w-4 h-4" />
            <span>Add Demo Listing</span>
          </button>

          {demoAds.length > 0 && !confirmClearAll && (
            <button
              type="button"
              onClick={() => setConfirmClearAll(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50 text-xs font-semibold"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Delete All</span>
            </button>
          )}

          {confirmClearAll && (
            <div className="inline-flex items-center gap-1.5 p-1 rounded-lg bg-rose-50 border border-rose-300">
              <button
                type="button"
                disabled={clearingAll}
                onClick={handleClearAll}
                className="px-2.5 py-1 rounded bg-rose-700 text-white text-xs font-bold disabled:opacity-60"
              >
                {clearingAll ? 'Deleting...' : `Confirm Delete (${demoAds.length})`}
              </button>
              <button
                type="button"
                onClick={() => setConfirmClearAll(false)}
                className="px-2 py-1 text-xs font-semibold text-slate-600"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-[11px] font-medium text-slate-500">Total Demo Listings</p>
          <p className="text-2xl font-bold tabular-nums text-slate-900 mt-1">{demoStats.total}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-[11px] font-medium text-slate-500">Active (Publicly Visible)</p>
          <p className="text-2xl font-bold tabular-nums text-emerald-700 mt-1">{demoStats.active}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-[11px] font-medium text-slate-500">Hidden / Paused</p>
          <p className="text-2xl font-bold tabular-nums text-slate-600 mt-1">{demoStats.hidden}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-[11px] font-medium text-slate-500">Featured Demos</p>
          <p className="text-2xl font-bold tabular-nums text-amber-700 mt-1">{demoStats.feat}</p>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[220px] max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search demo listings by title, city, or ID..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={catFilter}
            onChange={(e) => setCatFilter(e.target.value)}
            className="px-3 py-2 text-xs font-medium bg-white border border-slate-300 rounded-lg"
          >
            <option value="">All Categories</option>
            {activeCategories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {(['all', 'active', 'hidden'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md capitalize ${
                  statusFilter === st ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Demo Listings Table */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
            <tr>
              <th className="py-3 px-4 font-semibold">Demo Product</th>
              <th className="py-3 px-4 font-semibold">Category &amp; City</th>
              <th className="py-3 px-4 font-semibold">Price</th>
              <th className="py-3 px-4 font-semibold">Visibility</th>
              <th className="py-3 px-4 font-semibold text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredDemos.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-10 text-center text-slate-500">
                  {demoAds.length === 0
                    ? 'No demo listings found in database. Click "Populate 100 Demo Ads" to seed them.'
                    : 'No demo listings match your search filter.'}
                </td>
              </tr>
            ) : (
              filteredDemos.map((demo) => (
                <tr key={demo.id} className="hover:bg-slate-50/70">
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-3">
                      <img
                        src={demo.images?.[0]}
                        alt=""
                        className="w-12 h-10 rounded object-cover border border-slate-200 shrink-0 bg-slate-100"
                      />
                      <div className="min-w-0 max-w-xs">
                        <p className="font-semibold text-slate-900 truncate">{demo.title}</p>
                        <p className="text-[11px] text-amber-800 font-semibold truncate">
                          Demo Listing · {demo.condition}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-4 text-slate-700">
                    <p className="font-medium">{demo.categoryName}</p>
                    <p className="text-[11px] text-slate-500">
                      {demo.city}, {demo.area}
                    </p>
                  </td>
                  <td className="py-3 px-4 font-semibold tabular-nums text-slate-900">{formatPKR(demo.price)}</td>
                  <td className="py-3 px-4">
                    <span
                      className={`font-semibold uppercase ${
                        demo.isActive !== false ? 'text-emerald-700' : 'text-slate-400'
                      }`}
                    >
                      {demo.isActive !== false ? 'Active' : 'Hidden'}
                    </span>
                    {demo.featured && <span className="ml-1.5 text-amber-700 font-semibold">· Featured</span>}
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setConvertTarget(demo);
                          setVerifiedSellerName('');
                          setVerifiedPhone(siteSettings.supportPhone || '03312268497');
                          setConvertFeatured(Boolean(demo.featured));
                        }}
                        title="Verify and convert to a real live advertisement"
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-emerald-700 hover:bg-emerald-800 text-white font-semibold"
                      >
                        <ArrowUpRight className="w-3.5 h-3.5" />
                        <span>Convert to Real</span>
                      </button>

                      <button
                        type="button"
                        onClick={async () => {
                          await adminUpdateDemoAd(adminUid, adminName, demo.id, {
                            featured: !demo.featured,
                          });
                          notify(demo.featured ? 'Removed from Featured.' : 'Marked as Featured.', 'success');
                        }}
                        title="Toggle Featured"
                        className={`p-1.5 rounded-md border ${
                          demo.featured ? 'border-amber-400 bg-amber-50 text-amber-700' : 'border-slate-200 text-slate-500'
                        }`}
                      >
                        <Star className="w-3.5 h-3.5" />
                      </button>

                      <button
                        type="button"
                        onClick={async () => {
                          const next = demo.isActive === false;
                          await adminUpdateDemoAd(adminUid, adminName, demo.id, { isActive: next });
                          notify(next ? 'Demo listing activated.' : 'Demo listing hidden.', 'info');
                        }}
                        title={demo.isActive !== false ? 'Hide Demo Listing' : 'Show Demo Listing'}
                        className="p-1.5 rounded-md border border-slate-200 text-slate-600 hover:bg-slate-100"
                      >
                        {demo.isActive !== false ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                      </button>

                      <button
                        type="button"
                        onClick={() => openEditModal(demo)}
                        title="Edit Demo Listing"
                        className="p-1.5 rounded-md border border-slate-200 text-slate-600 hover:bg-slate-100"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>

                      <button
                        type="button"
                        onClick={async () => {
                          await adminDeleteDemoAd(adminUid, adminName, demo.id);
                          notify('Demo listing deleted.', 'info');
                        }}
                        title="Delete Demo Listing"
                        className="p-1.5 rounded-md border border-rose-200 text-rose-700 hover:bg-rose-50"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Add / Edit Demo Listing Modal */}
      {formOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveDemo}
            className="bg-white border border-slate-200 rounded-2xl p-6 max-w-2xl w-full space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  {editingDemo ? 'Edit Demo Listing' : 'Add New Demo Listing'}
                </h3>
                <p className="text-xs text-slate-500">
                  Saved in <code className="text-slate-700">/demo_ads</code> with a clearly visible Demo Listing label.
                </p>
              </div>
              <button type="button" onClick={() => setFormOpen(false)} className="p-1.5 rounded-lg hover:bg-slate-100">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Title *</label>
                <input
                  type="text"
                  required
                  minLength={3}
                  maxLength={120}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Honda Civic RS 2023 — Pearl White"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Demo Seller Label</label>
                <input
                  type="text"
                  maxLength={80}
                  value={sellerLabel}
                  onChange={(e) => setSellerLabel(e.target.value)}
                  placeholder="Demo Showcase Seller"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Category *</label>
                <select
                  value={categoryId}
                  onChange={(e) => {
                    const nextId = e.target.value;
                    setCategoryId(nextId);
                    const found = activeCategories.find((c) => c.id === nextId);
                    setSubcategory(found?.subcategories?.[0] || 'General');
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
                <label className="block text-xs font-semibold text-slate-700 mb-1">Subcategory</label>
                <select
                  value={subcategory}
                  onChange={(e) => setSubcategory(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                >
                  {(selectedCatObj.subcategories?.length ? selectedCatObj.subcategories : ['General']).map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Price (PKR) *</label>
                <input
                  type="number"
                  required
                  min={0}
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder="150000"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg tabular-nums"
                />
              </div>
            </div>

            <CategorySpecsFields
              categoryId={selectedCatObj.id}
              subcategory={subcategory}
              details={details}
              onChange={setDetails}
            />

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">City *</label>
                <select
                  value={city}
                  onChange={(e) => {
                    const nextCity = e.target.value;
                    setCity(nextCity);
                    const found = PAKISTAN_CITIES.find((c) => c.name === nextCity);
                    setArea(found?.areas?.[0] || 'Main City');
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
                <label className="block text-xs font-semibold text-slate-700 mb-1">Area</label>
                <select
                  value={area}
                  onChange={(e) => setArea(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                >
                  {(selectedCityObj.areas?.length ? selectedCityObj.areas : ['Main City']).map((a) => (
                    <option key={a} value={a}>
                      {a}
                    </option>
                  ))}
                </select>
              </div>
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
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Description *</label>
              <textarea
                rows={3}
                required
                minLength={10}
                maxLength={4000}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Write realistic sample product description..."
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>

            {/* HD Image Preset / Upload / URL */}
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-slate-700">HD Product Photos *</label>
              <div className="flex flex-wrap gap-2">
                <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700 cursor-pointer">
                  {uploadingImg ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ImagePlus className="w-3.5 h-3.5" />}
                  <span>{uploadingImg ? 'Uploading...' : 'Upload Photo'}</span>
                  <input type="file" accept="image/*" multiple disabled={uploadingImg} onChange={handleImageUpload} className="sr-only" />
                </label>

                <select
                  defaultValue=""
                  onChange={(e) => {
                    const url = e.target.value;
                    if (!url) return;
                    setImages((prev) =>
                      prev.includes(url) || prev.length >= FIELD_LIMITS.AD_IMAGES_MAX ? prev : [...prev, url]
                    );
                    e.target.value = '';
                  }}
                  className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                >
                  <option value="">+ Pick HD Preset Photo...</option>
                  {PRESET_IMAGE_OPTIONS.map((p) => (
                    <option key={p.url} value={p.url}>
                      {p.label}
                    </option>
                  ))}
                </select>

                <input
                  type="text"
                  value={imageUrlInput}
                  onChange={(e) => setImageUrlInput(e.target.value)}
                  placeholder="Or paste https:// image URL"
                  className="flex-1 min-w-[160px] px-3 py-2 text-xs border border-slate-300 rounded-lg"
                />
                <button
                  type="button"
                  onClick={() => {
                    const clean = imageUrlInput.trim();
                    if (!/^https?:\/\//i.test(clean) && !clean.startsWith('/')) {
                      notify('Enter a valid image URL.', 'error');
                      return;
                    }
                    if (images.length < FIELD_LIMITS.AD_IMAGES_MAX) {
                      setImages((prev) => [...prev, clean]);
                      setImageUrlInput('');
                    }
                  }}
                  className="px-3 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Add URL
                </button>
              </div>

              {images.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {images.map((img, i) => (
                    <div key={`${img}_${i}`} className="relative w-20 h-16 rounded-lg overflow-hidden border border-slate-200">
                      <img src={img} alt="" className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() => setImages((prev) => prev.filter((_, idx) => idx !== i))}
                        className="absolute top-1 right-1 p-1 rounded-full bg-slate-900/80 text-white"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-5 pt-1 text-xs font-medium text-slate-700">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={negotiable}
                  onChange={(e) => setNegotiable(e.target.checked)}
                  className="rounded border-slate-300 text-emerald-700"
                />
                <span>Negotiable</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={featured}
                  onChange={(e) => setFeatured(e.target.checked)}
                  className="rounded border-slate-300 text-emerald-700"
                />
                <span>Featured</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="rounded border-slate-300 text-emerald-700"
                />
                <span>Active &amp; Publicly Visible</span>
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingForm || uploadingImg}
                className="px-5 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold disabled:opacity-60"
              >
                {savingForm ? 'Saving...' : editingDemo ? 'Save Changes' : 'Create Demo Listing'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Convert Demo Listing -> Verified Real Listing Modal */}
      {convertTarget && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleConfirmConvert}
            className="bg-white border border-slate-200 rounded-2xl p-6 max-w-md w-full space-y-4"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0" />
                <h3 className="text-base font-bold text-slate-900">Convert Demo to Verified Real Ad</h3>
              </div>
              <button type="button" onClick={() => setConvertTarget(null)} className="p-1 rounded-lg hover:bg-slate-100">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1">
              <p className="font-bold text-slate-900">{convertTarget.title}</p>
              <p className="text-slate-600 tabular-nums">
                {formatPKR(convertTarget.price)} · {convertTarget.city}, {convertTarget.area}
              </p>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              This removes the &ldquo;Demo Listing&rdquo; label, publishes the item into live verified advertisements with real
              contact buttons, and removes it from <code className="text-slate-800">/demo_ads</code>.
            </p>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Verified Seller Name *</label>
              <input
                type="text"
                required
                minLength={2}
                maxLength={80}
                value={verifiedSellerName}
                onChange={(e) => setVerifiedSellerName(e.target.value)}
                placeholder="e.g., Bilal Motors Karachi"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Verified Seller Phone *</label>
              <input
                type="tel"
                required
                minLength={7}
                maxLength={25}
                value={verifiedPhone}
                onChange={(e) => setVerifiedPhone(e.target.value)}
                placeholder="03001234567"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>

            <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={convertFeatured}
                onChange={(e) => setConvertFeatured(e.target.checked)}
                className="rounded border-slate-300 text-emerald-700"
              />
              <span>Publish as Featured Real Listing</span>
            </label>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setConvertTarget(null)}
                className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={converting}
                className="px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold disabled:opacity-60"
              >
                {converting ? 'Converting...' : 'Verify & Publish Live'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
