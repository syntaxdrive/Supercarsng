import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  MoveHorizontal,
  Pause,
  Play,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';

interface Vehicle360ViewerProps {
  title: string;
  exteriorFrames?: string[];
  cabinFrames?: string[];
}

export function Vehicle360Viewer({
  title,
  exteriorFrames = [],
  cabinFrames = [],
}: Vehicle360ViewerProps) {
  const hasExterior = exteriorFrames.length > 0;
  const hasCabin = cabinFrames.length > 0;

  const [mode, setMode] = useState<'exterior' | 'cabin'>(hasExterior ? 'exterior' : 'cabin');
  const [frameIdx, setFrameIdx] = useState(0);
  const [autoSpin, setAutoSpin] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [zoomed, setZoomed] = useState(false);
  const [zoomOrigin, setZoomOrigin] = useState({ x: 50, y: 50 });

  const stageRef = useRef<HTMLDivElement | null>(null);
  const dragLastX = useRef<number | null>(null);

  const activeFrames =
    mode === 'exterior'
      ? exteriorFrames.length > 0
        ? exteriorFrames
        : cabinFrames
      : cabinFrames.length > 0
      ? cabinFrames
      : exteriorFrames;

  const safeIdx = Math.min(frameIdx, Math.max(0, activeFrames.length - 1));

  // Preload frames for zero-flicker scrubbing
  useEffect(() => {
    const all = [...exteriorFrames, ...cabinFrames];
    all.forEach((src) => {
      const img = new Image();
      img.src = src;
    });
  }, [exteriorFrames, cabinFrames]);

  useEffect(() => {
    setFrameIdx(0);
    setAutoSpin(false);
    setZoomed(false);
  }, [mode, title]);

  // Smooth auto-orbit speed adapts to total frame count
  useEffect(() => {
    if (!autoSpin || dragging || zoomed || activeFrames.length <= 1) return;
    const intervalMs = activeFrames.length >= 12 ? 170 : 950;
    const timer = window.setInterval(() => {
      setFrameIdx((prev) => (prev + 1) % activeFrames.length);
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [autoSpin, dragging, zoomed, activeFrames.length]);

  if (activeFrames.length === 0) return null;

  const currentAngleDeg =
    mode === 'exterior'
      ? Math.round((safeIdx / Math.max(1, activeFrames.length)) * 360)
      : Math.round((safeIdx / Math.max(1, activeFrames.length - 1)) * 180);

  const stepFrame = (delta: number) => {
    setAutoSpin(false);
    setFrameIdx((prev) => (prev + delta + activeFrames.length) % activeFrames.length);
  };

  const updateZoomFocus = (clientX: number, clientY: number) => {
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = Math.min(92, Math.max(8, ((clientX - rect.left) / rect.width) * 100));
    const y = Math.min(92, Math.max(8, ((clientY - rect.top) / rect.height) * 100));
    setZoomOrigin({ x, y });
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    if (zoomed) {
      updateZoomFocus(e.clientX, e.clientY);
      setDragging(true);
      e.currentTarget.setPointerCapture(e.pointerId);
      return;
    }
    setDragging(true);
    setAutoSpin(false);
    dragLastX.current = e.clientX;
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (zoomed && dragging) {
      updateZoomFocus(e.clientX, e.clientY);
      return;
    }
    if (zoomed) {
      updateZoomFocus(e.clientX, e.clientY);
      return;
    }
    if (!dragging || dragLastX.current === null || activeFrames.length <= 1) return;

    const stageWidth = stageRef.current?.clientWidth || 720;
    const thresholdPx = Math.max(12, Math.round(stageWidth / Math.max(10, activeFrames.length * 1.4)));
    const deltaX = e.clientX - dragLastX.current;

    if (Math.abs(deltaX) >= thresholdPx) {
      const steps = deltaX > 0 ? 1 : -1;
      setFrameIdx((prev) => (prev + steps + activeFrames.length) % activeFrames.length);
      dragLastX.current = e.clientX;
    }
  };

  const handlePointerUp = () => {
    setDragging(false);
    dragLastX.current = null;
  };

  return (
    <div className="space-y-3">
      {/* Mode Switcher Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        {hasExterior && hasCabin ? (
          <div className="inline-flex rounded-sm border border-muted/20 bg-surface p-1">
            <button
              type="button"
              onClick={() => setMode('exterior')}
              className={`h-9 rounded-sm px-3.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                mode === 'exterior' ? 'bg-ember text-white' : 'text-muted hover:text-ink'
              }`}
            >
              Exterior 360° ({exteriorFrames.length})
            </button>
            <button
              type="button"
              onClick={() => setMode('cabin')}
              className={`h-9 rounded-sm px-3.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                mode === 'cabin' ? 'bg-ember text-white' : 'text-muted hover:text-ink'
              }`}
            >
              Interior Sweep ({cabinFrames.length})
            </button>
          </div>
        ) : (
          <p className="font-mono text-xs text-ember">
            {mode === 'exterior' ? 'Exterior 360° Interactive View' : 'Interior Cabin Sweep'} ·{' '}
            {activeFrames.length} frames
          </p>
        )}

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setAutoSpin(false);
              setZoomed((z) => !z);
            }}
            className={`inline-flex h-10 items-center gap-1.5 rounded-sm border px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              zoomed
                ? 'border-ember bg-ember text-white'
                : 'border-muted/25 bg-surface text-ink hover:border-ember'
            }`}
          >
            {zoomed ? <ZoomOut className="h-3.5 w-3.5" /> : <ZoomIn className="h-3.5 w-3.5 text-ember" />}
            <span>{zoomed ? 'Exit 1.8× Zoom' : 'Inspect Zoom'}</span>
          </button>

          {activeFrames.length > 1 && (
            <button
              type="button"
              onClick={() => {
                setZoomed(false);
                setAutoSpin((v) => !v);
              }}
              className="inline-flex h-10 items-center gap-1.5 rounded-sm border border-muted/25 bg-surface px-3 text-xs font-medium text-ink transition-colors hover:border-ember hover:text-ember whitespace-nowrap shrink-0"
            >
              {autoSpin ? (
                <>
                  <Pause className="h-3.5 w-3.5 text-ember" />
                  <span>Pause Spin</span>
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5 text-ember" />
                  <span>Auto-Spin</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {/* Main Interactive Turntable Stage */}
      <div
        ref={stageRef}
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft') stepFrame(-1);
          if (e.key === 'ArrowRight') stepFrame(1);
        }}
        onDoubleClick={(e) => {
          updateZoomFocus(e.clientX, e.clientY);
          setAutoSpin(false);
          setZoomed((z) => !z);
        }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        aria-label={`${title} interactive 360 degree walkaround viewer. Drag horizontally or use arrow keys to rotate.`}
        className={`relative aspect-[4/3] w-full select-none overflow-hidden rounded-sm border border-muted/20 bg-[#111214] focus:outline-none focus:ring-2 focus:ring-ember ${
          zoomed ? 'cursor-zoom-out' : dragging ? 'cursor-grabbing' : 'cursor-grab'
        }`}
      >
        <img
          src={activeFrames[safeIdx]}
          alt={`${title} — interactive ${mode} angle ${safeIdx + 1}`}
          draggable={false}
          referrerPolicy="no-referrer"
          style={
            zoomed
              ? {
                  transform: 'scale(1.85)',
                  transformOrigin: `${zoomOrigin.x}% ${zoomOrigin.y}%`,
                }
              : undefined
          }
          className="h-full w-full object-cover transition-transform duration-150 ease-out"
        />

        {/* Edge Readability Scrims */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-[#0A0A0B]/60 to-transparent" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#0A0A0B]/80 to-transparent" />

        {/* Top HUD Indicator */}
        <div className="pointer-events-none absolute left-4 right-4 top-4 flex items-center justify-between gap-2 text-xs text-white">
          <span className="inline-flex items-center gap-2 rounded-sm bg-[#0A0A0B]/80 px-3 py-1.5 backdrop-blur-sm">
            <MoveHorizontal className="h-3.5 w-3.5 text-ember" />
            {zoomed
              ? 'Move cursor to inspect finish & details · Double-click to exit'
              : mode === 'exterior'
              ? 'Drag horizontally to orbit exterior'
              : 'Drag horizontally to pan cabin interior'}
          </span>

          <span className="rounded-sm bg-[#0A0A0B]/80 px-2.5 py-1.5 font-mono text-[11px] tabular-nums text-white/90 backdrop-blur-sm">
            {currentAngleDeg}°
          </span>
        </div>

        {/* Step Controls Overlay */}
        {activeFrames.length > 1 && !zoomed && (
          <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => stepFrame(-1)}
              aria-label="Previous vehicle angle"
              className="inline-flex h-10 w-10 items-center justify-center rounded-sm bg-[#0A0A0B]/85 text-white backdrop-blur-sm transition-colors hover:bg-ember"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            <span className="font-mono text-[11px] text-white/85 tabular-nums">
              Angle {safeIdx + 1} / {activeFrames.length}
            </span>

            <button
              type="button"
              onClick={() => stepFrame(1)}
              aria-label="Next vehicle angle"
              className="inline-flex h-10 w-10 items-center justify-center rounded-sm bg-[#0A0A0B]/85 text-white backdrop-blur-sm transition-colors hover:bg-ember"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>

      {/* Angle Scrubber Slider */}
      {activeFrames.length > 1 && (
        <div className="flex items-center gap-4 rounded-sm border border-muted/15 bg-surface px-4 py-2.5">
          <span className="font-mono text-xs text-ember tabular-nums">
            {currentAngleDeg}°
          </span>
          <input
            type="range"
            min={0}
            max={activeFrames.length - 1}
            step={1}
            value={safeIdx}
            onChange={(e) => {
              setAutoSpin(false);
              setZoomed(false);
              setFrameIdx(Number(e.target.value));
            }}
            aria-label="Scrub 360 vehicle walkaround angle"
            className="h-1.5 flex-1 cursor-pointer accent-ember"
          />
          <span className="text-xs text-muted whitespace-nowrap">
            {mode === 'exterior' ? '360° Walkaround' : 'Cabin Pan'}
          </span>
        </div>
      )}
    </div>
  );
}
