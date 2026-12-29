import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import multer from 'multer';
import dotenv from 'dotenv';
import sharp from 'sharp';
import { GoogleGenAI } from '@google/genai';
import { generateVAPIDKeys, sendNotification, setVapidDetails } from 'web-push';

dotenv.config();

const app = express();
app.set('trust proxy', 1);
const PORT = Number(process.env.PORT) || 3000;
const PUBLIC_DEFAULT_ORIGIN = 'https://sabmilega.live';

function isPrivateOrLocalOrigin(rawUrl: string): boolean {
  const lower = rawUrl.toLowerCase();
  return (
    lower.includes('localhost') ||
    lower.includes('127.0.0.1') ||
    lower.includes('0.0.0.0') ||
    lower.includes('ais-dev-') ||
    lower.includes('ais-pre-')
  );
}

function resolvePublicOrigin(req: express.Request): string {
  const forwardedHost = (req.get('x-forwarded-host') || '').split(',')[0].trim();
  const host = forwardedHost || (req.get('host') || '').trim();
  if (host && !isPrivateOrLocalOrigin(host)) {
    const protoHeader = (req.get('x-forwarded-proto') || '').split(',')[0].trim().toLowerCase();
    const proto = protoHeader === 'http' || protoHeader === 'https' ? protoHeader : 'https';
    return `${proto}://${host}`;
  }
  const envUrl = (process.env.APP_URL || '').trim().replace(/\/+$/, '');
  if (/^https?:\/\//i.test(envUrl) && envUrl !== 'MY_APP_URL' && !isPrivateOrLocalOrigin(envUrl)) {
    return envUrl;
  }
  return PUBLIC_DEFAULT_ORIGIN;
}
const rootDir = process.cwd();
const uploadsDir = path.resolve(rootDir, 'uploads');
const apkDir = path.resolve(uploadsDir, 'apk');
const downloadsDir = path.resolve(uploadsDir, 'downloads');
const BOOTSTRAP_ADMIN_EMAIL = 'imran007khi@gmail.com';

if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}
if (!fs.existsSync(apkDir)) {
  fs.mkdirSync(apkDir, { recursive: true });
}
if (!fs.existsSync(downloadsDir)) {
  fs.mkdirSync(downloadsDir, { recursive: true });
}

let firebaseProjectId = '';
let firebaseDatabaseId = '';
let firebaseApiKey = '';
try {
  const cfgRaw = fs.readFileSync(path.join(rootDir, 'firebase-applet-config.json'), 'utf8');
  const cfg = JSON.parse(cfgRaw);
  firebaseApiKey = typeof cfg.apiKey === 'string' ? cfg.apiKey : '';
  firebaseProjectId = typeof cfg.projectId === 'string' ? cfg.projectId : '';
  firebaseDatabaseId = typeof cfg.firestoreDatabaseId === 'string' ? cfg.firestoreDatabaseId : '(default)';
} catch {
  firebaseApiKey = '';
}

app.set('trust proxy', 1);
app.use(express.json({ limit: '1mb' }));

// Allowed media MIME types mapped to safe extensions
const ALLOWED_MIME_EXT: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/pjpeg': '.jpg',
  'image/png': '.png',
  'image/x-png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
  'image/heic': '.heic',
  'image/heif': '.heif',
  'image/avif': '.avif',
  'video/mp4': '.mp4',
  'video/webm': '.webm',
  'video/quicktime': '.mov',
  'video/x-m4v': '.m4v',
  'video/3gpp': '.3gp',
  'video/x-matroska': '.mkv',
};

const ALLOWED_EXT_FALLBACK = new Set([
  '.jpg',
  '.jpeg',
  '.png',
  '.webp',
  '.gif',
  '.heic',
  '.heif',
  '.avif',
  '.mp4',
  '.webm',
  '.mov',
  '.m4v',
  '.3gp',
  '.mkv',
]);

function resolveMediaExt(mimetype: string, originalname: string): string | null {
  const cleanMime = (mimetype || '').toLowerCase();
  if (ALLOWED_MIME_EXT[cleanMime]) return ALLOWED_MIME_EXT[cleanMime];
  const ext = path.extname(originalname || '').toLowerCase();
  if (ALLOWED_EXT_FALLBACK.has(ext)) return ext === '.jpeg' ? '.jpg' : ext;
  return null;
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 25 * 1024 * 1024,
    files: 8,
  },
  fileFilter: (_req, file, cb) => {
    if (resolveMediaExt(file.mimetype, file.originalname)) {
      cb(null, true);
    } else {
      cb(new Error('Unsupported file format. Only JPEG, PNG, WebP, GIF, MP4, MOV, 3GP, and WebM are allowed.'));
    }
  },
});

// Disk-backed multer for Android APK uploads (up to 150 MB)
const apkUpload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, apkDir),
    filename: (_req, _file, cb) => {
      const safeName = `sab_mile_ga_${Date.now()}_${crypto.randomUUID().replace(/-/g, '').slice(0, 10)}.apk`;
      cb(null, safeName);
    },
  }),
  limits: {
    fileSize: 150 * 1024 * 1024, // 150 MB max APK size
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    const mime = (file.mimetype || '').toLowerCase();
    const allowedApkMimes = new Set([
      '',
      'application/vnd.android.package-archive',
      'application/octet-stream',
      'application/zip',
      'application/x-zip-compressed',
      'application/java-archive',
    ]);
    if (ext === '.apk' && allowedApkMimes.has(mime)) {
      cb(null, true);
    } else {
      cb(new Error('Only valid Android .apk files are allowed.'));
    }
  },
});

const ALLOWED_DOWNLOAD_EXT_MIME: Record<string, string> = {
  '.apk': 'application/vnd.android.package-archive',
  '.zip': 'application/zip',
  '.rar': 'application/vnd.rar',
  '.7z': 'application/x-7z-compressed',
  '.exe': 'application/octet-stream',
  '.msi': 'application/x-msi',
  '.dmg': 'application/octet-stream',
  '.deb': 'application/vnd.debian.binary-package',
  '.pdf': 'application/pdf',
  '.tar': 'application/x-tar',
  '.gz': 'application/gzip',
};

const downloadFileUpload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, downloadsDir),
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname || '').toLowerCase();
      const safeExt = ALLOWED_DOWNLOAD_EXT_MIME[ext] ? ext : '.bin';
      const safeName = `smg_dl_${Date.now()}_${crypto.randomUUID().replace(/-/g, '').slice(0, 10)}${safeExt}`;
      cb(null, safeName);
    },
  }),
  limits: {
    fileSize: 200 * 1024 * 1024, // 200 MB max file size
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    if (ALLOWED_DOWNLOAD_EXT_MIME[ext]) {
      cb(null, true);
    } else {
      cb(
        new Error(
          'Unsupported file type. Allowed: .apk, .zip, .rar, .7z, .exe, .msi, .dmg, .deb, .pdf, .tar, .gz'
        )
      );
    }
  },
});

interface VerifiedUser {
  uid: string;
  email?: string;
  emailVerified?: boolean;
  idToken: string;
}

async function verifyFirebaseBearerToken(authHeader: string | undefined): Promise<VerifiedUser | null> {
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const idToken = authHeader.slice(7).trim();
  if (!idToken || idToken.length > 4096 || !firebaseApiKey) return null;

  try {
    const resp = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(firebaseApiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      }
    );
    if (!resp.ok) return null;
    const data = (await resp.json()) as {
      users?: Array<{ localId?: string; email?: string; emailVerified?: boolean; disabled?: boolean }>;
    };
    const user = data.users?.[0];
    if (!user || !user.localId || user.disabled) return null;
    return {
      uid: user.localId,
      email: user.email,
      emailVerified: user.emailVerified,
      idToken,
    };
  } catch {
    return null;
  }
}

