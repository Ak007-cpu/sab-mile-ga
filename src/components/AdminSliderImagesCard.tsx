import { useState } from 'react';
import { ArrowLeft, ArrowRight, ImagePlus, Loader2, RotateCcw, Trash2 } from 'lucide-react';
import { isSafeLogoUrl } from '../lib/apkUtils';
import { uploadMarketplaceMedia } from '../lib/mediaUpload';

interface AdminSliderImagesCardProps {
  title: string;
  description: string;
  recommendedSize: string;
  aspectClass: string;
  images: string[];
  maxImages?: number;
  onSaveImages: (nextImages: string[]) => Promise<void>;
  notify: (message: string, tone?: 'success' | 'error' | 'info') => void;
}

export function AdminSliderImagesCard({
  title,
  description,
  recommendedSize,
  aspectClass,
  images,
  maxImages = 10,
  onSaveImages,
  notify,
}: AdminSliderImagesCardProps) {
  const [urlInput, setUrlInput] = useState('');
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [progressText, setProgressText] = useState('');
  const [uploadError, setUploadError] = useState('');

  const handleUploadFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const inputEl = e.target;
    const rawFiles = Array.from(inputEl.files || []);
    if (rawFiles.length === 0) return;

    setUploadError('');
    const remaining = maxImages - images.length;
    if (remaining <= 0) {
      const msg = `Maximum ${maxImages} images allowed in this slider.`;
      setUploadError(msg);
      notify(msg, 'info');
      inputEl.value = '';
      return;
    }

    const files = rawFiles.slice(0, remaining);
    setUploading(true);
    try {
      const uploaded: string[] = [];
      for (let i = 0; i < files.length; i++) {
        setProgressText(`Uploading ${i + 1}/${files.length}...`);
        const url = await uploadMarketplaceMedia(files[i], 'ads');
        uploaded.push(url);
      }
      if (uploaded.length > 0) {
        const next = [...images, ...uploaded].slice(0, maxImages);
        await onSaveImages(next);
        notify(`${uploaded.length} slider image(s) added and saved live!`, 'success');
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Image upload failed.';
      setUploadError(msg);
      notify(msg, 'error');
    } finally {
      setProgressText('');
      setUploading(false);
      inputEl.value = '';
    }
  };

  const handleAddUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = urlInput.trim();
    if (!clean) return;
    if (images.length >= maxImages) {
      notify(`Maximum ${maxImages} images allowed in this slider.`, 'info');
      return;
    }
    if (!isSafeLogoUrl(clean)) {
      notify('Image URL must be an uploaded /api/media/... image or a valid https:// link.', 'error');
      return;
    }
    setUploadError('');
    setSaving(true);
    try {
      await onSaveImages([...images, clean].slice(0, maxImages));
      setUrlInput('');
      notify('Slider image link added and saved live!', 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not save slider image.';
      setUploadError(msg);
      notify(msg, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleRemove = async (idx: number) => {
    setSaving(true);
    try {
      const next = images.filter((_, i) => i !== idx);
      await onSaveImages(next);
      notify(next.length > 0 ? 'Slide removed.' : 'Slider reset to default slides.', 'info');
    } catch {
      notify('Could not remove slide.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleMove = async (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= images.length) return;
    const next = [...images];
    const [moved] = next.splice(idx, 1);
    next.splice(target, 0, moved);
    setSaving(true);
    try {
      await onSaveImages(next);
      notify('Slide order updated.', 'success');
    } catch {
      notify('Could not reorder slides.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleResetDefault = async () => {
    setSaving(true);
    try {
      await onSaveImages([]);
      notify('Restored default slides for this slider.', 'info');
    } catch {
      notify('Could not reset slider.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-bold text-slate-900">
            {title} <span className="text-slate-500 font-semibold tabular-nums">({images.length} / {maxImages})</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">{description}</p>
        </div>
        {images.length > 0 && (
          <button
            type="button"
            disabled={saving || uploading}
            onClick={handleResetDefault}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-[11px] font-semibold text-slate-700 shrink-0 disabled:opacity-50"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Show Default</span>
          </button>
        )}
      </div>

      {/* Upload + URL Controls */}
      <div className="flex flex-wrap items-center gap-2">
        <label
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold cursor-pointer transition-colors ${
            uploading || images.length >= maxImages ? 'opacity-60 pointer-events-none' : ''
          }`}
        >
          {uploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ImagePlus className="w-3.5 h-3.5" />}
          <span>{uploading ? (progressText || 'Uploading...') : 'Upload Slide Image(s)'}</span>
          <input
            type="file"
            accept="image/*"
            multiple
            disabled={uploading || images.length >= maxImages}
            onChange={handleUploadFiles}
            className="sr-only"
          />
        </label>
        <span className="text-[11px] text-slate-500">{recommendedSize}</span>
      </div>

      {uploadError && (
        <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium">
          Upload error: {uploadError}
        </div>
      )}

      <form onSubmit={handleAddUrl} className="flex items-center gap-2">
        <input
          type="text"
          value={urlInput}
          onChange={(e) => setUrlInput(e.target.value)}
          placeholder="Or paste Image HTTPS URL (https://...)"
          maxLength={600}
          className="flex-1 min-w-0 px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
        />
        <button
          type="submit"
          disabled={saving || uploading || !urlInput.trim() || images.length >= maxImages}
          className="px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold whitespace-nowrap disabled:opacity-50"
        >
          {saving ? 'Saving...' : 'Add Image'}
        </button>
      </form>

      {/* Current Active Slides Grid */}
      {images.length > 0 ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-1">
          {images.map((url, idx) => (
            <div key={`${url}-${idx}`} className="rounded-xl overflow-hidden border border-slate-200 bg-slate-50">
              <div className={`relative ${aspectClass} bg-slate-900 overflow-hidden`}>
                <img
                  src={url}
                  alt={`Slide ${idx + 1}`}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover object-center"
                />
                <span className="absolute top-1.5 left-1.5 px-2 py-0.5 rounded bg-slate-950/75 text-white text-[10px] font-bold tabular-nums">
                  #{idx + 1}
                </span>
              </div>
              <div className="flex items-center justify-between gap-1 p-1.5 bg-white border-t border-slate-100">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={idx === 0 || saving}
                    onClick={() => handleMove(idx, -1)}
                    aria-label="Move slide left"
                    className="p-1 rounded border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-35"
                  >
                    <ArrowLeft className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === images.length - 1 || saving}
                    onClick={() => handleMove(idx, 1)}
                    aria-label="Move slide right"
                    className="p-1 rounded border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-35"
                  >
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleRemove(idx)}
                  aria-label="Delete slide"
                  className="p-1 rounded border border-rose-200 text-rose-700 hover:bg-rose-50 disabled:opacity-40"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-[11px] text-slate-600 bg-slate-50 border border-dashed border-slate-300 rounded-xl p-3">
          Currently showing <strong>default built-in slides</strong>. Upload your own image(s) above — as soon as you add at least 1 image, only your custom images will slide here live.
        </p>
      )}
    </div>
  );
}
