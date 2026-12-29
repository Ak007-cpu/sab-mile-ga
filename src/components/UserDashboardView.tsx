import { useEffect, useMemo, useState } from 'react';
import { updatePassword } from 'firebase/auth';
import {
  Camera,
  CheckCircle2,
  Edit3,
  Eye,
  Heart,
  KeyRound,
  LogOut,
  Package,
  Plus,
  Trash2,
  User as UserIcon,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { PAKISTAN_CITIES } from '../data/categoriesAndCities';
import { formatPKR, formatTimeAgo } from '../i18n/translations';
import { uploadMarketplaceMedia } from '../lib/mediaUpload';
import {
  adminModerateAd,
  deleteAdvertisement,
  markAdAsSold,
  subscribeUserAds,
  updateUserProfile,
} from '../services/marketplaceService';
import type { AdStatus, Advertisement } from '../types/marketplace';
import { AdCard } from './AdCard';
import { ShareAdBar } from './ShareAdBar';

type DashTab = 'ads' | 'favorites' | 'profile' | 'password';

export function UserDashboardView() {
  const {
    authReady,
    firebaseUser,
    userProfile,
    userPrivate,
    isAdmin,
    allVisibleAds,
    favoriteIds,
    openAuthModal,
    navigate,
    handleLogout,
    refreshProfile,
    notify,
    t,
  } = useApp();

  const [tab, setTab] = useState<DashTab>('ads');
  const [statusFilter, setStatusFilter] = useState<'all' | AdStatus>('all');
  const [myAds, setMyAds] = useState<Advertisement[]>([]);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [justPosted, setJustPosted] = useState<{ id: string; title: string; status: string } | null>(() => {
    try {
      const raw = window.sessionStorage.getItem('smg_just_posted');
      if (raw) {
        window.sessionStorage.removeItem('smg_just_posted');
        return JSON.parse(raw) as { id: string; title: string; status: string };
      }
    } catch {
      // ignore storage read error
    }
    return null;
  });

  // Profile state
  const [displayName, setDisplayName] = useState(userProfile?.displayName || '');
  const [city, setCity] = useState(userProfile?.city || 'Karachi');
  const [area, setArea] = useState(userProfile?.area || '');
  const [phone, setPhone] = useState(userPrivate?.phone || '');
  const [photoURL, setPhotoURL] = useState(userProfile?.photoURL || '');
  const [savingProfile, setSavingProfile] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  // Password state
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [updatingPass, setUpdatingPass] = useState(false);

  const uid = firebaseUser?.uid;

  useEffect(() => {
    if (userProfile) {
      setDisplayName(userProfile.displayName || '');
      setCity(userProfile.city || 'Karachi');
      setArea(userProfile.area || '');
      setPhotoURL(userProfile.photoURL || '');
    }
    if (userPrivate) {
      setPhone(userPrivate.phone || '');
    }
  }, [userProfile, userPrivate]);

  useEffect(() => {
    if (!authReady || !uid) {
      setMyAds([]);
      return;
    }
    const unsub = subscribeUserAds(uid, (list) => {
      const sorted = [...list].sort((a, b) => {
        const aTime = (a.createdAt as { toMillis?: () => number })?.toMillis?.() ?? 0;
        const bTime = (b.createdAt as { toMillis?: () => number })?.toMillis?.() ?? 0;
        return bTime - aTime;
      });
      setMyAds(sorted);
    });
    return unsub;
  }, [authReady, uid]);

  const filteredMyAds = useMemo(() => {
    if (statusFilter === 'all') return myAds;
    return myAds.filter((a) => a.status === statusFilter);
  }, [myAds, statusFilter]);

  const savedAdsList = useMemo(() => {
    return allVisibleAds.filter((ad) => favoriteIds.includes(ad.id));
  }, [allVisibleAds, favoriteIds]);

  const counts = useMemo(() => {
    return {
      all: myAds.length,
      pending: myAds.filter((a) => a.status === 'pending').length,
      approved: myAds.filter((a) => a.status === 'approved').length,
      rejected: myAds.filter((a) => a.status === 'rejected').length,
      sold: myAds.filter((a) => a.status === 'sold').length,
    };
  }, [myAds]);

  if (!firebaseUser || !userProfile) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center">
        <div className="bg-white border border-slate-200 rounded-2xl p-8 space-y-4">
          <h1 className="text-2xl font-bold text-slate-900">{t('myDashboard')}</h1>
          <p className="text-sm text-slate-600">Sign in to manage your advertisements, saved listings, and profile.</p>
          <button
            type="button"
            onClick={() => openAuthModal('dashboard')}
            className="px-6 py-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold"
          >
            Sign In / Register
          </button>
        </div>
      </div>
    );
  }

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingAvatar(true);
    try {
      const url = await uploadMarketplaceMedia(file, 'avatars');
      setPhotoURL(url);
      await updateUserProfile(firebaseUser.uid, {
        displayName: displayName || userProfile.displayName,
        photoURL: url,
      });
      await refreshProfile();
      notify('Profile photo updated.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Photo upload failed.', 'error');
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await updateUserProfile(firebaseUser.uid, {
        displayName,
        city,
        area,
        phone,
        photoURL,
      });
      await refreshProfile();
      notify('Profile settings saved.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not update profile.', 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      notify('Password must be at least 6 characters.', 'error');
      return;
    }
    if (newPassword !== confirmPassword) {
      notify('Passwords do not match.', 'error');
      return;
    }
    setUpdatingPass(true);
    try {
      await updatePassword(firebaseUser, newPassword);
      setNewPassword('');
      setConfirmPassword('');
      notify('Password updated successfully.', 'success');
    } catch (err) {
      const code = (err as { code?: string })?.code;
      if (code === 'auth/requires-recent-login') {
        notify('For security, please sign out and sign back in before changing your password.', 'error');
      } else {
        notify('Password update applies to Email/Password accounts. Google/OTP users manage credentials via provider.', 'info');
      }
    } finally {
      setUpdatingPass(false);
    }
  };

  const statusTone = (status: AdStatus) => {
    if (status === 'approved') return 'text-emerald-800 bg-emerald-50 border-emerald-200';
    if (status === 'pending') return 'text-amber-800 bg-amber-50 border-amber-200';
    if (status === 'rejected') return 'text-rose-800 bg-rose-50 border-rose-200';
    return 'text-slate-700 bg-slate-100 border-slate-200';
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-slate-200 mb-6">
        <div className="flex items-center gap-4">
          {userProfile.photoURL ? (
            <img
              src={userProfile.photoURL}
              alt={userProfile.displayName}
              referrerPolicy="no-referrer"
              className="w-12 h-12 rounded-full object-cover border border-slate-200"
            />
          ) : (
            <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-800 font-bold text-lg flex items-center justify-center">
              {(userProfile.displayName || 'U').charAt(0).toUpperCase()}
            </div>
          )}
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900">{userProfile.displayName || 'SAB MILE GA Member'}</h1>
            <p className="text-xs text-slate-500">
              {userPrivate?.email || userPrivate?.phone || 'Registered Member'} · Status:{' '}
              <span className={userProfile.status === 'suspended' ? 'text-rose-700 font-semibold' : 'text-emerald-700 font-semibold'}>
                {userProfile.status}
              </span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate('post-ad')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold"
          >
            <Plus className="w-4 h-4" />
            <span>{t('postAd')}</span>
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold"
          >
            <LogOut className="w-4 h-4" />
            <span>{t('logout')}</span>
          </button>
        </div>
      </div>

      {justPosted && (
        <div className="mb-6 bg-emerald-50 border border-emerald-200 rounded-2xl p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-bold text-emerald-950">
                  {justPosted.status === 'approved'
                    ? `"${justPosted.title}" is now live on SAB MILE GA!`
                    : `"${justPosted.title}" was submitted!`}
                </p>
                <p className="text-xs text-emerald-800">
                  {justPosted.status === 'approved'
                    ? 'Your shareable ad link is ready below — share directly to WhatsApp or Facebook.'
                    : 'Your ad link is ready below and will open publicly once approved by Admin.'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => navigate('home')}
                className="px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold"
              >
                View Marketplace
              </button>
              <button
                type="button"
                onClick={() => setJustPosted(null)}
                className="px-2.5 py-1.5 rounded-lg text-xs text-emerald-800 hover:bg-emerald-100"
              >
                Dismiss
              </button>
            </div>
          </div>

          {(() => {
            const matchedAd = myAds.find((a) => a.id === justPosted.id);
            const sharePayload = matchedAd || {
              id: justPosted.id,
              title: justPosted.title,
              price: 0,
              city: '',
              area: '',
            };
            return <ShareAdBar compact ad={sharePayload} />;
          })()}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Sidebar Navigation */}
        <aside className="lg:col-span-3 space-y-1.5">
          <button
            type="button"
            onClick={() => setTab('ads')}
            className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-sm font-semibold transition-colors ${
              tab === 'ads' ? 'bg-emerald-700 text-white' : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            <span className="inline-flex items-center gap-2.5">
              <Package className="w-4 h-4" />
              <span>{t('myAds')}</span>
            </span>
            <span className="text-xs tabular-nums">{counts.all}</span>
          </button>

          <button
            type="button"
            onClick={() => setTab('favorites')}
            className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-sm font-semibold transition-colors ${
              tab === 'favorites' ? 'bg-emerald-700 text-white' : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            <span className="inline-flex items-center gap-2.5">
              <Heart className="w-4 h-4" />
              <span>{t('savedAds')}</span>
            </span>
            <span className="text-xs tabular-nums">{savedAdsList.length}</span>
          </button>

          <button
            type="button"
            onClick={() => setTab('profile')}
            className={`w-full flex items-center gap-2.5 px-4 py-3 rounded-xl text-sm font-semibold transition-colors ${
              tab === 'profile' ? 'bg-emerald-700 text-white' : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            <UserIcon className="w-4 h-4" />
            <span>{t('profileSettings')}</span>
          </button>

          <button
            type="button"
            onClick={() => setTab('password')}
            className={`w-full flex items-center gap-2.5 px-4 py-3 rounded-xl text-sm font-semibold transition-colors ${
              tab === 'password' ? 'bg-emerald-700 text-white' : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            <KeyRound className="w-4 h-4" />
            <span>{t('changePassword')}</span>
          </button>
        </aside>

        {/* Main Workspace */}
        <section className="lg:col-span-9">
          {tab === 'ads' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 rounded-xl w-fit">
                {(
                  [
                    { key: 'all', label: `All (${counts.all})` },
                    { key: 'pending', label: `Pending (${counts.pending})` },
                    { key: 'approved', label: `Approved (${counts.approved})` },
                    { key: 'rejected', label: `Rejected (${counts.rejected})` },
                    { key: 'sold', label: `Sold (${counts.sold})` },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setStatusFilter(item.key)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors tabular-nums ${
                      statusFilter === item.key ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              {filteredMyAds.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-3">
                  <p className="text-sm font-semibold text-slate-900">No advertisements in this view</p>
                  <p className="text-xs text-slate-500">Post a free ad to reach thousands of buyers across Pakistan.</p>
                  <button
                    type="button"
                    onClick={() => navigate('post-ad')}
                    className="px-4 py-2 rounded-lg bg-emerald-700 text-white text-xs font-semibold"
                  >
                    {t('postAd')}
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredMyAds.map((ad) => (
                    <div
                      key={ad.id}
                      className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between"
                    >
                      <div className="flex items-start gap-4 min-w-0 flex-1">
                        <img
                          src={ad.images?.[0]}
                          alt={ad.title}
                          onClick={() => navigate('ad-detail', { ad })}
                          className="w-24 h-20 rounded-lg object-cover border border-slate-200 shrink-0 cursor-pointer"
                        />
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2 mb-1">
                            <span className={`px-2 py-0.5 text-[11px] font-semibold border rounded-md ${statusTone(ad.status || 'pending')}`}>
                              {(ad.status || 'pending').toUpperCase()}
                            </span>
                            <span className="text-xs text-slate-500">
                              {ad.categoryName} · {formatTimeAgo(ad.createdAt)}
                            </span>
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-800 tabular-nums">
                              <Eye className="w-3.5 h-3.5" />
                              <span>{ad.viewsCount || 0} views</span>
                            </span>
                          </div>
                          <h3
                            onClick={() => navigate('ad-detail', { ad })}
                            className="text-sm font-bold text-slate-900 truncate cursor-pointer hover:text-emerald-800"
                          >
                            {ad.title}
                          </h3>
                          <p className="text-sm font-bold text-slate-800 tabular-nums mt-0.5">{formatPKR(ad.price)}</p>
                          {ad.status === 'rejected' && ad.rejectionReason && (
                            <p className="text-xs text-rose-700 mt-1">Reason: {ad.rejectionReason}</p>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <ShareAdBar compact ad={ad} />
                        {ad.status !== 'sold' && (
                          <button
                            type="button"
                            onClick={() => navigate('edit-ad', { ad })}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            <span>{t('editAd')}</span>
                          </button>
                        )}
                        {isAdmin && ad.status === 'pending' && (
                          <button
                            type="button"
                            onClick={async () => {
                              await adminModerateAd(
                                firebaseUser.uid,
                                userProfile.displayName || 'Admin',
                                ad.id,
                                'approved'
                              );
                              notify('Advertisement approved and published live!', 'success');
                            }}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-xs font-semibold text-white"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Approve & Publish</span>
                          </button>
                        )}
                        {ad.status === 'approved' && (
                          <button
                            type="button"
                            onClick={async () => {
                              await markAdAsSold(ad.id);
                              notify('Advertisement marked as Sold.', 'success');
                            }}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-emerald-700 text-xs font-semibold text-emerald-800 hover:bg-emerald-50"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>{t('markAsSold')}</span>
                          </button>
                        )}

                        {confirmDeleteId === ad.id ? (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={async () => {
                                await deleteAdvertisement(ad.id);
                                setConfirmDeleteId(null);
                                notify('Advertisement deleted.', 'info');
                              }}
                              className="px-3 py-1.5 rounded-lg bg-rose-700 text-white text-xs font-semibold"
                            >
                              Confirm Delete
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="px-2 py-1.5 text-xs text-slate-600"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(ad.id)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-rose-200 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>{t('deleteAd')}</span>
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'favorites' && (
            <div className="space-y-4">
              <h2 className="text-lg font-bold text-slate-900">{t('savedAds')}</h2>
              {savedAdsList.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center">
                  <p className="text-sm text-slate-600">You have no saved favorites yet.</p>
                </div>
              ) : (
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
                  {savedAdsList.map((ad) => (
                    <AdCard key={ad.id} ad={ad} />
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'profile' && (
            <form onSubmit={handleSaveProfile} className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5 max-w-xl">
              <h2 className="text-lg font-bold text-slate-900">{t('profileSettings')}</h2>

              <div className="flex items-center gap-4">
                {photoURL ? (
                  <img src={photoURL} alt="Profile" className="w-16 h-16 rounded-full object-cover border border-slate-200" />
                ) : (
                  <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-800 font-bold text-xl flex items-center justify-center">
                    {(displayName || 'U').charAt(0).toUpperCase() || 'U'}
                  </div>
                )}
                <label className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer">
                  <Camera className="w-4 h-4" />
                  <span>{uploadingAvatar ? 'Uploading...' : 'Change Photo'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    disabled={uploadingAvatar}
                    onChange={handleAvatarUpload}
                    className="sr-only"
                  />
                </label>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  maxLength={80}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">City</label>
                  <select
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg"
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
                  <input
                    type="text"
                    maxLength={100}
                    value={area}
                    onChange={(e) => setArea(e.target.value)}
                    placeholder="e.g., Gulberg"
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Phone Number (Private)</label>
                <input
                  type="tel"
                  maxLength={25}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+923001234567"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <button
                type="submit"
                disabled={savingProfile}
                className="px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold disabled:opacity-60"
              >
                {savingProfile ? 'Saving...' : 'Save Profile Settings'}
              </button>
            </form>
          )}

          {tab === 'password' && (
            <form onSubmit={handleChangePassword} className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4 max-w-md">
              <h2 className="text-lg font-bold text-slate-900">{t('changePassword')}</h2>
              <p className="text-xs text-slate-500">
                Available for Email &amp; Password accounts. Enter a new password with at least 6 characters.
              </p>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">New Password</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Confirm New Password</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <button
                type="submit"
                disabled={updatingPass}
                className="px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold disabled:opacity-60"
              >
                {updatingPass ? 'Updating...' : 'Update Password'}
              </button>
            </form>
          )}
        </section>
      </div>
    </div>
  );
}