async function verifyAdminUser(authHeader: string | undefined): Promise<VerifiedUser | null> {
  const verified = await verifyFirebaseBearerToken(authHeader);
  if (!verified) return null;
  if (verified.email === BOOTSTRAP_ADMIN_EMAIL && verified.emailVerified) {
    return verified;
  }
  if (!firebaseProjectId || !firebaseDatabaseId) return null;
  try {
    const adminDocUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
      firebaseProjectId
    )}/databases/${encodeURIComponent(firebaseDatabaseId)}/documents/admins/${encodeURIComponent(verified.uid)}`;
    const resp = await fetch(adminDocUrl, {
      headers: { Authorization: `Bearer ${verified.idToken}` },
    });
    if (resp.ok) return verified;
    return null;
  } catch {
    return null;
  }
}

function isZipMagicBytes(filePath: string): boolean {
  try {
    const fd = fs.openSync(filePath, 'r');
    const buf = Buffer.alloc(4);
    const bytesRead = fs.readSync(fd, buf, 0, 4, 0);
    fs.closeSync(fd);
    return bytesRead === 4 && buf[0] === 0x50 && buf[1] === 0x4b && buf[2] === 0x03 && buf[3] === 0x04;
  } catch {
    return false;
  }
}

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'sab-mile-ga' });
});

// Authenticated media upload endpoint (used alongside Firebase Storage)
app.post('/api/upload', async (req, res) => {
  const verified = await verifyFirebaseBearerToken(req.headers.authorization);
  if (!verified) {
    res.status(401).json({ error: 'Authentication required to upload media.' });
    return;
  }

  upload.single('file')(req, res, (err) => {
    if (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Media upload failed.' });
      return;
    }

    const file = req.file;
    if (!file) {
      res.status(400).json({ error: 'No media file received.' });
      return;
    }

    const ext = resolveMediaExt(file.mimetype, file.originalname);
    if (!ext) {
      res.status(400).json({ error: 'Invalid file type.' });
      return;
    }

    const isVideo =
      file.mimetype.startsWith('video/') || ['.mp4', '.webm', '.mov', '.m4v', '.3gp', '.mkv'].includes(ext);
    if (!isVideo && file.size > 6 * 1024 * 1024) {
      res.status(400).json({ error: 'Image size must be 6MB or less.' });
      return;
    }

    const safeName = `${Date.now()}_${crypto.randomUUID().replace(/-/g, '')}${ext}`;
    const targetPath = path.resolve(uploadsDir, safeName);
    if (!targetPath.startsWith(uploadsDir + path.sep)) {
      res.status(400).json({ error: 'Invalid upload path.' });
      return;
    }

    fs.writeFileSync(targetPath, file.buffer);
    res.json({ url: `/uploads/${safeName}`, mimeType: file.mimetype, size: file.size });
  });
});

// Admin-only APK upload endpoint
app.post('/api/admin/upload-apk', async (req, res) => {
  const admin = await verifyAdminUser(req.headers.authorization);
  if (!admin) {
    res.status(403).json({ error: 'Administrator privileges required to upload an APK.' });
    return;
  }

  apkUpload.single('apk')(req, res, (err) => {
    if (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'APK upload failed.' });
      return;
    }

    const file = req.file;
    if (!file) {
      res.status(400).json({ error: 'No APK file received.' });
      return;
    }

    const resolved = path.resolve(file.path);
    if (!resolved.startsWith(apkDir + path.sep) || !isZipMagicBytes(resolved)) {
      if (fs.existsSync(resolved)) fs.unlinkSync(resolved);
      res.status(400).json({ error: 'Uploaded file is not a valid Android APK package.' });
      return;
    }

    const mb = (file.size / (1024 * 1024)).toFixed(1);
    res.json({
      url: `/api/apk/download/${file.filename}`,
      storedFileName: file.filename,
      originalName: path.basename(file.originalname || 'SAB-MILE-GA.apk').replace(/[^a-zA-Z0-9._-]/g, '_'),
      sizeBytes: file.size,
      sizeLabel: `${mb} MB`,
    });
  });
});

// Admin-only APK delete endpoint
app.delete('/api/admin/apk/:filename', async (req, res) => {
  const admin = await verifyAdminUser(req.headers.authorization);
  if (!admin) {
    res.status(403).json({ error: 'Administrator privileges required.' });
    return;
  }
  const rawName = req.params.filename || '';
  if (!/^[a-zA-Z0-9_.-]+\.apk$/.test(rawName)) {
    res.status(400).json({ error: 'Invalid APK filename.' });
    return;
  }
  const resolved = path.resolve(apkDir, rawName);
  if (!resolved.startsWith(apkDir + path.sep)) {
    res.status(400).json({ error: 'Invalid path.' });
    return;
  }
  if (fs.existsSync(resolved)) {
    fs.unlinkSync(resolved);
  }
  res.json({ ok: true });
});

// Public APK existence check endpoint (helps Admin verify if file exists on server disk)
app.get('/api/apk/exists/:filename', (req, res) => {
  const rawName = req.params.filename || '';
  if (!/^[a-zA-Z0-9_.-]+\.apk$/.test(rawName)) {
    res.status(400).json({ exists: false, error: 'Invalid APK filename' });
    return;
  }
  const resolved = path.resolve(apkDir, rawName);
  if (!resolved.startsWith(apkDir + path.sep) || !fs.existsSync(resolved)) {
    res.setHeader('Cache-Control', 'no-store');
    res.json({ exists: false });
    return;
  }
  try {
    const stat = fs.statSync(resolved);
    if (!stat.isFile() || stat.size <= 0) {
      res.setHeader('Cache-Control', 'no-store');
      res.json({ exists: false });
      return;
    }
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      exists: true,
      sizeBytes: stat.size,
      sizeLabel: `${(stat.size / (1024 * 1024)).toFixed(1)} MB`,
    });
  } catch {
    res.setHeader('Cache-Control', 'no-store');
    res.json({ exists: false });
  }
});

// Public APK download endpoint with proper Android MIME type, length, and attachment headers
function resolveSafeApkFile(rawName: string): { resolved: string; size: number } | null {
  if (!/^[a-zA-Z0-9_.-]+\.apk$/.test(rawName)) return null;
  const resolved = path.resolve(apkDir, rawName);
  if (!resolved.startsWith(apkDir + path.sep) || !fs.existsSync(resolved)) return null;
  try {
    const stat = fs.statSync(resolved);
    if (!stat.isFile() || stat.size <= 0) return null;
    return { resolved, size: stat.size };
  } catch {
    return null;
  }
}

function resolveDownloadApkName(rawQuery: unknown): string {
  const downloadNameRaw = typeof rawQuery === 'string' ? rawQuery : 'SAB-MILE-GA.apk';
  const cleaned = downloadNameRaw
    .trim()
    .replace(/[^a-zA-Z0-9._-]/g, '_')
    .replace(/\.apk$/i, '')
    .replace(/^\.+/, '');
  return `${cleaned || 'SAB-MILE-GA'}.apk`;
}

app.head('/api/apk/download/:filename', (req, res) => {
  const rawName = req.params.filename || '';
  const fileInfo = resolveSafeApkFile(rawName);
  if (!fileInfo) {
    res.status(404).end();
    return;
  }
  const safeDownloadName = resolveDownloadApkName(req.query.name);
  res.setHeader('Content-Type', 'application/vnd.android.package-archive');
  res.setHeader('Content-Disposition', `attachment; filename="${safeDownloadName}"`);
  res.setHeader('Content-Length', String(fileInfo.size));
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.status(200).end();
});

app.get('/api/apk/download/:filename', (req, res) => {
  const rawName = req.params.filename || '';
  if (!/^[a-zA-Z0-9_.-]+\.apk$/.test(rawName)) {
    res.status(400).send('Invalid APK filename');
    return;
  }
  const fileInfo = resolveSafeApkFile(rawName);
  if (!fileInfo) {
    res
      .status(404)
      .type('text/plain')
      .send('APK file not found on this server. Please re-upload the APK or configure a permanent HTTPS download link in Admin -> Android APK.');
    return;
  }

  const safeDownloadName = resolveDownloadApkName(req.query.name);
  res.setHeader('Content-Type', 'application/vnd.android.package-archive');
  res.setHeader('Content-Disposition', `attachment; filename="${safeDownloadName}"`);
  res.setHeader('Content-Length', String(fileInfo.size));
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.sendFile(fileInfo.resolved);
});

// Admin-only Games & Software file upload endpoint
app.post('/api/admin/upload-download', async (req, res) => {
  const admin = await verifyAdminUser(req.headers.authorization);
  if (!admin) {
    res.status(403).json({ error: 'Administrator privileges required to upload files.' });
    return;
  }

  downloadFileUpload.single('file')(req, res, (err) => {
    if (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'File upload failed.' });
      return;
    }

    const file = req.file;
    if (!file) {
      res.status(400).json({ error: 'No file received.' });
      return;
    }

    const resolved = path.resolve(file.path);
    const ext = path.extname(file.filename || '').toLowerCase();
    if (!resolved.startsWith(downloadsDir + path.sep) || !ALLOWED_DOWNLOAD_EXT_MIME[ext]) {
      if (fs.existsSync(resolved)) fs.unlinkSync(resolved);
      res.status(400).json({ error: 'Invalid uploaded file.' });
      return;
    }

    const sizeLabel =
      file.size >= 1024 * 1024
        ? `${(file.size / (1024 * 1024)).toFixed(1)} MB`
        : `${Math.max(1, Math.round(file.size / 1024))} KB`;
    const cleanOrigName = path
      .basename(file.originalname || `file${ext}`)
      .replace(/[^a-zA-Z0-9._-]/g, '_')
      .slice(0, 140);

    res.json({
      url: `/api/downloads/file/${file.filename}`,
      storedFileName: file.filename,
      originalName: cleanOrigName,
      sizeBytes: file.size,
      sizeLabel,
    });
  });
});

function resolveSafeDownloadFile(rawName: string): { resolved: string; size: number; ext: string } | null {
  if (!/^[a-zA-Z0-9_.-]+$/.test(rawName)) return null;
  const ext = path.extname(rawName).toLowerCase();
  if (!ALLOWED_DOWNLOAD_EXT_MIME[ext]) return null;
  const resolved = path.resolve(downloadsDir, rawName);
  if (!resolved.startsWith(downloadsDir + path.sep) || !fs.existsSync(resolved)) return null;
  try {
    const stat = fs.statSync(resolved);
    if (!stat.isFile() || stat.size <= 0) return null;
    return { resolved, size: stat.size, ext };
  } catch {
    return null;
  }
}

app.delete('/api/admin/download/:filename', async (req, res) => {
  const admin = await verifyAdminUser(req.headers.authorization);
  if (!admin) {
    res.status(403).json({ error: 'Administrator privileges required.' });
    return;
  }
  const rawName = req.params.filename || '';
  const ext = path.extname(rawName).toLowerCase();
  if (!/^[a-zA-Z0-9_.-]+$/.test(rawName) || !ALLOWED_DOWNLOAD_EXT_MIME[ext]) {
    res.status(400).json({ error: 'Invalid filename.' });
    return;
  }
  const resolved = path.resolve(downloadsDir, rawName);
  if (!resolved.startsWith(downloadsDir + path.sep)) {
    res.status(400).json({ error: 'Invalid path.' });
    return;
  }
  if (fs.existsSync(resolved)) {
    fs.unlinkSync(resolved);
  }
  res.json({ ok: true });
});

app.get('/api/downloads/exists/:filename', (req, res) => {
  const rawName = req.params.filename || '';
  const info = resolveSafeDownloadFile(rawName);
  res.setHeader('Cache-Control', 'no-store');
  if (!info) {
    res.json({ exists: false });
    return;
  }
  const sizeLabel =
    info.size >= 1024 * 1024
      ? `${(info.size / (1024 * 1024)).toFixed(1)} MB`
      : `${Math.max(1, Math.round(info.size / 1024))} KB`;
  res.json({ exists: true, sizeBytes: info.size, sizeLabel });
});

function resolveSafeAttachmentName(rawQuery: unknown, fallbackExt: string): string {
  const base = typeof rawQuery === 'string' ? rawQuery : `download${fallbackExt}`;
  const cleaned = base
    .trim()
    .replace(/[^a-zA-Z0-9._-]/g, '_')
    .replace(/^\.+/, '')
    .slice(0, 140);
  if (!cleaned) return `download${fallbackExt}`;
  return path.extname(cleaned).toLowerCase() === fallbackExt ? cleaned : `${cleaned}${fallbackExt}`;
}

app.head('/api/downloads/file/:filename', (req, res) => {
  const fileInfo = resolveSafeDownloadFile(req.params.filename || '');
  if (!fileInfo) {
    res.status(404).end();
    return;
  }
  const safeName = resolveSafeAttachmentName(req.query.name, fileInfo.ext);
  res.setHeader('Content-Type', ALLOWED_DOWNLOAD_EXT_MIME[fileInfo.ext] || 'application/octet-stream');
  res.setHeader('Content-Disposition', `attachment; filename="${safeName}"`);
  res.setHeader('Content-Length', String(fileInfo.size));
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.status(200).end();
});

app.get('/api/downloads/file/:filename', (req, res) => {
  const rawName = req.params.filename || '';
  const ext = path.extname(rawName).toLowerCase();
  if (!/^[a-zA-Z0-9_.-]+$/.test(rawName) || !ALLOWED_DOWNLOAD_EXT_MIME[ext]) {
    res.status(400).send('Invalid download filename');
    return;
  }
  const fileInfo = resolveSafeDownloadFile(rawName);
  if (!fileInfo) {
    res
      .status(404)
      .type('text/plain')
      .send('File not found on server. Please re-upload it or update to a permanent HTTPS link in Admin -> Games & Software.');
    return;
  }
  const safeName = resolveSafeAttachmentName(req.query.name, fileInfo.ext);
  res.setHeader('Content-Type', ALLOWED_DOWNLOAD_EXT_MIME[fileInfo.ext] || 'application/octet-stream');
  res.setHeader('Content-Disposition', `attachment; filename="${safeName}"`);
  res.setHeader('Content-Length', String(fileInfo.size));
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.sendFile(fileInfo.resolved);
});

// Serve uploaded media safely with confinement check
app.get('/uploads/:filename', (req, res) => {
  const rawName = req.params.filename || '';
  if (!/^[a-zA-Z0-9_.-]+$/.test(rawName)) {
    res.status(400).send('Invalid filename');
    return;
  }
  const resolved = path.resolve(uploadsDir, rawName);
  if (!resolved.startsWith(uploadsDir + path.sep) || !fs.existsSync(resolved)) {
    res.status(404).send('Not found');
    return;
  }
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
  res.sendFile(resolved);
});

const PERSISTENT_MEDIA_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/avif',
  'video/mp4',
  'video/webm',
]);
const mediaMemoryCache = new Map<string, { contentType: string; buffer: Buffer }>();

function sendMediaBuffer(
  req: express.Request,
  res: express.Response,
  contentType: string,
  buffer: Buffer
): void {
  res.setHeader('Content-Type', contentType);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
  res.setHeader('Accept-Ranges', 'bytes');

  const rangeHeader = req.headers.range;
  if (rangeHeader && rangeHeader.startsWith('bytes=')) {
    const [startStr, endStr] = rangeHeader.replace('bytes=', '').split('-');
    const start = Number.parseInt(startStr, 10);
    const end = endStr ? Number.parseInt(endStr, 10) : buffer.length - 1;
    if (
      Number.isFinite(start) &&
      Number.isFinite(end) &&
      start >= 0 &&
      end < buffer.length &&
      start <= end
    ) {
      const chunk = buffer.subarray(start, end + 1);
      res.status(206);
      res.setHeader('Content-Range', `bytes ${start}-${end}/${buffer.length}`);
      res.setHeader('Content-Length', String(chunk.length));
      res.send(chunk);
      return;
    }
  }

  res.setHeader('Content-Length', String(buffer.length));
  res.send(buffer);
}

const ogJpegCache = new Map<string, { buffer: Buffer; width: number; height: number }>();

function cacheOgJpeg(key: string, value: { buffer: Buffer; width: number; height: number }): void {
  if (ogJpegCache.size > 120) {
    const oldestKey = ogJpegCache.keys().next().value;
    if (oldestKey) ogJpegCache.delete(oldestKey);
  }
  ogJpegCache.set(key, value);
}

async function convertBufferToOgJpeg(
  cacheKey: string,
  inputBuffer: Buffer
): Promise<{ buffer: Buffer; width: number; height: number } | null> {
  const cached = ogJpegCache.get(cacheKey);
  if (cached) return cached;
  try {
    const { data, info } = await sharp(inputBuffer)
      .rotate()
      .resize({ width: 1200, height: 1200, fit: 'inside', withoutEnlargement: true })
      .jpeg({ quality: 82, mozjpeg: true })
      .toBuffer({ resolveWithObject: true });
    const result = {
      buffer: data,
      width: info.width || 0,
      height: info.height || 0,
    };
    cacheOgJpeg(cacheKey, result);
    return result;
  } catch {
    return null;
  }
}

async function loadPersistentMedia(
  mediaId: string
): Promise<{ contentType: string; buffer: Buffer } | { errorStatus: number; errorMessage: string }> {
  const cached = mediaMemoryCache.get(mediaId);
  if (cached) return cached;

  if (!firebaseProjectId || !firebaseDatabaseId) {
    return { errorStatus: 404, errorMessage: 'Media service unavailable' };
  }

  try {
    const docUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
      firebaseProjectId
    )}/databases/${encodeURIComponent(firebaseDatabaseId)}/documents/media/${encodeURIComponent(mediaId)}`;
    const resp = await fetch(docUrl, { signal: AbortSignal.timeout(4500) });
    if (!resp.ok) {
      return { errorStatus: resp.status === 404 ? 404 : 502, errorMessage: 'Media not found' };
    }
    const data = (await resp.json()) as {
      fields?: {
        contentType?: { stringValue?: string };
        dataBase64?: { stringValue?: string };
      };
    };
    const contentType = data.fields?.contentType?.stringValue || 'image/jpeg';
    const b64 = data.fields?.dataBase64?.stringValue || '';
    if (!PERSISTENT_MEDIA_TYPES.has(contentType) || !b64) {
      return { errorStatus: 404, errorMessage: 'Invalid media record' };
    }

    const buffer = Buffer.from(b64, 'base64');
    if (mediaMemoryCache.size > 120) {
      const oldestKey = mediaMemoryCache.keys().next().value;
      if (oldestKey) mediaMemoryCache.delete(oldestKey);
    }
    const record = { contentType, buffer };
    mediaMemoryCache.set(mediaId, record);
    return record;
  } catch {
    return { errorStatus: 502, errorMessage: 'Failed to load media' };
  }
}

