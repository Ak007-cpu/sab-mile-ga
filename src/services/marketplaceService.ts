import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import type { AdDetails } from '../data/categorySpecs';
import { build100DemoSeeds } from '../data/demoSeedData';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  BOOTSTRAP_ADMIN_EMAIL,
  FIELD_LIMITS,
  type ActivityLog,
  type AdminRole,
  type Advertisement,
  type Banner,
  type Category,
  type Chat,
  type ChatMessage,
  type DemoAdvertisement,
  type DownloadItem,
  type DownloadPlatform,
  type DownloadType,
  type PaidFeaturedAd,
  type Report,
  type ReportReason,
  type ReportStatus,
  type SiteStat,
  type UserPrivate,
  type UserPublic,
  type UserStatus,
  type WebsiteSettings,
} from '../types/marketplace';

function makeSafeId(prefix: string): string {
  const rand = typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID().replace(/-/g, '').slice(0, 16)
    : Math.random().toString(36).slice(2, 14);
  return `${prefix}_${Date.now()}_${rand}`.slice(0, FIELD_LIMITS.ID_MAX);
}

function clampStr(value: string | undefined, max: number): string {
  return (value ?? '').trim().slice(0, max);
}

function normalizeAd(raw: Partial<Advertisement>, fallbackId: string): Advertisement {
  return {
    id: raw.id || fallbackId,
    ownerId: raw.ownerId || '',
    ownerName: raw.ownerName || 'SAB MILE GA Seller',
    ownerPhoto: raw.ownerPhoto,
    title: raw.title || 'Untitled Advertisement',
    description: raw.description || '',
    categoryId: raw.categoryId || 'other-products',
    categoryName: raw.categoryName || 'Other Products',
    subcategory: raw.subcategory || 'General',
    price: typeof raw.price === 'number' && Number.isFinite(raw.price) ? raw.price : 0,
    negotiable: Boolean(raw.negotiable),
    condition: raw.condition === 'New' ? 'New' : 'Used',
    city: raw.city || 'Pakistan',
    area: raw.area || 'Main City',
    contactPhone: raw.contactPhone || '',
    images: Array.isArray(raw.images) ? raw.images.filter((u): u is string => typeof u === 'string' && u.length > 0) : [],
    videoUrl: raw.videoUrl,
    externalUrl: raw.externalUrl,
    details: raw.details && typeof raw.details === 'object' ? (raw.details as AdDetails) : undefined,
    status: raw.status === 'approved' || raw.status === 'rejected' || raw.status === 'sold' ? raw.status : 'pending',
    featured: Boolean(raw.featured),
    rejectionReason: raw.rejectionReason,
    viewsCount: typeof raw.viewsCount === 'number' ? raw.viewsCount : 0,
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
    isSample: raw.isSample,
    sampleDateLabel: raw.sampleDateLabel,
  };
}

function normalizeCategory(raw: Partial<Category>, fallbackId: string): Category {
  const id = raw.id || fallbackId;
  const name = raw.name || 'Category';
  let subcategories = Array.isArray(raw.subcategories)
    ? raw.subcategories.filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
    : [];
  if (id === 'vehicles') {
    const requiredVehSubs = ['Cars', 'Motorcycles & Bikes'];
    for (const reqSub of requiredVehSubs.reverse()) {
      if (!subcategories.some((s) => s.toLowerCase() === reqSub.toLowerCase())) {
        subcategories = [reqSub, ...subcategories];
      }
    }
  }
  return {
    id,
    name,
    nameUr: raw.nameUr || name,
    iconName: raw.iconName || 'Package',
    subcategories,
    order: typeof raw.order === 'number' && Number.isFinite(raw.order) ? raw.order : 99,
    isActive: raw.isActive !== false,
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
  };
}

// --- User Profile & Admin Verification ---

const inFlightProfileSync = new Map<string, Promise<UserPublic>>();

