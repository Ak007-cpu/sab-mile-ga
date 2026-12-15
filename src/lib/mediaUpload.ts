import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { auth, storage } from './firebase';

const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif']);
const ALLOWED_VIDEO_TYPES = new Set(['video/mp4', 'video/webm', 'video/quicktime']);

export async function uploadMarketplaceMedia(
  file: File,
  folder: 'ads' | 'avatars' = 'ads'
): Promise<string> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Please sign in before uploading photos or videos.');
  }

  const isVideo = ALLOWED_VIDEO_TYPES.has(file.type);
  const isImage = ALLOWED_IMAGE_TYPES.has(file.type);
  if (!isImage && !isVideo) {
    throw new Error('Unsupported file format. Upload JPEG, PNG, WebP images or MP4/WebM video.');
  }
  if (folder === 'avatars' && !isImage) {
    throw new Error('Profile photo must be a JPEG, PNG, or WebP image.');
  }
  if (isImage && file.size > 6 * 1024 * 1024) {
    throw new Error('Image size must be under 6 MB.');
  }
  if (isVideo && file.size > 15 * 1024 * 1024) {
    throw new Error('Video size must be under 15 MB.');
  }

  const safeExt = file.name.split('.').pop()?.replace(/[^a-zA-Z0-9]/g, '').toLowerCase() || (isVideo ? 'mp4' : 'jpg');
  const fileName = `${Date.now()}_${Math.random().toString(36).slice(2, 10)}.${safeExt}`;

  // Primary: Firebase Cloud Storage
  try {
    const storageRef = ref(storage, `${folder}/${user.uid}/${fileName}`);
    await uploadBytes(storageRef, file, { contentType: file.type });
    return await getDownloadURL(storageRef);
  } catch {
    const idToken = await user.getIdToken();
    const formData = new FormData();
    formData.append('file', file);

    const resp = await fetch('/api/upload', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${idToken}`,
      },
      body: formData,
    });

    if (!resp.ok) {
      const payload = (await resp.json().catch(() => ({}))) as { error?: string };
      throw new Error(payload.error || 'Media upload failed. Please try again.');
    }

    const data = (await resp.json()) as { url: string };
    return data.url;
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