// Serve persistent Firestore-stored images & short clips (survives Render restarts/redeploys)
app.get('/api/media/:mediaId', async (req, res) => {
  const mediaId = req.params.mediaId || '';
  if (!/^[a-zA-Z0-9_-]{2,128}$/.test(mediaId)) {
    res.status(400).send('Invalid media ID');
    return;
  }
  const result = await loadPersistentMedia(mediaId);
  if ('errorStatus' in result) {
    res.status(result.errorStatus).send(result.errorMessage);
    return;
  }
  sendMediaBuffer(req, res, result.contentType, result.buffer);
});

// WhatsApp / Facebook / Social Preview JPEG endpoint — converts WebP/AVIF/PNG & large JPEGs into crisp <300KB JPEG
app.get('/api/og-image/media/:mediaFile', async (req, res) => {
  const rawFile = req.params.mediaFile || '';
  const mediaId = rawFile.replace(/\.jpe?g$/i, '');
  if (!/^[a-zA-Z0-9_-]{2,128}$/.test(mediaId)) {
    res.status(400).send('Invalid media ID');
    return;
  }
  const result = await loadPersistentMedia(mediaId);
  if ('errorStatus' in result) {
    res.status(result.errorStatus).send(result.errorMessage);
    return;
  }
  if (!result.contentType.startsWith('image/')) {
    res.status(415).send('Media is not an image');
    return;
  }
  const converted = await convertBufferToOgJpeg(`media:${mediaId}`, result.buffer);
  if (converted) {
    sendMediaBuffer(req, res, 'image/jpeg', converted.buffer);
    return;
  }
  sendMediaBuffer(req, res, result.contentType, result.buffer);
});

app.get('/api/og-image/asset/:filename', async (req, res) => {
  const rawName = (req.params.filename || '').replace(/\.og\.jpg$/i, '');
  if (!/^[a-zA-Z0-9_.-]+$/.test(rawName)) {
    res.status(400).send('Invalid filename');
    return;
  }
  const assetsDir = path.resolve(rootDir, 'src', 'assets', 'images');
  const resolved = path.resolve(assetsDir, rawName);
  if (!resolved.startsWith(assetsDir + path.sep) || !fs.existsSync(resolved)) {
    res.status(404).send('Not found');
    return;
  }
  const inputBuffer = fs.readFileSync(resolved);
  const converted = await convertBufferToOgJpeg(`asset:${rawName}`, inputBuffer);
  if (converted) {
    sendMediaBuffer(req, res, 'image/jpeg', converted.buffer);
    return;
  }
  sendMediaBuffer(req, res, guessIconMimeType(rawName), inputBuffer);
});

app.get('/api/og-image/upload/:filename', async (req, res) => {
  const rawName = (req.params.filename || '').replace(/\.og\.jpg$/i, '');
  if (!/^[a-zA-Z0-9_.-]+$/.test(rawName)) {
    res.status(400).send('Invalid filename');
    return;
  }
  const resolved = path.resolve(uploadsDir, rawName);
  if (!resolved.startsWith(uploadsDir + path.sep) || !fs.existsSync(resolved)) {
    res.status(404).send('Not found');
    return;
  }
  const inputBuffer = fs.readFileSync(resolved);
  const converted = await convertBufferToOgJpeg(`upload:${rawName}`, inputBuffer);
  if (converted) {
    sendMediaBuffer(req, res, 'image/jpeg', converted.buffer);
    return;
  }
  sendMediaBuffer(req, res, guessIconMimeType(rawName), inputBuffer);
});

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

interface AdShareMeta {
  title: string;
  description: string;
  price: number;
  city: string;
  area: string;
  image?: string;
  imageType?: string;
  imageWidth?: number;
  imageHeight?: number;
}