export async function syncUserProfileOnLogin(
  user: User,
  extra?: { displayName?: string; phone?: string; city?: string }
): Promise<UserPublic> {
  if (!extra) {
    const existingPromise = inFlightProfileSync.get(user.uid);
    if (existingPromise) return existingPromise;
  }

  const runSync = async (): Promise<UserPublic> => {
    const userPath = `users/${user.uid}`;
    const privatePath = `users/${user.uid}/private/info`;

    const resolvedName = clampStr(
      extra?.displayName || user.displayName || user.email?.split('@')[0] || user.phoneNumber || 'SAB MILE GA Member',
      FIELD_LIMITS.DISPLAY_NAME_MAX
    );

    try {
      const userRef = doc(db, 'users', user.uid);
      const snap = await getDoc(userRef);

      if (!snap.exists()) {
        const publicData: UserPublic = {
          uid: user.uid,
          displayName: resolvedName,
          status: 'active',
          adsCount: 0,
          ...(user.photoURL ? { photoURL: clampStr(user.photoURL, FIELD_LIMITS.URL_MAX) } : {}),
          ...(extra?.city ? { city: clampStr(extra.city, FIELD_LIMITS.CITY_MAX) } : {}),
        };
        await setDoc(userRef, {
          ...publicData,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else {
        const existingData = snap.data() as Partial<UserPublic>;
        const updates: Record<string, unknown> = {
          updatedAt: serverTimestamp(),
        };
        if (extra?.displayName || !existingData.displayName) updates.displayName = resolvedName;
        if (user.photoURL && !existingData.photoURL) {
          updates.photoURL = clampStr(user.photoURL, FIELD_LIMITS.URL_MAX);
        }
        await updateDoc(userRef, updates);
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, userPath);
    }

    try {
      const privRef = doc(db, 'users', user.uid, 'private', 'info');
      const privSnap = await getDoc(privRef);
      const resolvedEmail = user.email ? clampStr(user.email, FIELD_LIMITS.EMAIL_MAX) : undefined;
      const resolvedPhone =
        extra?.phone || user.phoneNumber
          ? clampStr(extra?.phone || user.phoneNumber || '', FIELD_LIMITS.PHONE_MAX)
          : undefined;

      if (!privSnap.exists()) {
        await setDoc(privRef, {
          uid: user.uid,
          ...(resolvedEmail ? { email: resolvedEmail } : {}),
          ...(resolvedPhone ? { phone: resolvedPhone } : {}),
          updatedAt: serverTimestamp(),
        });
      } else if (resolvedEmail || resolvedPhone) {
        const privUpdates: Record<string, unknown> = { updatedAt: serverTimestamp() };
        if (resolvedEmail) privUpdates.email = resolvedEmail;
        if (resolvedPhone) privUpdates.phone = resolvedPhone;
        await updateDoc(privRef, privUpdates);
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, privatePath);
    }

    try {
      const latest = await getDoc(doc(db, 'users', user.uid));
      const raw = latest.exists() ? (latest.data() as Partial<UserPublic>) : {};
      return {
        uid: raw.uid || user.uid,
        displayName: raw.displayName || resolvedName,
        status: raw.status === 'suspended' ? 'suspended' : 'active',
        adsCount: typeof raw.adsCount === 'number' ? raw.adsCount : 0,
        ...(raw.photoURL
          ? { photoURL: raw.photoURL }
          : user.photoURL
          ? { photoURL: clampStr(user.photoURL, FIELD_LIMITS.URL_MAX) }
          : {}),
        ...(raw.city ? { city: raw.city } : {}),
        ...(raw.area ? { area: raw.area } : {}),
        createdAt: raw.createdAt,
        updatedAt: raw.updatedAt,
      };
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, userPath);
    }
  };

  const promise = runSync().finally(() => {
    inFlightProfileSync.delete(user.uid);
  });
  if (!extra) {
    inFlightProfileSync.set(user.uid, promise);
  }
  return promise;
}

export async function getUserPrivateInfo(uid: string): Promise<UserPrivate | null> {
  const path = `users/${uid}/private/info`;
  try {
    const snap = await getDoc(doc(db, 'users', uid, 'private', 'info'));
    return snap.exists() ? (snap.data() as UserPrivate) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function updateUserProfile(
  uid: string,
  payload: { displayName: string; photoURL?: string; city?: string; area?: string; phone?: string }
): Promise<void> {
  const userPath = `users/${uid}`;
  try {
    const updates: Record<string, unknown> = {
      displayName: clampStr(payload.displayName, FIELD_LIMITS.DISPLAY_NAME_MAX),
      updatedAt: serverTimestamp(),
    };
    if (payload.photoURL !== undefined) updates.photoURL = clampStr(payload.photoURL, FIELD_LIMITS.URL_MAX);
    if (payload.city !== undefined) updates.city = clampStr(payload.city, FIELD_LIMITS.CITY_MAX);
    if (payload.area !== undefined) updates.area = clampStr(payload.area, FIELD_LIMITS.AREA_MAX);

    await updateDoc(doc(db, 'users', uid), updates);

    if (payload.phone !== undefined) {
      await updateDoc(doc(db, 'users', uid, 'private', 'info'), {
        phone: clampStr(payload.phone, FIELD_LIMITS.PHONE_MAX),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, userPath);
  }
}

export async function checkIsAdmin(user: User): Promise<boolean> {
  if (user.email === BOOTSTRAP_ADMIN_EMAIL && user.emailVerified) {
    return true;
  }
  const path = `admins/${user.uid}`;
  try {
    const snap = await getDoc(doc(db, 'admins', user.uid));
    return snap.exists();
  } catch {
    return false;
  }
}

// --- Public & User Advertisements ---

export function subscribeApprovedAds(
  onData: (ads: Advertisement[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const path = 'ads';
  const q = query(collection(db, path), where('status', '==', 'approved'), limit(120));
  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs.map((d) => normalizeAd(d.data() as Partial<Advertisement>, d.id));
      onData(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) onError(wrapped);
      }
    }
  );
}

export function subscribeUserAds(
  uid: string,
  onData: (ads: Advertisement[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const path = 'ads';
  const q = query(collection(db, path), where('ownerId', '==', uid), limit(100));
  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs.map((d) => normalizeAd(d.data() as Partial<Advertisement>, d.id));
      onData(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) onError(wrapped);
      }
    }
  );
}

export async function createAdvertisement(
  owner: { uid: string; displayName: string; photoURL?: string; isAdmin?: boolean },
  input: {
    title: string;
    description: string;
    categoryId: string;
    categoryName: string;
    subcategory: string;
    price: number;
    negotiable: boolean;
    condition: 'New' | 'Used';
    city: string;
    area: string;
    contactPhone: string;
    images: string[];
    videoUrl?: string;
    externalUrl?: string;
    details?: AdDetails;
    featured?: boolean;
  }
): Promise<Advertisement> {
  const adId = makeSafeId('ad');
  const path = `ads/${adId}`;

  const title = clampStr(input.title, FIELD_LIMITS.AD_TITLE_MAX);
  const description = clampStr(input.description, FIELD_LIMITS.AD_DESC_MAX);
  if (title.length < FIELD_LIMITS.AD_TITLE_MIN) {
    throw new Error('Title must be at least 3 characters.');
  }
  if (description.length < FIELD_LIMITS.AD_DESC_MIN) {
    throw new Error('Description must be at least 10 characters.');
  }
  if (!input.images.length) {
    throw new Error('Please upload at least 1 product photo.');
  }

  const cleanImages = input.images
    .filter((u): u is string => typeof u === 'string' && u.trim().length > 0)
    .slice(0, FIELD_LIMITS.AD_IMAGES_MAX)
    .map((u) => clampStr(u, FIELD_LIMITS.URL_MAX));
  if (!cleanImages.length) {
    throw new Error('Please upload at least 1 product photo.');
  }

  const rawCategoryId = clampStr(input.categoryId, 64);
  const safeCategoryId = FIELD_LIMITS.ID_REGEX.test(rawCategoryId) ? rawCategoryId : 'other-products';
  const safeCategoryName = clampStr(input.categoryName, 80);
  const safeSubcategory = clampStr(input.subcategory, 80);
  const safeCity = clampStr(input.city, FIELD_LIMITS.CITY_MAX);
  const safeArea = clampStr(input.area, FIELD_LIMITS.AREA_MAX);
  const safeOwnerName = clampStr(owner.displayName, FIELD_LIMITS.DISPLAY_NAME_MAX) || 'SAB MILE GA Member';
  const desiredStatus = owner.isAdmin ? 'approved' : 'pending';
  const trimmedExtUrl = clampStr(input.externalUrl, FIELD_LIMITS.URL_MAX);

  const payload: Record<string, unknown> = {
    id: adId,
    ownerId: owner.uid,
    ownerName: safeOwnerName,
    title,
    description,
    categoryId: safeCategoryId,
    categoryName: safeCategoryName.length >= 2 ? safeCategoryName : 'Other Products',
    subcategory: safeSubcategory.length >= 1 ? safeSubcategory : 'General',
    price: Math.max(0, Math.min(FIELD_LIMITS.AD_PRICE_MAX, Number(input.price) || 0)),
    negotiable: Boolean(input.negotiable),
    condition: input.condition === 'New' ? 'New' : 'Used',
    city: safeCity.length >= 2 ? safeCity : 'Karachi',
    area: safeArea.length >= 2 ? safeArea : 'Main City',
    contactPhone: clampStr(input.contactPhone, FIELD_LIMITS.PHONE_MAX),
    images: cleanImages,
    status: desiredStatus,
    featured: Boolean(owner.isAdmin && input.featured),
    viewsCount: 0,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (owner.photoURL?.trim()) payload.ownerPhoto = clampStr(owner.photoURL, FIELD_LIMITS.URL_MAX);
  if (input.videoUrl?.trim()) payload.videoUrl = clampStr(input.videoUrl, FIELD_LIMITS.URL_MAX);
  if (input.details && Object.keys(input.details).length > 0) {
    payload.details = input.details;
  }
  if (owner.isAdmin && /^https?:\/\//i.test(trimmedExtUrl)) {
    payload.externalUrl = trimmedExtUrl;
  }

  try {
    await setDoc(doc(db, 'ads', adId), payload);
    await logActivity(
      owner.uid,
      safeOwnerName,
      desiredStatus === 'approved' ? 'ad_published_admin' : 'ad_submitted',
      'ad',
      adId,
      desiredStatus === 'approved' ? `Published ad "${title}" directly` : `Submitted ad "${title}" for approval`
    );
    return payload as unknown as Advertisement;
  } catch (error) {
    if (desiredStatus === 'approved') {
      try {
        const fallbackPayload = { ...payload, status: 'pending' };
        await setDoc(doc(db, 'ads', adId), fallbackPayload);
        await logActivity(owner.uid, safeOwnerName, 'ad_submitted', 'ad', adId, `Submitted ad "${title}" for approval`);
        return fallbackPayload as unknown as Advertisement;
      } catch (fallbackError) {
        handleFirestoreError(fallbackError, OperationType.CREATE, path);
      }
    }
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateAdvertisementByOwner(
  adId: string,
  input: {
    title: string;
    description: string;
    categoryId: string;
    categoryName: string;
    subcategory: string;
    price: number;
    negotiable: boolean;
    condition: 'New' | 'Used';
    city: string;
    area: string;
    contactPhone: string;
    images: string[];
    videoUrl?: string;
    details?: AdDetails;
  }
): Promise<void> {
  const path = `ads/${adId}`;
  const cleanImages = input.images.slice(0, FIELD_LIMITS.AD_IMAGES_MAX).map((u) => clampStr(u, FIELD_LIMITS.URL_MAX));

  const updates: Record<string, unknown> = {
    title: clampStr(input.title, FIELD_LIMITS.AD_TITLE_MAX),
    description: clampStr(input.description, FIELD_LIMITS.AD_DESC_MAX),
    categoryId: clampStr(input.categoryId, 64),
    categoryName: clampStr(input.categoryName, 80),
    subcategory: clampStr(input.subcategory, 80),
    price: Math.max(0, Math.min(FIELD_LIMITS.AD_PRICE_MAX, Number(input.price) || 0)),
    negotiable: Boolean(input.negotiable),
    condition: input.condition,
    city: clampStr(input.city, FIELD_LIMITS.CITY_MAX),
    area: clampStr(input.area, FIELD_LIMITS.AREA_MAX),
    contactPhone: clampStr(input.contactPhone, FIELD_LIMITS.PHONE_MAX),
    images: cleanImages,
    status: 'pending',
    updatedAt: serverTimestamp(),
  };

  if (input.videoUrl?.trim()) {
    updates.videoUrl = clampStr(input.videoUrl, FIELD_LIMITS.URL_MAX);
  } else {
    updates.videoUrl = deleteField();
  }

  if (input.details && Object.keys(input.details).length > 0) {
    updates.details = input.details;
  } else {
    updates.details = deleteField();
  }

  try {
    await updateDoc(doc(db, 'ads', adId), updates);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function markAdAsSold(adId: string): Promise<void> {
  const path = `ads/${adId}`;
  try {
    await updateDoc(doc(db, 'ads', adId), {
      status: 'sold',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteAdvertisement(adId: string): Promise<void> {
  const path = `ads/${adId}`;
  try {
    await deleteDoc(doc(db, 'ads', adId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Favorites ---

export function subscribeFavorites(
  uid: string,
  onData: (adIds: string[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const path = `users/${uid}/favorites`;
  const q = query(collection(db, 'users', uid, 'favorites'), limit(200));
  return onSnapshot(
    q,
    (snapshot) => {
      onData(snapshot.docs.map((d) => d.id));
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) onError(wrapped);
      }
    }
  );
}

export async function toggleFavoriteAd(uid: string, adId: string, isCurrentlyFav: boolean): Promise<void> {
  const path = `users/${uid}/favorites/${adId}`;
  try {
    const ref = doc(db, 'users', uid, 'favorites', adId);
    if (isCurrentlyFav) {
      await deleteDoc(ref);
    } else {
      await setDoc(ref, {
        adId,
        userId: uid,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// --- Buyer-Seller Real-Time Chat ---

export async function getOrCreateChatThread(
  buyer: { uid: string; displayName: string },
  ad: Advertisement
): Promise<string> {
  const chatId = `${ad.id}_${buyer.uid}`.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, FIELD_LIMITS.ID_MAX);
  const path = `chats/${chatId}`;
  try {
    const ref = doc(db, 'chats', chatId);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        id: chatId,
        adId: ad.id,
        adTitle: clampStr(ad.title, FIELD_LIMITS.AD_TITLE_MAX),
        adImage: clampStr(ad.images[0] || '', FIELD_LIMITS.URL_MAX),
        adPrice: ad.price,
        buyerId: buyer.uid,
        buyerName: clampStr(buyer.displayName, FIELD_LIMITS.DISPLAY_NAME_MAX),
        sellerId: ad.ownerId,
        sellerName: clampStr(ad.ownerName, FIELD_LIMITS.DISPLAY_NAME_MAX),
        lastMessage: 'Started conversation',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return chatId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function sendChatMessage(
  chatId: string,
  sender: { uid: string; displayName: string },
  text: string
): Promise<void> {
  const cleanText = clampStr(text, FIELD_LIMITS.CHAT_MESSAGE_MAX);
  if (!cleanText) return;
  const msgId = makeSafeId('msg');
  const msgPath = `chats/${chatId}/messages/${msgId}`;
  try {
    await setDoc(doc(db, 'chats', chatId, 'messages', msgId), {
      id: msgId,
      senderId: sender.uid,
      senderName: clampStr(sender.displayName, FIELD_LIMITS.DISPLAY_NAME_MAX),
      text: cleanText,
      createdAt: serverTimestamp(),
    });
    await updateDoc(doc(db, 'chats', chatId), {
      lastMessage: cleanText,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, msgPath);
  }
}

export function subscribeUserChats(
  uid: string,
  onData: (chats: Chat[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const path = 'chats';
  const qBuyer = query(collection(db, path), where('buyerId', '==', uid), limit(50));
  const qSeller = query(collection(db, path), where('sellerId', '==', uid), limit(50));

  let buyerChats: Chat[] = [];
  let sellerChats: Chat[] = [];

  const emit = () => {
    const merged = new Map<string, Chat>();
    for (const c of [...buyerChats, ...sellerChats]) {
      merged.set(c.id, c);
    }
    onData(Array.from(merged.values()));
  };

  const unsub1 = onSnapshot(
    qBuyer,
    (snap) => {
      buyerChats = snap.docs.map((d) => d.data() as Chat);
      emit();
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) onError(wrapped);
      }
    }
  );

  const unsub2 = onSnapshot(
    qSeller,
    (snap) => {
      sellerChats = snap.docs.map((d) => d.data() as Chat);
      emit();
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) onError(wrapped);
      }
    }
  );

  return () => {
    unsub1();
    unsub2();
  };
}

export function subscribeChatMessages(
  chatId: string,
  onData: (msgs: ChatMessage[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const path = `chats/${chatId}/messages`;
  const q = query(collection(db, 'chats', chatId, 'messages'), orderBy('createdAt', 'asc'), limit(150));
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => d.data() as ChatMessage));
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) onError(wrapped);
      }
    }
  );
}

// --- Reports ---

export async function submitAdReport(
  reporter: { uid: string; displayName: string },
  ad: Advertisement,
  reason: ReportReason,
  details?: string
): Promise<void> {
  const reportId = makeSafeId('rep');
  const path = `reports/${reportId}`;
  try {
    await setDoc(doc(db, 'reports', reportId), {
      id: reportId,
      adId: ad.id,
      adTitle: clampStr(ad.title, FIELD_LIMITS.AD_TITLE_MAX),
      reporterId: reporter.uid,
      reporterName: clampStr(reporter.displayName, FIELD_LIMITS.DISPLAY_NAME_MAX),
      reason,
      ...(details?.trim() ? { details: clampStr(details, FIELD_LIMITS.REPORT_DETAILS_MAX) } : {}),
      status: 'open',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await logActivity(reporter.uid, reporter.displayName, 'ad_reported', 'ad', ad.id, `Reported ad "${ad.title}" (${reason})`);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

// --- Categories, Banners & Website Settings ---

export function subscribeCategories(onData: (cats: Category[]) => void): Unsubscribe {
  const q = query(collection(db, 'categories'), where('isActive', '==', true), limit(50));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs
        .map((d) => normalizeCategory(d.data() as Partial<Category>, d.id))
        .sort((a, b) => a.order - b.order);
      onData(list);
    },
    () => {
      // Public fallback handles empty/unseeded state gracefully
      onData([]);
    }
  );
}

export function subscribeBanners(onData: (banners: Banner[]) => void): Unsubscribe {
  const q = query(collection(db, 'banners'), where('isActive', '==', true), limit(20));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs.map((d) => d.data() as Banner).sort((a, b) => a.order - b.order);
      onData(list);
    },
    () => {
      onData([]);
    }
  );
}

export async function fetchWebsiteSettings(): Promise<WebsiteSettings | null> {
  try {
    const snap = await getDoc(doc(db, 'settings', 'site'));
    return snap.exists() ? (snap.data() as WebsiteSettings) : null;
  } catch {
    return null;
  }
}

export function subscribeWebsiteSettings(onData: (settings: WebsiteSettings) => void): Unsubscribe {
  return onSnapshot(
    doc(db, 'settings', 'site'),
    (snap) => {
      if (snap.exists()) {
        onData(snap.data() as WebsiteSettings);
      }
    },
    () => {
      // keep defaults if settings doc does not exist yet
    }
  );
}

// --- Admin Operations ---

export function subscribeAllAdsAdmin(
  onData: (ads: Advertisement[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const path = 'ads';
  const q = query(collection(db, path), limit(250));
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => normalizeAd(d.data() as Partial<Advertisement>, d.id)));
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) onError(wrapped);
      }
    }
  );
}

export async function adminModerateAd(
  adminUid: string,
  adminName: string,
  adId: string,
  status: 'approved' | 'rejected' | 'pending' | 'sold',
  rejectionReason?: string
): Promise<void> {
  const path = `ads/${adId}`;
  try {
    const updates: Record<string, unknown> = {
      status,
      updatedAt: serverTimestamp(),
    };
    if (status === 'rejected' && rejectionReason?.trim()) {
      updates.rejectionReason = clampStr(rejectionReason, FIELD_LIMITS.REJECTION_REASON_MAX);
    }
    await updateDoc(doc(db, 'ads', adId), updates);
    await logActivity(adminUid, adminName, `ad_${status}`, 'ad', adId, `Marked ad ${adId} as ${status}`);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function adminUpdateAdFull(
  adminUid: string,
  adminName: string,
  adId: string,
  updates: Partial<Advertisement>
): Promise<void> {
  const path = `ads/${adId}`;
  try {
    await updateDoc(doc(db, 'ads', adId), {
      ...updates,
      updatedAt: serverTimestamp(),
    });
    await logActivity(adminUid, adminName, 'ad_edited_by_admin', 'ad', adId, `Updated ad ${adId}`);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function adminToggleFeatured(adId: string, featured: boolean): Promise<void> {
  const path = `ads/${adId}`;
  try {
    await updateDoc(doc(db, 'ads', adId), {
      featured,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function subscribeAllUsersAdmin(
  onData: (users: UserPublic[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const path = 'users';
  const q = query(collection(db, path), limit(250));
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => d.data() as UserPublic));
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) onError(wrapped);
      }
    }
  );
}

export async function adminSetUserStatus(
  adminUid: string,
  adminName: string,
  targetUid: string,
  status: UserStatus
): Promise<void> {
  const path = `users/${targetUid}`;
  try {
    await updateDoc(doc(db, 'users', targetUid), {
      status,
      updatedAt: serverTimestamp(),
    });
    await logActivity(adminUid, adminName, `user_${status}`, 'user', targetUid, `Set user ${targetUid} status to ${status}`);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function subscribeAllCategoriesAdmin(onData: (cats: Category[]) => void): Unsubscribe {
  const q = query(collection(db, 'categories'), limit(100));
  return onSnapshot(q, (snap) => {
    onData(
      snap.docs
        .map((d) => normalizeCategory(d.data() as Partial<Category>, d.id))
        .sort((a, b) => a.order - b.order)
    );
  });
}

export async function adminSaveCategory(cat: Omit<Category, 'createdAt' | 'updatedAt'>, isNew: boolean): Promise<void> {
  const path = `categories/${cat.id}`;
  try {
    if (isNew) {
      await setDoc(doc(db, 'categories', cat.id), {
        ...cat,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'categories', cat.id), {
        ...cat,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function adminDeleteCategory(categoryId: string): Promise<void> {
  const path = `categories/${categoryId}`;
  try {
    await deleteDoc(doc(db, 'categories', categoryId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribeReportsAdmin(onData: (reports: Report[]) => void): Unsubscribe {
  const q = query(collection(db, 'reports'), limit(200));
  return onSnapshot(q, (snap) => {
    onData(snap.docs.map((d) => d.data() as Report));
  });
}

export async function adminUpdateReport(reportId: string, status: ReportStatus, adminNotes?: string): Promise<void> {
  const path = `reports/${reportId}`;
  try {
    await updateDoc(doc(db, 'reports', reportId), {
      status,
      ...(adminNotes !== undefined ? { adminNotes: clampStr(adminNotes, 500) } : {}),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function subscribeAllBannersAdmin(onData: (banners: Banner[]) => void): Unsubscribe {
  const q = query(collection(db, 'banners'), limit(50));
  return onSnapshot(q, (snap) => {
    onData(snap.docs.map((d) => d.data() as Banner).sort((a, b) => a.order - b.order));
  });
}

export async function adminSaveBanner(banner: Omit<Banner, 'createdAt' | 'updatedAt'>, isNew: boolean): Promise<void> {
  const path = `banners/${banner.id}`;
  const cleanBanner: Record<string, unknown> = {
    id: banner.id,
    title: clampStr(banner.title, 120),
    titleUr: clampStr(banner.titleUr || banner.title, 140),
    subtitle: clampStr(banner.subtitle, 240),
    subtitleUr: clampStr(banner.subtitleUr || banner.subtitle, 260),
    ctaText: clampStr(banner.ctaText || 'Browse Ads', 50),
    ctaTextUr: clampStr(banner.ctaTextUr || 'اشتہارات دیکھیں', 60),
    isActive: Boolean(banner.isActive),
    order: Number(banner.order) || 1,
  };
  if (banner.targetCategory?.trim()) {
    cleanBanner.targetCategory = clampStr(banner.targetCategory, 64);
  }
  if (banner.imageUrl?.trim()) {
    cleanBanner.imageUrl = clampStr(banner.imageUrl, FIELD_LIMITS.URL_MAX);
  }
  const cleanExt = clampStr(banner.externalUrl, FIELD_LIMITS.URL_MAX);
  if (/^https?:\/\//i.test(cleanExt)) {
    cleanBanner.externalUrl = cleanExt;
  }

  try {
    if (isNew) {
      await setDoc(doc(db, 'banners', banner.id), {
        ...cleanBanner,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'banners', banner.id), {
        ...cleanBanner,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function adminDeleteBanner(bannerId: string): Promise<void> {
  const path = `banners/${bannerId}`;
  try {
    await deleteDoc(doc(db, 'banners', bannerId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function adminSaveWebsiteSettings(settings: Omit<WebsiteSettings, 'updatedAt'>): Promise<void> {
  const path = 'settings/site';
  try {
    await setDoc(
      doc(db, 'settings', 'site'),
      {
        ...settings,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function incrementAdViewCount(ad: Advertisement): Promise<boolean> {
  if (!ad?.id || ad.isDemo || ad.isSample) return false;
  if (!ad.isPaidFeatured && ad.status !== 'approved') return false;
  if (typeof window !== 'undefined') {
    try {
      const storageKey = 'smg_viewed_ads';
      const raw = window.sessionStorage.getItem(storageKey);
      const seen: string[] = raw ? JSON.parse(raw) : [];
      if (Array.isArray(seen) && seen.includes(ad.id)) return false;
      const next = [...(Array.isArray(seen) ? seen : []), ad.id].slice(-200);
      window.sessionStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      // ignore storage quota / privacy mode errors
    }
  }
  const col = ad.isPaidFeatured ? 'paid_featured_ads' : 'ads';
  try {
    await updateDoc(doc(db, col, ad.id), {
      viewsCount: increment(1),
      updatedAt: serverTimestamp(),
    });
    return true;
  } catch {
    return false;
  }
}

export function subscribeActivityAdmin(onData: (logs: ActivityLog[]) => void): Unsubscribe {
  const q = query(collection(db, 'activity'), orderBy('createdAt', 'desc'), limit(60));
  return onSnapshot(q, (snap) => {
    onData(snap.docs.map((d) => d.data() as ActivityLog));
  });
}

export async function logActivity(
  actorId: string,
  actorName: string,
  action: string,
  targetType: string,
  targetId: string,
  summary: string
): Promise<void> {
  const id = makeSafeId('act');
  try {
    await setDoc(doc(db, 'activity', id), {
      id,
      actorId,
      actorName: clampStr(actorName, FIELD_LIMITS.DISPLAY_NAME_MAX),
      action: clampStr(action, 60),
      targetType: clampStr(targetType, 40),
      targetId: clampStr(targetId, 128),
      summary: clampStr(summary, 240),
      createdAt: serverTimestamp(),
    });
  } catch {
    // Non-fatal audit log
  }
}

export async function listAdmins(): Promise<AdminRole[]> {
  try {
    const snap = await getDocs(query(collection(db, 'admins'), limit(50)));
    return snap.docs.map((d) => d.data() as AdminRole);
  } catch {
    return [];
  }
}

export async function grantAdminRole(uid: string, email: string, role: 'super_admin' | 'moderator'): Promise<void> {
  const path = `admins/${uid}`;
  try {
    await setDoc(doc(db, 'admins', uid), {
      uid,
      email: clampStr(email, FIELD_LIMITS.EMAIL_MAX),
      role,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function revokeAdminRole(uid: string): Promise<void> {
  const path = `admins/${uid}`;
  try {
    await deleteDoc(doc(db, 'admins', uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Visitor Counter Tracking & Admin Analytics ---

export function getPakistanDateKey(date: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Karachi',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const year = parts.find((p) => p.type === 'year')?.value || '2026';
  const month = parts.find((p) => p.type === 'month')?.value || '01';
  const day = parts.find((p) => p.type === 'day')?.value || '01';
  return `${year}-${month}-${day}`;
}

export async function recordSiteVisit(): Promise<void> {
  const todayKey = getPakistanDateKey();
  const storageKey = `smg_visit_${todayKey}`;
  try {
    if (typeof window !== 'undefined' && window.sessionStorage.getItem(storageKey)) {
      return;
    }
    if (typeof window !== 'undefined') {
      window.sessionStorage.setItem(storageKey, '1');
    }
  } catch {
    // Ignore sessionStorage restrictions
  }

  try {
    await Promise.all([
      setDoc(
        doc(db, 'site_stats', 'total'),
        {
          id: 'total',
          count: increment(1),
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      ),
      setDoc(
        doc(db, 'site_stats', todayKey),
        {
          id: todayKey,
          count: increment(1),
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      ),
    ]);
  } catch {
    // Non-fatal analytics failure
  }
}

export function subscribeVisitorStatsAdmin(onData: (stats: SiteStat[]) => void): Unsubscribe {
  const q = query(collection(db, 'site_stats'), limit(60));
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => d.data() as SiteStat));
    },
    () => {
      // Non-fatal listener fallback
    }
  );
}

// --- Database-Backed Demo Listings (/demo_ads) ---

export function demoAdToAdvertisement(raw: Partial<DemoAdvertisement>, fallbackId: string): Advertisement {
  return {
    id: raw.id || fallbackId,
    ownerId: 'demo_showcase',
    ownerName: raw.sellerLabel || 'Demo Showcase Seller',
    title: raw.title || 'Demo Product Listing',
    description: raw.description || '',
    categoryId: raw.categoryId || 'other-products',
    categoryName: raw.categoryName || 'Other Products',
    subcategory: raw.subcategory || 'General',
    price: typeof raw.price === 'number' && Number.isFinite(raw.price) ? raw.price : 0,
    negotiable: Boolean(raw.negotiable),
    condition: raw.condition === 'New' ? 'New' : 'Used',
    city: raw.city || 'Karachi',
    area: raw.area || 'Main City',
    contactPhone: '',
    images: Array.isArray(raw.images) ? raw.images.filter((u): u is string => typeof u === 'string' && u.length > 0) : [],
    videoUrl: raw.videoUrl,
    details: raw.details && typeof raw.details === 'object' ? (raw.details as AdDetails) : undefined,
    status: 'approved',
    featured: Boolean(raw.featured),
    viewsCount: 0,
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
    isActive: raw.isActive !== false,
    isDemo: true,
    isSample: true,
    sampleDateLabel: 'Demo Listing',
  };
}

export function subscribeActiveDemoAds(
  onData: (ads: Advertisement[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const path = 'demo_ads';
  const q = query(collection(db, path), where('isActive', '==', true), limit(120));
  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs.map((d) => demoAdToAdvertisement(d.data() as Partial<DemoAdvertisement>, d.id));
      onData(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) onError(wrapped);
      }
    }
  );
}

export function subscribeAllDemoAdsAdmin(
  onData: (ads: DemoAdvertisement[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const path = 'demo_ads';
  const q = query(collection(db, path), limit(200));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs.map((d) => {
        const raw = d.data() as Partial<DemoAdvertisement>;
        return {
          id: raw.id || d.id,
          title: raw.title || 'Demo Listing',
          description: raw.description || '',
          categoryId: raw.categoryId || 'other-products',
          categoryName: raw.categoryName || 'Other Products',
          subcategory: raw.subcategory || 'General',
          price: typeof raw.price === 'number' ? raw.price : 0,
          negotiable: Boolean(raw.negotiable),
          condition: (raw.condition === 'New' ? 'New' : 'Used') as 'New' | 'Used',
          city: raw.city || 'Karachi',
          area: raw.area || 'Main City',
          sellerLabel: raw.sellerLabel || 'Demo Showcase Seller',
          images: Array.isArray(raw.images) ? raw.images : [],
          videoUrl: raw.videoUrl,
          details: raw.details,
          isActive: raw.isActive !== false,
          featured: Boolean(raw.featured),
          isDemo: true as const,
          createdAt: raw.createdAt,
          updatedAt: raw.updatedAt,
        };
      });
      onData(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) onError(wrapped);
      }
    }
  );
}

export async function seedDemoListingsInFirestore(
  adminUid: string,
  adminName: string,
  options?: { forceFillMissing?: boolean }
): Promise<{ created: number; totalExisting: number }> {
  const forceFillMissing = Boolean(options?.forceFillMissing);
  const path = 'demo_ads';
  try {
    const [settingsSnap, existingSnap] = await Promise.all([
      getDoc(doc(db, 'settings', 'site')),
      getDocs(query(collection(db, path), limit(150))),
    ]);

    const settingsData = settingsSnap.exists() ? (settingsSnap.data() as Partial<WebsiteSettings>) : {};
    const existingIds = new Set(existingSnap.docs.map((d) => d.id));

    if (!forceFillMissing && (settingsData.demoSeeded === true || existingIds.size > 0)) {
      return { created: 0, totalExisting: existingIds.size };
    }

    const templates = build100DemoSeeds();
    const toCreate = templates.filter((item) => !existingIds.has(item.id));

    const chunkSize = 40;
    for (let i = 0; i < toCreate.length; i += chunkSize) {
      const batch = writeBatch(db);
      const slice = toCreate.slice(i, i + chunkSize);
      for (const item of slice) {
        const ref = doc(db, 'demo_ads', item.id);
        const docPayload: Record<string, unknown> = {
          id: item.id,
          title: clampStr(item.title, FIELD_LIMITS.AD_TITLE_MAX),
          description: clampStr(item.description, FIELD_LIMITS.AD_DESC_MAX),
          categoryId: item.categoryId,
          categoryName: clampStr(item.categoryName, 80),
          subcategory: clampStr(item.subcategory, 80),
          price: Math.max(0, Math.min(FIELD_LIMITS.AD_PRICE_MAX, Math.round(item.price))),
          negotiable: Boolean(item.negotiable),
          condition: item.condition,
          city: clampStr(item.city, FIELD_LIMITS.CITY_MAX),
          area: clampStr(item.area, FIELD_LIMITS.AREA_MAX),
          sellerLabel: clampStr(item.sellerLabel, FIELD_LIMITS.DISPLAY_NAME_MAX),
          images: item.images.slice(0, FIELD_LIMITS.AD_IMAGES_MAX),
          isActive: true,
          featured: Boolean(item.featured),
          isDemo: true,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        if (item.details && Object.keys(item.details).length > 0) {
          docPayload.details = item.details;
        }
        batch.set(ref, docPayload);
      }
      await batch.commit();
    }

    await setDoc(
      doc(db, 'settings', 'site'),
      {
        siteName: settingsData.siteName || 'SAB MILE GA',
        showAnnouncement: settingsData.showAnnouncement !== false,
        demoSeeded: true,
        demoListingsEnabled: settingsData.demoListingsEnabled !== false,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );

    if (toCreate.length > 0) {
      await logActivity(
        adminUid,
        adminName,
        'demo_ads_seeded',
        'demo_ads',
        'batch_100',
        `Populated ${toCreate.length} Demo Listings in Firestore`
      );
    }

    return { created: toCreate.length, totalExisting: existingIds.size + toCreate.length };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function adminCreateDemoAd(
  adminUid: string,
  adminName: string,
  input: {
    title: string;
    description: string;
    categoryId: string;
    categoryName: string;
    subcategory: string;
    price: number;
    negotiable: boolean;
    condition: 'New' | 'Used';
    city: string;
    area: string;
    sellerLabel?: string;
    images: string[];
    videoUrl?: string;
    details?: AdDetails;
    featured?: boolean;
    isActive?: boolean;
  }
): Promise<DemoAdvertisement> {
  const demoId = makeSafeId('demo');
  const path = `demo_ads/${demoId}`;
  const title = clampStr(input.title, FIELD_LIMITS.AD_TITLE_MAX);
  const description = clampStr(input.description, FIELD_LIMITS.AD_DESC_MAX);
  if (title.length < FIELD_LIMITS.AD_TITLE_MIN) {
    throw new Error('Title must be at least 3 characters.');
  }
  if (description.length < FIELD_LIMITS.AD_DESC_MIN) {
    throw new Error('Description must be at least 10 characters.');
  }
  const cleanImages = input.images
    .filter((u): u is string => typeof u === 'string' && u.trim().length > 0)
    .slice(0, FIELD_LIMITS.AD_IMAGES_MAX)
    .map((u) => clampStr(u, FIELD_LIMITS.URL_MAX));
  if (!cleanImages.length) {
    throw new Error('Please provide at least 1 product image.');
  }

  const rawCategoryId = clampStr(input.categoryId, 64);
  const safeCategoryId = FIELD_LIMITS.ID_REGEX.test(rawCategoryId) ? rawCategoryId : 'other-products';

  const payload: Record<string, unknown> = {
    id: demoId,
    title,
    description,
    categoryId: safeCategoryId,
    categoryName: clampStr(input.categoryName, 80) || 'Other Products',
    subcategory: clampStr(input.subcategory, 80) || 'General',
    price: Math.max(0, Math.min(FIELD_LIMITS.AD_PRICE_MAX, Math.round(Number(input.price) || 0))),
    negotiable: Boolean(input.negotiable),
    condition: input.condition === 'New' ? 'New' : 'Used',
    city: clampStr(input.city, FIELD_LIMITS.CITY_MAX) || 'Karachi',
    area: clampStr(input.area, FIELD_LIMITS.AREA_MAX) || 'Main City',
    sellerLabel: clampStr(input.sellerLabel, FIELD_LIMITS.DISPLAY_NAME_MAX) || 'Demo Showcase Seller',
    images: cleanImages,
    isActive: input.isActive !== false,
    featured: Boolean(input.featured),
    isDemo: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (input.videoUrl?.trim()) payload.videoUrl = clampStr(input.videoUrl, FIELD_LIMITS.URL_MAX);
  if (input.details && Object.keys(input.details).length > 0) payload.details = input.details;

  try {
    await setDoc(doc(db, 'demo_ads', demoId), payload);
    await logActivity(adminUid, adminName, 'demo_ad_created', 'demo_ads', demoId, `Created demo listing "${title}"`);
    return payload as unknown as DemoAdvertisement;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function adminUpdateDemoAd(
  adminUid: string,
  adminName: string,
  demoId: string,
  updates: {
    title?: string;
    description?: string;
    categoryId?: string;
    categoryName?: string;
    subcategory?: string;
    price?: number;
    negotiable?: boolean;
    condition?: 'New' | 'Used';
    city?: string;
    area?: string;
    sellerLabel?: string;
    images?: string[];
    videoUrl?: string;
    details?: AdDetails;
    featured?: boolean;
    isActive?: boolean;
  }
): Promise<void> {
  const path = `demo_ads/${demoId}`;
  const cleanUpdates: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (updates.title !== undefined) cleanUpdates.title = clampStr(updates.title, FIELD_LIMITS.AD_TITLE_MAX);
  if (updates.description !== undefined) cleanUpdates.description = clampStr(updates.description, FIELD_LIMITS.AD_DESC_MAX);
  if (updates.categoryId !== undefined) cleanUpdates.categoryId = clampStr(updates.categoryId, 64);
  if (updates.categoryName !== undefined) cleanUpdates.categoryName = clampStr(updates.categoryName, 80);
  if (updates.subcategory !== undefined) cleanUpdates.subcategory = clampStr(updates.subcategory, 80);
  if (updates.price !== undefined) {
    cleanUpdates.price = Math.max(0, Math.min(FIELD_LIMITS.AD_PRICE_MAX, Math.round(Number(updates.price) || 0)));
  }
  if (updates.negotiable !== undefined) cleanUpdates.negotiable = Boolean(updates.negotiable);
  if (updates.condition !== undefined) cleanUpdates.condition = updates.condition === 'New' ? 'New' : 'Used';
  if (updates.city !== undefined) cleanUpdates.city = clampStr(updates.city, FIELD_LIMITS.CITY_MAX);
  if (updates.area !== undefined) cleanUpdates.area = clampStr(updates.area, FIELD_LIMITS.AREA_MAX);
  if (updates.sellerLabel !== undefined) {
    cleanUpdates.sellerLabel = clampStr(updates.sellerLabel, FIELD_LIMITS.DISPLAY_NAME_MAX) || 'Demo Showcase Seller';
  }
  if (updates.images !== undefined && updates.images.length > 0) {
    cleanUpdates.images = updates.images.slice(0, FIELD_LIMITS.AD_IMAGES_MAX).map((u) => clampStr(u, FIELD_LIMITS.URL_MAX));
  }
  if (updates.videoUrl !== undefined) {
    cleanUpdates.videoUrl = updates.videoUrl.trim() ? clampStr(updates.videoUrl, FIELD_LIMITS.URL_MAX) : deleteField();
  }
  if (updates.details !== undefined) {
    cleanUpdates.details = Object.keys(updates.details).length > 0 ? updates.details : deleteField();
  }
  if (updates.featured !== undefined) cleanUpdates.featured = Boolean(updates.featured);
  if (updates.isActive !== undefined) cleanUpdates.isActive = Boolean(updates.isActive);

  try {
    await updateDoc(doc(db, 'demo_ads', demoId), cleanUpdates);
    await logActivity(adminUid, adminName, 'demo_ad_updated', 'demo_ads', demoId, `Updated demo listing ${demoId}`);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function adminDeleteDemoAd(adminUid: string, adminName: string, demoId: string): Promise<void> {
  const path = `demo_ads/${demoId}`;
  try {
    await deleteDoc(doc(db, 'demo_ads', demoId));
    await logActivity(adminUid, adminName, 'demo_ad_deleted', 'demo_ads', demoId, `Deleted demo listing ${demoId}`);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function adminDeleteAllDemoAds(
  adminUid: string,
  adminName: string,
  demoIds: string[]
): Promise<void> {
  const path = 'demo_ads';
  try {
    const chunkSize = 50;
    for (let i = 0; i < demoIds.length; i += chunkSize) {
      const batch = writeBatch(db);
      for (const id of demoIds.slice(i, i + chunkSize)) {
        batch.delete(doc(db, 'demo_ads', id));
      }
      await batch.commit();
    }
    await logActivity(
      adminUid,
      adminName,
      'demo_ads_cleared',
      'demo_ads',
      'all',
      `Deleted ${demoIds.length} demo listings`
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function adminToggleAllDemoListings(
  adminUid: string,
  adminName: string,
  enabled: boolean,
  currentSiteName = 'SAB MILE GA',
  currentShowAnnouncement = true
): Promise<void> {
  const path = 'settings/site';
  try {
    await setDoc(
      doc(db, 'settings', 'site'),
      {
        siteName: currentSiteName || 'SAB MILE GA',
        showAnnouncement: currentShowAnnouncement,
        demoListingsEnabled: enabled,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
    await logActivity(
      adminUid,
      adminName,
      enabled ? 'demo_ads_enabled' : 'demo_ads_disabled',
      'settings',
      'site',
      `${enabled ? 'Enabled' : 'Disabled'} all Demo Listings globally`
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function adminConvertDemoToRealAd(
  admin: { uid: string; displayName: string },
  demo: DemoAdvertisement,
  verifiedSellerName: string,
  verifiedPhone: string,
  featured: boolean
): Promise<Advertisement> {
  const created = await createAdvertisement(
    {
      uid: admin.uid,
      displayName: verifiedSellerName.trim() || admin.displayName,
      isAdmin: true,
    },
    {
      title: demo.title,
      description: demo.description,
      categoryId: demo.categoryId,
      categoryName: demo.categoryName,
      subcategory: demo.subcategory,
      price: demo.price,
      negotiable: demo.negotiable,
      condition: demo.condition,
      city: demo.city,
      area: demo.area,
      contactPhone: verifiedPhone.trim() || '03312268497',
      images: demo.images,
      videoUrl: demo.videoUrl,
      details: demo.details,
      featured,
    }
  );
  await deleteDoc(doc(db, 'demo_ads', demo.id));
  await logActivity(
    admin.uid,
    admin.displayName,
    'demo_converted_to_real',
    'ad',
    created.id,
    `Verified & converted demo "${demo.title}" into real live ad`
  );
  return created;
}

// --- Dedicated Paid Featured Ads Panel (/paid_featured_ads) ---

export function computeExpiryDateKey(durationDays: number): string {
  const safeDays = Math.max(1, Math.min(365, Math.round(Number(durationDays) || 7)));
  const expiry = new Date(Date.now() + safeDays * 86400000);
  return getPakistanDateKey(expiry);
}

export function paidAdToAdvertisement(raw: Partial<PaidFeaturedAd>, fallbackId: string): Advertisement {
  return {
    id: raw.id || fallbackId,
    ownerId: 'paid_featured_sponsor',
    ownerName: raw.clientName || 'Verified Paid Advertiser',
    title: raw.title || 'Paid Featured Advertisement',
    description: raw.description || '',
    categoryId: raw.categoryId || 'other-products',
    categoryName: raw.categoryName || 'Other Products',
    subcategory: raw.subcategory || 'General',
    price: typeof raw.price === 'number' && Number.isFinite(raw.price) ? raw.price : 0,
    negotiable: Boolean(raw.negotiable),
    condition: (raw.condition === 'New' ? 'New' : 'Used') as 'New' | 'Used',
    city: raw.city || 'Karachi',
    area: raw.area || 'Main City',
    contactPhone: raw.contactPhone || '',
    images: Array.isArray(raw.images) ? raw.images.filter((u): u is string => typeof u === 'string' && u.length > 0) : [],
    videoUrl: raw.videoUrl,
    externalUrl: raw.externalUrl,
    details: raw.details && typeof raw.details === 'object' ? (raw.details as AdDetails) : undefined,
    status: 'approved',
    featured: true,
    viewsCount: typeof raw.viewsCount === 'number' ? raw.viewsCount : 0,
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
    isActive: raw.isActive !== false,
    isDemo: false,
    isPaidFeatured: true,
    paidPackageName: raw.packageName || 'Paid Featured',
    paidAmountPkr: typeof raw.paidAmountPkr === 'number' ? raw.paidAmountPkr : 0,
    paidExpiresDate: raw.expiresDate,
    sourceAdId: raw.sourceAdId,
  };
}

function normalizePaidAdRecord(raw: Partial<PaidFeaturedAd>, fallbackId: string): PaidFeaturedAd {
  return {
    id: raw.id || fallbackId,
    sourceAdId: raw.sourceAdId,
    title: raw.title || 'Paid Featured Advertisement',
    description: raw.description || '',
    categoryId: raw.categoryId || 'other-products',
    categoryName: raw.categoryName || 'Other Products',
    subcategory: raw.subcategory || 'General',
    price: typeof raw.price === 'number' ? raw.price : 0,
    negotiable: Boolean(raw.negotiable),
    condition: (raw.condition === 'New' ? 'New' : 'Used') as 'New' | 'Used',
    city: raw.city || 'Karachi',
    area: raw.area || 'Main City',
    clientName: raw.clientName || 'Verified Client',
    contactPhone: raw.contactPhone || '',
    images: Array.isArray(raw.images) ? raw.images : [],
    videoUrl: raw.videoUrl,
    externalUrl: raw.externalUrl,
    details: raw.details,
    packageName: raw.packageName || 'Starter Featured (7 Days)',
    paidAmountPkr: typeof raw.paidAmountPkr === 'number' ? raw.paidAmountPkr : 0,
    durationDays: typeof raw.durationDays === 'number' ? raw.durationDays : 7,
    paymentMethod: raw.paymentMethod || 'EasyPaisa',
    paymentReference: raw.paymentReference,
    expiresDate: raw.expiresDate,
    isPaidFeatured: true as const,
    isActive: raw.isActive !== false,
    viewsCount: typeof raw.viewsCount === 'number' ? raw.viewsCount : 0,
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
  };
}

export function subscribeActivePaidFeaturedAds(
  onData: (ads: Advertisement[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const path = 'paid_featured_ads';
  const q = query(collection(db, path), where('isActive', '==', true), limit(60));
  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs
        .map((d) => paidAdToAdvertisement(d.data() as Partial<PaidFeaturedAd>, d.id))
        .sort((a, b) => {
          const aTime = (a.createdAt as { toMillis?: () => number })?.toMillis?.() ?? 0;
          const bTime = (b.createdAt as { toMillis?: () => number })?.toMillis?.() ?? 0;
          return bTime - aTime;
        });
      onData(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) onError(wrapped);
      }
    }
  );
}

export function subscribeAllPaidFeaturedAdsAdmin(
  onData: (ads: PaidFeaturedAd[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const path = 'paid_featured_ads';
  const q = query(collection(db, path), limit(150));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs
        .map((d) => normalizePaidAdRecord(d.data() as Partial<PaidFeaturedAd>, d.id))
        .sort((a, b) => {
          const aTime = (a.createdAt as { toMillis?: () => number })?.toMillis?.() ?? 0;
          const bTime = (b.createdAt as { toMillis?: () => number })?.toMillis?.() ?? 0;
          return bTime - aTime;
        });
      onData(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) onError(wrapped);
      }
    }
  );
}

export interface PaidFeaturedAdInput {
  sourceAdId?: string;
  title: string;
  description: string;
  categoryId: string;
  categoryName: string;
  subcategory: string;
  price: number;
  negotiable: boolean;
  condition: 'New' | 'Used';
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
  isActive?: boolean;
}

export async function adminCreatePaidFeaturedAd(
  adminUid: string,
  adminName: string,
  input: PaidFeaturedAdInput
): Promise<PaidFeaturedAd> {
  const paidAdId = makeSafeId('paid');
  const path = `paid_featured_ads/${paidAdId}`;
  const title = clampStr(input.title, FIELD_LIMITS.AD_TITLE_MAX);
  const description = clampStr(input.description, FIELD_LIMITS.AD_DESC_MAX);
  const paidAmountPkr = Math.round(Number(input.paidAmountPkr) || 0);
  const durationDays = Math.max(1, Math.min(365, Math.round(Number(input.durationDays) || 7)));
  const contactPhone = clampStr(input.contactPhone, FIELD_LIMITS.PHONE_MAX);
  const clientName = clampStr(input.clientName, FIELD_LIMITS.DISPLAY_NAME_MAX);

  if (paidAmountPkr < 1) {
    throw new Error('Paid Featured Panel only accepts Paid Ads (Paid Amount must be at least PKR 1).');
  }
  if (title.length < FIELD_LIMITS.AD_TITLE_MIN) {
    throw new Error('Title must be at least 3 characters.');
  }
  if (description.length < FIELD_LIMITS.AD_DESC_MIN) {
    throw new Error('Description must be at least 10 characters.');
  }
  if (!clientName) {
    throw new Error('Advertiser / Client name is required.');
  }
  if (contactPhone.length < FIELD_LIMITS.PHONE_MIN) {
    throw new Error('Valid contact phone number is required.');
  }

  const cleanImages = input.images
    .filter((u): u is string => typeof u === 'string' && u.trim().length > 0)
    .slice(0, FIELD_LIMITS.AD_IMAGES_MAX)
    .map((u) => clampStr(u, FIELD_LIMITS.URL_MAX));
  if (!cleanImages.length) {
    throw new Error('Please upload or attach at least 1 HD image.');
  }

  const rawCategoryId = clampStr(input.categoryId, 64);
  const safeCategoryId = FIELD_LIMITS.ID_REGEX.test(rawCategoryId) ? rawCategoryId : 'other-products';

  const payload: Record<string, unknown> = {
    id: paidAdId,
    title,
    description,
    categoryId: safeCategoryId,
    categoryName: clampStr(input.categoryName, 80) || 'Other Products',
    subcategory: clampStr(input.subcategory, 80) || 'General',
    price: Math.max(0, Math.min(FIELD_LIMITS.AD_PRICE_MAX, Math.round(Number(input.price) || 0))),
    negotiable: Boolean(input.negotiable),
    condition: input.condition === 'New' ? 'New' : 'Used',
    city: clampStr(input.city, FIELD_LIMITS.CITY_MAX) || 'Karachi',
    area: clampStr(input.area, FIELD_LIMITS.AREA_MAX) || 'Main City',
    clientName,
    contactPhone,
    images: cleanImages,
    packageName: clampStr(input.packageName, 60) || 'Starter Featured (7 Days)',
    paidAmountPkr: Math.min(100000000, paidAmountPkr),
    durationDays,
    paymentMethod: clampStr(input.paymentMethod, 40) || 'EasyPaisa',
    expiresDate: clampStr(input.expiresDate, 20) || computeExpiryDateKey(durationDays),
    isPaidFeatured: true,
    isActive: input.isActive !== false,
    viewsCount: 0,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (input.sourceAdId && FIELD_LIMITS.ID_REGEX.test(input.sourceAdId.trim())) {
    payload.sourceAdId = input.sourceAdId.trim().slice(0, FIELD_LIMITS.ID_MAX);
  }
  if (input.paymentReference?.trim()) {
    payload.paymentReference = clampStr(input.paymentReference, 80);
  }
  if (input.videoUrl?.trim()) {
    payload.videoUrl = clampStr(input.videoUrl, FIELD_LIMITS.URL_MAX);
  }
  const cleanExt = clampStr(input.externalUrl, FIELD_LIMITS.URL_MAX);
  if (/^https?:\/\//i.test(cleanExt)) {
    payload.externalUrl = cleanExt;
  }
  if (input.details && Object.keys(input.details).length > 0) {
    payload.details = input.details;
  }

  try {
    await setDoc(doc(db, 'paid_featured_ads', paidAdId), payload);
    await logActivity(
      adminUid,
      adminName,
      'paid_ad_created',
      'paid_featured_ads',
      paidAdId,
      `Published Paid Featured Ad "${title}" (PKR ${paidAmountPkr})`
    );
    return payload as unknown as PaidFeaturedAd;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function adminUpdatePaidFeaturedAd(
  adminUid: string,
  adminName: string,
  paidAdId: string,
  updates: Partial<PaidFeaturedAdInput>
): Promise<void> {
  const path = `paid_featured_ads/${paidAdId}`;
  const cleanUpdates: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };

  if (updates.title !== undefined) cleanUpdates.title = clampStr(updates.title, FIELD_LIMITS.AD_TITLE_MAX);
  if (updates.description !== undefined) cleanUpdates.description = clampStr(updates.description, FIELD_LIMITS.AD_DESC_MAX);
  if (updates.categoryId !== undefined) {
    const rawCategoryId = clampStr(updates.categoryId, 64);
    cleanUpdates.categoryId = FIELD_LIMITS.ID_REGEX.test(rawCategoryId) ? rawCategoryId : 'other-products';
  }
  if (updates.categoryName !== undefined) cleanUpdates.categoryName = clampStr(updates.categoryName, 80);
  if (updates.subcategory !== undefined) cleanUpdates.subcategory = clampStr(updates.subcategory, 80);
  if (updates.price !== undefined) {
    cleanUpdates.price = Math.max(0, Math.min(FIELD_LIMITS.AD_PRICE_MAX, Math.round(Number(updates.price) || 0)));
  }
  if (updates.negotiable !== undefined) cleanUpdates.negotiable = Boolean(updates.negotiable);
  if (updates.condition !== undefined) cleanUpdates.condition = updates.condition === 'New' ? 'New' : 'Used';
  if (updates.city !== undefined) cleanUpdates.city = clampStr(updates.city, FIELD_LIMITS.CITY_MAX);
  if (updates.area !== undefined) cleanUpdates.area = clampStr(updates.area, FIELD_LIMITS.AREA_MAX);
  if (updates.clientName !== undefined) cleanUpdates.clientName = clampStr(updates.clientName, FIELD_LIMITS.DISPLAY_NAME_MAX);
  if (updates.contactPhone !== undefined) cleanUpdates.contactPhone = clampStr(updates.contactPhone, FIELD_LIMITS.PHONE_MAX);
  if (updates.images !== undefined && updates.images.length > 0) {
    cleanUpdates.images = updates.images.slice(0, FIELD_LIMITS.AD_IMAGES_MAX).map((u) => clampStr(u, FIELD_LIMITS.URL_MAX));
  }
  if (updates.videoUrl !== undefined) {
    cleanUpdates.videoUrl = updates.videoUrl.trim() ? clampStr(updates.videoUrl, FIELD_LIMITS.URL_MAX) : deleteField();
  }
  if (updates.externalUrl !== undefined) {
    const cleanExt = clampStr(updates.externalUrl, FIELD_LIMITS.URL_MAX);
    cleanUpdates.externalUrl = /^https?:\/\//i.test(cleanExt) ? cleanExt : deleteField();
  }
  if (updates.details !== undefined) {
    cleanUpdates.details = Object.keys(updates.details).length > 0 ? updates.details : deleteField();
  }
  if (updates.packageName !== undefined) cleanUpdates.packageName = clampStr(updates.packageName, 60);
  if (updates.paidAmountPkr !== undefined) {
    const amt = Math.round(Number(updates.paidAmountPkr) || 0);
    if (amt < 1) {
      throw new Error('Paid amount must remain at least PKR 1.');
    }
    cleanUpdates.paidAmountPkr = Math.min(100000000, amt);
  }
  if (updates.durationDays !== undefined) {
    cleanUpdates.durationDays = Math.max(1, Math.min(365, Math.round(Number(updates.durationDays) || 7)));
  }
  if (updates.paymentMethod !== undefined) cleanUpdates.paymentMethod = clampStr(updates.paymentMethod, 40);
  if (updates.paymentReference !== undefined) {
    cleanUpdates.paymentReference = updates.paymentReference.trim()
      ? clampStr(updates.paymentReference, 80)
      : deleteField();
  }
  if (updates.expiresDate !== undefined) {
    cleanUpdates.expiresDate = updates.expiresDate.trim() ? clampStr(updates.expiresDate, 20) : deleteField();
  }
  if (updates.isActive !== undefined) cleanUpdates.isActive = Boolean(updates.isActive);

  try {
    await updateDoc(doc(db, 'paid_featured_ads', paidAdId), cleanUpdates);
    await logActivity(adminUid, adminName, 'paid_ad_updated', 'paid_featured_ads', paidAdId, `Updated paid featured ad ${paidAdId}`);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function adminDeletePaidFeaturedAd(
  adminUid: string,
  adminName: string,
  paidAdId: string
): Promise<void> {
  const path = `paid_featured_ads/${paidAdId}`;
  try {
    await deleteDoc(doc(db, 'paid_featured_ads', paidAdId));
    await logActivity(adminUid, adminName, 'paid_ad_deleted', 'paid_featured_ads', paidAdId, `Removed paid featured ad ${paidAdId}`);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function adminPromoteUserAdToPaidFeatured(
  admin: { uid: string; displayName: string },
  ad: Advertisement,
  payment: {
    packageName: string;
    paidAmountPkr: number;
    durationDays: number;
    paymentMethod: string;
    paymentReference?: string;
    expiresDate?: string;
  }
): Promise<PaidFeaturedAd> {
  const created = await adminCreatePaidFeaturedAd(admin.uid, admin.displayName, {
    sourceAdId: ad.id,
    title: ad.title,
    description: ad.description,
    categoryId: ad.categoryId,
    categoryName: ad.categoryName,
    subcategory: ad.subcategory,
    price: ad.price,
    negotiable: ad.negotiable,
    condition: ad.condition,
    city: ad.city,
    area: ad.area,
    clientName: ad.ownerName,
    contactPhone: ad.contactPhone || '03312268497',
    images: ad.images,
    videoUrl: ad.videoUrl,
    externalUrl: ad.externalUrl,
    details: ad.details,
    packageName: payment.packageName,
    paidAmountPkr: payment.paidAmountPkr,
    durationDays: payment.durationDays,
    paymentMethod: payment.paymentMethod,
    paymentReference: payment.paymentReference,
    expiresDate: payment.expiresDate,
    isActive: true,
  });
  return created;
}

// --- Games & Software Downloads Hub (/downloads) ---

const VALID_DOWNLOAD_PLATFORMS = new Set<DownloadPlatform>([
  'Android',
  'Windows',
  'Mac',
  'Linux',
  'Cross-Platform',
]);

function normalizeDownloadItem(raw: Partial<DownloadItem>, fallbackId: string): DownloadItem {
  const safeType: DownloadType =
    raw.type === 'software' ? 'software' : raw.type === 'movie' ? 'movie' : 'game';
  const safePlatform: DownloadPlatform =
    raw.platform && VALID_DOWNLOAD_PLATFORMS.has(raw.platform)
      ? raw.platform
      : safeType === 'game'
      ? 'Android'
      : safeType === 'movie'
      ? 'Cross-Platform'
      : 'Windows';
  return {
    id: raw.id || fallbackId,
    type: safeType,
    title: raw.title || 'Untitled Download',
    description: raw.description || '',
    category: raw.category || 'Other',
    platform: safePlatform,
    version: raw.version,
    fileSize: raw.fileSize,
    developer: raw.developer,
    thumbnailUrl: raw.thumbnailUrl,
    downloadUrl: raw.downloadUrl || '',
    fileName: raw.fileName,
    isActive: raw.isActive !== false,
    featured: Boolean(raw.featured),
    downloadsCount: typeof raw.downloadsCount === 'number' && Number.isFinite(raw.downloadsCount) ? raw.downloadsCount : 0,
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
  };
}

export function subscribePublicDownloads(
  type: DownloadType,
  onData: (items: DownloadItem[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const path = 'downloads';
  const q = query(
    collection(db, path),
    where('isActive', '==', true),
    where('type', '==', type),
    limit(150)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs
        .map((d) => normalizeDownloadItem(d.data() as Partial<DownloadItem>, d.id))
        .sort((a, b) => {
          if (a.featured !== b.featured) return a.featured ? -1 : 1;
          const aTime = (a.createdAt as { toMillis?: () => number })?.toMillis?.() ?? 0;
          const bTime = (b.createdAt as { toMillis?: () => number })?.toMillis?.() ?? 0;
          return bTime - aTime;
        });
      onData(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) onError(wrapped);
      }
    }
  );
}

export function subscribeAllDownloadsAdmin(
  onData: (items: DownloadItem[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const path = 'downloads';
  const q = query(collection(db, path), limit(250));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs
        .map((d) => normalizeDownloadItem(d.data() as Partial<DownloadItem>, d.id))
        .sort((a, b) => {
          const aTime = (a.createdAt as { toMillis?: () => number })?.toMillis?.() ?? 0;
          const bTime = (b.createdAt as { toMillis?: () => number })?.toMillis?.() ?? 0;
          return bTime - aTime;
        });
      onData(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) onError(wrapped);
      }
    }
  );
}

export interface DownloadItemInput {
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
  isActive?: boolean;
  featured?: boolean;
}

function validateDownloadUrlForRule(url: string): string {
  const trimmed = url.trim().slice(0, FIELD_LIMITS.DOWNLOAD_URL_MAX);
  if (!/^(\/api\/downloads\/file\/|https:\/\/)/.test(trimmed)) {
    throw new Error('Download URL must be an uploaded file or a valid https:// link.');
  }
  return trimmed;
}

function validateThumbnailUrlForRule(url?: string): string | undefined {
  const trimmed = (url || '').trim().slice(0, FIELD_LIMITS.URL_MAX);
  if (!trimmed) return undefined;
  if (!/^(\/api\/media\/|\/uploads\/|\/assets\/|https:\/\/)/.test(trimmed)) {
    throw new Error('Cover image must be an uploaded image or a valid https:// URL.');
  }
  return trimmed;
}

export async function adminCreateDownloadItem(
  adminUid: string,
  adminName: string,
  input: DownloadItemInput
): Promise<DownloadItem> {
  const safeType: DownloadType =
    input.type === 'software' ? 'software' : input.type === 'movie' ? 'movie' : 'game';
  const itemId = makeSafeId(safeType === 'software' ? 'sw' : safeType === 'movie' ? 'mv' : 'gm');
  const path = `downloads/${itemId}`;
  const title = clampStr(input.title, FIELD_LIMITS.DOWNLOAD_TITLE_MAX);
  const description = clampStr(input.description, FIELD_LIMITS.DOWNLOAD_DESC_MAX);
  const category = clampStr(input.category, FIELD_LIMITS.DOWNLOAD_CATEGORY_MAX) || 'Other';

  if (title.length < FIELD_LIMITS.DOWNLOAD_TITLE_MIN) {
    throw new Error('Title must be at least 3 characters.');
  }
  if (description.length < FIELD_LIMITS.DOWNLOAD_DESC_MIN) {
    throw new Error('Description must be at least 10 characters.');
  }
  const downloadUrl = validateDownloadUrlForRule(input.downloadUrl);
  const thumbnailUrl = validateThumbnailUrlForRule(input.thumbnailUrl);

  const payload: Record<string, unknown> = {
    id: itemId,
    type: safeType,
    title,
    description,
    category: category.length >= 2 ? category : 'Other',
    platform: VALID_DOWNLOAD_PLATFORMS.has(input.platform)
      ? input.platform
      : safeType === 'movie'
      ? 'Cross-Platform'
      : 'Android',
    downloadUrl,
    isActive: input.isActive !== false,
    featured: Boolean(input.featured),
    downloadsCount: 0,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (input.version?.trim()) payload.version = clampStr(input.version, FIELD_LIMITS.DOWNLOAD_VERSION_MAX);
  if (input.fileSize?.trim()) payload.fileSize = clampStr(input.fileSize, FIELD_LIMITS.DOWNLOAD_SIZE_MAX);
  if (input.developer?.trim()) payload.developer = clampStr(input.developer, FIELD_LIMITS.DOWNLOAD_DEVELOPER_MAX);
  if (thumbnailUrl) payload.thumbnailUrl = thumbnailUrl;
  if (input.fileName?.trim()) payload.fileName = clampStr(input.fileName, FIELD_LIMITS.DOWNLOAD_FILENAME_MAX);

  try {
    await setDoc(doc(db, 'downloads', itemId), payload);
    await logActivity(
      adminUid,
      adminName,
      'download_created',
      'downloads',
      itemId,
      `Added ${input.type} "${title}"`
    );
    return payload as unknown as DownloadItem;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function adminUpdateDownloadItem(
  adminUid: string,
  adminName: string,
  itemId: string,
  updates: Partial<DownloadItemInput>
): Promise<void> {
  const path = `downloads/${itemId}`;
  const clean: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };

  if (updates.type !== undefined) {
    clean.type = updates.type === 'software' ? 'software' : updates.type === 'movie' ? 'movie' : 'game';
  }
  if (updates.title !== undefined) {
    const title = clampStr(updates.title, FIELD_LIMITS.DOWNLOAD_TITLE_MAX);
    if (title.length < FIELD_LIMITS.DOWNLOAD_TITLE_MIN) {
      throw new Error('Title must be at least 3 characters.');
    }
    clean.title = title;
  }
  if (updates.description !== undefined) {
    const description = clampStr(updates.description, FIELD_LIMITS.DOWNLOAD_DESC_MAX);
    if (description.length < FIELD_LIMITS.DOWNLOAD_DESC_MIN) {
      throw new Error('Description must be at least 10 characters.');
    }
    clean.description = description;
  }
  if (updates.category !== undefined) {
    const category = clampStr(updates.category, FIELD_LIMITS.DOWNLOAD_CATEGORY_MAX) || 'Other';
    clean.category = category.length >= 2 ? category : 'Other';
  }
  if (updates.platform !== undefined && VALID_DOWNLOAD_PLATFORMS.has(updates.platform)) {
    clean.platform = updates.platform;
  }
  if (updates.version !== undefined) {
    clean.version = updates.version.trim()
      ? clampStr(updates.version, FIELD_LIMITS.DOWNLOAD_VERSION_MAX)
      : deleteField();
  }
  if (updates.fileSize !== undefined) {
    clean.fileSize = updates.fileSize.trim()
      ? clampStr(updates.fileSize, FIELD_LIMITS.DOWNLOAD_SIZE_MAX)
      : deleteField();
  }
  if (updates.developer !== undefined) {
    clean.developer = updates.developer.trim()
      ? clampStr(updates.developer, FIELD_LIMITS.DOWNLOAD_DEVELOPER_MAX)
      : deleteField();
  }
  if (updates.thumbnailUrl !== undefined) {
    const validatedThumb = validateThumbnailUrlForRule(updates.thumbnailUrl);
    clean.thumbnailUrl = validatedThumb ? validatedThumb : deleteField();
  }
  if (updates.downloadUrl !== undefined) {
    clean.downloadUrl = validateDownloadUrlForRule(updates.downloadUrl);
  }
  if (updates.fileName !== undefined) {
    clean.fileName = updates.fileName.trim()
      ? clampStr(updates.fileName, FIELD_LIMITS.DOWNLOAD_FILENAME_MAX)
      : deleteField();
  }
  if (updates.isActive !== undefined) clean.isActive = Boolean(updates.isActive);
  if (updates.featured !== undefined) clean.featured = Boolean(updates.featured);

  try {
    await updateDoc(doc(db, 'downloads', itemId), clean);
    await logActivity(
      adminUid,
      adminName,
      'download_updated',
      'downloads',
      itemId,
      `Updated download item ${itemId}`
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function adminDeleteDownloadItem(
  adminUid: string,
  adminName: string,
  itemId: string
): Promise<void> {
  const path = `downloads/${itemId}`;
  try {
    await deleteDoc(doc(db, 'downloads', itemId));
    await logActivity(
      adminUid,
      adminName,
      'download_deleted',
      'downloads',
      itemId,
      `Deleted download item ${itemId}`
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function incrementDownloadCount(itemId: string): Promise<void> {
  if (!itemId) return;
  try {
    await updateDoc(doc(db, 'downloads', itemId), {
      downloadsCount: increment(1),
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Non-fatal counter failure — never block the user's download
  }
}

// --- City-Wise Web Push Subscriptions & News Alerts ---

export async function savePushSubscription(input: {
  id: string;
  endpoint: string;
  p256dh: string;
  auth: string;
  city: string;
  isActive: boolean;
}): Promise<void> {
  const path = `push_subscriptions/${input.id}`;
  const cleanCity = clampStr(input.city, FIELD_LIMITS.CITY_MAX) || 'All Pakistan';
  const cleanEndpoint = clampStr(input.endpoint, 1000);
  const cleanP256dh = clampStr(input.p256dh, 200);
  const cleanAuth = clampStr(input.auth, 100);

  if (!/^sub_[a-f0-9]{24,48}$/.test(input.id)) {
    throw new Error('Invalid subscription ID.');
  }
  if (!cleanEndpoint.startsWith('https://')) {
    throw new Error('Push endpoint must use https://.');
  }

  try {
    await updateDoc(doc(db, 'push_subscriptions', input.id), {
      city: cleanCity,
      isActive: Boolean(input.isActive),
      updatedAt: serverTimestamp(),
    });
  } catch {
    try {
      await setDoc(doc(db, 'push_subscriptions', input.id), {
        id: input.id,
        endpoint: cleanEndpoint,
        p256dh: cleanP256dh,
        auth: cleanAuth,
        city: cleanCity,
        isActive: Boolean(input.isActive),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  }
}

export async function updatePushSubscriptionStatus(
  subId: string,
  updates: { city: string; isActive: boolean }
): Promise<void> {
  const path = `push_subscriptions/${subId}`;
  try {
    await updateDoc(doc(db, 'push_subscriptions', subId), {
      city: clampStr(updates.city, FIELD_LIMITS.CITY_MAX) || 'All Pakistan',
      isActive: Boolean(updates.isActive),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function subscribeAllPushSubscriptionsAdmin(
  onData: (rows: Array<{ id: string; city: string; isActive: boolean; endpoint: string }>) => void
): Unsubscribe {
  const q = query(collection(db, 'push_subscriptions'), limit(500));
  return onSnapshot(
    q,
    (snap) => {
      onData(
        snap.docs.map((d) => {
          const data = d.data() as {
            id?: string;
            city?: string;
            isActive?: boolean;
            endpoint?: string;
          };
          return {
            id: data.id || d.id,
            city: data.city || 'All Pakistan',
            isActive: data.isActive !== false,
            endpoint: data.endpoint || '',
          };
        })
      );
    },
    () => {
      onData([]);
    }
  );
}

export async function adminDeletePushSubscription(subId: string): Promise<void> {
  const path = `push_subscriptions/${subId}`;
  try {
    await deleteDoc(doc(db, 'push_subscriptions', subId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribePublicNewsAlerts(
  onData: (
    alerts: Array<{
      id: string;
      title: string;
      body: string;
      city: string;
      url?: string;
      iconUrl?: string;
      sentCount: number;
      failedCount: number;
      createdAt?: unknown;
    }>
  ) => void
): Unsubscribe {
  const q = query(
    collection(db, 'news_alerts'),
    where('sentCount', '>=', 0),
    orderBy('sentCount', 'asc'),
    limit(50)
  );
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs
        .map((d) => {
          const data = d.data() as {
            id?: string;
            title?: string;
            body?: string;
            city?: string;
            url?: string;
            iconUrl?: string;
            sentCount?: number;
            failedCount?: number;
            createdAt?: { toMillis?: () => number };
          };
          return {
            id: data.id || d.id,
            title: data.title || 'News Alert',
            body: data.body || '',
            city: data.city || 'All Pakistan',
            url: data.url,
            iconUrl: data.iconUrl,
            sentCount: Number(data.sentCount) || 0,
            failedCount: Number(data.failedCount) || 0,
            createdAt: data.createdAt,
          };
        })
        .sort((a, b) => {
          const aTime = (a.createdAt as { toMillis?: () => number })?.toMillis?.() ?? 0;
          const bTime = (b.createdAt as { toMillis?: () => number })?.toMillis?.() ?? 0;
          return bTime - aTime;
        });
      onData(list);
    },
    () => {
      onData([]);
    }
  );
}

export async function adminCreateNewsAlert(
  adminUid: string,
  adminName: string,
  input: {
    title: string;
    body: string;
    city: string;
    url?: string;
    iconUrl?: string;
    sentCount: number;
    failedCount: number;
  }
): Promise<string> {
  const id = makeSafeId('alert');
  const path = `news_alerts/${id}`;
  const payload: Record<string, unknown> = {
    id,
    title: clampStr(input.title, 100),
    body: clampStr(input.body, 300),
    city: clampStr(input.city, FIELD_LIMITS.CITY_MAX) || 'All Pakistan',
    sentCount: Math.max(0, Math.min(1_000_000, Math.round(input.sentCount))),
    failedCount: Math.max(0, Math.min(1_000_000, Math.round(input.failedCount))),
    createdAt: serverTimestamp(),
  };
  const cleanUrl = (input.url || '').trim();
  if (cleanUrl && (cleanUrl.startsWith('/') || cleanUrl.startsWith('https://'))) {
    payload.url = clampStr(cleanUrl, FIELD_LIMITS.URL_MAX);
  }
  const cleanIcon = (input.iconUrl || '').trim();
  if (
    cleanIcon &&
    (cleanIcon.startsWith('/api/media/') ||
      cleanIcon.startsWith('/uploads/') ||
      cleanIcon.startsWith('/assets/') ||
      cleanIcon.startsWith('https://'))
  ) {
    payload.iconUrl = clampStr(cleanIcon, FIELD_LIMITS.URL_MAX);
  }
  try {
    await setDoc(doc(db, 'news_alerts', id), payload);
    await logActivity(
      adminUid,
      adminName,
      'news_alert_sent',
      'news_alerts',
      id,
      `Sent news alert to ${payload.city}: "${payload.title}"`
    );
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
    return id;
  }
}

export async function adminDeleteNewsAlert(
  adminUid: string,
  adminName: string,
  alertId: string
): Promise<void> {
  const path = `news_alerts/${alertId}`;
  try {
    await deleteDoc(doc(db, 'news_alerts', alertId));
    await logActivity(
      adminUid,
      adminName,
      'news_alert_deleted',
      'news_alerts',
      alertId,
      `Deleted news alert ${alertId}`
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
