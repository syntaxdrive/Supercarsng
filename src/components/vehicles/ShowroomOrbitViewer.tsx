import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight, Eye, MoveHorizontal, Pause, Play } from 'lucide-react';
import { Link } from 'react-router-dom';

interface OrbitFrame {
  id: string;
  angle: number;
  label: string;
  src: string;
  mirror?: boolean;
}

interface HotspotPin {
  id: string;
  xPercent: number;
  yPercent: number;
  title: string;
  spec: string;
  detail: string;
}

const EXTERIOR_FRAMES: OrbitFrame[] = [
  {
    id: 'front',
    angle: 0,
    label: 'Front Elevation',
    src: '/src/assets/images/studio_360_front_1794820022723.jpg',
  },
  {
    id: 'front-34-left',
    angle: 45,
    label: 'Front Three-Quarter',
    src: '/src/assets/images/studio_360_front_34_1794820020059.jpg',
  },
  {
    id: 'side-left',
    angle: 90,
    label: 'Driver Profile',
    src: '/src/assets/images/studio_360_side_1794820019966.jpg',
  },
  {
    id: 'rear-34-left',
    angle: 135,
    label: 'Rear Three-Quarter',
    src: '/src/assets/images/studio_360_rear_34_1794820021055.jpg',
  },
  {
    id: 'rear',
    angle: 180,
    label: 'Rear Elevation',
    src: '/src/assets/images/studio_360_rear_1794820021428.jpg',
  },
  {
    id: 'rear-34-right',
    angle: 225,
    label: 'Offside Rear 3/4',
    src: '/src/assets/images/studio_360_rear_34_1794820021055.jpg',
    mirror: true,
  },
  {
    id: 'side-right',
    angle: 270,
    label: 'Passenger Profile',
    src: '/src/assets/images/studio_360_side_1794820019966.jpg',
    mirror: true,
  },
  {
    id: 'front-34-right',
    angle: 315,
    label: 'Offside Front 3/4',
    src: '/src/assets/images/studio_360_front_34_1794820020059.jpg',
    mirror: true,
  },
];

const INTERIOR_IMAGE = '/src/assets/images/studio_360_interior_cockpit_1794820022887.jpg';

const EXTERIOR_HOTSPOTS: Record<string, HotspotPin[]> = {
  front: [
    {
      id: 'aero-front',
      xPercent: 50,
      yPercent: 62,
      title: 'Active Front Diffuser & S-Duct',
      spec: '860 kg Peak Downforce @ 285 km/h',
      detail: 'Electrically controlled front diffuser flaps work in harmony with the hood central radiator exit.',
    },
    {
      id: 'matrix-led',
      xPercent: 28,
      yPercent: 52,
      title: 'PDLS+ Tinted Matrix LED',
      spec: '84-Segment Adaptive Beam',
      detail: 'Tinted internal housings framed by forged carbon-fibre front fender louvers.',
    },
  ],
  'front-34-left': [
    {
      id: 'forged-wheels',
      xPercent: 34,
      yPercent: 69,
      title: '20/21-in Forged Center-Lock Wheels',
      spec: 'PCCB 410 mm Ceramic Rotors',
      detail: 'Satin Dark Silver lightweight forged magnesium-ready architecture with 6-piston monobloc calipers.',
    },
    {
      id: 'fender-louvers',
      xPercent: 46,
      yPercent: 52,
      title: 'Carbon-Fibre Wheel Arch Louvers',
      spec: 'Front Axle Lift Equipped',
      detail: 'Reduces front wheel-well air pressure under braking while shielding Lagos curb approach via axle lift.',
    },
  ],
  'side-left': [
    {
      id: 'wheelbase',
      xPercent: 51,
      yPercent: 53,
      title: 'Motorsport Double-Wishbone Chassis',
      spec: '7-Speed PDK · 1,450 kg Curb',
      detail: 'Widened track stance with carbon-weave doors and active PASM track damping.',
    },
  ],
  'rear-34-left': [
    {
      id: 'swan-wing',
      xPercent: 36,
      yPercent: 35,
      title: 'Swan-Neck DRS Rear Wing',
      spec: 'Hydraulically Adjustable',
      detail: 'Top-mounted forged aluminium uprights preserve clean underside airflow across the main carbon plane.',
    },
  ],
  rear: [
    {
      id: 'flat-six',
      xPercent: 50,
      yPercent: 66,
      title: '4.0L Naturally Aspirated Flat-6',
      spec: '518 hp @ 8,500 rpm · 9,000 Redline',
      detail: 'Titanium twin central exhaust exits and six individual throttle bodies tuned for instant throttle response.',
    },
  ],
};