async function fetchPublicAdShareMeta(adId: string): Promise<AdShareMeta | null> {
  if (!firebaseProjectId || !firebaseDatabaseId || !/^[a-zA-Z0-9_-]{2,128}$/.test(adId)) {
    return null;
  }
  const cols = ['ads', 'paid_featured_ads', 'demo_ads'] as const;

  const fetchFromCol = async (col: (typeof cols)[number]): Promise<AdShareMeta | null> => {
    try {
      const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
        firebaseProjectId
      )}/databases/${encodeURIComponent(firebaseDatabaseId)}/documents/${col}/${encodeURIComponent(adId)}`;
      const resp = await fetch(url, { signal: AbortSignal.timeout(3500) });
      if (!resp.ok) return null;
      const doc = (await resp.json()) as {
        fields?: {
          title?: { stringValue?: string };
          description?: { stringValue?: string };
          city?: { stringValue?: string };
          area?: { stringValue?: string };
          price?: { integerValue?: string; doubleValue?: number };
          status?: { stringValue?: string };
          isActive?: { booleanValue?: boolean };
          images?: { arrayValue?: { values?: Array<{ stringValue?: string }> } };
        };
      };
      const f = doc.fields;
      if (!f?.title?.stringValue) return null;
      if (col === 'ads' && f.status?.stringValue !== 'approved') return null;
      if (col !== 'ads' && f.isActive?.booleanValue === false) return null;

      const rawPrice = f.price?.integerValue ? Number(f.price.integerValue) : (f.price?.doubleValue ?? 0);
      const allImgs = (f.images?.arrayValue?.values || [])
        .map((v) => v?.stringValue?.trim() || '')
        .filter(Boolean);
      const firstImg = allImgs[0] || undefined;
      return {
        title: f.title.stringValue,
        description: f.description?.stringValue || 'View full details on SAB MILE GA.',
        price: Number.isFinite(rawPrice) ? rawPrice : 0,
        city: f.city?.stringValue || 'Pakistan',
        area: f.area?.stringValue || '',
        image: firstImg,
      };
    } catch {
      return null;
    }
  };

  const results = await Promise.all(cols.map(fetchFromCol));
  const found = results.find((item): item is AdShareMeta => item !== null) || null;
  if (!found || !found.image) return found;

  // Map local/Firestore images to our fast JPEG OG endpoint so WhatsApp/Facebook always render product photos
  const cleanImg = found.image.split('?')[0];
  const mediaMatch = cleanImg.match(/^\/api\/media\/([a-zA-Z0-9_-]{2,128})$/);
  if (mediaMatch) {
    const mediaId = mediaMatch[1];
    found.image = `/api/og-image/media/${mediaId}.jpg`;
    found.imageType = 'image/jpeg';
    try {
      const mediaRec = await loadPersistentMedia(mediaId);
      if (!('errorStatus' in mediaRec) && mediaRec.contentType.startsWith('image/')) {
        const converted = await convertBufferToOgJpeg(`media:${mediaId}`, mediaRec.buffer);
        if (converted) {
          found.imageWidth = converted.width || undefined;
          found.imageHeight = converted.height || undefined;
        }
      }
    } catch {
      // still emit the .jpg OG endpoint URL
    }
    return found;
  }

  const assetMatch = cleanImg.match(/^\/src\/assets\/images\/([a-zA-Z0-9_.-]+)$/);
  if (assetMatch) {
    const filename = assetMatch[1];
    const resolved = path.resolve(rootDir, 'src', 'assets', 'images', filename);
    if (resolved.startsWith(path.resolve(rootDir, 'src', 'assets', 'images') + path.sep) && fs.existsSync(resolved)) {
      found.image = `/api/og-image/asset/${filename}.og.jpg`;
      found.imageType = 'image/jpeg';
      try {
        const converted = await convertBufferToOgJpeg(`asset:${filename}`, fs.readFileSync(resolved));
        if (converted) {
          found.imageWidth = converted.width || undefined;
          found.imageHeight = converted.height || undefined;
        }
      } catch {
        // still emit the .jpg OG endpoint URL
      }
      return found;
    }
  }

  const uploadMatch = cleanImg.match(/^\/uploads\/([a-zA-Z0-9_.-]+)$/);
  if (uploadMatch) {
    const filename = uploadMatch[1];
    const resolved = path.resolve(uploadsDir, filename);
    if (resolved.startsWith(uploadsDir + path.sep) && fs.existsSync(resolved)) {
      found.image = `/api/og-image/upload/${filename}.og.jpg`;
      found.imageType = 'image/jpeg';
      try {
        const converted = await convertBufferToOgJpeg(`upload:${filename}`, fs.readFileSync(resolved));
        if (converted) {
          found.imageWidth = converted.width || undefined;
          found.imageHeight = converted.height || undefined;
        }
      } catch {
        // still emit the .jpg OG endpoint URL
      }
      return found;
    }
  }

  found.imageType = guessIconMimeType(cleanImg);
  return found;
}

function injectAdOpenGraphTags(html: string, origin: string, adId: string, meta: AdShareMeta): string {
  const formattedPrice = `PKR ${new Intl.NumberFormat('en-PK').format(Math.round(meta.price))}`;
  const fullTitle = `${meta.title} — ${formattedPrice} | SAB MILE GA`;
  const locationPart = [meta.area, meta.city].filter(Boolean).join(', ');
  const rawDesc = `${locationPart ? `${locationPart} · ` : ''}${meta.description.replace(/\s+/g, ' ').trim()}`.slice(0, 200);
  const pageUrl = `${origin}/ad/${encodeURIComponent(adId)}`;

  const absImage = meta.image
    ? /^https?:\/\//i.test(meta.image)
      ? meta.image
      : `${origin}${meta.image.startsWith('/') ? '' : '/'}${meta.image}`
    : '';

  const safeTitle = escapeHtml(fullTitle);
  const safeDesc = escapeHtml(rawDesc);
  const safeUrl = escapeHtml(pageUrl);
  const safeImg = absImage ? escapeHtml(absImage) : '';
  const safeAlt = escapeHtml(meta.title);
  const safeType = escapeHtml(meta.imageType || guessIconMimeType(absImage));

  let next = html
    .replace(/<title>[\s\S]*?<\/title>/i, `<title>${safeTitle}</title>`)
    .replace(/<link\b[^>]*\brel\s*=\s*["']canonical["'][^>]*>/gi, `<link rel="canonical" href="${safeUrl}" />`)
    .replace(
      /<meta\b[^>]*\b(?:property|name)\s*=\s*["'](?:og:url|og:title|og:description|twitter:title|twitter:description)["'][^>]*>/gi,
      ''
    );

  const metaTags = [
    `<meta property="og:url" content="${safeUrl}" />`,
    `<meta property="og:title" content="${safeTitle}" />`,
    `<meta property="og:description" content="${safeDesc}" />`,
    `<meta name="twitter:title" content="${safeTitle}" />`,
    `<meta name="twitter:description" content="${safeDesc}" />`,
  ];

  if (safeImg) {
    // Strip ALL existing og:image / twitter:image tags regardless of attribute order or line breaks
    next = next.replace(
      /<meta\b[^>]*\b(?:property|name)\s*=\s*["'](?:og:image(?::secure_url|:alt|:type|:width|:height)?|twitter:image(?::alt)?)["'][^>]*>/gi,
      ''
    );
    metaTags.push(
      `<meta property="og:image" content="${safeImg}" />`,
      `<meta property="og:image:secure_url" content="${safeImg}" />`,
      `<meta property="og:image:type" content="${safeType}" />`
    );
    if (meta.imageWidth && meta.imageHeight) {
      metaTags.push(
        `<meta property="og:image:width" content="${meta.imageWidth}" />`,
        `<meta property="og:image:height" content="${meta.imageHeight}" />`
      );
    }
    metaTags.push(
      `<meta property="og:image:alt" content="${safeAlt}" />`,
      `<meta name="twitter:image" content="${safeImg}" />`,
      `<meta name="twitter:image:alt" content="${safeAlt}" />`
    );
  }

  return next.replace(/<\/head>/i, `    ${metaTags.join('\n    ')}\n  </head>`);
}

const DEFAULT_LOGO_PATH = '/assets/aistudio/SabMilega_Marketplace_Logo_a73bca0e.png';
let cachedSiteLogo: { url: string; fetchedAt: number } | null = null;

function isSafeServerLogoUrl(raw?: string | null): boolean {
  if (typeof raw !== 'string') return false;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 600) return false;
  if (trimmed.startsWith('/assets/')) {
    return !trimmed.includes('..') && /^\/assets\/[a-zA-Z0-9_./-]+\.(png|jpe?g|webp|gif|svg)$/i.test(trimmed);
  }
  if (trimmed.startsWith('/api/media/') || trimmed.startsWith('/uploads/')) {
    return /^\/(api\/media|uploads)\/[a-zA-Z0-9_.-]+$/.test(trimmed);
  }
  if (!trimmed.startsWith('https://')) return false;
  try {
    return new URL(trimmed).protocol === 'https:';
  } catch {
    return false;
  }
}

async function fetchActiveSiteLogoUrl(): Promise<string> {
  if (cachedSiteLogo && Date.now() - cachedSiteLogo.fetchedAt < 30_000) {
    return cachedSiteLogo.url;
  }
  if (!firebaseProjectId || !firebaseDatabaseId) {
    return DEFAULT_LOGO_PATH;
  }
  try {
    const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
      firebaseProjectId
    )}/databases/${encodeURIComponent(firebaseDatabaseId)}/documents/settings/site`;
    const resp = await fetch(url, { signal: AbortSignal.timeout(1500) });
    if (!resp.ok) {
      return DEFAULT_LOGO_PATH;
    }
    const doc = (await resp.json()) as {
      fields?: { customLogoUrl?: { stringValue?: string } };
    };
    const rawLogo = doc.fields?.customLogoUrl?.stringValue?.trim() || '';
    const resolved = isSafeServerLogoUrl(rawLogo) ? rawLogo : DEFAULT_LOGO_PATH;
    cachedSiteLogo = { url: resolved, fetchedAt: Date.now() };
    return resolved;
  } catch {
    return cachedSiteLogo?.url || DEFAULT_LOGO_PATH;
  }
}

function guessIconMimeType(iconUrl: string): string {
  const lower = iconUrl.toLowerCase().split('?')[0];
  if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) return 'image/jpeg';
  if (lower.endsWith('.webp')) return 'image/webp';
  if (lower.endsWith('.avif')) return 'image/avif';
  if (lower.endsWith('.gif')) return 'image/gif';
  return 'image/png';
}

function injectSiteLogoTags(html: string, origin: string, logoPathOrUrl: string): string {
  const absIcon = /^https?:\/\//i.test(logoPathOrUrl)
    ? logoPathOrUrl
    : `${origin}${logoPathOrUrl.startsWith('/') ? '' : '/'}${logoPathOrUrl}`;
  const safeIcon = escapeHtml(absIcon);
  const mime = guessIconMimeType(logoPathOrUrl);
  return html
    .replace(
      /<link\s+rel="icon"[^>]*\/?>/i,
      `<link rel="icon" type="${mime}" href="${safeIcon}" />`
    )
    .replace(
      /<link\s+rel="apple-touch-icon"[^>]*\/?>/i,
      `<link rel="apple-touch-icon" href="${safeIcon}" />`
    )
    .replace(
      /<meta\s+property="og:image"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:image" content="${safeIcon}" />`
    )
    .replace(
      /<meta\s+name="twitter:image"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="twitter:image" content="${safeIcon}" />`
    );
}

app.get('/manifest.webmanifest', async (req, res) => {
  const origin = resolvePublicOrigin(req);
  const activeLogo = await fetchActiveSiteLogoUrl();
  const absIcon = /^https?:\/\//i.test(activeLogo)
    ? activeLogo
    : `${origin}${activeLogo.startsWith('/') ? '' : '/'}${activeLogo}`;
  const mime = guessIconMimeType(activeLogo);

  res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.json({
    name: 'SAB MILE GA',
    short_name: 'SAB MILE GA',
    description: "Pakistan's trusted classifieds marketplace for mobiles, cars, property, laptops, and services in PKR.",
    start_url: '/',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#ffffff',
    theme_color: '#065f46',
    icons: [
      { src: absIcon, sizes: '192x192', type: mime, purpose: 'any' },
      { src: absIcon, sizes: '512x512', type: mime, purpose: 'any maskable' },
    ],
  });
});

function injectPropertyBotMetaTags(html: string, origin: string): string {
  const safeOrigin = escapeXml(origin.replace(/\/+$/, ''));
  const icon512 = `${safeOrigin}/assets/property-bot-512.png`;
  const appleIcon = `${safeOrigin}/assets/property-bot-apple-touch-icon.png`;
  const pageUrl = `${safeOrigin}/property-bot`;
  const title = 'Property Agent — SAB MILE GA';
  const description =
    'Ask Pakistan property, plot, house, flat, rent, and sq ft / gaz / marla rates with SAB MILE GA Property Agent.';

  return html
    .replace(/<title>[\s\S]*?<\/title>/i, `<title>${title}</title>`)
    .replace(
      /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="description" content="${description}" />`
    )
    .replace(
      /<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/i,
      `<link rel="canonical" href="${pageUrl}" />`
    )
    .replace(
      /<link\s+rel="manifest"\s+href="[^"]*"\s*\/?>/i,
      `<link rel="manifest" href="/property-bot.webmanifest" />`
    )
    .replace(
      /<link\s+rel="icon"[^>]*\/?>/i,
      `<link rel="icon" type="image/png" href="${icon512}" />`
    )
    .replace(
      /<link\s+rel="apple-touch-icon"[^>]*\/?>/i,
      `<link rel="apple-touch-icon" sizes="180x180" href="${appleIcon}" />`
    )
    .replace(
      /<meta\s+name="theme-color"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="theme-color" content="#064e3b" />`
    )
    .replace(
      /<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:url" content="${pageUrl}" />`
    )
    .replace(
      /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:title" content="${title}" />`
    )
    .replace(
      /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:description" content="${description}" />`
    )
    .replace(
      /<meta\s+property="og:image"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:image" content="${icon512}" />`
    )
    .replace(
      /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="twitter:title" content="${title}" />`
    )
    .replace(
      /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="twitter:description" content="${description}" />`
    )
    .replace(
      /<meta\s+name="twitter:image"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="twitter:image" content="${icon512}" />`
    );
}

app.get('/property-bot.webmanifest', (req, res) => {
  const origin = resolvePublicOrigin(req).replace(/\/+$/, '');
  res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Cache-Control', 'no-store');
  res.json({
    id: '/property-bot',
    name: 'Property Agent — SAB MILE GA',
    short_name: 'Property Agent',
    description:
      'Instant Pakistan property, plot, house, flat, rent, and sq ft / gaz / marla rates powered by SAB MILE GA.',
    start_url: '/property-bot',
    scope: '/property-bot',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#ffffff',
    theme_color: '#064e3b',
    categories: ['business', 'finance', 'lifestyle'],
    icons: [
      {
        src: `${origin}/assets/property-bot-192.png`,
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: `${origin}/assets/property-bot-512.png`,
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: `${origin}/assets/property-bot-maskable-512.png`,
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
  });
});

app.get('/property-bot-sw.js', (_req, res) => {
  const filePath = path.resolve(rootDir, 'public', 'property-bot-sw.js');
  if (!fs.existsSync(filePath)) {
    res.status(404).send('Service worker not found');
    return;
  }
  res
    .status(200)
    .set({
      'Content-Type': 'application/javascript; charset=utf-8',
      'Access-Control-Allow-Origin': '*',
      'Cache-Control': 'no-store',
      'Service-Worker-Allowed': '/property-bot',
    })
    .sendFile(filePath);
});

// ============================================================
// City-Wise News Alerts Web Push (Standalone /alerts App)
// ============================================================

let cachedNewsAlertsBranding: { title: string; iconUrl: string; fetchedAt: number } | null = null;

function isSafeServerAlertIcon(raw?: string | null): boolean {
  if (typeof raw !== 'string') return false;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 600) return false;
  if (
    (trimmed.startsWith('/api/media/') ||
      trimmed.startsWith('/uploads/') ||
      trimmed.startsWith('/assets/')) &&
    !trimmed.includes('..')
  ) {
    return true;
  }
  if (!trimmed.startsWith('https://')) return false;
  try {
    return new URL(trimmed).protocol === 'https:';
  } catch {
    return false;
  }
}

async function fetchActiveNewsAlertsBranding(): Promise<{ title: string; iconUrl: string }> {
  if (cachedNewsAlertsBranding && Date.now() - cachedNewsAlertsBranding.fetchedAt < 30_000) {
    return {
      title: cachedNewsAlertsBranding.title,
      iconUrl: cachedNewsAlertsBranding.iconUrl,
    };
  }
  const fallback = { title: 'SAB MILE GA News Alerts', iconUrl: DEFAULT_LOGO_PATH };
  if (!firebaseProjectId || !firebaseDatabaseId) return fallback;
  try {
    const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
      firebaseProjectId
    )}/databases/${encodeURIComponent(firebaseDatabaseId)}/documents/settings/site`;
    const resp = await fetch(url, { signal: AbortSignal.timeout(1500) });
    if (!resp.ok) return fallback;
    const doc = (await resp.json()) as {
      fields?: {
        newsAlertsTitle?: { stringValue?: string };
        newsAlertsIconUrl?: { stringValue?: string };
      };
    };
    const rawTitle = (doc.fields?.newsAlertsTitle?.stringValue || '').trim().slice(0, 80);
    const rawIcon = (doc.fields?.newsAlertsIconUrl?.stringValue || '').trim();
    const resolved = {
      title: rawTitle || fallback.title,
      iconUrl: isSafeServerAlertIcon(rawIcon) ? rawIcon : fallback.iconUrl,
    };
    cachedNewsAlertsBranding = { ...resolved, fetchedAt: Date.now() };
    return resolved;
  } catch {
    return cachedNewsAlertsBranding
      ? { title: cachedNewsAlertsBranding.title, iconUrl: cachedNewsAlertsBranding.iconUrl }
      : fallback;
  }
}

