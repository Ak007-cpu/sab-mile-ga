import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  Download,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  Film,
  Gamepad2,
  HardDrive,
  ImagePlus,
  Laptop,
  Link2,
  Loader2,
  Plus,
  Search,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  formatDownloadCount,
  getLocalDownloadFilename,
  isLocalServerDownloadUrl,
  isSafeDownloadUrl,
  isSafeThumbnailUrl,
  normalizeExternalDownloadUrl,
} from '../lib/downloadUtils';
import {
  deleteAdminDownloadFile,
  uploadAdminDownloadFile,
  uploadMarketplaceMedia,
} from '../lib/mediaUpload';
import { copyTextToClipboard } from '../lib/shareUtils';
import {
  adminCreateDownloadItem,
  adminDeleteDownloadItem,
  adminUpdateDownloadItem,
} from '../services/marketplaceService';
import {
  DOWNLOAD_PLATFORMS,
  FIELD_LIMITS,
  GAME_CATEGORIES,
  MOVIE_CATEGORIES,
  SOFTWARE_CATEGORIES,
  type DownloadItem,
  type DownloadPlatform,
  type DownloadType,
} from '../types/marketplace';

interface AdminDownloadsTabProps {
  adminUid: string;
  adminName: string;
  items: DownloadItem[];
  notify: (message: string, tone?: 'success' | 'error' | 'info') => void;
}