const INTERIOR_HOTSPOTS: HotspotPin[] = [
  {
    id: 'tachometer',
    xPercent: 34,
    yPercent: 44,
    title: '9,000 RPM Analogue Tachometer',
    spec: 'Chrono Track Telemetry',
    detail: 'Central white-needle dial flanked by dual configurable high-resolution track displays.',
  },
  {
    id: 'wheel',
    xPercent: 33,
    yPercent: 58,
    title: 'Race-Tex Motorsport Wheel',
    spec: '4 Rotary Drive & PASM Dials',
    detail: 'Direct steering-wheel control over compression, rebound, differential lock, and DRS.',
  },
  {
    id: 'seats',
    xPercent: 72,
    yPercent: 58,
    title: 'Full Carbon-Fibre Bucket Seats',
    spec: 'CFRP Shell · Perforated Race-Tex',
    detail: 'Side-bolster support engineered for high lateral loads with silver contrast stitching.',
  },
];

export function ShowroomOrbitViewer() {
  const [viewMode, setViewMode] = useState<'exterior' | 'interior'>('exterior');
  const [frameIndex, setFrameIndex] = useState(1); // Start on dramatic Front 3/4
  const [autoRotate, setAutoRotate] = useState(false);
  const [showHotspots, setShowHotspots] = useState(true);
  const [activePinId, setActivePinId] = useState<string>('forged-wheels');
  const [dragging, setDragging] = useState(false);
  const dragStartX = useRef<number | null>(null);

  // Preload all 6 photorealistic studio images for zero-latency scrubbing
  useEffect(() => {
    const urls = [
      ...new Set(EXTERIOR_FRAMES.map((f) => f.src)),
      INTERIOR_IMAGE,
    ];
    urls.forEach((src) => {
      const img = new Image();
      img.src = src;
    });
  }, []);

  // Gentle auto-orbit when toggled on
  useEffect(() => {
    if (!autoRotate || viewMode !== 'exterior' || dragging) return;
    const timer = window.setInterval(() => {
      setFrameIndex((prev) => (prev + 1) % EXTERIOR_FRAMES.length);
    }, 1150);
    return () => window.clearInterval(timer);
  }, [autoRotate, viewMode, dragging]);

  const currentFrame = EXTERIOR_FRAMES[frameIndex];

  const activeHotspots: HotspotPin[] =
    viewMode === 'interior'
      ? INTERIOR_HOTSPOTS
      : EXTERIOR_HOTSPOTS[currentFrame.id] ??
        EXTERIOR_HOTSPOTS[currentFrame.id.replace('-right', '-left')] ??
        [];

  const selectedPin =
    activeHotspots.find((p) => p.id === activePinId) ?? activeHotspots[0] ?? null;

  const stepFrame = (delta: number) => {
    setAutoRotate(false);
    setFrameIndex((prev) => (prev + delta + EXTERIOR_FRAMES.length) % EXTERIOR_FRAMES.length);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (viewMode !== 'exterior') return;
    if ((e.target as HTMLElement).closest('button')) return;
    setDragging(true);
    setAutoRotate(false);
    dragStartX.current = e.clientX;
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging || dragStartX.current === null || viewMode !== 'exterior') return;
    const deltaX = e.clientX - dragStartX.current;
    if (Math.abs(deltaX) >= 38) {
      const dir = deltaX > 0 ? 1 : -1;
      setFrameIndex((prev) => (prev + dir + EXTERIOR_FRAMES.length) % EXTERIOR_FRAMES.length);
      dragStartX.current = e.clientX;
    }
  };

  const handlePointerUp = () => {
    setDragging(false);
    dragStartX.current = null;
  };

  return (
    <section className="border-y border-muted/15 bg-canvas">
      <div className="w-full px-4 py-16 sm:px-8 lg:px-12 xl:px-16 lg:py-20">
        {/* Header Bar */}
        <div className="flex flex-col justify-between gap-6 border-b border-muted/15 pb-6 lg:flex-row lg:items-end">
          <div>
            <p className="font-mono text-xs font-medium text-ember">
              02 · Studio Inspection
            </p>
            <h2 className="mt-1.5 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
              360° Vehicle Walkaround
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-muted">
              Drag across the studio stage to inspect every exterior elevation of the 2024 Porsche 911 GT3 RS or switch inside the Race-Tex cockpit.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-sm border border-muted/20 bg-surface p-1">
              <button
                type="button"
                onClick={() => setViewMode('exterior')}
                className={`h-9 rounded-sm px-4 text-xs font-medium transition-colors whitespace-nowrap ${
                  viewMode === 'exterior'
                    ? 'bg-ember text-white'
                    : 'text-muted hover:text-ink'
                }`}
              >
                Exterior 360°
              </button>
              <button
                type="button"
                onClick={() => {
                  setViewMode('interior');
                  setAutoRotate(false);
                  setActivePinId(INTERIOR_HOTSPOTS[0].id);
                }}
                className={`h-9 rounded-sm px-4 text-xs font-medium transition-colors whitespace-nowrap ${
                  viewMode === 'interior'
                    ? 'bg-ember text-white'
                    : 'text-muted hover:text-ink'
                }`}
              >
                Interior Cockpit
              </button>
            </div>

            <button
              type="button"
              onClick={() => setShowHotspots((v) => !v)}
              className={`inline-flex h-11 items-center gap-1.5 rounded-sm border px-3.5 text-xs font-medium transition-colors ${
                showHotspots
                  ? 'border-ember/60 bg-surface text-ink'
                  : 'border-muted/25 bg-surface text-muted'
              }`}
            >
              <Eye className="h-3.5 w-3.5 text-ember" />
              {showHotspots ? 'Specs On' : 'Specs Off'}
            </button>
          </div>
        </div>

        {/* Interactive Viewport */}
        <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-9">
            <div
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              className={`relative aspect-[16/10] w-full select-none overflow-hidden rounded-sm border border-muted/20 bg-[#17191C] ${
                viewMode === 'exterior' ? (dragging ? 'cursor-grabbing' : 'cursor-grab') : ''
              }`}
            >
              {viewMode === 'exterior' ? (
                <img
                  src={currentFrame.src}
                  alt={`2024 Porsche 911 GT3 RS — ${currentFrame.label} (${currentFrame.angle}°)`}
                  referrerPolicy="no-referrer"
                  draggable={false}
                  style={{
                    transform: currentFrame.mirror ? 'scaleX(-1)' : 'none',
                  }}
                  className="h-full w-full object-cover transition-opacity duration-200"
                />
              ) : (
                <img
                  src={INTERIOR_IMAGE}
                  alt="Porsche 911 GT3 RS bespoke Race-Tex and carbon-fibre cockpit interior"
                  referrerPolicy="no-referrer"
                  draggable={false}
                  className="h-full w-full object-cover"
                />
              )}

              {/* Studio Vignette over dark vehicle photography */}
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0A0A0B]/75 via-transparent to-[#0A0A0B]/30" />

              {/* Top HUD Strip */}
              <div className="absolute left-4 right-4 top-4 flex items-center justify-between text-xs text-white">
                <span className="inline-flex items-center gap-2 rounded-sm bg-[#0A0A0B]/80 px-3 py-1.5 backdrop-blur-sm">
                  <MoveHorizontal className="h-3.5 w-3.5 text-ember" />
                  {viewMode === 'exterior'
                    ? `${currentFrame.label} · ${currentFrame.angle}° · Drag to orbit`
                    : 'Cockpit Perspective · Driver & Instrument Zone'}
                </span>

                {viewMode === 'exterior' && (
                  <button
                    type="button"
                    onClick={() => setAutoRotate((v) => !v)}
                    className="inline-flex items-center gap-1.5 rounded-sm bg-[#0A0A0B]/80 px-3 py-1.5 text-xs font-medium text-white backdrop-blur-sm hover:bg-ember hover:text-white"
                  >
                    {autoRotate ? (
                      <>
                        <Pause className="h-3.5 w-3.5" />
                        Pause Turntable
                      </>
                    ) : (
                      <>
                        <Play className="h-3.5 w-3.5" />
                        Auto-Orbit
                      </>
                    )}
                  </button>
                )}
              </div>

              {/* Interactive Hotspot Pins */}
              {showHotspots &&
                activeHotspots.map((pin) => {
                  const isActive = selectedPin?.id === pin.id;
                  const pinX =
                    viewMode === 'exterior' && currentFrame.mirror
                      ? 100 - pin.xPercent
                      : pin.xPercent;
                  return (
                    <button
                      key={pin.id}
                      type="button"
                      onClick={() => setActivePinId(pin.id)}
                      aria-label={`Inspect ${pin.title}`}
                      style={{ left: `${pinX}%`, top: `${pin.yPercent}%` }}
                      className={`absolute -translate-x-1/2 -translate-y-1/2 flex h-7 w-7 items-center justify-center rounded-full border transition-transform ${
                        isActive
                          ? 'scale-110 border-white bg-ember text-white shadow-md'
                          : 'border-white/80 bg-[#0A0A0B]/80 text-white hover:scale-110 hover:border-ember'
                      }`}
                    >
                      <span className="h-2 w-2 rounded-full bg-current" />
                    </button>
                  );
                })}

              {/* Bottom Controls Overlay for Exterior */}
              {viewMode === 'exterior' && (
                <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between gap-4">
                  <button
                    type="button"
                    onClick={() => stepFrame(-1)}
                    aria-label="Rotate angle left"
                    className="inline-flex h-9 w-9 items-center justify-center rounded-sm bg-[#0A0A0B]/85 text-white backdrop-blur-sm hover:bg-ember hover:text-white"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>

                  <div className="hidden flex-1 items-center gap-1.5 rounded-sm bg-[#0A0A0B]/85 px-2 py-1.5 backdrop-blur-sm sm:flex">
                    {EXTERIOR_FRAMES.slice(0, 5).map((frame, idx) => (
                      <button
                        key={frame.id}
                        type="button"
                        onClick={() => {
                          setAutoRotate(false);
                          setFrameIndex(idx);
                        }}
                        className={`flex-1 rounded-sm py-1 text-[11px] font-medium transition-colors ${
                          frameIndex === idx
                            ? 'bg-ember text-white'
                            : 'text-white/70 hover:text-white'
                        }`}
                      >
                        {frame.angle}° · {frame.label.split(' ')[0]}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => stepFrame(1)}
                    aria-label="Rotate angle right"
                    className="inline-flex h-9 w-9 items-center justify-center rounded-sm bg-[#0A0A0B]/85 text-white backdrop-blur-sm hover:bg-ember hover:text-white"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              )}
            </div>

            {/* Precision Angle Scrubber */}
            {viewMode === 'exterior' && (
              <div className="mt-3 flex items-center gap-4 rounded-sm border border-muted/15 bg-surface px-4 py-2.5">
                <span className="font-mono text-xs text-ember tabular-nums">
                  {currentFrame.angle}°
                </span>
                <input
                  type="range"
                  min={0}
                  max={EXTERIOR_FRAMES.length - 1}
                  step={1}
                  value={frameIndex}
                  onChange={(e) => {
                    setAutoRotate(false);
                    setFrameIndex(Number(e.target.value));
                  }}
                  aria-label="Rotate 360 vehicle angle"
                  className="h-1.5 flex-1 cursor-pointer accent-ember"
                />
                <span className="text-xs text-muted">360° Walkaround</span>
              </div>
            )}
          </div>

          {/* Right Technical Inspector Column */}
          <div className="flex flex-col justify-between rounded-sm border border-muted/15 bg-surface p-6 lg:col-span-3">
            <div>
              <p className="font-mono text-xs font-medium text-ember">
                Studio Dossier
              </p>
              <h3 className="mt-2 text-xl font-semibold text-ink">
                Porsche 911 GT3 RS (992)
              </h3>
              <p className="mt-1 text-xs text-muted">
                Jet Black Metallic · Obsidian Spec
              </p>

              <dl className="mt-5 space-y-2.5 border-y border-muted/15 py-4 text-xs">
                <div className="flex justify-between">
                  <dt className="text-muted">Engine</dt>
                  <dd className="font-medium text-ink">4.0L NA Flat-6</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-muted">Output</dt>
                  <dd className="font-mono text-ink tabular-nums">518 hp · 9,000 rpm</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-muted">0–100 km/h</dt>
                  <dd className="font-mono text-ink tabular-nums">3.2 s</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-muted">Gearbox</dt>
                  <dd className="font-medium text-ink">7-Speed PDK</dd>
                </div>
              </dl>

              {selectedPin ? (
                <div className="mt-5">
                  <p className="font-mono text-[11px] font-medium text-ember">
                    Selected Detail
                  </p>
                  <h4 className="mt-1 text-sm font-semibold text-ink">
                    {selectedPin.title}
                  </h4>
                  <p className="mt-0.5 font-mono text-xs text-ink/85">
                    {selectedPin.spec}
                  </p>
                  <p className="mt-2 text-xs leading-relaxed text-muted">
                    {selectedPin.detail}
                  </p>
                </div>
              ) : (
                <p className="mt-5 text-xs leading-relaxed text-muted">
                  Rotate to any elevation or switch to the Interior Cockpit to inspect engineering details.
                </p>
              )}
            </div>

            <div className="mt-6 space-y-2.5 border-t border-muted/15 pt-5">
              <Link
                to="/cars/2024-porsche-911-gt3-ikoyi-lagos"
                className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-sm bg-cta-bg px-4 text-xs font-semibold text-cta-ink transition-colors hover:bg-ember hover:text-white"
              >
                Inspect Ikoyi GT3 Listing
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                to="/discover/porsche/911"
                className="inline-flex h-10 w-full items-center justify-center rounded-sm border border-muted/25 px-4 text-xs font-medium text-ink hover:border-ember hover:text-ember"
              >
                911 Technical Specs
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
