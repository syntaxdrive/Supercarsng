import React, { useRef, useState } from 'react';
import { ImagePlus, Link2, Star, Trash2, Upload } from 'lucide-react';
import { ResilientImage } from './ResilientImage';

export interface ImageUploaderProps {
  images: string[];
  onChange: (nextImages: string[]) => void;
  maxImages?: number;
  label?: string;
  helperText?: string;
}

const STUDIO_PRESETS = [
  {
    label: 'Porsche 911 GT3 Dusk',
    url: '/src/assets/images/hero_lagos_supercar_1794813252054.jpg',
  },
  {
    label: 'Mercedes-AMG G 63 Obsidian',
    url: '/src/assets/images/listing_g63_obsidian_1794813252119.jpg',
  },
  {
    label: 'Rolls-Royce Ghost Extended',
    url: '/src/assets/images/listing_rolls_royce_ghost_1794813252731.jpg',
  },
  {
    label: 'Ferrari 296 GTB Gallery',
    url: '/src/assets/images/listing_ferrari_296_gtb_1794813253340.jpg',
  },
  {
    label: 'Range Rover SV LWB',
    url: '/src/assets/images/listing_range_rover_sv_1794813253551.jpg',
  },
  {
    label: 'Bespoke Ivory Cockpit',
    url: '/src/assets/images/journal_cockpit_showroom_1794813253671.jpg',
  },
];

