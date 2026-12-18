import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { auth, db, storage } from './firebase';

const ALLOWED_IMAGE_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/pjpeg',
  'image/png',
  'image/x-png',
  'image/webp',
  'image/gif',
  'image/heic',
  'image/heif',
]);
const ALLOWED_VIDEO_TYPES = new Set(['video/mp4', 'video/webm', 'video/quicktime']);
const PERSISTENT_IMAGE_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);

function getFileExtension(name: string): string {
  return name.split('.').pop()?.replace(/[^a-zA-Z0-9]/g, '').toLowerCase() || '';
}

function isImageFile(file: File): boolean {
  const mime = (file.type || '').toLowerCase();
  if (ALLOWED_IMAGE_TYPES.has(mime)) return true;
  const ext = getFileExtension(file.name);
  return ['jpg', 'jpeg', 'png', 'webp', 'gif', 'heic', 'heif'].includes(ext);
}

function isVideoFile(file: File): boolean {
  const mime = (file.type || '').toLowerCase();
  if (ALLOWED_VIDEO_TYPES.has(mime)) return true;
  const ext = getFileExtension(file.name);
  return ['mp4', 'webm', 'mov'].includes(ext);
}

function canvasToBlob(canvas: HTMLCanvasElement, quality: number): Promise<Blob | null> {
  return new Promise<Blob | null>((resolve) => canvas.toBlob((b) => resolve(b), 'image/jpeg', quality));
}

async function compressImageIfNeeded(file: File): Promise<{ blob: Blob; contentType: string; ext: string }> {
  const mime = (file.type || '').toLowerCase();
  const ext = getFileExtension(file.name) || 'jpg';

  // Keep small GIFs untouched to preserve animation
  if (mime === 'image/gif' && file.size <= 380 * 1024) {
    return { blob: file, contentType: 'image/gif', ext: 'gif' };
  }

  // Try resizing/compressing images so they are fast on mobile and fit persistent Firestore media storage (<= 420 KB)
  if (
    typeof document !== 'undefined' &&
    (file.size > 260 * 1024 || !['image/jpeg', 'image/png', 'image/webp'].includes(mime))
  ) {
    const objectUrl = URL.createObjectURL(file);
    try {
      const img = await withTimeout(
        new Promise<HTMLImageElement>((resolve, reject) => {
          const el = new Image();
          el.onload = () => resolve(el);
          el.onerror = () => reject(new Error('Image decode failed'));
          el.src = objectUrl;
        }),
        5000,
        'Image decode'
      );

      const passConfigs = [
        { maxDim: 1280, quality: 0.8 },
        { maxDim: 960, quality: 0.68 },
        { maxDim: 760, quality: 0.58 },
      ];

      for (const pass of passConfigs) {
        let { width, height } = img;
        if (width > pass.maxDim || height > pass.maxDim) {
          const scale = Math.min(pass.maxDim / width, pass.maxDim / height);
          width = Math.max(1, Math.round(width * scale));
          height = Math.max(1, Math.round(height * scale));
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) break;
        ctx.drawImage(img, 0, 0, width, height);
        const compressed = await canvasToBlob(canvas, pass.quality);
        if (compressed && compressed.size > 0 && compressed.size <= 420 * 1024) {
          return { blob: compressed, contentType: 'image/jpeg', ext: 'jpg' };
        }
        if (compressed && pass === passConfigs[passConfigs.length - 1] && compressed.size <= 6 * 1024 * 1024) {
          return { blob: compressed, contentType: 'image/jpeg', ext: 'jpg' };
        }
      }
    } catch {
      // Fall through to raw upload if canvas decode is unsupported
    } finally {
      URL.revokeObjectURL(objectUrl);
    }
  }

  const extMimeMap: Record<string, string> = {
    png: 'image/png',
    webp: 'image/webp',
    gif: 'image/gif',
    heic: 'image/heic',
    heif: 'image/heif',
  };
  const normalizedType =
    mime === 'image/jpg' || mime === 'image/pjpeg' || !mime || mime === 'application/octet-stream'
      ? extMimeMap[ext] || 'image/jpeg'
      : mime;
  return { blob: file, contentType: normalizedType, ext };
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error('Could not read image data.'));
    reader.readAsDataURL(blob);
  });
}

function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`${label} timed out`)), ms);
    promise.then(
      (val) => {
        clearTimeout(timer);
        resolve(val);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      }
    );
  });
}