function injectNewsAlertsMetaTags(
  html: string,
  origin: string,
  branding: { title: string; iconUrl: string }
): string {
  const safeOrigin = escapeXml(origin.replace(/\/+$/, ''));
  const absIcon = /^https?:\/\//i.test(branding.iconUrl)
    ? branding.iconUrl
    : `${origin.replace(/\/+$/, '')}${branding.iconUrl.startsWith('/') ? '' : '/'}${branding.iconUrl}`;
  const safeIcon = escapeHtml(absIcon);
  const safeTitle = escapeHtml(branding.title);
  const pageUrl = `${safeOrigin}/alerts`;
  const description =
    'Subscribe to free city-wise mobile news alerts for Karachi, Lahore, Islamabad, Peshawar, and all Pakistan.';
  const mime = guessIconMimeType(branding.iconUrl);

  return html
    .replace(/<title>[\s\S]*?<\/title>/i, `<title>${safeTitle}</title>`)
    .replace(
      /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="description" content="${description}" />`
    )
    .replace(
      /<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/i,
      `<link rel="canonical" href="${pageUrl}" />`
    )
    .replace(
      /<link\s+rel="manifest"\s+href="[^"]*"\s*\/?>/i,
      `<link rel="manifest" href="/news-alerts.webmanifest" />`
    )
    .replace(
      /<link\s+rel="icon"[^>]*\/?>/i,
      `<link rel="icon" type="${mime}" href="${safeIcon}" />`
    )
    .replace(
      /<link\s+rel="apple-touch-icon"[^>]*\/?>/i,
      `<link rel="apple-touch-icon" href="${safeIcon}" />`
    )
    .replace(
      /<meta\s+name="theme-color"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="theme-color" content="#0f766e" />`
    )
    .replace(
      /<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:url" content="${pageUrl}" />`
    )
    .replace(
      /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:title" content="${safeTitle}" />`
    )
    .replace(
      /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:description" content="${description}" />`
    )
    .replace(
      /<meta\s+property="og:image"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:image" content="${safeIcon}" />`
    )
    .replace(
      /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="twitter:title" content="${safeTitle}" />`
    )
    .replace(
      /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="twitter:description" content="${description}" />`
    )
    .replace(
      /<meta\s+name="twitter:image"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="twitter:image" content="${safeIcon}" />`
    );
}

app.get('/news-alerts.webmanifest', async (req, res) => {
  const origin = resolvePublicOrigin(req).replace(/\/+$/, '');
  const branding = await fetchActiveNewsAlertsBranding();
  const absIcon = /^https?:\/\//i.test(branding.iconUrl)
    ? branding.iconUrl
    : `${origin}${branding.iconUrl.startsWith('/') ? '' : '/'}${branding.iconUrl}`;
  const mime = guessIconMimeType(branding.iconUrl);

  res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Cache-Control', 'no-store');
  res.json({
    id: '/alerts',
    name: branding.title,
    short_name: branding.title.slice(0, 12),
    description: 'City-wise mobile news alerts for Karachi, Lahore, Islamabad, Peshawar, and Pakistan.',
    start_url: '/alerts',
    scope: '/alerts',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#f8fafc',
    theme_color: '#0f766e',
    icons: [
      { src: absIcon, sizes: '192x192', type: mime, purpose: 'any' },
      { src: absIcon, sizes: '512x512', type: mime, purpose: 'any' },
    ],
  });
});

app.get('/news-alerts-sw.js', (_req, res) => {
  const filePath = path.resolve(rootDir, 'public', 'news-alerts-sw.js');
  if (!fs.existsSync(filePath)) {
    res.status(404).send('Service worker not found');
    return;
  }
  res
    .status(200)
    .set({
      'Content-Type': 'application/javascript; charset=utf-8',
      'Cache-Control': 'no-store',
      'Service-Worker-Allowed': '/alerts',
    })
    .sendFile(filePath);
});

function getConfiguredVapidCredentials(): {
  publicKey: string;
  privateKey: string;
  subject: string;
} | null {
  const publicKey = (process.env.VAPID_PUBLIC_KEY || '').trim();
  const privateKey = (process.env.VAPID_PRIVATE_KEY || '').trim();
  const rawSubject = (process.env.VAPID_SUBJECT || '').trim();
  if (
    !publicKey ||
    !privateKey ||
    publicKey === 'MY_VAPID_PUBLIC_KEY' ||
    privateKey === 'MY_VAPID_PRIVATE_KEY'
  ) {
    return null;
  }
  const subject = /^(mailto:|https:\/\/)/i.test(rawSubject)
    ? rawSubject
    : 'mailto:imran007khi@gmail.com';
  return { publicKey, privateKey, subject };
}

app.get('/api/push/config', (_req, res) => {
  const creds = getConfiguredVapidCredentials();
  res.setHeader('Cache-Control', 'no-store');
  res.json({
    configured: Boolean(creds),
    publicKey: creds ? creds.publicKey : '',
  });
});

app.post('/api/push/generate-keys', async (req, res) => {
  const admin = await verifyAdminUser(req.headers.authorization);
  if (!admin) {
    res.status(403).json({ error: 'Administrator privileges required.' });
    return;
  }
  const keys = generateVAPIDKeys();
  res.setHeader('Cache-Control', 'no-store');
  res.json({
    publicKey: keys.publicKey,
    privateKey: keys.privateKey,
    subject: 'mailto:imran007khi@gmail.com',
  });
});

app.post('/api/push/send', async (req, res) => {
  const admin = await verifyAdminUser(req.headers.authorization);
  if (!admin) {
    res.status(403).json({ error: 'Administrator privileges required to send news alerts.' });
    return;
  }

  const creds = getConfiguredVapidCredentials();
  if (!creds) {
    res.status(503).json({
      error:
        'Web Push keys are not configured yet. Set VAPID_PUBLIC_KEY and VAPID_PRIVATE_KEY in your server environment variables.',
    });
    return;
  }

  const rawTitle = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
  const rawBody = typeof req.body?.body === 'string' ? req.body.body.trim() : '';
  const rawCity = typeof req.body?.city === 'string' ? req.body.city.trim() : 'All Pakistan';
  const rawUrl = typeof req.body?.url === 'string' ? req.body.url.trim() : '/alerts';
  const rawIcon = typeof req.body?.iconUrl === 'string' ? req.body.iconUrl.trim() : '';

  if (rawTitle.length < 2 || rawTitle.length > 100) {
    res.status(400).json({ error: 'Alert title must be between 2 and 100 characters.' });
    return;
  }
  if (rawBody.length < 2 || rawBody.length > 300) {
    res.status(400).json({ error: 'Alert message must be between 2 and 300 characters.' });
    return;
  }
  const city = rawCity.slice(0, 60) || 'All Pakistan';
  let targetUrl = '/alerts';
  if (rawUrl) {
    if (rawUrl.startsWith('/') && !rawUrl.startsWith('//') && rawUrl.length <= 600) {
      targetUrl = rawUrl;
    } else if (rawUrl.startsWith('https://') && rawUrl.length <= 600) {
      try {
        if (new URL(rawUrl).protocol === 'https:') targetUrl = rawUrl;
      } catch {
        res.status(400).json({ error: 'Alert link must be a valid relative path or https:// URL.' });
        return;
      }
    } else {
      res.status(400).json({ error: 'Alert link must be a valid relative path or https:// URL.' });
      return;
    }
  }

  const branding = await fetchActiveNewsAlertsBranding();
  const origin = resolvePublicOrigin(req).replace(/\/+$/, '');
  const chosenIcon = isSafeServerAlertIcon(rawIcon) ? rawIcon : branding.iconUrl;
  const absIcon = /^https?:\/\//i.test(chosenIcon)
    ? chosenIcon
    : `${origin}${chosenIcon.startsWith('/') ? '' : '/'}${chosenIcon}`;

  if (!firebaseProjectId || !firebaseDatabaseId) {
    res.status(503).json({ error: 'Database configuration missing on server.' });
    return;
  }

  try {
    setVapidDetails(creds.subject, creds.publicKey, creds.privateKey);
  } catch {
    res.status(503).json({
      error: 'VAPID keys on server are invalid. Please generate a fresh keypair and update env vars.',
    });
    return;
  }

  interface SubTarget {
    id: string;
    endpoint: string;
    p256dh: string;
    auth: string;
  }

  const targets: SubTarget[] = [];
  let pageToken = '';
  try {
    for (let page = 0; page < 10; page++) {
      const listUrl = new URL(
        `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
          firebaseProjectId
        )}/databases/${encodeURIComponent(firebaseDatabaseId)}/documents/push_subscriptions`
      );
      listUrl.searchParams.set('pageSize', '200');
      if (pageToken) listUrl.searchParams.set('pageToken', pageToken);

      const fsResp = await fetch(listUrl.toString(), {
        headers: { Authorization: `Bearer ${admin.idToken}` },
        signal: AbortSignal.timeout(8000),
      });
      if (!fsResp.ok) {
        res.status(502).json({ error: 'Could not read push subscribers from database.' });
        return;
      }
      const fsData = (await fsResp.json()) as {
        documents?: Array<{
          name?: string;
          fields?: {
            id?: { stringValue?: string };
            endpoint?: { stringValue?: string };
            p256dh?: { stringValue?: string };
            auth?: { stringValue?: string };
            city?: { stringValue?: string };
            isActive?: { booleanValue?: boolean };
          };
        }>;
        nextPageToken?: string;
      };
      for (const doc of fsData.documents || []) {
        const f = doc.fields;
        if (!f || f.isActive?.booleanValue === false) continue;
        const subCity = (f.city?.stringValue || 'All Pakistan').trim();
        if (
          city !== 'All Pakistan' &&
          subCity !== 'All Pakistan' &&
          subCity.toLowerCase() !== city.toLowerCase()
        ) {
          continue;
        }
        const endpoint = (f.endpoint?.stringValue || '').trim();
        const p256dh = (f.p256dh?.stringValue || '').trim();
        const auth = (f.auth?.stringValue || '').trim();
        const id = (f.id?.stringValue || doc.name?.split('/').pop() || '').trim();
        if (endpoint.startsWith('https://') && p256dh && auth && /^sub_[a-f0-9]{24,48}$/.test(id)) {
          targets.push({ id, endpoint, p256dh, auth });
        }
      }
      if (!fsData.nextPageToken) break;
      pageToken = fsData.nextPageToken;
    }
  } catch {
    res.status(502).json({ error: 'Failed while loading subscribers from database.' });
    return;
  }

  const payload = JSON.stringify({
    title: rawTitle,
    body: rawBody,
    icon: absIcon,
    badge: absIcon,
    url: targetUrl,
    tag: `smg-alert-${Date.now()}`,
  });

  let sent = 0;
  let failed = 0;
  const expiredIds: string[] = [];
  const BATCH_SIZE = 20;

  for (let i = 0; i < targets.length; i += BATCH_SIZE) {
    const batch = targets.slice(i, i + BATCH_SIZE);
    await Promise.all(
      batch.map(async (sub) => {
        try {
          await sendNotification(
            {
              endpoint: sub.endpoint,
              keys: { p256dh: sub.p256dh, auth: sub.auth },
            },
            payload,
            { TTL: 86400 }
          );
          sent += 1;
        } catch (err) {
          failed += 1;
          const statusCode = (err as { statusCode?: number })?.statusCode;
          if (statusCode === 404 || statusCode === 410) {
            expiredIds.push(sub.id);
          }
        }
      })
    );
  }

  res.setHeader('Cache-Control', 'no-store');
  res.json({
    ok: true,
    totalTargeted: targets.length,
    sent,
    failed,
    expiredIds,
    iconUsed: absIcon,
  });
});

let cachedSitemapXml: { xml: string; fetchedAt: number } | null = null;
const STATIC_SITEMAP_CATEGORIES = [
  'mobiles-tablets',
  'laptops-computers',
  'cars',
  'motorcycles',
  'property-sale',
  'property-rent',
  'vehicles',
  'electronics-appliances',
  'furniture-decor',
  'fashion-beauty',
  'jobs',
  'services',
  'animals-pets',
  'sports-hobbies',
  'business-industrial',
  'other-products',
];

function escapeXml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

async function fetchLiveAdIdsForSitemap(): Promise<Array<{ id: string; lastmod?: string }>> {
  if (!firebaseProjectId || !firebaseDatabaseId) return [];
  const base = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    firebaseProjectId
  )}/databases/${encodeURIComponent(firebaseDatabaseId)}/documents:runQuery`;

  const queryCollection = async (
    collectionId: string,
    fieldPath: string,
    valueObj: Record<string, unknown>
  ): Promise<Array<{ id: string; lastmod?: string }>> => {
    try {
      const resp = await fetch(base, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(4000),
        body: JSON.stringify({
          structuredQuery: {
            from: [{ collectionId }],
            where: { fieldFilter: { field: { fieldPath }, op: 'EQUAL', value: valueObj } },
            select: { fields: [{ fieldPath: 'id' }, { fieldPath: 'updatedAt' }] },
            limit: 500,
          },
        }),
      });
      if (!resp.ok) return [];
      const rows = (await resp.json()) as Array<{
        document?: {
          name?: string;
          updateTime?: string;
          fields?: { id?: { stringValue?: string }; updatedAt?: { timestampValue?: string } };
        };
      }>;
      const items: Array<{ id: string; lastmod?: string }> = [];
      for (const row of Array.isArray(rows) ? rows : []) {
        const doc = row.document;
        if (!doc?.name) continue;
        const id = (doc.fields?.id?.stringValue || doc.name.split('/').pop() || '').trim();
        if (!/^[a-zA-Z0-9_-]{2,128}$/.test(id)) continue;
        const rawTime = doc.fields?.updatedAt?.timestampValue || doc.updateTime || '';
        const lastmod = /^\d{4}-\d{2}-\d{2}/.test(rawTime) ? rawTime.slice(0, 10) : undefined;
        items.push({ id, lastmod });
      }
      return items;
    } catch {
      return [];
    }
  };

  const [approvedAds, paidAds] = await Promise.all([
    queryCollection('ads', 'status', { stringValue: 'approved' }),
    queryCollection('paid_featured_ads', 'isActive', { booleanValue: true }),
  ]);

  const seen = new Set<string>();
  const combined: Array<{ id: string; lastmod?: string }> = [];
  for (const item of [...paidAds, ...approvedAds]) {
    if (seen.has(item.id)) continue;
    seen.add(item.id);
    combined.push(item);
  }
  return combined;
}

