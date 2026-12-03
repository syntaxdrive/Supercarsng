import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ResilientImage } from './ResilientImage';

export function HeroShowreel() {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [videoFailed, setVideoFailed] = useState(false);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const video = videoRef.current;
    if (!video) return;

    if (prefersReduced) {
      video.pause();
      return;
    }

    const playPromise = video.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {
        // Ignore autoplay restriction errors silently; poster remains visible
      });
    }
  }, []);

  return (
    <div className="relative h-full min-h-[380px] w-full overflow-hidden bg-canvas lg:min-h-[600px]">
      {/* Soft ambient blurred halo so the perimeter melts organically into light or dark mode */}
      <img
        src="/hero-poster.jpg"
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover opacity-35 blur-3xl saturate-125 dark:opacity-45"
        style={{
          maskImage: 'radial-gradient(ellipse at center, black 38%, transparent 82%)',
          WebkitMaskImage: 'radial-gradient(ellipse at center, black 38%, transparent 82%)',
        }}
      />

      {/* Feathered / multi-edge masked live-action reel */}
      <div
        className="relative h-full w-full"
        style={{
          maskImage:
            'linear-gradient(to right, transparent 0%, black 14%, black 88%, transparent 100%), linear-gradient(to bottom, transparent 0%, black 10%, black 88%, transparent 100%)',
          WebkitMaskImage:
            'linear-gradient(to right, transparent 0%, black 14%, black 88%, transparent 100%), linear-gradient(to bottom, transparent 0%, black 10%, black 88%, transparent 100%)',
          maskComposite: 'intersect',
          WebkitMaskComposite: 'source-in',
        }}
      >
        {videoFailed ? (
          <ResilientImage
            src="/hero-poster.jpg"
            alt="Supercars in motion on Supercars.ng"
            className="h-full w-full object-cover"
          />
        ) : (
          <video
            ref={videoRef}
            src="/hero-reel.mp4"
            poster="/hero-poster.jpg"
            autoPlay
            muted
            loop
            playsInline
            preload="auto"
            onError={() => setVideoFailed(true)}
            aria-label="Live-action 4K motion reel on Supercars.ng"
            className="h-full w-full object-cover"
          />
        )}
      </div>

      {/* Multi-directional canvas fades to soften all four borders */}
      <div className="pointer-events-none absolute inset-y-0 left-0 w-24 bg-gradient-to-r from-canvas via-canvas/45 to-transparent sm:w-32" />
      <div className="pointer-events-none absolute inset-y-0 right-0 w-16 bg-gradient-to-l from-canvas via-canvas/45 to-transparent sm:w-28" />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-canvas via-canvas/35 to-transparent sm:h-20" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-canvas via-canvas/45 to-transparent sm:h-24" />

      {/* Explore Inventory Button Only */}
      <div className="absolute bottom-6 right-6 z-10 sm:bottom-8 sm:right-10">
        <Link
          to="/cars"
          className="inline-flex h-10 shrink-0 items-center gap-2 rounded-sm border border-white/20 bg-[#0A0A0B]/75 px-4 text-xs font-medium text-white backdrop-blur-md transition-colors hover:border-ember hover:bg-ember whitespace-nowrap"
        >
          <span>Explore Inventory</span>
          <ArrowUpRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </div>
  );
}

