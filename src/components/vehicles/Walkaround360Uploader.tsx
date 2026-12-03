import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  CheckCircle2,
  Film,
  Loader2,
  MoveHorizontal,
  ShieldAlert,
  Trash2,
} from 'lucide-react';

interface Walkaround360UploaderProps {
  walkaroundFrames: string[];
  cabinFrames: string[];
  onWalkaroundChange: (frames: string[]) => void;
  onCabinChange: (frames: string[]) => void;
}

const EXTERIOR_TARGET_FRAMES = 18;
const CABIN_TARGET_FRAMES = 8;

async function extractVideoAngles(
  file: File,
  targetFrames: number,
  maxBytesBudget: number,
  onProgress: (label: string) => void
): Promise<string[]> {
  if (!file.type.startsWith('video/') && !/\.(mp4|mov|webm|m4v)$/i.test(file.name)) {
    throw new Error('Unsupported file format. Please choose an MP4, MOV, or WebM video.');
  }
  if (file.size > 160 * 1024 * 1024) {
    throw new Error('Video is larger than 160 MB. Trim the clip to 10–35 seconds before uploading.');
  }

  const objectUrl = URL.createObjectURL(file);
  const video = document.createElement('video');
  video.muted = true;
  video.playsInline = true;
  video.preload = 'auto';
  video.crossOrigin = 'anonymous';
  video.src = objectUrl;

  try {
    await new Promise<void>((resolve, reject) => {
      const timer = window.setTimeout(() => {
        reject(new Error('Timed out reading video metadata. Try an MP4/H.264 clip.'));
      }, 15000);

      video.onloadedmetadata = () => {
        window.clearTimeout(timer);
        resolve();
      };
      video.onerror = () => {
        window.clearTimeout(timer);
        reject(new Error('This video codec cannot be decoded in the browser. Export as standard MP4 (H.264).'));
      };
    });

    const duration = video.duration;
    if (!Number.isFinite(duration) || duration < 1.2) {
      throw new Error('Walkaround clip is too short. Record at least 2–3 seconds.');
    }

    const srcW = video.videoWidth || 1280;
    const srcH = video.videoHeight || 720;

    // Start at crisp 600px width; adapt down smoothly if individual frames are dense
    let targetW = Math.min(600, srcW);
    let targetH = Math.max(240, Math.round((srcH / srcW) * targetW));
    let jpegQuality = 0.64;

    const perFrameTargetBytes = Math.floor(maxBytesBudget / targetFrames);

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Browser canvas unavailable for frame extraction.');
    }

    const seekTo = (sec: number) =>
      new Promise<void>((resolve, reject) => {
        const timer = window.setTimeout(() => {
          reject(new Error('Frame seek timed out on this video file.'));
        }, 8000);
        const onSeeked = () => {
          window.clearTimeout(timer);
          video.removeEventListener('seeked', onSeeked);
          requestAnimationFrame(() => resolve());
        };
        video.addEventListener('seeked', onSeeked);
        video.currentTime = sec;
      });

    const frames: string[] = [];
    const startT = Math.min(duration * 0.03, 0.25);
    const endT = Math.max(startT + 0.5, duration * 0.96);

    for (let i = 0; i < targetFrames; i += 1) {
      onProgress(`Extracting angle ${i + 1} of ${targetFrames}...`);
      const ratio = targetFrames === 1 ? 0.5 : i / (targetFrames - 1);
      const t = startT + ratio * (endT - startT);
      await seekTo(Math.min(duration - 0.05, Math.max(0, t)));

      canvas.width = targetW;
      canvas.height = targetH;
      ctx.drawImage(video, 0, 0, targetW, targetH);

      let dataUrl = canvas.toDataURL('image/jpeg', jpegQuality);

      // Calibrate quality / dimensions on frame 0 if needed so all frames comfortably fit budget
      if (i === 0 && dataUrl.length > perFrameTargetBytes) {
        for (const [wScale, q] of [
          [1, 0.54],
          [0.85, 0.52],
          [0.75, 0.48],
        ] as const) {
          const nextW = Math.max(380, Math.round(targetW * wScale));
          const nextH = Math.max(220, Math.round((srcH / srcW) * nextW));
          canvas.width = nextW;
          canvas.height = nextH;
          ctx.drawImage(video, 0, 0, nextW, nextH);
          const candidate = canvas.toDataURL('image/jpeg', q);
          dataUrl = candidate;
          if (candidate.length <= perFrameTargetBytes || wScale === 0.75) {
            targetW = nextW;
            targetH = nextH;
            jpegQuality = q;
            break;
          }
        }
      }

      frames.push(dataUrl);
    }

    return frames;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

function MiniDragPreview({
  frames,
  label,
}: {
  frames: string[];
  label: string;
}) {
  const [idx, setIdx] = useState(0);
  const [dragging, setDragging] = useState(false);
  const dragX = useRef<number | null>(null);

  useEffect(() => {
    setIdx(0);
  }, [frames]);

  if (frames.length === 0) return null;

  const safeIdx = Math.min(idx, frames.length - 1);
  const angle = Math.round((safeIdx / Math.max(1, frames.length)) * 360);

  return (
    <div className="space-y-2">
      <div
        onPointerDown={(e) => {
          setDragging(true);
          dragX.current = e.clientX;
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (!dragging || dragX.current === null) return;
          const dx = e.clientX - dragX.current;
          if (Math.abs(dx) >= 14) {
            const step = dx > 0 ? 1 : -1;
            setIdx((p) => (p + step + frames.length) % frames.length);
            dragX.current = e.clientX;
          }
        }}
        onPointerUp={() => {
          setDragging(false);
          dragX.current = null;
        }}
        onPointerCancel={() => {
          setDragging(false);
          dragX.current = null;
        }}
        className={`relative aspect-[16/10] w-full select-none overflow-hidden rounded-sm border border-muted/20 bg-[#111214] ${
          dragging ? 'cursor-grabbing' : 'cursor-grab'
        }`}
      >
        <img
          src={frames[safeIdx]}
          alt={`${label} angle ${safeIdx + 1}`}
          draggable={false}
          className="h-full w-full object-cover"
        />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-[#0A0A0B]/80 to-transparent" />
        <div className="pointer-events-none absolute bottom-2.5 left-3 right-3 flex items-center justify-between text-[11px] text-white">
          <span className="inline-flex items-center gap-1.5 font-medium">
            <MoveHorizontal className="h-3.5 w-3.5 text-ember" />
            Drag to test {label}
          </span>
          <span className="font-mono tabular-nums text-white/85">
            {angle}° · {safeIdx + 1}/{frames.length}
          </span>
        </div>
      </div>

      <input
        type="range"
        min={0}
        max={frames.length - 1}
        value={safeIdx}
        onChange={(e) => setIdx(Number(e.target.value))}
        aria-label={`Scrub ${label}`}
        className="h-1.5 w-full cursor-pointer accent-ember"
      />
    </div>
  );
}

export function Walkaround360Uploader({
  walkaroundFrames,
  cabinFrames,
  onWalkaroundChange,
  onCabinChange,
}: Walkaround360UploaderProps) {
  const exteriorInputRef = useRef<HTMLInputElement | null>(null);
  const cabinInputRef = useRef<HTMLInputElement | null>(null);

  const [extProgress, setExtProgress] = useState<string | null>(null);
  const [cabinProgress, setCabinProgress] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleExteriorVideo = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError(null);
    setExtProgress('Reading walkaround video...');
    try {
      const frames = await extractVideoAngles(file, EXTERIOR_TARGET_FRAMES, 440000, setExtProgress);
      onWalkaroundChange(frames);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to process exterior video.');
    } finally {
      setExtProgress(null);
    }
  };

  const handleCabinVideo = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError(null);
    setCabinProgress('Reading interior sweep video...');
    try {
      const frames = await extractVideoAngles(file, CABIN_TARGET_FRAMES, 180000, setCabinProgress);
      onCabinChange(frames);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to process interior cabin video.');
    } finally {
      setCabinProgress(null);
    }
  };

  const combinedKb = Math.round(
    (walkaroundFrames.reduce((a, s) => a + s.length, 0) +
      cabinFrames.reduce((a, s) => a + s.length, 0)) /
      1024
  );

  return (
    <div className="space-y-4 rounded-sm border border-muted/20 bg-surface-alt/60 p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-mono text-xs font-medium text-ember">
            Interactive 360° Walkaround Studio · Optional Buyer Upgrade
          </p>
          <p className="mt-1 text-xs leading-relaxed text-muted">
            Record one smooth slow walk around the car on your phone (5–35 sec MP4/MOV). Supercars.ng automatically converts it into an interactive drag-to-spin 360° view so buyers can inspect every angle and cabin detail directly.
          </p>
        </div>
        {(walkaroundFrames.length > 0 || cabinFrames.length > 0) && (
          <span className="font-mono text-[11px] text-muted tabular-nums">
            360° Payload: {combinedKb} KB / 640 KB max
          </span>
        )}
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-sm border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-700 dark:text-red-200"
        >
          <ShieldAlert className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Exterior Walkaround Video */}
        <div className="space-y-3 rounded-sm border border-muted/15 bg-surface p-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-ink">
                1. Exterior Walkaround Video (360° Orbit)
              </h3>
              <p className="text-[11px] text-muted">
                Walk one full circle around the exterior · Extracts {EXTERIOR_TARGET_FRAMES} interactive angles
              </p>
            </div>
            {walkaroundFrames.length > 0 && (
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-ember">
                <CheckCircle2 className="h-3.5 w-3.5" />
                {walkaroundFrames.length} angles
              </span>
            )}
          </div>

          <input
            ref={exteriorInputRef}
            type="file"
            accept="video/mp4,video/quicktime,video/webm,.mp4,.mov,.webm,.m4v"
            onChange={handleExteriorVideo}
            className="hidden"
          />

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={Boolean(extProgress)}
              onClick={() => exteriorInputRef.current?.click()}
              className="inline-flex h-10 items-center gap-2 rounded-sm bg-cta-bg px-3.5 text-xs font-semibold text-cta-ink transition-colors hover:bg-ember hover:text-white disabled:opacity-60 whitespace-nowrap"
            >
              {extProgress ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>{extProgress}</span>
                </>
              ) : (
                <>
                  <Film className="h-3.5 w-3.5" />
                  <span>{walkaroundFrames.length > 0 ? 'Replace Walkaround Video' : 'Upload Exterior Video'}</span>
                </>
              )}
            </button>

            {walkaroundFrames.length > 0 && !extProgress && (
              <>
                <button
                  type="button"
                  onClick={() => onWalkaroundChange([...walkaroundFrames].reverse())}
                  className="inline-flex h-10 items-center gap-1.5 rounded-sm border border-muted/25 px-3 text-xs text-ink hover:border-ember hover:text-ember whitespace-nowrap"
                >
                  <ArrowLeftRight className="h-3.5 w-3.5" />
                  Reverse Spin
                </button>
                <button
                  type="button"
                  onClick={() => onWalkaroundChange([])}
                  aria-label="Clear exterior 360 walkaround"
                  className="inline-flex h-10 items-center gap-1 rounded-sm border border-muted/25 px-3 text-xs text-muted hover:border-red-500/60 hover:text-red-500 whitespace-nowrap"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Clear
                </button>
              </>
            )}
          </div>

          <MiniDragPreview frames={walkaroundFrames} label="Exterior 360°" />
        </div>

        {/* Interior Cabin Video */}
        <div className="space-y-3 rounded-sm border border-muted/15 bg-surface p-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-ink">
                2. Interior Cabin Pan Video (Optional)
              </h3>
              <p className="text-[11px] text-muted">
                Pan slowly from driver cockpit across dashboard &amp; rear seats · Extracts {CABIN_TARGET_FRAMES} angles
              </p>
            </div>
            {cabinFrames.length > 0 && (
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-ember">
                <CheckCircle2 className="h-3.5 w-3.5" />
                {cabinFrames.length} views
              </span>
            )}
          </div>

          <input
            ref={cabinInputRef}
            type="file"
            accept="video/mp4,video/quicktime,video/webm,.mp4,.mov,.webm,.m4v"
            onChange={handleCabinVideo}
            className="hidden"
          />

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={Boolean(cabinProgress)}
              onClick={() => cabinInputRef.current?.click()}
              className="inline-flex h-10 items-center gap-2 rounded-sm border border-muted/30 bg-surface-alt px-3.5 text-xs font-medium text-ink transition-colors hover:border-ember hover:text-ember disabled:opacity-60 whitespace-nowrap"
            >
              {cabinProgress ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>{cabinProgress}</span>
                </>
              ) : (
                <>
                  <Film className="h-3.5 w-3.5 text-ember" />
                  <span>{cabinFrames.length > 0 ? 'Replace Interior Video' : 'Upload Interior Sweep'}</span>
                </>
              )}
            </button>

            {cabinFrames.length > 0 && !cabinProgress && (
              <button
                type="button"
                onClick={() => onCabinChange([])}
                aria-label="Clear interior cabin sweep"
                className="inline-flex h-10 items-center gap-1 rounded-sm border border-muted/25 px-3 text-xs text-muted hover:border-red-500/60 hover:text-red-500 whitespace-nowrap"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Clear
              </button>
            )}
          </div>

          <MiniDragPreview frames={cabinFrames} label="Interior Sweep" />
        </div>
      </div>
    </div>
  );
}