app.get('/sitemap.xml', async (_req, res) => {
  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=600');
  if (cachedSitemapXml && Date.now() - cachedSitemapXml.fetchedAt < 10 * 60 * 1000) {
    res.send(cachedSitemapXml.xml);
    return;
  }

  const origin = PUBLIC_DEFAULT_ORIGIN;
  const entries: Array<{ loc: string; changefreq: string; priority: string; lastmod?: string }> = [
    { loc: `${origin}/`, changefreq: 'daily', priority: '1.0' },
    { loc: `${origin}/browse`, changefreq: 'hourly', priority: '0.9' },
    { loc: `${origin}/games`, changefreq: 'daily', priority: '0.9' },
    { loc: `${origin}/software`, changefreq: 'daily', priority: '0.9' },
    { loc: `${origin}/property-bot`, changefreq: 'weekly', priority: '0.8' },
    { loc: `${origin}/alerts`, changefreq: 'daily', priority: '0.8' },
    ...STATIC_SITEMAP_CATEGORIES.map((cat) => ({
      loc: `${origin}/category/${cat}`,
      changefreq: 'daily',
      priority: '0.8',
    })),
    { loc: `${origin}/about`, changefreq: 'monthly', priority: '0.5' },
    { loc: `${origin}/contact`, changefreq: 'monthly', priority: '0.5' },
    { loc: `${origin}/privacy`, changefreq: 'monthly', priority: '0.4' },
    { loc: `${origin}/terms`, changefreq: 'monthly', priority: '0.4' },
  ];

  const liveAds = await fetchLiveAdIdsForSitemap();
  for (const ad of liveAds) {
    entries.push({
      loc: `${origin}/ad/${encodeURIComponent(ad.id)}`,
      changefreq: 'weekly',
      priority: '0.7',
      lastmod: ad.lastmod,
    });
  }

  const xml =
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
    entries
      .map(
        (e) =>
          `  <url>\n` +
          `    <loc>${escapeXml(e.loc)}</loc>\n` +
          (e.lastmod ? `    <lastmod>${e.lastmod}</lastmod>\n` : '') +
          `    <changefreq>${e.changefreq}</changefreq>\n` +
          `    <priority>${e.priority}</priority>\n` +
          `  </url>`
      )
      .join('\n') +
    `\n</urlset>\n`;

  cachedSitemapXml = { xml, fetchedAt: Date.now() };
  res.send(xml);
});