async function postMediaToServer(
  uploadBlob: Blob,
  fileName: string,
  contentType: string,
  idToken: string
): Promise<Response> {
  const formData = new FormData();
  const uploadFile = new File([uploadBlob], fileName, { type: contentType });
  formData.append('file', uploadFile);

  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), 30000) : null;
  try {
    return await fetch('/api/upload', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${idToken}`,
      },
      body: formData,
      ...(controller ? { signal: controller.signal } : {}),
    });
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      throw new Error('Upload timed out. Please try a smaller photo or check your connection.');
    }
    throw err;
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export async function uploadMarketplaceMedia(
  file: File,
  folder: 'ads' | 'avatars' = 'ads'
): Promise<string> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Please sign in before uploading photos or videos.');
  }

  const isVideo = isVideoFile(file);
  const isImage = !isVideo && isImageFile(file);
  if (!isImage && !isVideo) {
    throw new Error('Unsupported file format. Upload JPEG, PNG, WebP images or MP4/WebM video.');
  }
  if (folder === 'avatars' && !isImage) {
    throw new Error('Profile photo must be a JPEG, PNG, or WebP image.');
  }

  let uploadBlob: Blob = file;
  let contentType = (file.type || '').toLowerCase() || (isVideo ? 'video/mp4' : 'image/jpeg');
  let safeExt = getFileExtension(file.name) || (isVideo ? 'mp4' : 'jpg');

  if (isImage) {
    const prepared = await compressImageIfNeeded(file);
    uploadBlob = prepared.blob;
    contentType = prepared.contentType;
    safeExt = prepared.ext;
    if (uploadBlob.size > 6 * 1024 * 1024) {
      throw new Error('Image size must be under 6 MB.');
    }

    // Primary for images: store compressed photo persistently in Firestore /media/{mediaId}
    if (PERSISTENT_IMAGE_MIMES.has(contentType) && uploadBlob.size <= 450 * 1024) {
      try {
        const dataBase64 = await blobToBase64(uploadBlob);
        if (dataBase64.length >= 10 && dataBase64.length <= 650000) {
          const mediaId = `med_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
          await setDoc(doc(db, 'media', mediaId), {
            id: mediaId,
            ownerId: user.uid,
            contentType,
            dataBase64,
            createdAt: serverTimestamp(),
          });
          return `/api/media/${mediaId}`;
        }
      } catch {
        // Fall through to server /api/upload if Firestore media save fails
      }
    }
  } else if (file.size > 15 * 1024 * 1024) {
    throw new Error('Video size must be under 15 MB.');
  }

  const fileName = `${Date.now()}_${Math.random().toString(36).slice(2, 10)}.${safeExt}`;

  // Secondary: App server /api/upload (videos or un-compressed fallback images)
  let serverFailReason = '';
  let shouldFallbackToStorage = false;
  try {
    let idToken = await user.getIdToken();
    let resp = await postMediaToServer(uploadBlob, fileName, contentType, idToken);
    if (resp.status === 401) {
      idToken = await user.getIdToken(true);
      resp = await postMediaToServer(uploadBlob, fileName, contentType, idToken);
    }

    if (resp.ok) {
      const data = (await resp.json()) as { url?: string };
      if (data.url) return data.url;
      serverFailReason = 'Upload succeeded but server returned no image URL.';
    } else if (resp.status === 404 || resp.status === 502 || resp.status === 503) {
      shouldFallbackToStorage = true;
      serverFailReason = `Server upload unavailable (${resp.status}).`;
    } else {
      const payload = (await resp.json().catch(() => ({}))) as { error?: string };
      serverFailReason = payload.error || `Media upload failed (${resp.status}). Please try again.`;
    }
  } catch (serverErr) {
    shouldFallbackToStorage = true;
    serverFailReason = serverErr instanceof Error ? serverErr.message : 'Network error during upload.';
  }

  if (!shouldFallbackToStorage) {
    throw new Error(serverFailReason);
  }

  // Fallback: Firebase Cloud Storage (only when /api/upload is unreachable)
  try {
    const storageRef = ref(storage, `${folder}/${user.uid}/${fileName}`);
    await withTimeout(uploadBytes(storageRef, uploadBlob, { contentType }), 5000, 'Storage upload');
    return await withTimeout(getDownloadURL(storageRef), 3000, 'Storage URL');
  } catch {
    throw new Error(serverFailReason || 'Media upload failed. Please try again.');
  }
}

export interface UploadedApkInfo {
  url: string;
  storedFileName: string;
  originalName: string;
  sizeBytes: number;
  sizeLabel: string;
}

export async function uploadAdminApk(
  file: File,
  onProgress?: (percent: number) => void
): Promise<UploadedApkInfo> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Administrator sign-in is required.');
  }
  if (!file.name.toLowerCase().endsWith('.apk')) {
    throw new Error('Please select a valid Android .apk file.');
  }
  if (file.size > 150 * 1024 * 1024) {
    throw new Error('APK file size must be 150 MB or less.');
  }

  const idToken = await user.getIdToken();
  const formData = new FormData();
  formData.append('apk', file);

  return new Promise<UploadedApkInfo>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', '/api/admin/upload-apk');
    xhr.setRequestHeader('Authorization', `Bearer ${idToken}`);

    xhr.upload.onprogress = (evt) => {
      if (evt.lengthComputable && onProgress) {
        onProgress(Math.round((evt.loaded / evt.total) * 100));
      }
    };

    xhr.onload = () => {
      try {
        const parsed = JSON.parse(xhr.responseText || '{}') as UploadedApkInfo & { error?: string };
        if (xhr.status >= 200 && xhr.status < 300 && parsed.url) {
          resolve(parsed);
        } else {
          reject(new Error(parsed.error || 'APK upload failed.'));
        }
      } catch {
        reject(new Error('Invalid server response during APK upload.'));
      }
    };

    xhr.onerror = () => reject(new Error('Network error while uploading APK.'));
    xhr.send(formData);
  });
}

export async function deleteAdminApkFile(apkUrl: string): Promise<void> {
  const user = auth.currentUser;
  if (!user || !apkUrl.startsWith('/api/apk/download/')) return;
  const filename = apkUrl.replace('/api/apk/download/', '').split('?')[0];
  if (!filename) return;
  const idToken = await user.getIdToken();
  await fetch(`/api/admin/apk/${encodeURIComponent(filename)}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${idToken}` },
  });
}
