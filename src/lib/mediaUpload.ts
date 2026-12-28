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
  'image/avif',
]);
const ALLOWED_VIDEO_TYPES = new Set([
  'video/mp4',
  'video/webm',
  'video/quicktime',
  'video/x-m4v',
  'video/3gpp',
  'video/x-matroska',
]);
const PERSISTENT_MEDIA_MIMES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'video/mp4',
  'video/webm',
]);

function getFileExtension(name: string): string {
  return name.split('.').pop()?.replace(/[^a-zA-Z0-9]/g, '').toLowerCase() || '';
}

function isImageFile(file: File): boolean {
  const mime = (file.type || '').toLowerCase();
  if (ALLOWED_IMAGE_TYPES.has(mime)) return true;
  const ext = getFileExtension(file.name);
  return ['jpg', 'jpeg', 'png', 'webp', 'gif', 'heic', 'heif', 'avif'].includes(ext);
}

function isVideoFile(file: File): boolean {
  const mime = (file.type || '').toLowerCase();
  if (mime.startsWith('video/') || ALLOWED_VIDEO_TYPES.has(mime)) return true;
  const ext = getFileExtension(file.name);
  return ['mp4', 'webm', 'mov', 'm4v', '3gp', 'mkv'].includes(ext);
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
    (file.size > 200 * 1024 || !['image/jpeg', 'image/png'].includes(mime))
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
        7000,
        'Image decode'
      );

      const passConfigs = [
        { maxDim: 1280, quality: 0.8 },
        { maxDim: 960, quality: 0.68 },
        { maxDim: 760, quality: 0.56 },
        { maxDim: 640, quality: 0.48 },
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
    reader.onerror = () => reject(new Error('Could not read file data.'));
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
  idToken: string,
  onProgress?: (percent: number) => void
): Promise<{ status: number; ok: boolean; url?: string; error?: string }> {
  const formData = new FormData();
  const uploadFile = new File([uploadBlob], fileName, { type: contentType });
  formData.append('file', uploadFile);

  if (typeof XMLHttpRequest !== 'undefined') {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open('POST', '/api/upload');
      xhr.timeout = 90000;
      xhr.setRequestHeader('Authorization', `Bearer ${idToken}`);

      xhr.upload.onprogress = (evt) => {
        if (evt.lengthComputable && onProgress) {
          onProgress(Math.min(99, Math.round((evt.loaded / evt.total) * 100)));
        }
      };

      xhr.onload = () => {
        let parsed: { url?: string; error?: string } = {};
        try {
          parsed = JSON.parse(xhr.responseText || '{}') as { url?: string; error?: string };
        } catch {
          parsed = {};
        }
        resolve({
          status: xhr.status,
          ok: xhr.status >= 200 && xhr.status < 300,
          url: parsed.url,
          error: parsed.error,
        });
      };

      xhr.ontimeout = () =>
        reject(new Error('Upload timed out. Please try a smaller file or check your connection.'));
      xhr.onerror = () => reject(new Error('Network error during upload.'));
      xhr.send(formData);
    });
  }

  const resp = await fetch('/api/upload', {
    method: 'POST',
    headers: { Authorization: `Bearer ${idToken}` },
    body: formData,
  });
  const payload = (await resp.json().catch(() => ({}))) as { url?: string; error?: string };
  return { status: resp.status, ok: resp.ok, url: payload.url, error: payload.error };
}