async function compressImageFile(file: File, maxBytes = 135000): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error(`Unable to read "${file.name}".`));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error(`Unsupported image format: "${file.name}".`));
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Browser image compression context is unavailable.'));
          return;
        }

        const attemptEncode = (maxDim: number, quality: number): string => {
          const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
          canvas.width = Math.max(1, Math.round(img.width * scale));
          canvas.height = Math.max(1, Math.round(img.height * scale));
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          return canvas.toDataURL('image/jpeg', quality);
        };

        const steps: Array<[number, number]> = [
          [1280, 0.8],
          [1120, 0.72],
          [960, 0.65],
          [800, 0.56],
          [640, 0.48],
        ];

        let encoded = attemptEncode(1280, 0.8);
        for (const [dim, q] of steps) {
          encoded = attemptEncode(dim, q);
          if (encoded.length <= maxBytes) break;
        }

        if (encoded.length > 235000) {
          reject(new Error(`"${file.name}" remains too large after compression.`));
          return;
        }
        resolve(encoded);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function ImageUploader({
  images,
  onChange,
  maxImages = 6,
  label = 'Vehicle Photographs',
  helperText = 'Upload up to 6 high-resolution photographs (JPG, PNG, WEBP). Images are automatically optimised for crisp showroom display.',
}: ImageUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [urlInput, setUrlInput] = useState('');
  const [showUrlTools, setShowUrlTools] = useState(false);

  const handleFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setErrorMsg(null);

    const remainingSlots = maxImages - images.length;
    if (remainingSlots <= 0) {
      setErrorMsg(`Maximum of ${maxImages} ${maxImages === 1 ? 'image' : 'images'} reached. Remove one to replace it.`);
      return;
    }

    const candidates = Array.from(fileList).slice(0, remainingSlots);
    const isImageFile = (f: File) =>
      f.type.startsWith('image/') || /\.(jpe?g|png|webp|gif|avif|bmp)$/i.test(f.name);
    const nonImages = candidates.filter((f) => !isImageFile(f));
    if (nonImages.length > 0) {
      setErrorMsg('Please select image files only (JPG, PNG, or WEBP).');
      return;
    }

    setProcessing(true);
    try {
      const encoded: string[] = [];
      let totalSize = images.reduce((acc, item) => acc + item.length, 0);

      for (const file of candidates) {
        const dataUrl = await compressImageFile(file);
        if (totalSize + dataUrl.length > 740000) {
          setErrorMsg('Combined gallery upload size limit reached. Remaining photos skipped.');
          break;
        }
        totalSize += dataUrl.length;
        encoded.push(dataUrl);
      }

      if (encoded.length > 0) {
        onChange([...images, ...encoded].slice(0, maxImages));
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to process selected images.');
    } finally {
      setProcessing(false);
      if (inputRef.current) {
        inputRef.current.value = '';
      }
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    void handleFiles(e.dataTransfer.files);
  };

  const handleAddUrl = () => {
    const trimmed = urlInput.trim();
    if (!trimmed) return;
    setErrorMsg(null);
    if (!trimmed.startsWith('http://') && !trimmed.startsWith('https://') && !trimmed.startsWith('/')) {
      setErrorMsg('Enter a valid https:// image URL or local asset path.');
      return;
    }
    if (images.includes(trimmed)) {
      setErrorMsg('This image is already added.');
      return;
    }
    if (images.length >= maxImages) {
      onChange([trimmed, ...images.slice(1)]);
    } else {
      onChange([...images, trimmed]);
    }
    setUrlInput('');
  };

  const handleAddPreset = (url: string) => {
    setErrorMsg(null);
    if (images.includes(url)) return;
    if (images.length >= maxImages) {
      onChange([url, ...images.slice(1)]);
      return;
    }
    onChange([...images, url]);
  };

  const makeCover = (index: number) => {
    if (index === 0) return;
    const target = images[index];
    const next = [target, ...images.filter((_, i) => i !== index)];
    onChange(next);
  };

  const removeImage = (index: number) => {
    onChange(images.filter((_, i) => i !== index));
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <label className="block text-xs font-medium text-ink">
            {label} ({images.length}/{maxImages})
          </label>
          <p className="mt-0.5 text-[11px] text-muted">{helperText}</p>
        </div>
        <button
          type="button"
          onClick={() => setShowUrlTools((v) => !v)}
          className="inline-flex items-center gap-1.5 text-[11px] font-medium text-muted hover:text-ember"
        >
          <Link2 className="h-3.5 w-3.5" />
          {showUrlTools ? 'Hide URL & Presets' : 'Add via URL or Studio Preset'}
        </button>
      </div>

      {/* Drag & Drop Upload Zone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        onClick={() => inputRef.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        className={`flex cursor-pointer flex-col items-center justify-center rounded-sm border border-dashed px-4 py-7 text-center transition-colors ${
          dragging
            ? 'border-ember bg-ember/10'
            : 'border-muted/35 bg-canvas hover:border-ember/60'
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/*"
          multiple={maxImages > 1}
          onChange={(e) => void handleFiles(e.target.files)}
          className="hidden"
        />
        <Upload className="h-6 w-6 text-ember" strokeWidth={1.5} />
        <p className="mt-2.5 text-xs font-medium text-ink">
          {processing
            ? 'Optimising photographs...'
            : 'Click to choose files or drag & drop vehicle photos'}
        </p>
        <p className="mt-1 text-[11px] text-muted">
          JPG, PNG, or WEBP · First image is automatically set as the showroom cover
        </p>
      </div>

      {/* Optional URL & Preset Helper */}
      {showUrlTools && (
        <div className="space-y-3 rounded-sm border border-muted/20 bg-canvas p-3.5">
          <div className="flex gap-2">
            <input
              type="text"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="Paste external image URL (https://...)"
              className="h-9 flex-1 rounded-sm border border-muted/25 bg-surface px-3 text-xs text-ink"
            />
            <button
              type="button"
              onClick={handleAddUrl}
              className="h-9 rounded-sm border border-muted/30 px-3 text-xs font-medium text-ink hover:border-ember hover:text-ember"
            >
              Add URL
            </button>
          </div>
          <div>
            <p className="mb-1.5 text-[11px] text-muted">Or quick-attach a studio reference shot:</p>
            <div className="flex flex-wrap gap-1.5">
              {STUDIO_PRESETS.map((preset) => (
                <button
                  key={preset.url}
                  type="button"
                  onClick={() => handleAddPreset(preset.url)}
                  className="inline-flex items-center gap-1 rounded-sm border border-muted/20 bg-surface px-2.5 py-1 text-[11px] text-muted hover:border-ember hover:text-ink"
                >
                  <ImagePlus className="h-3 w-3" />
                  {preset.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {errorMsg && (
        <p className="text-xs text-red-500" role="alert">
          {errorMsg}
        </p>
      )}

      {/* Uploaded Previews Grid */}
      {images.length > 0 && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {images.map((src, index) => (
            <div
              key={`${src.slice(0, 48)}-${index}`}
              className={`group relative overflow-hidden rounded-sm border bg-canvas ${
                index === 0 ? 'border-ember' : 'border-muted/20'
              }`}
            >
              <div className="aspect-[4/3] w-full overflow-hidden">
                <ResilientImage
                  src={src}
                  alt={`Uploaded vehicle view ${index + 1}`}
                  className="h-full w-full object-cover"
                />
              </div>

              <div className="flex items-center justify-between gap-1 border-t border-muted/15 bg-surface px-2.5 py-1.5">
                {index === 0 ? (
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-ember">
                    <Star className="h-3 w-3 fill-current" />
                    Cover
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => makeCover(index)}
                    className="text-[11px] text-muted hover:text-ink"
                  >
                    Set Cover
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => removeImage(index)}
                  aria-label={`Remove photograph ${index + 1}`}
                  className="inline-flex items-center gap-1 text-[11px] text-muted hover:text-red-500"
                >
                  <Trash2 className="h-3 w-3" />
                  Remove
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