app.get('/googlee6deb1dd783c4b89.html', (_req, res) => {
  res
    .status(200)
    .set({ 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' })
    .send('google-site-verification: googlee6deb1dd783c4b89.html');
});

app.get(['/ad-banner-468x60.html', '/ad-banner-320x50.html'], (req, res) => {
  const fileName = req.path.replace(/^\//, '');
  const filePath = path.resolve(rootDir, 'public', fileName);
  if (!fs.existsSync(filePath)) {
    res.status(404).send('Banner page not found');
    return;
  }
  res
    .status(200)
    .set({ 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' })
    .sendFile(filePath);
});

// ============================================================
// Property Rate AI Chatbot (Server-Side Gemini Interactions API)
// ============================================================

interface PropertyListingSummary {
  id: string;
  title: string;
  categoryId: 'property-sale' | 'property-rent';
  subcategory: string;
  price: number;
  negotiable: boolean;
  city: string;
  area: string;
  snippet: string;
  detailsSummary: string;
}

interface FirestoreFieldValue {
  stringValue?: string;
  integerValue?: string;
  doubleValue?: number;
  booleanValue?: boolean;
  mapValue?: { fields?: Record<string, FirestoreFieldValue> };
}

let cachedGeminiClient: { apiKey: string; client: GoogleGenAI } | null = null;
function getConfiguredGeminiApiKey(): string {
  const raw = (process.env.GEMINI_API_KEY || '').trim();
  if (!raw || raw === 'MY_GEMINI_API_KEY') return '';
  return raw;
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = getConfiguredGeminiApiKey();
  if (!apiKey) return null;
  if (!cachedGeminiClient || cachedGeminiClient.apiKey !== apiKey) {
    cachedGeminiClient = {
      apiKey,
      client: new GoogleGenAI({
        apiKey,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
      }),
    };
  }
  return cachedGeminiClient.client;
}

const PROPERTY_CHAT_WINDOW_MS = 60 * 1000;
const PROPERTY_CHAT_MAX_PER_WINDOW = 15;
const propertyChatRateBuckets = new Map<string, number[]>();

function checkPropertyChatRateLimit(clientKey: string): boolean {
  const now = Date.now();
  if (propertyChatRateBuckets.size > 500) {
    for (const [k, stamps] of propertyChatRateBuckets.entries()) {
      const fresh = stamps.filter((ts) => now - ts < PROPERTY_CHAT_WINDOW_MS);
      if (fresh.length === 0) propertyChatRateBuckets.delete(k);
      else propertyChatRateBuckets.set(k, fresh);
    }
  }
  const existing = (propertyChatRateBuckets.get(clientKey) || []).filter(
    (ts) => now - ts < PROPERTY_CHAT_WINDOW_MS
  );
  if (existing.length >= PROPERTY_CHAT_MAX_PER_WINDOW) {
    propertyChatRateBuckets.set(clientKey, existing);
    return false;
  }
  existing.push(now);
  propertyChatRateBuckets.set(clientKey, existing);
  return true;
}

function readFsString(field?: FirestoreFieldValue): string {
  return typeof field?.stringValue === 'string' ? field.stringValue.replace(/\s+/g, ' ').trim() : '';
}

function readFsNumber(field?: FirestoreFieldValue): number {
  if (typeof field?.doubleValue === 'number' && Number.isFinite(field.doubleValue)) {
    return field.doubleValue;
  }
  if (typeof field?.integerValue === 'string') {
    const n = Number(field.integerValue);
    if (Number.isFinite(n)) return n;
  }
  return 0;
}

function formatPkrCompact(amount: number): string {
  if (!Number.isFinite(amount) || amount <= 0) return 'Price on request';
  if (amount >= 10_000_000) {
    return `PKR ${(amount / 10_000_000).toFixed(2).replace(/\.00$/, '')} Crore`;
  }
  if (amount >= 100_000) {
    return `PKR ${(amount / 100_000).toFixed(2).replace(/\.00$/, '')} Lakh`;
  }
  return `PKR ${Math.round(amount).toLocaleString('en-US')}`;
}

let cachedPropertyListings: { items: PropertyListingSummary[]; fetchedAt: number } | null = null;

async function fetchPropertyListingsForChat(): Promise<PropertyListingSummary[]> {
  if (cachedPropertyListings && Date.now() - cachedPropertyListings.fetchedAt < 5 * 60 * 1000) {
    return cachedPropertyListings.items;
  }
  if (!firebaseProjectId || !firebaseDatabaseId) return [];

  const base = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    firebaseProjectId
  )}/databases/${encodeURIComponent(firebaseDatabaseId)}/documents:runQuery`;

  const queryCollection = async (
    collectionId: string,
    filterField: string,
    filterValue: Record<string, unknown>
  ): Promise<PropertyListingSummary[]> => {
    try {
      const resp = await fetch(base, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(4000),
        body: JSON.stringify({
          structuredQuery: {
            from: [{ collectionId }],
            where: { fieldFilter: { field: { fieldPath: filterField }, op: 'EQUAL', value: filterValue } },
            select: {
              fields: [
                { fieldPath: 'id' },
                { fieldPath: 'title' },
                { fieldPath: 'categoryId' },
                { fieldPath: 'subcategory' },
                { fieldPath: 'price' },
                { fieldPath: 'negotiable' },
                { fieldPath: 'city' },
                { fieldPath: 'area' },
                { fieldPath: 'description' },
                { fieldPath: 'details' },
              ],
            },
            limit: 150,
          },
        }),
      });
      if (!resp.ok) return [];
      const rows = (await resp.json()) as Array<{
        document?: {
          name?: string;
          fields?: Record<string, FirestoreFieldValue>;
        };
      }>;
      const results: PropertyListingSummary[] = [];
      for (const row of Array.isArray(rows) ? rows : []) {
        const doc = row.document;
        const fields = doc?.fields;
        if (!doc?.name || !fields) continue;
        const categoryId = readFsString(fields.categoryId);
        if (categoryId !== 'property-sale' && categoryId !== 'property-rent') continue;
        const id = (readFsString(fields.id) || doc.name.split('/').pop() || '').trim();
        if (!/^[a-zA-Z0-9_-]{2,128}$/.test(id)) continue;
        const title = readFsString(fields.title).slice(0, 120);
        if (!title) continue;
        const price = readFsNumber(fields.price);
        const city = readFsString(fields.city).slice(0, 60);
        const area = readFsString(fields.area).slice(0, 100);
        const subcategory = readFsString(fields.subcategory).slice(0, 60);
        const snippet = readFsString(fields.description).slice(0, 180);
        const detailsFields = fields.details?.mapValue?.fields;
        const detailParts: string[] = [];
        if (detailsFields) {
          for (const [k, v] of Object.entries(detailsFields).slice(0, 6)) {
            const val = readFsString(v) || (readFsNumber(v) > 0 ? String(readFsNumber(v)) : '');
            if (val && k.length <= 30 && val.length <= 40) {
              detailParts.push(`${k}: ${val}`);
            }
          }
        }
        results.push({
          id,
          title,
          categoryId,
          subcategory,
          price,
          negotiable: Boolean(fields.negotiable?.booleanValue),
          city,
          area,
          snippet,
          detailsSummary: detailParts.join(', '),
        });
      }
      return results;
    } catch {
      return [];
    }
  };

  const [paidItems, approvedItems] = await Promise.all([
    queryCollection('paid_featured_ads', 'isActive', { booleanValue: true }),
    queryCollection('ads', 'status', { stringValue: 'approved' }),
  ]);

  const seen = new Set<string>();
  const combined: PropertyListingSummary[] = [];
  for (const item of [...paidItems, ...approvedItems]) {
    if (seen.has(item.id)) continue;
    seen.add(item.id);
    combined.push(item);
  }

  cachedPropertyListings = { items: combined, fetchedAt: Date.now() };
  return combined;
}

const SEARCH_STOP_WORDS = new Set([
  'the',
  'and',
  'for',
  'with',
  'how',
  'much',
  'what',
  'rate',
  'rates',
  'price',
  'prices',
  'plot',
  'plots',
  'house',
  'home',
  'flat',
  'apartment',
  'rent',
  'sale',
  'buy',
  'hai',
  'hain',
  'main',
  'mein',
  'ka',
  'ki',
  'ke',
  'ko',
  'se',
  'ya',
  'bata',
  'batao',
  'bataen',
  'kitne',
  'kitna',
  'mil',
  'milta',
  'miljahe',
  'jaye',
  'sq',
  'sqft',
  'sqyd',
  'ft',
  'fit',
  'square',
  'gaz',
  'yard',
  'yards',
  'marla',
  'kanal',
  'property',
]);

function rankRelevantPropertyListings(
  queryText: string,
  listings: PropertyListingSummary[]
): PropertyListingSummary[] {
  if (listings.length === 0) return [];
  const lowerQuery = queryText.toLowerCase();
  const tokens = lowerQuery
    .split(/[^a-z0-9\u0600-\u06ff]+/)
    .filter((tok) => tok.length >= 2 && !SEARCH_STOP_WORDS.has(tok));
  const wantsRent = /\b(rent|rental|kiraya|kiraye|lease|portion)\b/i.test(lowerQuery);
  const wantsSale = /\b(buy|sale|purchase|khareed|kharid|plot)\b/i.test(lowerQuery);

  const scored = listings.map((item) => {
    const haystack = `${item.title} ${item.city} ${item.area} ${item.subcategory} ${item.snippet} ${item.detailsSummary}`.toLowerCase();
    let score = 0;
    for (const tok of tokens) {
      if (item.area.toLowerCase().includes(tok)) score += 5;
      else if (item.city.toLowerCase().includes(tok)) score += 4;
      else if (item.title.toLowerCase().includes(tok)) score += 3;
      else if (haystack.includes(tok)) score += 1;
    }
    if (wantsRent && !wantsSale && item.categoryId === 'property-rent') score += 3;
    if (wantsSale && !wantsRent && item.categoryId === 'property-sale') score += 2;
    return { item, score };
  });

  const matched = scored
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((entry) => entry.item);

  return matched.slice(0, 3);
}

function buildPropertySystemInstruction(
  allListings: PropertyListingSummary[],
  matchedListings: PropertyListingSummary[]
): string {
  const contextPool = matchedListings.length > 0 ? matchedListings : allListings.slice(0, 12);
  const listingLines =
    contextPool.length > 0
      ? contextPool
          .slice(0, 12)
          .map(
            (item) =>
              `- [${item.categoryId === 'property-rent' ? 'FOR RENT' : 'FOR SALE'}] ${item.title} | ${item.area ? `${item.area}, ` : ''}${item.city || 'Pakistan'} | ${formatPkrCompact(item.price)}${item.negotiable ? ' (Negotiable)' : ''}${item.detailsSummary ? ` | ${item.detailsSummary}` : ''}`
          )
          .join('\n')
      : '(Currently no live property listings matched in the database.)';

  return `You are the official Property Rate Assistant for SAB MILE GA (sabmilega.live), Pakistan's classifieds marketplace.

Your job is to help visitors with ANY real estate / property question in Pakistan with practical, accurate, well-structured estimates:
- Plot prices, house prices, portions, apartments/flats (2-bed, 3-bed, 4-bed DD), commercial shops, farmhouses, and monthly rents.
- Deep local awareness across Pakistan, especially:
  - Karachi: Scheme 33 (Sectors, Societies like Sector 17-A, 25-A, 38-A, 42-A, Saadi Town, Saadi Garden, Gulshan-e-Maymar nearby, Punjabi Saudagar, Lawyers Society, Teacher Society, Quetta Town, Chapal Uptown, Metroville, Zeenatabad, etc.), Gulshan-e-Iqbal, Gulistan-e-Johar, DHA Karachi (Phases 1–8), Clifton, PECHS, Bahadurabad, North Nazimabad, Federal B Area, Malir Cantt, Bahria Town Karachi, Surjani Town, Korangi, Gadap.
  - Lahore: DHA, Bahria Town, Johar Town, Gulberg, Model Town, Wapda Town, Lake City, Cantt, LDA City, Raiwind Road.
  - Islamabad & Rawalpindi: F/G/I/E/D Sectors, Bahria Town Phases 1–8, DHA, Gulberg Greens, Park View City, B-17, Top City, Chaklala, Saddar.
  - Other major cities: Faisalabad, Multan, Peshawar, Quetta, Hyderabad, Gujranwala, Sialkot.
- Exact area unit conversions (always show helpful math when user asks in sq ft, gaz, marla, or kanal):
  - 1 sq yd (gaz) = 9 sq ft (e.g., 120 sq yd = 1,080 sq ft; 80 sq yd = 720 sq ft; 200 sq yd = 1,800 sq ft; 240 sq yd = 2,160 sq ft; 400 sq yd = 3,600 sq ft; 500 sq yd = 4,500 sq ft).
  - 1 marla = 225 sq ft (Lahore/Bahria/DHA modern standard) OR 250/272 sq ft (older cities/Islamabad/Rawalpindi). Always clarify if relevant.
  - 1 kanal = 20 marla.
- Key factors affecting exact rates: exact block/sector/society, leased vs non-leased / transfer status (KDA/SBCA/MDA/CDA/LDA), corner / park-facing / west-open / main road, boundary wall, utility connections (K-Electric/gas/water), and construction quality (grey structure vs brand-new tiled/furnished).
- Helpful extra tips when relevant: transfer charges, stamp duty / FBR valuation vs market rate, filer vs non-filer tax impact, and documents to check (sale deed, allotment letter, NDC, site plan).

Language & Tone Rules:
- Always reply in the SAME language the user used: Roman Urdu if they write Roman Urdu, Urdu script if they write Urdu, English if they write English.
- Be friendly, concise, realistic, and easy to scan with short bullet points (no markdown tables, backticks, or code blocks; simple plain bullets and line breaks work best).
- Give realistic PKR price RANGES (in Lakh / Crore / PKR) — never pretend an exact single price is guaranteed. Always include one short line reminding the user that prices are approximate market estimates and should be verified on-site with a trusted local dealer.
- Do NOT make up fake SAB MILE GA listings. Only mention a live listing below if it actually appears in the list, and never print raw ad IDs (matching listings are automatically shown as clickable cards under your message).
- If the user asks something completely unrelated to property/real estate, politely steer them back to property rates, plots, houses, flats, rent, or area calculations.

Live Property Listings on SAB MILE GA (use for grounding when relevant):
${listingLines}`;
}

function stripWrappingQuotes(raw: string): string {
  const trimmed = raw.trim();
  if (
    trimmed.length >= 2 &&
    ((trimmed.startsWith('"') && trimmed.endsWith('"')) ||
      (trimmed.startsWith("'") && trimmed.endsWith("'")))
  ) {
    return trimmed.slice(1, -1).trim();
  }
  return trimmed;
}

function resolveFreeLlmApiConfig(): {
  config: { endpoint: string; apiKey: string; model: string } | null;
  issue: string | null;
} {
  const apiKey = stripWrappingQuotes(process.env.FREELLMAPI_API_KEY || '');
  const rawInput = stripWrappingQuotes(process.env.FREELLMAPI_BASE_URL || '');
  const hasKey = Boolean(apiKey && apiKey !== 'MY_FREELLMAPI_KEY');
  const hasBase = Boolean(rawInput && rawInput !== 'MY_FREELLMAPI_BASE_URL');

  if (!hasKey && !hasBase) {
    return { config: null, issue: null };
  }
  if (!hasBase) {
    return { config: null, issue: 'FREELLMAPI_BASE_URL is missing on the server.' };
  }
  if (!hasKey) {
    return { config: null, issue: 'FREELLMAPI_API_KEY is missing on the server.' };
  }

  let candidateBase = rawInput.replace(/\/+$/, '');
  if (!/^https?:\/\//i.test(candidateBase) && /^[a-z0-9.-]+\.[a-z]{2,}(\/|$)/i.test(candidateBase)) {
    candidateBase = `https://${candidateBase}`;
  }

  try {
    const parsed = new URL(candidateBase);
    if (parsed.protocol !== 'https:') {
      return { config: null, issue: 'FREELLMAPI_BASE_URL must start with https://.' };
    }
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '0.0.0.0' ||
      host === '::1' ||
      host.endsWith('.local') ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      host.startsWith('169.254.') ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(host)
    ) {
      return { config: null, issue: 'FREELLMAPI_BASE_URL must point to a public https:// server.' };
    }
    let cleanPath = parsed.pathname.replace(/\/+$/, '');
    cleanPath = cleanPath.replace(/\/chat\/completions$/i, '');
    const apiBasePath = cleanPath.endsWith('/v1') ? cleanPath : `${cleanPath}/v1`;
    const endpoint = `${parsed.origin}${apiBasePath}/chat/completions`;
    const model = stripWrappingQuotes(process.env.FREELLMAPI_MODEL || 'auto') || 'auto';
    return { config: { endpoint, apiKey, model }, issue: null };
  } catch {
    return { config: null, issue: 'FREELLMAPI_BASE_URL is not a valid URL.' };
  }
}

async function callFreeLlmApiChat(
  cfg: { endpoint: string; apiKey: string; model: string },
  systemInstruction: string,
  sanitized: Array<{ role: 'user' | 'assistant'; text: string }>
): Promise<{ reply?: string; status: number; error?: string }> {
  const resp = await fetch(cfg.endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${cfg.apiKey}`,
    },
    signal: AbortSignal.timeout(25000),
    body: JSON.stringify({
      model: cfg.model,
      messages: [
        { role: 'system', content: systemInstruction },
        ...sanitized.map((m) => ({ role: m.role, content: m.text })),
      ],
      temperature: 0.4,
      max_tokens: 750,
    }),
  });

  if (!resp.ok) {
    if (resp.status === 429) {
      return { status: 429, error: 'AI quota limit reached right now. Please try again in a minute.' };
    }
    if (resp.status === 401 || resp.status === 403) {
      return { status: 503, error: 'FREELLMAPI_API_KEY is invalid or missing permissions on the server.' };
    }
    return { status: 502, error: 'FreeLLMAPI did not return a valid reply right now. Please try again shortly.' };
  }

  const data = (await resp.json().catch(() => ({}))) as {
    choices?: Array<{ message?: { content?: string | Array<{ type?: string; text?: string }> } }>;
  };
  const content = data?.choices?.[0]?.message?.content;
  const reply =
    typeof content === 'string'
      ? content.trim()
      : Array.isArray(content)
      ? content
          .map((part) => (part?.type === 'text' && typeof part.text === 'string' ? part.text : ''))
          .join('')
          .trim()
      : '';

  if (!reply) {
    return { status: 502, error: 'The assistant returned an empty response. Please try again.' };
  }
  return { status: 200, reply };
}

app.post('/api/property-chat', async (req, res) => {
  const clientIp = (req.ip || req.socket.remoteAddress || 'unknown').toString();
  if (!checkPropertyChatRateLimit(clientIp)) {
    res.status(429).json({
      error: 'Too many requests. Please wait a minute and try again.',
    });
    return;
  }

  const rawMessages = req.body?.messages;
  if (!Array.isArray(rawMessages) || rawMessages.length === 0) {
    res.status(400).json({ error: 'Please send a non-empty messages array.' });
    return;
  }

  const sanitized: Array<{ role: 'user' | 'assistant'; text: string }> = [];
  for (const item of rawMessages.slice(-10)) {
    const role = item?.role === 'assistant' ? 'assistant' : item?.role === 'user' ? 'user' : null;
    const rawText = typeof item?.text === 'string' ? item.text.trim() : '';
    if (!role || !rawText) continue;
    if (role === 'user' && rawText.length > 1000) {
      res.status(400).json({ error: 'Each user question must be 1000 characters or fewer.' });
      return;
    }
    const text = role === 'assistant' ? rawText.slice(0, 1800) : rawText;
    sanitized.push({ role, text });
  }

  if (sanitized.length === 0 || sanitized[sanitized.length - 1].role !== 'user') {
    res.status(400).json({ error: 'The latest message must be a valid user question.' });
    return;
  }

  const { config: freeLlmCfg, issue: freeLlmIssue } = resolveFreeLlmApiConfig();
  const ai = getGeminiClient();
  if (!freeLlmCfg && !ai) {
    res.status(503).json({
      error:
        freeLlmIssue ||
        'AI Property Assistant is not configured yet. Please set FREELLMAPI_BASE_URL + FREELLMAPI_API_KEY (or GEMINI_API_KEY) on the server.',
    });
    return;
  }

  const latestUserQuestion = sanitized[sanitized.length - 1].text;
  const allListings = await fetchPropertyListingsForChat();
  const matchedListings = rankRelevantPropertyListings(latestUserQuestion, allListings);
  const systemInstruction = buildPropertySystemInstruction(allListings, matchedListings);

  const relatedListingsPayload = matchedListings.map((item) => ({
    id: item.id,
    title: item.title,
    price: item.price,
    city: item.city,
    area: item.area,
    categoryId: item.categoryId,
  }));

  if (freeLlmCfg) {
    try {
      const routerResult = await callFreeLlmApiChat(freeLlmCfg, systemInstruction, sanitized);
      if (routerResult.status === 200 && routerResult.reply) {
        res.json({ reply: routerResult.reply, relatedListings: relatedListingsPayload });
        return;
      }
      if (!ai) {
        res.status(routerResult.status).json({ error: routerResult.error });
        return;
      }
    } catch {
      if (!ai) {
        res.status(502).json({
          error: 'Unable to reach FreeLLMAPI right now. Please try again shortly.',
        });
        return;
      }
    }
  }

  if (!ai) {
    res.status(503).json({
      error: 'AI Property Assistant is not configured yet.',
    });
    return;
  }

  const conversationInput =
    sanitized.length === 1
      ? latestUserQuestion
      : sanitized
          .map((m) => `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.text}`)
          .join('\n\n') + '\n\nRespond to the latest User message above.';

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: conversationInput,
      system_instruction: systemInstruction,
      generation_config: { thinking_level: 'low' },
      store: false,
    });

    const reply = (interaction.output_text || '').trim();
    if (!reply) {
      res.status(502).json({ error: 'The assistant returned an empty response. Please try again.' });
      return;
    }

    res.json({
      reply,
      relatedListings: relatedListingsPayload,
    });
  } catch (err) {
    const rawMsg = err instanceof Error ? err.message : '';
    const lower = rawMsg.toLowerCase();
    const statusObj = (err as { status?: number })?.status;
    if (statusObj === 429 || lower.includes('quota') || lower.includes('rate limit') || lower.includes('resource_exhausted')) {
      res.status(429).json({
        error: 'AI quota limit reached right now. Please try again in a minute.',
      });
      return;
    }
    if (statusObj === 401 || statusObj === 403 || lower.includes('api key') || lower.includes('unauthorized')) {
      res.status(503).json({
        error: 'GEMINI_API_KEY is invalid or missing permissions on the server.',
      });
      return;
    }
    res.status(502).json({
      error: 'Unable to fetch a property rate reply right now. Please try again shortly.',
    });
  }
});

app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  const message = err instanceof Error ? err.message : 'Upload failed';
  res.status(400).json({ error: message });
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });

    app.get('/', async (req, res, next) => {
      try {
        const rawHtml = fs.readFileSync(path.resolve(rootDir, 'index.html'), 'utf8');
        const origin = resolvePublicOrigin(req);
        const activeLogo = await fetchActiveSiteLogoUrl();
        const withIcon = injectSiteLogoTags(rawHtml, origin, activeLogo);
        const transformed = await vite.transformIndexHtml(req.originalUrl, withIcon);
        res.status(200).set({ 'Content-Type': 'text/html', 'Cache-Control': 'no-store' }).end(transformed);
      } catch {
        next();
      }
    });

    app.get(['/property-bot', '/property-bot/'], async (req, res, next) => {
      try {
        const rawHtml = fs.readFileSync(path.resolve(rootDir, 'index.html'), 'utf8');
        const origin = resolvePublicOrigin(req);
        const withBotMeta = injectPropertyBotMetaTags(rawHtml, origin);
        const transformed = await vite.transformIndexHtml(req.originalUrl, withBotMeta);
        res.status(200).set({ 'Content-Type': 'text/html', 'Cache-Control': 'no-store' }).end(transformed);
      } catch {
        next();
      }
    });

    app.get(['/alerts', '/alerts/'], async (req, res, next) => {
      try {
        const rawHtml = fs.readFileSync(path.resolve(rootDir, 'index.html'), 'utf8');
        const origin = resolvePublicOrigin(req);
        const branding = await fetchActiveNewsAlertsBranding();
        const withAlertsMeta = injectNewsAlertsMetaTags(rawHtml, origin, branding);
        const transformed = await vite.transformIndexHtml(req.originalUrl, withAlertsMeta);
        res.status(200).set({ 'Content-Type': 'text/html', 'Cache-Control': 'no-store' }).end(transformed);
      } catch {
        next();
      }
    });

    app.get('/ad/:adId', async (req, res, next) => {
      try {
        const adId = req.params.adId || '';
        const meta = await fetchPublicAdShareMeta(adId);
        if (!meta) {
          next();
          return;
        }
        const rawHtml = fs.readFileSync(path.resolve(rootDir, 'index.html'), 'utf8');
        const origin = resolvePublicOrigin(req);
        const activeLogo = await fetchActiveSiteLogoUrl();
        const withIcon = injectSiteLogoTags(rawHtml, origin, activeLogo);
        const withOg = injectAdOpenGraphTags(withIcon, origin, adId, meta);
        const transformed = await vite.transformIndexHtml(req.originalUrl, withOg);
        res.status(200).set({ 'Content-Type': 'text/html', 'Cache-Control': 'no-store' }).end(transformed);
      } catch {
        next();
      }
    });

    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(rootDir, 'dist');
    const srcAssetsImagesDir = path.resolve(rootDir, 'src', 'assets', 'images');
    if (fs.existsSync(srcAssetsImagesDir)) {
      app.use('/src/assets/images', express.static(srcAssetsImagesDir, { maxAge: '30d' }));
    }
    app.use(express.static(distDir, { index: false }));
    app.get('/ad/:adId', async (req, res) => {
      const baseHtml = fs.readFileSync(path.join(distDir, 'index.html'), 'utf8');
      const origin = resolvePublicOrigin(req);
      const activeLogo = await fetchActiveSiteLogoUrl();
      const withIcon = injectSiteLogoTags(baseHtml, origin, activeLogo);
      try {
        const adId = req.params.adId || '';
        const meta = await fetchPublicAdShareMeta(adId);
        if (meta) {
          const withOg = injectAdOpenGraphTags(withIcon, origin, adId, meta);
          res.status(200).set({ 'Content-Type': 'text/html', 'Cache-Control': 'no-store' }).end(withOg);
          return;
        }
      } catch {
        // fall through to static html
      }
      res.status(200).set({ 'Content-Type': 'text/html', 'Cache-Control': 'no-store' }).end(withIcon);
    });
    app.get(['/property-bot', '/property-bot/'], (req, res) => {
      const baseHtml = fs.readFileSync(path.join(distDir, 'index.html'), 'utf8');
      const origin = resolvePublicOrigin(req);
      const withBotMeta = injectPropertyBotMetaTags(baseHtml, origin);
      res.status(200).set({ 'Content-Type': 'text/html', 'Cache-Control': 'no-store' }).end(withBotMeta);
    });
    app.get(['/alerts', '/alerts/'], async (req, res) => {
      const baseHtml = fs.readFileSync(path.join(distDir, 'index.html'), 'utf8');
      const origin = resolvePublicOrigin(req);
      const branding = await fetchActiveNewsAlertsBranding();
      const withAlertsMeta = injectNewsAlertsMetaTags(baseHtml, origin, branding);
      res.status(200).set({ 'Content-Type': 'text/html', 'Cache-Control': 'no-store' }).end(withAlertsMeta);
    });
    app.get('*', async (req, res) => {
      const baseHtml = fs.readFileSync(path.join(distDir, 'index.html'), 'utf8');
      const origin = resolvePublicOrigin(req);
      const activeLogo = await fetchActiveSiteLogoUrl();
      const withIcon = injectSiteLogoTags(baseHtml, origin, activeLogo);
      res.status(200).set({ 'Content-Type': 'text/html', 'Cache-Control': 'no-store' }).end(withIcon);
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SAB MILE GA server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