export async function uploadMarketplaceMedia(
  file: File,
  folder: 'ads' | 'avatars' = 'ads',
  onProgress?: (percent: number) => void
): Promise<string> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Please sign in before uploading photos or videos.');
  }

  const isVideo = isVideoFile(file);
  const isImage = !isVideo && isImageFile(file);
  if (!isImage && !isVideo) {
    throw new Error('Unsupported file format. Upload JPEG, PNG, WebP images or MP4/MOV/WebM video.');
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
  } else {
    if (safeExt === 'mov' && !contentType) contentType = 'video/quicktime';
    if (safeExt === 'mp4' && (!contentType || contentType === 'application/octet-stream')) contentType = 'video/mp4';
    if (safeExt === 'webm' && (!contentType || contentType === 'application/octet-stream')) contentType = 'video/webm';
    if (file.size > 25 * 1024 * 1024) {
      throw new Error('Video size must be under 25 MB. For larger videos, paste a YouTube link instead.');
    }
  }

  // Primary for compressed images & very short MP4/WebM clips (<= 450 KB): store persistently in Firestore /media/{mediaId}
  let firestoreMediaErr = '';
  if (PERSISTENT_MEDIA_MIMES.has(contentType) && uploadBlob.size <= 450 * 1024) {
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
        onProgress?.(100);
        return `/api/media/${mediaId}`;
      }
    } catch (fsErr) {
      firestoreMediaErr = fsErr instanceof Error ? fsErr.message : String(fsErr);
      // Fall through to server /api/upload
    }
  }

  const fileName = `${Date.now()}_${Math.random().toString(36).slice(2, 10)}.${safeExt}`;

  // Secondary: App server /api/upload (larger videos up to 25 MB or fallback images)
  let serverFailReason = '';
  let shouldFallbackToStorage = false;
  try {
    let idToken = await user.getIdToken();
    let resp = await postMediaToServer(uploadBlob, fileName, contentType, idToken, onProgress);
    if (resp.status === 401) {
      idToken = await user.getIdToken(true);
      resp = await postMediaToServer(uploadBlob, fileName, contentType, idToken, onProgress);
    }

    if (resp.ok && resp.url) {
      onProgress?.(100);
      return resp.url;
    }
    if (resp.ok) {
      serverFailReason = 'Upload succeeded but server returned no media URL.';
    } else if (resp.status === 404 || resp.status === 502 || resp.status === 503) {
      shouldFallbackToStorage = true;
      serverFailReason = `Server upload unavailable (${resp.status}).`;
    } else {
      serverFailReason = resp.error || `Media upload failed (${resp.status}). Please try again.`;
    }
  } catch (serverErr) {
    shouldFallbackToStorage = true;
    serverFailReason = serverErr instanceof Error ? serverErr.message : 'Network error during upload.';
  }

  if (!shouldFallbackToStorage) {
    throw new Error(firestoreMediaErr ? `${serverFailReason} (${firestoreMediaErr})` : serverFailReason);
  }

  // Fallback: Firebase Cloud Storage (only when /api/upload is unreachable)
  try {
    const storageRef = ref(storage, `${folder}/${user.uid}/${fileName}`);
    await withTimeout(uploadBytes(storageRef, uploadBlob, { contentType }), 8000, 'Storage upload');
    onProgress?.(100);
    return await withTimeout(getDownloadURL(storageRef), 3000, 'Storage URL');
  } catch {
    throw new Error(
      firestoreMediaErr
        ? `${serverFailReason} · DB: ${firestoreMediaErr}`
        : serverFailReason || 'Media upload failed. Please try again.'
    );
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

export interface UploadedDownloadInfo {
  url: string;
  storedFileName: string;
  originalName: string;
  sizeBytes: number;
  sizeLabel: string;
}

const ALLOWED_DOWNLOAD_FILE_EXTS = new Set([
  '.apk',
  '.zip',
  '.rar',
  '.7z',
  '.exe',
  '.msi',
  '.dmg',
  '.deb',
  '.pdf',
  '.tar',
  '.gz',
]);

export async function uploadAdminDownloadFile(
  file: File,
  onProgress?: (percent: number) => void
): Promise<UploadedDownloadInfo> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Administrator sign-in is required.');
  }
  const lowerName = file.name.toLowerCase();
  const dotIdx = lowerName.lastIndexOf('.');
  const ext = dotIdx >= 0 ? lowerName.slice(dotIdx) : '';
  if (!ALLOWED_DOWNLOAD_FILE_EXTS.has(ext)) {
    throw new Error('Allowed formats: .apk, .zip, .rar, .7z, .exe, .msi, .dmg, .deb, .pdf, .tar, .gz');
  }
  if (file.size > 200 * 1024 * 1024) {
    throw new Error('File size must be 200 MB or less. For larger files, paste a Google Drive or MediaFire link.');
  }

  const idToken = await user.getIdToken();
  const formData = new FormData();
  formData.append('file', file);

  return new Promise<UploadedDownloadInfo>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', '/api/admin/upload-download');
    xhr.setRequestHeader('Authorization', `Bearer ${idToken}`);

    xhr.upload.onprogress = (evt) => {
      if (evt.lengthComputable && onProgress) {
        onProgress(Math.min(99, Math.round((evt.loaded / evt.total) * 100)));
      }
    };

    xhr.onload = () => {
      try {
        const parsed = JSON.parse(xhr.responseText || '{}') as UploadedDownloadInfo & { error?: string };
        if (xhr.status >= 200 && xhr.status < 300 && parsed.url) {
          onProgress?.(100);
          resolve(parsed);
        } else {
          reject(new Error(parsed.error || 'File upload failed.'));
        }
      } catch {
        reject(new Error('Invalid server response during file upload.'));
      }
    };

    xhr.onerror = () => reject(new Error('Network error while uploading file.'));
    xhr.send(formData);
  });
}

export async function deleteAdminDownloadFile(downloadUrl: string): Promise<void> {
  const user = auth.currentUser;
  if (!user || !downloadUrl.startsWith('/api/downloads/file/')) return;
  const filename = downloadUrl.replace('/api/downloads/file/', '').split('?')[0];
  if (!filename) return;
  const idToken = await user.getIdToken();
  await fetch(`/api/admin/download/${encodeURIComponent(filename)}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${idToken}` },
  });
}

