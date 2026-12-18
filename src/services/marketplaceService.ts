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
  type Unsubscribe,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import type { AdDetails } from '../data/categorySpecs';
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