export function AdminDownloadsTab({ adminUid, adminName, items, notify }: AdminDownloadsTabProps) {
  const [typeFilter, setTypeFilter] = useState<'all' | DownloadType>('all');
  const [search, setSearch] = useState('');
  const [serverFileStatus, setServerFileStatus] = useState<Record<string, 'ok' | 'missing' | 'checking'>>({});

  // Modal & Form State
  const [formOpen, setFormOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<DownloadItem | null>(null);
  const [itemType, setItemType] = useState<DownloadType>('game');
  const [title, setTitle] = useState('');
  const [platform, setPlatform] = useState<DownloadPlatform>('Android');
  const [category, setCategory] = useState<string>(GAME_CATEGORIES[0]);
  const [version, setVersion] = useState('v1.0');
  const [fileSize, setFileSize] = useState('');
  const [developer, setDeveloper] = useState('');
  const [description, setDescription] = useState('');
  const [thumbnailUrl, setThumbnailUrl] = useState('');
  const [downloadSourceMode, setDownloadSourceMode] = useState<'link' | 'upload'>('link');
  const [downloadUrl, setDownloadUrl] = useState('');
  const [fileName, setFileName] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [featured, setFeatured] = useState(false);

  const [thumbUploading, setThumbUploading] = useState(false);
  const [fileUploading, setFileUploading] = useState(false);
  const [fileProgress, setFileProgress] = useState(0);
  const [saving, setSaving] = useState(false);

  // Check existence of locally hosted download files so Admin notices missing files after Render redeploy
  useEffect(() => {
    const localItems = items.filter((it) => isLocalServerDownloadUrl(it.downloadUrl));
    if (localItems.length === 0) return;

    let cancelled = false;
    for (const it of localItems) {
      const stored = getLocalDownloadFilename(it.downloadUrl);
      if (!stored) {
        setServerFileStatus((prev) => ({ ...prev, [it.id]: 'missing' }));
        continue;
      }
      setServerFileStatus((prev) => ({ ...prev, [it.id]: prev[it.id] || 'checking' }));
      fetch(`/api/downloads/exists/${encodeURIComponent(stored)}`, { cache: 'no-store' })
        .then((r) => r.json())
        .then((data: { exists?: boolean }) => {
          if (cancelled) return;
          setServerFileStatus((prev) => ({ ...prev, [it.id]: data?.exists ? 'ok' : 'missing' }));
        })
        .catch(() => {
          if (!cancelled) setServerFileStatus((prev) => ({ ...prev, [it.id]: 'missing' }));
        });
    }
    return () => {
      cancelled = true;
    };
  }, [items]);

  const stats = useMemo(() => {
    const gamesCount = items.filter((i) => i.type === 'game').length;
    const softwareCount = items.filter((i) => i.type === 'software').length;
    const moviesCount = items.filter((i) => i.type === 'movie').length;
    const totalDownloads = items.reduce((sum, i) => sum + (i.downloadsCount || 0), 0);
    return { total: items.length, gamesCount, softwareCount, moviesCount, totalDownloads };
  }, [items]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (typeFilter !== 'all' && item.type !== typeFilter) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.platform.toLowerCase().includes(q) ||
        (item.developer || '').toLowerCase().includes(q)
      );
    });
  }, [items, typeFilter, search]);

  const categoryOptions =
    itemType === 'game'
      ? GAME_CATEGORIES
      : itemType === 'movie'
      ? MOVIE_CATEGORIES
      : SOFTWARE_CATEGORIES;

  const openCreateModal = (defaultType: DownloadType) => {
    setEditingItem(null);
    setItemType(defaultType);
    setTitle('');
    setPlatform(
      defaultType === 'game'
        ? 'Android'
        : defaultType === 'movie'
        ? 'Cross-Platform'
        : 'Windows'
    );
    setCategory(
      defaultType === 'game'
        ? GAME_CATEGORIES[0]
        : defaultType === 'movie'
        ? MOVIE_CATEGORIES[0]
        : SOFTWARE_CATEGORIES[0]
    );
    setVersion('v1.0');
    setFileSize('');
    setDeveloper('');
    setDescription('');
    setThumbnailUrl('');
    setDownloadSourceMode('link');
    setDownloadUrl('');
    setFileName('');
    setIsActive(true);
    setFeatured(false);
    setFileProgress(0);
    setFormOpen(true);
  };

  const openEditModal = (item: DownloadItem) => {
    setEditingItem(item);
    setItemType(item.type);
    setTitle(item.title);
    setPlatform(item.platform);
    setCategory(item.category);
    setVersion(item.version || '');
    setFileSize(item.fileSize || '');
    setDeveloper(item.developer || '');
    setDescription(item.description);
    setThumbnailUrl(item.thumbnailUrl || '');
    setDownloadSourceMode(isLocalServerDownloadUrl(item.downloadUrl) ? 'upload' : 'link');
    setDownloadUrl(item.downloadUrl);
    setFileName(item.fileName || '');
    setIsActive(item.isActive !== false);
    setFeatured(Boolean(item.featured));
    setFileProgress(0);
    setFormOpen(true);
  };

  const handleTypeSwitch = (nextType: DownloadType) => {
    setItemType(nextType);
    const nextCats =
      nextType === 'game'
        ? GAME_CATEGORIES
        : nextType === 'movie'
        ? MOVIE_CATEGORIES
        : SOFTWARE_CATEGORIES;
    if (!nextCats.includes(category)) {
      setCategory(nextCats[0]);
    }
    if (!editingItem) {
      setPlatform(
        nextType === 'game'
          ? 'Android'
          : nextType === 'movie'
          ? 'Cross-Platform'
          : 'Windows'
      );
    }
  };

  const handleThumbnailUpload = async (file: File | undefined) => {
    if (!file) return;
    setThumbUploading(true);
    try {
      const url = await uploadMarketplaceMedia(file, 'ads');
      setThumbnailUrl(url);
      notify('Cover image uploaded persistently.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Cover image upload failed.', 'error');
    } finally {
      setThumbUploading(false);
    }
  };

  const handleFileUpload = async (file: File | undefined) => {
    if (!file) return;
    setFileUploading(true);
    setFileProgress(0);
    try {
      const uploaded = await uploadAdminDownloadFile(file, setFileProgress);
      setDownloadUrl(uploaded.url);
      setFileName(uploaded.originalName);
      setFileSize(uploaded.sizeLabel);
      notify(`Uploaded ${uploaded.originalName} (${uploaded.sizeLabel})`, 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'File upload failed.', 'error');
    } finally {
      setFileUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    const cleanDesc = description.trim();
    const normalizedUrl =
      downloadSourceMode === 'link' ? normalizeExternalDownloadUrl(downloadUrl) : downloadUrl.trim();

    if (cleanTitle.length < FIELD_LIMITS.DOWNLOAD_TITLE_MIN) {
      notify('Title must be at least 3 characters.', 'error');
      return;
    }
    if (cleanDesc.length < FIELD_LIMITS.DOWNLOAD_DESC_MIN) {
      notify('Description must be at least 10 characters.', 'error');
      return;
    }
    if (!isSafeDownloadUrl(normalizedUrl)) {
      notify('Please upload a file or paste a valid https:// download link.', 'error');
      return;
    }
    if (thumbnailUrl.trim() && !isSafeThumbnailUrl(thumbnailUrl.trim())) {
      notify('Invalid cover image. Please upload the image again.', 'error');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        type: itemType,
        title: cleanTitle,
        description: cleanDesc,
        category,
        platform,
        version: version.trim(),
        fileSize: fileSize.trim(),
        developer: developer.trim(),
        thumbnailUrl: thumbnailUrl.trim(),
        downloadUrl: normalizedUrl,
        fileName: fileName.trim(),
        isActive,
        featured,
      };
      if (editingItem) {
        if (
          isLocalServerDownloadUrl(editingItem.downloadUrl) &&
          editingItem.downloadUrl !== normalizedUrl
        ) {
          deleteAdminDownloadFile(editingItem.downloadUrl).catch(() => {});
        }
        await adminUpdateDownloadItem(adminUid, adminName, editingItem.id, payload);
        notify(`Updated "${cleanTitle}".`, 'success');
      } else {
        await adminCreateDownloadItem(adminUid, adminName, payload);
        notify(
          `Published "${cleanTitle}" to ${
            itemType === 'game' ? 'Games' : itemType === 'movie' ? 'Movies' : 'Software'
          } Hub.`,
          'success'
        );
      }
      setFormOpen(false);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to save item.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (item: DownloadItem) => {
    try {
      await adminUpdateDownloadItem(adminUid, adminName, item.id, { isActive: !item.isActive });
      notify(item.isActive ? `Hidden "${item.title}" from public view.` : `"${item.title}" is now live.`, 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Status update failed.', 'error');
    }
  };

  const handleToggleFeatured = async (item: DownloadItem) => {
    try {
      await adminUpdateDownloadItem(adminUid, adminName, item.id, { featured: !item.featured });
      notify(item.featured ? 'Removed from Featured.' : 'Marked as Featured.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Featured update failed.', 'error');
    }
  };

  const handleDelete = async (item: DownloadItem) => {
    if (isLocalServerDownloadUrl(item.downloadUrl)) {
      deleteAdminDownloadFile(item.downloadUrl).catch(() => {});
    }
    try {
      await adminDeleteDownloadItem(adminUid, adminName, item.id);
      notify(`Deleted "${item.title}".`, 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Delete failed.', 'error');
    }
  };

  const handleCopyHubUrl = async (type: DownloadType) => {
    const url = `${window.location.origin}/${
      type === 'game' ? 'games' : type === 'movie' ? 'movies' : 'software'
    }`;
    const ok = await copyTextToClipboard(url);
    notify(ok ? `Copied ${url}` : url, ok ? 'success' : 'info');
  };

  return (
    <div className="space-y-6">
      {/* Top KPI Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Total Items</p>
          <p className="text-2xl font-extrabold text-slate-900 mt-1">{stats.total}</p>
        </div>
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 flex items-center gap-1.5">
            <Gamepad2 className="w-3.5 h-3.5" /> Games (/games)
          </p>
          <p className="text-2xl font-extrabold text-emerald-950 mt-1">{stats.gamesCount}</p>
        </div>
        <div className="bg-sky-50 border border-sky-200 rounded-xl p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-sky-700 flex items-center gap-1.5">
            <Laptop className="w-3.5 h-3.5" /> Software (/software)
          </p>
          <p className="text-2xl font-extrabold text-sky-950 mt-1">{stats.softwareCount}</p>
        </div>
        <div className="bg-rose-50 border border-rose-200 rounded-xl p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-rose-700 flex items-center gap-1.5">
            <Film className="w-3.5 h-3.5" /> Movies (/movies)
          </p>
          <p className="text-2xl font-extrabold text-rose-950 mt-1">{stats.moviesCount}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
            <Download className="w-3.5 h-3.5" /> Total Downloads
          </p>
          <p className="text-2xl font-extrabold text-slate-900 mt-1">
            {formatDownloadCount(stats.totalDownloads)}
          </p>
        </div>
      </div>

      {/* Render Storage Advisory */}
      <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-start gap-3">
        <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
        <div className="text-xs text-amber-950 space-y-1 leading-relaxed">
          <p className="font-bold">Important hosting tip for large Game / Software files:</p>
          <p>
            Direct server uploads (up to 200 MB) work immediately, but Render resets local server disk whenever
            you redeploy. For permanent downloads that never break, upload your APK/ZIP/EXE to{' '}
            <strong>Google Drive, MediaFire, or GitHub Releases</strong> and paste the HTTPS link below (Google
            Drive share links are auto-converted to direct download links).
          </p>
        </div>
      </div>

      {/* Toolbar */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { id: 'all', label: `All (${stats.total})` },
              { id: 'game', label: `Games (${stats.gamesCount})` },
              { id: 'software', label: `Software (${stats.softwareCount})` },
              { id: 'movie', label: `Movies (${stats.moviesCount})` },
            ] as const
          ).map((pill) => (
            <button
              key={pill.id}
              type="button"
              onClick={() => setTypeFilter(pill.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                typeFilter === pill.id
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
              }`}
            >
              {pill.label}
            </button>
          ))}

          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search uploaded items..."
              className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => openCreateModal('game')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Add Game</span>
          </button>
          <button
            type="button"
            onClick={() => openCreateModal('software')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-700 hover:bg-sky-800 text-white text-xs font-bold transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Add Software</span>
          </button>
          <button
            type="button"
            onClick={() => openCreateModal('movie')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-700 hover:bg-rose-800 text-white text-xs font-bold transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Add Movie</span>
          </button>
          <button
            type="button"
            onClick={() => handleCopyHubUrl('game')}
            className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-[11px] font-semibold text-slate-700"
            title="Copy /games link"
          >
            <Copy className="w-3.5 h-3.5" />
            <span>/games</span>
          </button>
          <button
            type="button"
            onClick={() => handleCopyHubUrl('software')}
            className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-[11px] font-semibold text-slate-700"
            title="Copy /software link"
          >
            <Copy className="w-3.5 h-3.5" />
            <span>/software</span>
          </button>
          <button
            type="button"
            onClick={() => handleCopyHubUrl('movie')}
            className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-[11px] font-semibold text-slate-700"
            title="Copy /movies link"
          >
            <Copy className="w-3.5 h-3.5" />
            <span>/movies</span>
          </button>
        </div>
      </div>

      {/* Items Table */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        {filteredItems.length === 0 ? (
          <div className="px-6 py-14 text-center space-y-2">
            <HardDrive className="w-8 h-8 text-slate-300 mx-auto" />
            <p className="text-sm font-bold text-slate-800">No games, software, or movies uploaded yet</p>
            <p className="text-xs text-slate-500">
              Click <strong>Add Game</strong>, <strong>Add Software</strong>, or <strong>Add Movie</strong> above to publish your first item.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase text-[11px]">
                <tr>
                  <th className="px-4 py-3 font-bold">Item</th>
                  <th className="px-4 py-3 font-bold">Type</th>
                  <th className="px-4 py-3 font-bold">Platform / Category</th>
                  <th className="px-4 py-3 font-bold">Source</th>
                  <th className="px-4 py-3 font-bold text-center">Downloads</th>
                  <th className="px-4 py-3 font-bold text-center">Status</th>
                  <th className="px-4 py-3 font-bold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredItems.map((item) => {
                  const isLocal = isLocalServerDownloadUrl(item.downloadUrl);
                  const fileStatus = serverFileStatus[item.id];
                  return (
                    <tr key={item.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3 min-w-[200px]">
                          <div className="w-12 h-9 rounded-lg overflow-hidden bg-slate-100 border border-slate-200 shrink-0 flex items-center justify-center">
                            {isSafeThumbnailUrl(item.thumbnailUrl) ? (
                              <img
                                src={item.thumbnailUrl}
                                alt={item.title}
                                className="w-full h-full object-cover"
                              />
                            ) : item.type === 'game' ? (
                              <Gamepad2 className="w-4 h-4 text-emerald-700" />
                            ) : item.type === 'movie' ? (
                              <Film className="w-4 h-4 text-rose-700" />
                            ) : (
                              <Laptop className="w-4 h-4 text-sky-700" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="font-bold text-slate-900 truncate max-w-[220px]">{item.title}</p>
                            <p className="text-[11px] text-slate-500">
                              {[item.version, item.fileSize].filter(Boolean).join(' · ') || 'No version set'}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md font-semibold text-[11px] ${
                            item.type === 'game'
                              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                              : item.type === 'movie'
                              ? 'bg-rose-50 text-rose-800 border border-rose-200'
                              : 'bg-sky-50 text-sky-800 border border-sky-200'
                          }`}
                        >
                          {item.type === 'game' ? (
                            <>
                              <Gamepad2 className="w-3 h-3" /> Game
                            </>
                          ) : item.type === 'movie' ? (
                            <>
                              <Film className="w-3 h-3" /> Movie
                            </>
                          ) : (
                            <>
                              <Laptop className="w-3 h-3" /> Software
                            </>
                          )}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-700">
                        <p className="font-semibold">{item.platform}</p>
                        <p className="text-[11px] text-slate-500">{item.category}</p>
                      </td>
                      <td className="px-4 py-3">
                        {isLocal ? (
                          <span
                            className={`inline-flex items-center gap-1 text-[11px] font-semibold ${
                              fileStatus === 'ok'
                                ? 'text-emerald-700'
                                : fileStatus === 'missing'
                                ? 'text-rose-700'
                                : 'text-slate-500'
                            }`}
                          >
                            {fileStatus === 'ok' ? (
                              <>
                                <CheckCircle2 className="w-3.5 h-3.5" /> Server file OK
                              </>
                            ) : fileStatus === 'missing' ? (
                              <>
                                <AlertTriangle className="w-3.5 h-3.5" /> Missing (re-upload)
                              </>
                            ) : (
                              'Checking server...'
                            )}
                          </span>
                        ) : (
                          <a
                            href={item.downloadUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-sky-700 hover:underline"
                          >
                            <ExternalLink className="w-3 h-3" />
                            HTTPS Link
                          </a>
                        )}
                      </td>
                      <td className="px-4 py-3 text-center font-bold text-slate-900">
                        {formatDownloadCount(item.downloadsCount || 0)}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <button
                          type="button"
                          onClick={() => handleToggleActive(item)}
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold border ${
                            item.isActive
                              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                              : 'bg-slate-100 border-slate-200 text-slate-600'
                          }`}
                        >
                          {item.isActive ? (
                            <>
                              <Eye className="w-3 h-3" /> Live
                            </>
                          ) : (
                            <>
                              <EyeOff className="w-3 h-3" /> Hidden
                            </>
                          )}
                        </button>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleToggleFeatured(item)}
                            title={item.featured ? 'Remove featured' : 'Mark featured'}
                            className={`p-1.5 rounded-lg border ${
                              item.featured
                                ? 'bg-amber-50 border-amber-200 text-amber-600'
                                : 'border-slate-200 text-slate-400 hover:text-amber-600'
                            }`}
                          >
                            <Star className={`w-3.5 h-3.5 ${item.featured ? 'fill-current' : ''}`} />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditModal(item)}
                            title="Edit item"
                            className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(item)}
                            title="Delete item"
                            className="p-1.5 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add / Edit Modal */}
      {formOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => !saving && setFormOpen(false)}
        >
          <form
            onSubmit={handleSubmit}
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl max-w-2xl w-full max-h-[92vh] overflow-y-auto shadow-2xl border border-slate-200"
          >
            <div className="sticky top-0 z-10 bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-900">
                {editingItem
                  ? `Edit ${itemType === 'game' ? 'Game' : itemType === 'movie' ? 'Movie' : 'Software'}`
                  : `Upload New ${itemType === 'game' ? 'Game' : itemType === 'movie' ? 'Movie' : 'Software'}`}
              </h3>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              {/* Type Switcher */}
              <div className="grid grid-cols-3 gap-2 p-1 bg-slate-100 rounded-xl">
                <button
                  type="button"
                  onClick={() => handleTypeSwitch('game')}
                  className={`inline-flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-bold transition-colors ${
                    itemType === 'game' ? 'bg-emerald-700 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Gamepad2 className="w-4 h-4" />
                  <span>Game</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleTypeSwitch('software')}
                  className={`inline-flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-bold transition-colors ${
                    itemType === 'software' ? 'bg-sky-700 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Laptop className="w-4 h-4" />
                  <span>Software</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleTypeSwitch('movie')}
                  className={`inline-flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-bold transition-colors ${
                    itemType === 'movie' ? 'bg-rose-700 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Film className="w-4 h-4" />
                  <span>Movie</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Title *
                  </label>
                  <input
                    type="text"
                    required
                    minLength={FIELD_LIMITS.DOWNLOAD_TITLE_MIN}
                    maxLength={FIELD_LIMITS.DOWNLOAD_TITLE_MAX}
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder={
                      itemType === 'game'
                        ? 'e.g., Subway Surfers MOD APK'
                        : itemType === 'movie'
                        ? 'e.g., Inception (2010) 1080p Dual Audio'
                        : 'e.g., VLC Media Player 64-bit'
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Platform *</label>
                  <select
                    value={platform}
                    onChange={(e) => setPlatform(e.target.value as DownloadPlatform)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                  >
                    {DOWNLOAD_PLATFORMS.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Category *</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                  >
                    {categoryOptions.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Version</label>
                  <input
                    type="text"
                    maxLength={FIELD_LIMITS.DOWNLOAD_VERSION_MAX}
                    value={version}
                    onChange={(e) => setVersion(e.target.value)}
                    placeholder="e.g., v3.2.1"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">File Size</label>
                  <input
                    type="text"
                    maxLength={FIELD_LIMITS.DOWNLOAD_SIZE_MAX}
                    value={fileSize}
                    onChange={(e) => setFileSize(e.target.value)}
                    placeholder="e.g., 42.5 MB"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Developer / Publisher</label>
                  <input
                    type="text"
                    maxLength={FIELD_LIMITS.DOWNLOAD_DEVELOPER_MAX}
                    value={developer}
                    onChange={(e) => setDeveloper(e.target.value)}
                    placeholder="e.g., VideoLAN / Official Release"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Description *</label>
                <textarea
                  required
                  rows={4}
                  minLength={FIELD_LIMITS.DOWNLOAD_DESC_MIN}
                  maxLength={FIELD_LIMITS.DOWNLOAD_DESC_MAX}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe features, system requirements, and installation steps..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>

              {/* Cover Image */}
              <div className="space-y-2 p-4 rounded-xl bg-slate-50 border border-slate-200">
                <label className="block text-xs font-bold text-slate-800">Cover Image (Optional)</label>
                <div className="flex flex-wrap items-center gap-3">
                  <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white border border-slate-300 hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer">
                    {thumbUploading ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <ImagePlus className="w-3.5 h-3.5" />
                    )}
                    <span>
                      {thumbUploading
                        ? 'Uploading...'
                        : thumbnailUrl
                        ? 'Change Image'
                        : 'Upload Image'}
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      className="sr-only"
                      disabled={thumbUploading}
                      onChange={(e) => {
                        handleThumbnailUpload(e.target.files?.[0]);
                        e.target.value = '';
                      }}
                    />
                  </label>
                  {thumbnailUrl && (
                    <div className="flex items-center gap-2.5">
                      <img
                        src={thumbnailUrl}
                        alt="Cover preview"
                        className="w-16 h-10 rounded-lg object-cover border border-slate-200 bg-white"
                      />
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Image ready
                      </span>
                      <button
                        type="button"
                        onClick={() => setThumbnailUrl('')}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-rose-200 bg-white hover:bg-rose-50 text-[11px] font-semibold text-rose-600"
                      >
                        <X className="w-3 h-3" />
                        Remove
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Download Source */}
              <div className="space-y-3 p-4 rounded-xl bg-slate-50 border border-slate-200">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-xs font-bold text-slate-800">Download File or Link *</label>
                  <div className="inline-flex bg-white border border-slate-200 rounded-lg p-0.5 gap-0.5">
                    <button
                      type="button"
                      onClick={() => setDownloadSourceMode('link')}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold ${
                        downloadSourceMode === 'link' ? 'bg-slate-900 text-white' : 'text-slate-600'
                      }`}
                    >
                      <Link2 className="w-3 h-3" /> HTTPS Link (Recommended)
                    </button>
                    <button
                      type="button"
                      onClick={() => setDownloadSourceMode('upload')}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold ${
                        downloadSourceMode === 'upload' ? 'bg-slate-900 text-white' : 'text-slate-600'
                      }`}
                    >
                      <Upload className="w-3 h-3" /> Upload File (max 200 MB)
                    </button>
                  </div>
                </div>

                {downloadSourceMode === 'link' ? (
                  <div className="space-y-1.5">
                    <input
                      type="url"
                      required
                      value={downloadUrl}
                      onChange={(e) => setDownloadUrl(e.target.value)}
                      placeholder="https://drive.google.com/file/d/... or https://mediafire.com/..."
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs"
                    />
                    <p className="text-[11px] text-slate-500">
                      Google Drive share links are automatically converted to direct downloads.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <label className="flex flex-col items-center justify-center gap-1.5 p-5 rounded-xl border-2 border-dashed border-slate-300 bg-white hover:border-emerald-500 cursor-pointer transition-colors">
                      {fileUploading ? (
                        <>
                          <Loader2 className="w-5 h-5 animate-spin text-emerald-700" />
                          <span className="text-xs font-semibold text-slate-700">
                            Uploading... {fileProgress}%
                          </span>
                        </>
                      ) : (
                        <>
                          <Upload className="w-5 h-5 text-slate-500" />
                          <span className="text-xs font-semibold text-slate-700">
                            Choose file (.apk, .zip, .rar, .7z, .exe, .msi, .dmg, .pdf)
                          </span>
                        </>
                      )}
                      <input
                        type="file"
                        accept=".apk,.zip,.rar,.7z,.exe,.msi,.dmg,.deb,.pdf,.tar,.gz"
                        className="sr-only"
                        disabled={fileUploading}
                        onChange={(e) => {
                          handleFileUpload(e.target.files?.[0]);
                          e.target.value = '';
                        }}
                      />
                    </label>
                    {downloadUrl && isLocalServerDownloadUrl(downloadUrl) && (
                      <p className="text-[11px] text-emerald-700 font-semibold flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Ready: {fileName || downloadUrl} {fileSize ? `(${fileSize})` : ''}
                      </p>
                    )}
                  </div>
                )}

                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Download File Name (Optional)
                  </label>
                  <input
                    type="text"
                    maxLength={FIELD_LIMITS.DOWNLOAD_FILENAME_MAX}
                    value={fileName}
                    onChange={(e) => setFileName(e.target.value)}
                    placeholder="e.g., MyGame-v1.0.apk"
                    className="w-full px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs"
                  />
                </div>
              </div>

              {/* Visibility Toggles */}
              <div className="flex flex-wrap items-center gap-6 pt-1">
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isActive}
                    onChange={(e) => setIsActive(e.target.checked)}
                    className="w-4 h-4 accent-emerald-700 rounded"
                  />
                  <span>Publish immediately (Visible to users)</span>
                </label>

                <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={featured}
                    onChange={(e) => setFeatured(e.target.checked)}
                    className="w-4 h-4 accent-amber-500 rounded"
                  />
                  <span>Featured at top of hub</span>
                </label>
              </div>
            </div>

            <div className="sticky bottom-0 bg-white border-t border-slate-200 px-6 py-4 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                disabled={saving}
                className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving || fileUploading || thumbUploading}
                className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white text-xs font-bold"
              >
                {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>{editingItem ? 'Save Changes' : 'Publish Item'}</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
