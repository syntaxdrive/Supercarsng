import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  Check,
  Copy,
  Download,
  Film,
  Globe,
  Layers,
  Loader2,
  RefreshCw,
  Search,
  ShieldAlert,
  Sparkles,
  Upload,
} from 'lucide-react';
import {
  type CarouselLayoutStyle,
  renderCarouselSlidePng,
  triggerFileDownload,
} from '../../lib/brandExports';
import { formatAskingPrice } from '../../lib/format';
import type { VehicleListing } from '../../types/supercars';

interface WebImageCandidate {
  id: string;
  url: string;
  proxyUrl: string;
  thumbnailUrl: string;
  title: string;
  source: string;
}

interface CarouselSlide {
  slideNumber: number;
  layoutStyle: CarouselLayoutStyle;
  badge: string;
  headline: string;
  subline: string;
  statLabel: string;
  statValue: string;
  bodyBullet: string;
  imageSearchQuery: string;
  detailSearchQuery: string;
  visualPrompt: string;
  detailVisualPrompt: string;
  detailCaption: string;
  backgroundImageUrl?: string;
  detailImageUrl?: string;
}

interface GeneratedCarouselPack {
  deckTitle: string;
  hookAngle: string;
  slides: CarouselSlide[];
  instagramCaption: string;
  facebookPost: string;
  youtubeShort: {
    title: string;
    hook3s: string;
    voiceoverScript: string;
    tags: string[];
  };
}

interface AiSocialStudioProps {
  user: User;
  listings: VehicleListing[];
}

const STARTER_TOPICS = [
  'Why Everyone Turns Around for a Porsche 911 GT3',
  'Speed Bumps, Fuel & Real Costs: Owning a Supercar in Nigeria',
  'V8 Turbo vs Screaming V10: Which One Feels Better?',
  '5 Signs a Used Exotic Was Actually Well Maintained',
];

const HUMAN_TONES = [
  {
    label: 'Punchy & Simple (Instant Hook)',
    value:
      'Ultra-simple everyday English, 3-6 word punchy headlines, concrete facts, zero fancy vocabulary or long explanations',
  },
  {
    label: 'Nigeria Garage Real Talk',
    value:
      'Candid Nigerian car owner talk across Lagos, Abuja, Port Harcourt, Enugu & beyond — simple words, real pros/cons, speed bumps, fuel & customs truth',
  },
  {
    label: 'Side-by-Side Showdown',
    value:
      'Fun, clear car comparison using everyday examples and simple numbers anyone gets in 2 seconds',
  },
];

async function urlToDataUrl(url: string): Promise<{ base64: string; mimeType: string } | null> {
  if (!url) return null;
  if (url.startsWith('data:')) {
    const match = url.match(/^data:([^;]+);base64,(.+)$/);
    if (!match) return null;
    return { mimeType: match[1], base64: match[2] };
  }
  try {
    let fetchTarget = url;
    if (/^https?:\/\//i.test(url) && typeof window !== 'undefined') {
      const parsed = new URL(url, window.location.origin);
      if (parsed.origin !== window.location.origin) {
        fetchTarget = `/api/media/proxy?url=${encodeURIComponent(parsed.toString())}`;
      }
    }
    const resp = await fetch(fetchTarget);
    if (!resp.ok) return null;
    const blob = await resp.blob();
    const mimeType = blob.type || 'image/jpeg';
    return await new Promise((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const result = typeof reader.result === 'string' ? reader.result : '';
        const idx = result.indexOf('base64,');
        resolve(idx !== -1 ? { mimeType, base64: result.slice(idx + 7) } : null);
      };
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

export function AiSocialStudio({ user, listings }: AiSocialStudioProps) {
  const [studioMode, setStudioMode] = useState<'carousel' | 'video'>('carousel');
  const [selectedListingId, setSelectedListingId] = useState<string>('');
  const [topic, setTopic] = useState(STARTER_TOPICS[0]);
  const [slideCount, setSlideCount] = useState<number>(6);
  const [tone, setTone] = useState(HUMAN_TONES[0].value);
  const [slideTheme, setSlideTheme] = useState<'dark' | 'light'>('dark');
  const [autoFetchWebPhotos, setAutoFetchWebPhotos] = useState<boolean>(true);

  const [pack, setPack] = useState<GeneratedCarouselPack | null>(null);
  const [activeSlideIdx, setActiveSlideIdx] = useState<number>(0);
  const [renderedSlides, setRenderedSlides] = useState<Record<number, string>>({});
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Per-slide & target cached web search results so admin can browse/swap thumbnails
  const [webOptions, setWebOptions] = useState<Record<string, WebImageCandidate[]>>({});

  const [busyCarousel, setBusyCarousel] = useState(false);
  const [busySlot, setBusySlot] = useState<{ idx: number; target: 'primary' | 'detail' } | null>(null);
  const [visualProgress, setVisualProgress] = useState<string | null>(null);
  const [studioError, setStudioError] = useState<string | null>(null);
  const batchAbortRef = useRef(false);

  // Video Studio state
  const [videoPrompt, setVideoPrompt] = useState(
    'Low-angle rolling shot of a sculptural metallic obsidian grand tourer crossing a sunlit Nigerian expressway bridge at golden hour, warm sunset reflections across the carbon hood and forged wheels.'
  );
  const [videoAspect, setVideoAspect] = useState<'9:16' | '16:9'>('9:16');
  const [videoDuration, setVideoDuration] = useState<'5s' | '6s' | '8s' | '10s'>('6s');
  const [videoResolution, setVideoResolution] = useState<'720p' | '1080p'>('720p');
  const [videoSourceMode, setVideoSourceMode] = useState<'text' | 'slide-image' | 'listing-photo'>('text');
  const [busyVideo, setBusyVideo] = useState(false);
  const [videoElapsedSec, setVideoElapsedSec] = useState(0);
  const [generatedVideoUrl, setGeneratedVideoUrl] = useState<string | null>(null);
  const [generatedVideoMeta, setGeneratedVideoMeta] = useState<string>('');

  const selectedListing = useMemo(
    () => listings.find((l) => l.id === selectedListingId) || null,
    [listings, selectedListingId]
  );

  const listingPhotoPool = useMemo(() => {
    if (!selectedListing) return [];
    const pool = [
      ...(selectedListing.imageUrls || []),
      ...(selectedListing.walkaroundFrames || []),
      ...(selectedListing.cabinFrames || []),
    ].filter(Boolean);
    return Array.from(new Set(pool));
  }, [selectedListing]);

  useEffect(() => {
    if (!busyVideo) {
      setVideoElapsedSec(0);
      return;
    }
    const timer = window.setInterval(() => {
      setVideoElapsedSec((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [busyVideo]);

  useEffect(() => {
    if (!pack?.slides.length) return;
    let cancelled = false;
    void (async () => {
      const updates: Record<number, string> = {};
      for (let i = 0; i < pack.slides.length; i += 1) {
        if (cancelled) return;
        const slide = pack.slides[i];
        try {
          updates[i] = await renderCarouselSlidePng({
            slideNumber: i + 1,
            totalSlides: pack.slides.length,
            layoutStyle: slide.layoutStyle,
            badge: slide.badge,
            headline: slide.headline,
            subline: slide.subline,
            statLabel: slide.statLabel,
            statValue: slide.statValue,
            bodyBullet: slide.bodyBullet,
            backgroundImageUrl: slide.backgroundImageUrl,
            detailImageUrl: slide.detailImageUrl,
            detailCaption: slide.detailCaption,
            theme: slideTheme,
          });
        } catch {
          // ignore individual slide preview errors
        }
      }
      if (!cancelled) {
        setRenderedSlides(updates);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [pack, slideTheme]);

  const getAuthHeaders = async () => {
    const idToken = await user.getIdToken();
    return {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${idToken}`,
    };
  };

  const parseApiJson = async <T,>(resp: Response): Promise<T> => {
    const rawText = await resp.text();
    const contentType = resp.headers.get('content-type') || '';
    const trimmed = rawText.trim();
    if (!contentType.includes('application/json') || trimmed.startsWith('<')) {
      throw new Error(
        `Backend API returned an HTML page instead of JSON (HTTP ${resp.status}). If you are viewing the Shared App preview, republish or open the live Development App URL so the Express /api server handles this request.`
      );
    }
    try {
      return JSON.parse(rawText) as T;
    } catch {
      throw new Error(`Invalid JSON response from server (HTTP ${resp.status}).`);
    }
  };

  const searchWebImagesForQuery = async (queryText: string): Promise<WebImageCandidate[]> => {
    const headers = await getAuthHeaders();
    const resp = await fetch('/api/media/search-web-images', {
      method: 'POST',
      headers,
      body: JSON.stringify({ query: queryText }),
    });
    const data = await parseApiJson<{ results?: WebImageCandidate[]; error?: string }>(resp);
    if (!resp.ok) {
      throw new Error(data?.error || 'Unable to search web photos.');
    }
    return data.results || [];
  };

  const populateWebPhotosForDeck = async (
    slides: CarouselSlide[],
    onlyMissing: boolean
  ) => {
    batchAbortRef.current = false;
    const usedUrls = new Set<string>();
    slides.forEach((s) => {
      if (onlyMissing && s.backgroundImageUrl) usedUrls.add(s.backgroundImageUrl);
      if (onlyMissing && s.detailImageUrl) usedUrls.add(s.detailImageUrl);
    });

    const pickUnused = (results: WebImageCandidate[]): WebImageCandidate | undefined => {
      const fresh = results.find((item) => !usedUrls.has(item.proxyUrl));
      const chosen = fresh || results[0];
      if (chosen) usedUrls.add(chosen.proxyUrl);
      return chosen;
    };

    try {
      for (let i = 0; i < slides.length; i += 1) {
        if (batchAbortRef.current) break;
        const s = slides[i];

        if (!onlyMissing || !s.backgroundImageUrl) {
          setBusySlot({ idx: i, target: 'primary' });
          setVisualProgress(`Fetching web photos for Slide ${i + 1} of ${slides.length}...`);
          const primaryQuery = s.imageSearchQuery || s.headline;
          const primaryResults = await searchWebImagesForQuery(primaryQuery);
          setWebOptions((prev) => ({ ...prev, [`${i}_primary`]: primaryResults }));
          const chosenPrimary = pickUnused(primaryResults);
          if (chosenPrimary) {
            setPack((prev) => {
              if (!prev) return prev;
              const nextSlides = prev.slides.map((item, sIdx) =>
                sIdx === i ? { ...item, backgroundImageUrl: chosenPrimary.proxyUrl } : item
              );
              return { ...prev, slides: nextSlides };
            });
          }
        }

        if (batchAbortRef.current) break;
        const needsDetail = s.layoutStyle !== 'full-bleed';
        if (needsDetail && (!onlyMissing || !s.detailImageUrl)) {
          setBusySlot({ idx: i, target: 'detail' });
          setVisualProgress(`Fetching detail photo for Slide ${i + 1} of ${slides.length}...`);
          const detailQuery = s.detailSearchQuery || `${s.imageSearchQuery} interior detail`;
          const detailResults = await searchWebImagesForQuery(detailQuery);
          setWebOptions((prev) => ({ ...prev, [`${i}_detail`]: detailResults }));
          const chosenDetail = pickUnused(detailResults);
          if (chosenDetail) {
            setPack((prev) => {
              if (!prev) return prev;
              const nextSlides = prev.slides.map((item, sIdx) =>
                sIdx === i ? { ...item, detailImageUrl: chosenDetail.proxyUrl } : item
              );
              return { ...prev, slides: nextSlides };
            });
          }
        }
      }
    } catch (err) {
      setStudioError(
        err instanceof Error
          ? err.message
          : 'Stopped fetching some web photos. You can still search per slide below.'
      );
    } finally {
      setBusySlot(null);
      setVisualProgress(null);
    }
  };

  const handleSelectListing = (listingId: string) => {
    setSelectedListingId(listingId);
    const found = listings.find((l) => l.id === listingId);
    if (found) {
      setTopic(`Living With the ${found.year} ${found.make} ${found.model} in ${found.city}`);
      setVideoPrompt(
        `Slow cinematic rolling shot of a ${found.exteriorColor || 'metallic'} ${found.year} ${found.make} ${found.model} gliding through ${found.city}, Nigeria at golden dusk, dramatic architectural reflections and showroom poise.`
      );
    }
  };

  const handleGenerateCarousel = async (e: React.FormEvent) => {
    e.preventDefault();
    batchAbortRef.current = true;
    setBusyCarousel(true);
    setStudioError(null);
    setWebOptions({});
    try {
      const headers = await getAuthHeaders();
      const resp = await fetch('/api/ai/carousel', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          topic,
          slideCount,
          tone,
          vehicle: selectedListing
            ? {
                title: selectedListing.title,
                make: selectedListing.make,
                model: selectedListing.model,
                year: selectedListing.year,
                priceFormatted: formatAskingPrice(
                  selectedListing.price,
                  selectedListing.currency,
                  selectedListing.priceType
                ),
                city: selectedListing.city,
                state: selectedListing.state,
                condition: selectedListing.condition,
                engine: selectedListing.engine,
                horsepower: selectedListing.horsepower,
                zeroTo100: selectedListing.zeroTo100,
                topSpeed: selectedListing.topSpeed,
                description: selectedListing.description,
              }
            : undefined,
        }),
      });

      const data = await parseApiJson<GeneratedCarouselPack & { error?: string }>(resp);
      if (!resp.ok) {
        throw new Error(data?.error || 'Unable to generate carousel pack.');
      }

      const enrichedSlides: CarouselSlide[] = (data.slides || []).map(
        (slide: CarouselSlide, idx: number) => {
          const layoutStyle: CarouselLayoutStyle =
            slide.layoutStyle ||
            (idx === 0 ? 'full-bleed' : idx % 2 === 1 ? 'hero-inset' : 'split-duo');

          const primaryListingPhoto =
            listingPhotoPool.length > 0 ? listingPhotoPool[idx % listingPhotoPool.length] : undefined;
          const secondaryListingPhoto =
            listingPhotoPool.length > 1
              ? listingPhotoPool[(idx + 1) % listingPhotoPool.length]
              : undefined;

          return {
            ...slide,
            slideNumber: idx + 1,
            layoutStyle,
            backgroundImageUrl: primaryListingPhoto,
            detailImageUrl: layoutStyle === 'full-bleed' ? undefined : secondaryListingPhoto,
          };
        }
      );

      const newPack: GeneratedCarouselPack = {
        ...data,
        slides: enrichedSlides,
      };
      setPack(newPack);
      setActiveSlideIdx(0);
      setBusyCarousel(false);

      if (autoFetchWebPhotos) {
        void populateWebPhotosForDeck(enrichedSlides, listingPhotoPool.length > 0);
      }
    } catch (err) {
      setStudioError(err instanceof Error ? err.message : 'Unable to generate carousel content.');
      setBusyCarousel(false);
    }
  };

  const handleSearchSlotWebPhotos = async (idx: number, target: 'primary' | 'detail') => {
    const slide = pack?.slides[idx];
    if (!slide) return;
    setBusySlot({ idx, target });
    setStudioError(null);
    try {
      const queryText =
        target === 'primary'
          ? slide.imageSearchQuery || slide.headline
          : slide.detailSearchQuery || `${slide.imageSearchQuery} interior`;
      const results = await searchWebImagesForQuery(queryText);
      setWebOptions((prev) => ({ ...prev, [`${idx}_${target}`]: results }));
      if (results.length === 0) {
        setStudioError(`No web photos found for "${queryText}". Try broadening the search keywords.`);
        return;
      }

      // Apply the first non-current result immediately so the slide updates in 1 click
      const currentUrl = target === 'primary' ? slide.backgroundImageUrl : slide.detailImageUrl;
      const chosen = results.find((r) => r.proxyUrl !== currentUrl) || results[0];
      setPack((prev) => {
        if (!prev) return prev;
        const nextSlides = prev.slides.map((s, sIdx) => {
          if (sIdx !== idx) return s;
          if (target === 'detail' && s.layoutStyle === 'full-bleed') {
            return { ...s, layoutStyle: 'hero-inset' as const, detailImageUrl: chosen.proxyUrl };
          }
          return target === 'primary'
            ? { ...s, backgroundImageUrl: chosen.proxyUrl }
            : { ...s, detailImageUrl: chosen.proxyUrl };
        });
        return { ...prev, slides: nextSlides };
      });
    } catch (err) {
      setStudioError(err instanceof Error ? err.message : 'Web image search failed.');
    } finally {
      setBusySlot(null);
    }
  };

  const handleLocalPhotoUpload = (
    idx: number,
    target: 'primary' | 'detail',
    file?: File
  ) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl) return;
      setPack((prev) => {
        if (!prev) return prev;
        const nextSlides = prev.slides.map((s, sIdx) => {
          if (sIdx !== idx) return s;
          if (target === 'detail' && s.layoutStyle === 'full-bleed') {
            return { ...s, layoutStyle: 'hero-inset' as const, detailImageUrl: dataUrl };
          }
          return target === 'primary'
            ? { ...s, backgroundImageUrl: dataUrl }
            : { ...s, detailImageUrl: dataUrl };
        });
        return { ...prev, slides: nextSlides };
      });
    };
    reader.readAsDataURL(file);
  };

  const updateSlideField = (idx: number, field: keyof CarouselSlide, value: string) => {
    setPack((prev) => {
      if (!prev) return prev;
      const nextSlides = prev.slides.map((s, i) => (i === idx ? { ...s, [field]: value } : s));
      return { ...prev, slides: nextSlides };
    });
  };

  const handleDownloadSlide = async (idx: number) => {
    if (!pack?.slides[idx]) return;
    let dataUrl = renderedSlides[idx];
    if (!dataUrl) {
      const s = pack.slides[idx];
      dataUrl = await renderCarouselSlidePng({
        slideNumber: idx + 1,
        totalSlides: pack.slides.length,
        layoutStyle: s.layoutStyle,
        badge: s.badge,
        headline: s.headline,
        subline: s.subline,
        statLabel: s.statLabel,
        statValue: s.statValue,
        bodyBullet: s.bodyBullet,
        backgroundImageUrl: s.backgroundImageUrl,
        detailImageUrl: s.detailImageUrl,
        detailCaption: s.detailCaption,
        theme: slideTheme,
      });
    }
    const slug = (pack.deckTitle || 'supercars-ng-carousel')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .slice(0, 36);
    triggerFileDownload(`${slug}-slide-${String(idx + 1).padStart(2, '0')}.png`, dataUrl);
  };

  const handleDownloadAllSlides = async () => {
    if (!pack?.slides.length) return;
    for (let i = 0; i < pack.slides.length; i += 1) {
      await handleDownloadSlide(i);
      await new Promise((r) => setTimeout(r, 220));
    }
  };

  const handleCopyText = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 2000);
    } catch {
      setStudioError('Clipboard write was blocked. Select and copy the text manually.');
    }
  };

  const handleGenerateVideo = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusyVideo(true);
    setStudioError(null);
    setGeneratedVideoUrl(null);

    try {
      let refImage: { base64: string; mimeType: string } | null = null;
      if (videoSourceMode === 'slide-image' && pack?.slides[activeSlideIdx]?.backgroundImageUrl) {
        refImage = await urlToDataUrl(pack.slides[activeSlideIdx].backgroundImageUrl || '');
      } else if (videoSourceMode === 'listing-photo' && selectedListing?.imageUrls?.[0]) {
        refImage = await urlToDataUrl(selectedListing.imageUrls[0]);
      }

      const headers = await getAuthHeaders();
      const resp = await fetch('/api/ai/video', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          prompt: videoPrompt,
          aspectRatio: videoAspect,
          duration: videoDuration,
          resolution: videoResolution,
          ...(refImage
            ? {
                referenceImageBase64: refImage.base64,
                referenceMimeType: refImage.mimeType,
              }
            : {}),
        }),
      });

      const data = await parseApiJson<{
        videoDataUrl?: string;
        videoUri?: string;
        aspectRatio?: string;
        duration?: string;
        resolution?: string;
        error?: string;
      }>(resp);
      if (!resp.ok) {
        throw new Error(data?.error || 'AI video generation failed.');
      }

      const playableUrl = data.videoDataUrl || data.videoUri;
      if (!playableUrl) {
        throw new Error('Video generation returned an empty media payload.');
      }

      setGeneratedVideoUrl(playableUrl);
      setGeneratedVideoMeta(`${data.aspectRatio} · ${data.duration} · ${data.resolution}`);
    } catch (err) {
      setStudioError(err instanceof Error ? err.message : 'Unable to generate AI video.');
    } finally {
      setBusyVideo(false);
    }
  };

  const activeSlide = pack?.slides[activeSlideIdx] || null;
  const primaryCandidates = webOptions[`${activeSlideIdx}_primary`] || [];
  const detailCandidates = webOptions[`${activeSlideIdx}_detail`] || [];

  return (
    <div className="mt-8 space-y-6">
      {/* Studio Header & Mode Switch */}
      <div className="flex flex-col justify-between gap-4 border-b border-muted/15 pb-6 lg:flex-row lg:items-center">
        <div>
          <p className="font-mono text-xs font-medium text-ember">
            IG @supercarzng · FB Supercars.ng · YT @supercarsng
          </p>
          <h2 className="mt-1 text-2xl font-bold text-ink">Social Content &amp; Reels Studio</h2>
          <p className="mt-1 text-xs text-muted">
            Human-voiced storytelling carousels powered by real web automotive photography (1080×1350 PNG), captions, and video reels.
          </p>
        </div>

        <div className="flex items-center gap-1.5 rounded-sm border border-muted/20 bg-surface p-1">
          <button
            type="button"
            onClick={() => setStudioMode('carousel')}
            className={`inline-flex h-9 items-center gap-2 rounded-sm px-4 text-xs font-medium transition-colors ${
              studioMode === 'carousel' ? 'bg-ember text-white' : 'text-muted hover:text-ink'
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            Carousel &amp; Copy Studio
          </button>
          <button
            type="button"
            onClick={() => setStudioMode('video')}
            className={`inline-flex h-9 items-center gap-2 rounded-sm px-4 text-xs font-medium transition-colors ${
              studioMode === 'video' ? 'bg-ember text-white' : 'text-muted hover:text-ink'
            }`}
          >
            <Film className="h-3.5 w-3.5" />
            AI Reels &amp; Video Studio
          </button>
        </div>
      </div>

      {studioError && (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-sm border border-red-500/40 bg-red-500/10 px-4 py-3 text-xs text-red-700 dark:text-red-200 sm:flex-row sm:items-start sm:justify-between"
        >
          <span className="inline-flex items-start gap-2">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-red-600 dark:text-red-400" />
            <span>
              {studioError}
              {typeof window !== 'undefined' &&
                window.location.hostname.startsWith('ais-pre-') &&
                studioError.includes('HTML page instead of JSON') && (
                  <span className="mt-2 block">
                    <a
                      href={`${window.location.origin.replace('://ais-pre-', '://ais-dev-')}/admin`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-sm bg-ember px-3 py-1.5 font-semibold text-white hover:bg-ember-hover"
                    >
                      Open Live Development App (/admin) ↗
                    </a>
                  </span>
                )}
            </span>
          </span>
          <button
            type="button"
            onClick={() => setStudioError(null)}
            className="shrink-0 self-end font-medium text-red-600 dark:text-red-300 sm:self-start"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Shared Vehicle / Prompt Context Bar */}
      <div className="grid grid-cols-1 gap-4 rounded-sm border border-muted/15 bg-surface p-5 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <label className="block font-mono text-[11px] font-medium uppercase text-muted">
            Ground in Live Inventory (Optional)
          </label>
          <select
            value={selectedListingId}
            onChange={(e) => handleSelectListing(e.target.value)}
            className="mt-1.5 h-10 w-full rounded-sm border border-muted/20 bg-surface-alt px-3 text-xs text-ink focus:border-ember focus:outline-none"
          >
            <option value="">General Sports Car / Collector Story</option>
            {listings.map((item) => (
              <option key={item.id} value={item.id}>
                {item.title} · {formatAskingPrice(item.price, item.currency, item.priceType)} ({item.city})
              </option>
            ))}
          </select>
        </div>

        <div className="lg:col-span-7">
          <span className="block font-mono text-[11px] font-medium uppercase text-muted">
            Human Story Starters
          </span>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {STARTER_TOPICS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setTopic(preset)}
                className="rounded-sm border border-muted/20 bg-surface-alt px-2.5 py-1.5 text-left text-[11px] text-muted transition-colors hover:border-ember hover:text-ink"
              >
                {preset}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* MODE 1: CAROUSEL & SOCIAL COPY STUDIO */}
      {studioMode === 'carousel' && (
        <div className="space-y-8">
          <form
            onSubmit={handleGenerateCarousel}
            className="space-y-4 rounded-sm border border-muted/15 bg-surface p-6"
          >
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
              <div className="lg:col-span-6">
                <label className="block font-mono text-[11px] font-medium uppercase text-muted">
                  Carousel Story Topic or Spotlight *
                </label>
                <input
                  type="text"
                  required
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder="e.g. Why Everyone Turns Around for a 911 GT3 on Admiralty Way"
                  className="mt-1.5 h-11 w-full rounded-sm border border-muted/20 bg-surface-alt px-3.5 text-sm text-ink focus:border-ember focus:outline-none"
                />
              </div>

              <div className="lg:col-span-2">
                <label className="block font-mono text-[11px] font-medium uppercase text-muted">
                  Slides
                </label>
                <select
                  value={slideCount}
                  onChange={(e) => setSlideCount(Number(e.target.value))}
                  className="mt-1.5 h-11 w-full rounded-sm border border-muted/20 bg-surface-alt px-3 text-xs text-ink focus:border-ember focus:outline-none"
                >
                  <option value={5}>5 Slides</option>
                  <option value={6}>6 Slides</option>
                  <option value={7}>7 Slides</option>
                </select>
              </div>

              <div className="lg:col-span-2">
                <label className="block font-mono text-[11px] font-medium uppercase text-muted">
                  Voice &amp; Tone
                </label>
                <select
                  value={tone}
                  onChange={(e) => setTone(e.target.value)}
                  className="mt-1.5 h-11 w-full rounded-sm border border-muted/20 bg-surface-alt px-3 text-xs text-ink focus:border-ember focus:outline-none"
                >
                  {HUMAN_TONES.map((t) => (
                    <option key={t.label} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-end lg:col-span-2">
                <button
                  type="submit"
                  disabled={busyCarousel}
                  className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-sm bg-ember px-4 text-xs font-semibold text-white transition-colors hover:bg-ember-hover disabled:opacity-60"
                >
                  {busyCarousel ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Writing Story...
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4" />
                      Build Carousel
                    </>
                  )}
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-muted/15 pt-3 text-xs">
              <label className="inline-flex cursor-pointer items-center gap-2 text-ink">
                <input
                  type="checkbox"
                  checked={autoFetchWebPhotos}
                  onChange={(e) => setAutoFetchWebPhotos(e.target.checked)}
                  className="h-4 w-4 accent-[#FF5722]"
                />
                <span>
                  Auto-fetch matching real web photos for every slide (hero + detail shots)
                </span>
              </label>

              {visualProgress && (
                <div className="inline-flex items-center gap-3 font-mono text-[11px] text-ember">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>{visualProgress}</span>
                  <button
                    type="button"
                    onClick={() => {
                      batchAbortRef.current = true;
                    }}
                    className="underline hover:text-ink"
                  >
                    Stop Fetch
                  </button>
                </div>
              )}
            </div>
          </form>

          {!pack ? (
            <div className="rounded-sm border border-dashed border-muted/25 bg-surface p-10 text-center">
              <Globe className="mx-auto h-7 w-7 text-ember" />
              <h3 className="mt-3 text-lg font-semibold text-ink">
                Real Automotive Web Photos + Human Storytelling Carousels
              </h3>
              <p className="mx-auto mt-1 max-w-xl text-xs leading-relaxed text-muted">
                Every slide pulls real photographs from the web matching the exact vehicle, cockpit, brakes,
                or engine detail being discussed, so readers stay hooked from Slide 1 to the final CTA.
              </p>
            </div>
          ) : (
            <div className="space-y-8">
              {/* Deck Action Bar */}
              <div className="flex flex-col justify-between gap-4 rounded-sm border border-muted/15 bg-surface p-5 sm:flex-row sm:items-center">
                <div>
                  <p className="font-mono text-[11px] uppercase text-ember">{pack.hookAngle}</p>
                  <h3 className="mt-0.5 text-lg font-bold text-ink">{pack.deckTitle}</h3>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    aria-label="Canvas Theme"
                    value={slideTheme}
                    onChange={(e) => setSlideTheme(e.target.value as 'dark' | 'light')}
                    className="h-9 rounded-sm border border-muted/25 bg-surface-alt px-3 text-xs text-ink"
                  >
                    <option value="dark">Obsidian Card</option>
                    <option value="light">Warm Ivory Card</option>
                  </select>
                  <button
                    type="button"
                    disabled={busySlot !== null}
                    onClick={() => void populateWebPhotosForDeck(pack.slides, false)}
                    className="inline-flex h-9 items-center gap-1.5 rounded-sm border border-ember/50 bg-ember/10 px-3.5 text-xs font-medium text-ember transition-colors hover:bg-ember hover:text-white disabled:opacity-50"
                  >
                    <Globe className="h-3.5 w-3.5" />
                    Refresh All Web Photos
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDownloadAllSlides()}
                    className="inline-flex h-9 items-center gap-1.5 rounded-sm bg-ember px-4 text-xs font-semibold text-white transition-colors hover:bg-ember-hover"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Download All PNGs ({pack.slides.length})
                  </button>
                </div>
              </div>

              {/* Slide Strip Selector with Mini Photo Status */}
              <div className="flex gap-2.5 overflow-x-auto pb-1">
                {pack.slides.map((s, idx) => {
                  const photoCount =
                    (s.backgroundImageUrl ? 1 : 0) +
                    (s.layoutStyle !== 'full-bleed' && s.detailImageUrl ? 1 : 0);
                  return (
                    <button
                      key={s.slideNumber}
                      type="button"
                      onClick={() => setActiveSlideIdx(idx)}
                      className={`min-w-[165px] shrink-0 rounded-sm border p-3 text-left transition-colors ${
                        activeSlideIdx === idx
                          ? 'border-ember bg-ember/10'
                          : 'border-muted/20 bg-surface hover:border-muted/40'
                      }`}
                    >
                      <div className="flex items-center justify-between font-mono text-[10px] uppercase">
                        <span className="font-semibold text-ember tabular-nums">
                          Slide {String(idx + 1).padStart(2, '0')}
                        </span>
                        <span className="text-muted tabular-nums">{photoCount} photo{photoCount === 1 ? '' : 's'}</span>
                      </div>
                      <p className="mt-1 line-clamp-1 text-xs font-medium text-ink">{s.headline}</p>
                    </button>
                  );
                })}
              </div>

              {/* Active Slide Editor + 1080x1350 Branded Preview */}
              {activeSlide && (
                <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
                  {/* Live PNG Preview */}
                  <div className="space-y-3 lg:col-span-5">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs text-muted tabular-nums">
                        1080 × 1350 PNG · Slide {String(activeSlideIdx + 1).padStart(2, '0')}
                      </span>
                      <button
                        type="button"
                        onClick={() => void handleDownloadSlide(activeSlideIdx)}
                        className="inline-flex h-8 items-center gap-1.5 rounded-sm border border-muted/30 bg-surface px-3 text-xs font-medium text-ink hover:border-ember hover:text-ember"
                      >
                        <Download className="h-3.5 w-3.5" />
                        Download Slide {activeSlideIdx + 1}
                      </button>
                    </div>
                    <div className="overflow-hidden rounded-sm border border-muted/20 bg-[#0A0A0B]">
                      {renderedSlides[activeSlideIdx] ? (
                        <img
                          src={renderedSlides[activeSlideIdx]}
                          alt={activeSlide.headline}
                          className="aspect-[4/5] w-full object-contain"
                        />
                      ) : (
                        <div className="flex aspect-[4/5] items-center justify-center text-xs text-muted">
                          Rendering 1080×1350 Canvas...
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Slide Copy & Dual Web-Photo Picker */}
                  <div className="space-y-4 rounded-sm border border-muted/15 bg-surface p-6 lg:col-span-7">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-muted/15 pb-3">
                      <h4 className="text-sm font-semibold text-ink">
                        Slide {activeSlideIdx + 1} Story &amp; Web Photos
                      </h4>
                      <button
                        type="button"
                        onClick={() => {
                          setVideoPrompt(
                            `${activeSlide.visualPrompt}. Smooth luxury automotive commercial tracking shot, cinematic motion.`
                          );
                          setVideoSourceMode('slide-image');
                          setStudioMode('video');
                        }}
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-ember hover:underline"
                      >
                        <Film className="h-3.5 w-3.5" />
                        Animate Slide in AI Video Studio →
                      </button>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      <div>
                        <label className="block font-mono text-[11px] uppercase text-muted">
                          Visual Layout
                        </label>
                        <select
                          value={activeSlide.layoutStyle}
                          onChange={(e) =>
                            updateSlideField(activeSlideIdx, 'layoutStyle', e.target.value)
                          }
                          className="mt-1 h-10 w-full rounded-sm border border-muted/20 bg-surface-alt px-2.5 text-xs text-ink focus:border-ember focus:outline-none"
                        >
                          <option value="hero-inset">Hero + Detail Inset (2 Photos)</option>
                          <option value="split-duo">Side-by-Side Split (2 Photos)</option>
                          <option value="full-bleed">Full-Bleed Hero (1 Photo)</option>
                        </select>
                      </div>
                      <div>
                        <label className="block font-mono text-[11px] uppercase text-muted">Badge</label>
                        <input
                          type="text"
                          value={activeSlide.badge}
                          onChange={(e) => updateSlideField(activeSlideIdx, 'badge', e.target.value)}
                          className="mt-1 h-10 w-full rounded-sm border border-muted/20 bg-surface-alt px-3 text-xs text-ink focus:border-ember focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block font-mono text-[11px] uppercase text-muted">
                          Detail Photo Tag
                        </label>
                        <input
                          type="text"
                          value={activeSlide.detailCaption}
                          onChange={(e) =>
                            updateSlideField(activeSlideIdx, 'detailCaption', e.target.value)
                          }
                          className="mt-1 h-10 w-full rounded-sm border border-muted/20 bg-surface-alt px-3 text-xs text-ink focus:border-ember focus:outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block font-mono text-[11px] uppercase text-muted">
                        Hook Headline (3–6 Simple Words)
                      </label>
                      <input
                        type="text"
                        value={activeSlide.headline}
                        onChange={(e) => updateSlideField(activeSlideIdx, 'headline', e.target.value)}
                        className="mt-1 h-10 w-full rounded-sm border border-muted/20 bg-surface-alt px-3 text-sm font-medium text-ink focus:border-ember focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block font-mono text-[11px] uppercase text-muted">
                        Simple 1-Line Point (Max 12 Words)
                      </label>
                      <input
                        type="text"
                        value={activeSlide.subline}
                        onChange={(e) => updateSlideField(activeSlideIdx, 'subline', e.target.value)}
                        className="mt-1 h-10 w-full rounded-sm border border-muted/20 bg-surface-alt px-3 text-xs text-ink focus:border-ember focus:outline-none"
                      />
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label className="block font-mono text-[11px] uppercase text-muted">
                          Quick Fact Label (Optional)
                        </label>
                        <input
                          type="text"
                          value={activeSlide.statLabel}
                          onChange={(e) => updateSlideField(activeSlideIdx, 'statLabel', e.target.value)}
                          placeholder="e.g. 0-100 KM/H"
                          className="mt-1 h-10 w-full rounded-sm border border-muted/20 bg-surface-alt px-3 text-xs text-ink focus:border-ember focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block font-mono text-[11px] uppercase text-muted">
                          Quick Fact Value (Blank on Cover = Cleaner)
                        </label>
                        <input
                          type="text"
                          value={activeSlide.statValue}
                          onChange={(e) => updateSlideField(activeSlideIdx, 'statValue', e.target.value)}
                          placeholder="e.g. 3.2 Seconds"
                          className="mt-1 h-10 w-full rounded-sm border border-muted/20 bg-surface-alt px-3 font-mono text-xs text-ink focus:border-ember focus:outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block font-mono text-[11px] uppercase text-muted">
                        Short Extra Takeaway (Optional, 5–9 Words)
                      </label>
                      <input
                        type="text"
                        value={activeSlide.bodyBullet}
                        onChange={(e) => updateSlideField(activeSlideIdx, 'bodyBullet', e.target.value)}
                        placeholder="Leave blank if the headline + 1-line point already says enough"
                        className="mt-1 h-10 w-full rounded-sm border border-muted/20 bg-surface-alt px-3 text-xs text-ink focus:border-ember focus:outline-none"
                      />
                    </div>

                    {/* Dual Web Photo Search & Picker */}
                    <div className="grid grid-cols-1 gap-4 border-t border-muted/15 pt-4 sm:grid-cols-2">
                      {/* Photo 1: Primary Web Photo */}
                      <div className="space-y-2.5 rounded-sm border border-muted/15 bg-surface-alt p-3.5">
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-[11px] font-semibold uppercase text-ink">
                            1. Primary Web Photo
                          </span>
                          <label className="inline-flex cursor-pointer items-center gap-1 text-[11px] text-muted hover:text-ember">
                            <Upload className="h-3 w-3" />
                            Upload
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) =>
                                handleLocalPhotoUpload(activeSlideIdx, 'primary', e.target.files?.[0])
                              }
                            />
                          </label>
                        </div>
                        <div className="flex gap-1.5">
                          <input
                            type="text"
                            value={activeSlide.imageSearchQuery}
                            onChange={(e) =>
                              updateSlideField(activeSlideIdx, 'imageSearchQuery', e.target.value)
                            }
                            placeholder="e.g. Porsche 911 GT3 RS"
                            className="h-9 flex-1 rounded-sm border border-muted/20 bg-surface px-2.5 text-xs text-ink focus:border-ember focus:outline-none"
                          />
                          <button
                            type="button"
                            disabled={busySlot !== null}
                            onClick={() => void handleSearchSlotWebPhotos(activeSlideIdx, 'primary')}
                            className="inline-flex h-9 items-center gap-1 rounded-sm bg-ember px-3 text-[11px] font-semibold text-white hover:bg-ember-hover disabled:opacity-50"
                          >
                            {busySlot?.idx === activeSlideIdx && busySlot?.target === 'primary' ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Search className="h-3.5 w-3.5" />
                            )}
                            Find
                          </button>
                        </div>

                        {primaryCandidates.length > 0 && (
                          <div className="grid grid-cols-4 gap-1.5 pt-1">
                            {primaryCandidates.slice(0, 8).map((cand) => {
                              const isSelected = activeSlide.backgroundImageUrl === cand.proxyUrl;
                              return (
                                <button
                                  key={cand.id}
                                  type="button"
                                  title={`${cand.title} (${cand.source})`}
                                  onClick={() =>
                                    updateSlideField(activeSlideIdx, 'backgroundImageUrl', cand.proxyUrl)
                                  }
                                  className={`aspect-square overflow-hidden rounded-sm border-2 transition-all ${
                                    isSelected
                                      ? 'border-ember'
                                      : 'border-transparent opacity-80 hover:opacity-100'
                                  }`}
                                >
                                  <img
                                    src={cand.thumbnailUrl}
                                    alt={cand.title}
                                    className="h-full w-full object-cover"
                                  />
                                </button>
                              );
                            })}
                          </div>
                        )}

                        {listingPhotoPool.length > 0 && (
                          <button
                            type="button"
                            onClick={() => {
                              const currentIdx = listingPhotoPool.indexOf(
                                activeSlide.backgroundImageUrl || ''
                              );
                              const nextUrl =
                                listingPhotoPool[(currentIdx + 1) % listingPhotoPool.length];
                              updateSlideField(activeSlideIdx, 'backgroundImageUrl', nextUrl);
                            }}
                            className="inline-flex h-7 items-center gap-1 rounded-sm border border-muted/25 px-2 text-[11px] text-muted hover:border-ember hover:text-ink"
                          >
                            <RefreshCw className="h-3 w-3" />
                            Use Listing Photo
                          </button>
                        )}
                      </div>

                      {/* Photo 2: Detail / Story Inset Web Photo */}
                      <div className="space-y-2.5 rounded-sm border border-muted/15 bg-surface-alt p-3.5">
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-[11px] font-semibold uppercase text-ember">
                            2. Detail Web Photo
                          </span>
                          <label className="inline-flex cursor-pointer items-center gap-1 text-[11px] text-muted hover:text-ember">
                            <Upload className="h-3 w-3" />
                            Upload
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) =>
                                handleLocalPhotoUpload(activeSlideIdx, 'detail', e.target.files?.[0])
                              }
                            />
                          </label>
                        </div>
                        <div className="flex gap-1.5">
                          <input
                            type="text"
                            value={activeSlide.detailSearchQuery}
                            onChange={(e) =>
                              updateSlideField(activeSlideIdx, 'detailSearchQuery', e.target.value)
                            }
                            placeholder="e.g. Porsche 911 GT3 interior"
                            className="h-9 flex-1 rounded-sm border border-muted/20 bg-surface px-2.5 text-xs text-ink focus:border-ember focus:outline-none"
                          />
                          <button
                            type="button"
                            disabled={busySlot !== null}
                            onClick={() => void handleSearchSlotWebPhotos(activeSlideIdx, 'detail')}
                            className="inline-flex h-9 items-center gap-1 rounded-sm bg-ember px-3 text-[11px] font-semibold text-white hover:bg-ember-hover disabled:opacity-50"
                          >
                            {busySlot?.idx === activeSlideIdx && busySlot?.target === 'detail' ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Search className="h-3.5 w-3.5" />
                            )}
                            Find
                          </button>
                        </div>

                        {detailCandidates.length > 0 && (
                          <div className="grid grid-cols-4 gap-1.5 pt-1">
                            {detailCandidates.slice(0, 8).map((cand) => {
                              const isSelected = activeSlide.detailImageUrl === cand.proxyUrl;
                              return (
                                <button
                                  key={cand.id}
                                  type="button"
                                  title={`${cand.title} (${cand.source})`}
                                  onClick={() => {
                                    setPack((prev) => {
                                      if (!prev) return prev;
                                      const nextSlides = prev.slides.map((s, sIdx) =>
                                        sIdx === activeSlideIdx
                                          ? {
                                              ...s,
                                              layoutStyle:
                                                s.layoutStyle === 'full-bleed'
                                                  ? ('hero-inset' as const)
                                                  : s.layoutStyle,
                                              detailImageUrl: cand.proxyUrl,
                                            }
                                          : s
                                      );
                                      return { ...prev, slides: nextSlides };
                                    });
                                  }}
                                  className={`aspect-square overflow-hidden rounded-sm border-2 transition-all ${
                                    isSelected
                                      ? 'border-ember'
                                      : 'border-transparent opacity-80 hover:opacity-100'
                                  }`}
                                >
                                  <img
                                    src={cand.thumbnailUrl}
                                    alt={cand.title}
                                    className="h-full w-full object-cover"
                                  />
                                </button>
                              );
                            })}
                          </div>
                        )}

                        {listingPhotoPool.length > 0 && (
                          <button
                            type="button"
                            onClick={() => {
                              const currentIdx = listingPhotoPool.indexOf(
                                activeSlide.detailImageUrl || ''
                              );
                              const nextUrl =
                                listingPhotoPool[(currentIdx + 1) % listingPhotoPool.length];
                              updateSlideField(activeSlideIdx, 'detailImageUrl', nextUrl);
                            }}
                            className="inline-flex h-7 items-center gap-1 rounded-sm border border-muted/25 px-2 text-[11px] text-muted hover:border-ember hover:text-ink"
                          >
                            <RefreshCw className="h-3 w-3" />
                            Use Listing Photo
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Cross-Platform Captions & YouTube Shorts Script */}
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                <div className="rounded-sm border border-muted/15 bg-surface p-5">
                  <div className="flex items-center justify-between border-b border-muted/15 pb-3">
                    <span className="font-mono text-xs font-semibold uppercase text-ember">
                      Instagram · @supercarzng
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleCopyText('ig', pack.instagramCaption)}
                      className="inline-flex items-center gap-1 text-xs text-muted hover:text-ink"
                    >
                      {copiedKey === 'ig' ? (
                        <Check className="h-3.5 w-3.5 text-ember" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                      {copiedKey === 'ig' ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                  <p className="mt-3 whitespace-pre-wrap text-xs leading-relaxed text-ink">
                    {pack.instagramCaption}
                  </p>
                </div>

                <div className="rounded-sm border border-muted/15 bg-surface p-5">
                  <div className="flex items-center justify-between border-b border-muted/15 pb-3">
                    <span className="font-mono text-xs font-semibold uppercase text-ember">
                      Facebook · Supercars.ng
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleCopyText('fb', pack.facebookPost)}
                      className="inline-flex items-center gap-1 text-xs text-muted hover:text-ink"
                    >
                      {copiedKey === 'fb' ? (
                        <Check className="h-3.5 w-3.5 text-ember" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                      {copiedKey === 'fb' ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                  <p className="mt-3 whitespace-pre-wrap text-xs leading-relaxed text-ink">
                    {pack.facebookPost}
                  </p>
                </div>

                <div className="rounded-sm border border-muted/15 bg-surface p-5">
                  <div className="flex items-center justify-between border-b border-muted/15 pb-3">
                    <span className="font-mono text-xs font-semibold uppercase text-ember">
                      YouTube Shorts · @supercarsng
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        void handleCopyText(
                          'yt',
                          `${pack.youtubeShort.title}\n\nHOOK: ${pack.youtubeShort.hook3s}\n\n${pack.youtubeShort.voiceoverScript}\n\nTags: ${pack.youtubeShort.tags.join(', ')}`
                        )
                      }
                      className="inline-flex items-center gap-1 text-xs text-muted hover:text-ink"
                    >
                      {copiedKey === 'yt' ? (
                        <Check className="h-3.5 w-3.5 text-ember" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                      {copiedKey === 'yt' ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                  <p className="mt-3 text-xs font-semibold text-ink">{pack.youtubeShort.title}</p>
                  <p className="mt-2 font-mono text-[11px] text-ember">
                    0–3s Hook: {pack.youtubeShort.hook3s}
                  </p>
                  <p className="mt-2 whitespace-pre-wrap text-xs leading-relaxed text-muted">
                    {pack.youtubeShort.voiceoverScript}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* MODE 2: AI REELS & SHORT VIDEO STUDIO (gemini-omni-1.2-flash) */}
      {studioMode === 'video' && (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <form
            onSubmit={handleGenerateVideo}
            className="space-y-4 rounded-sm border border-muted/15 bg-surface p-6 lg:col-span-6"
          >
            <div className="border-b border-muted/15 pb-3">
              <h3 className="text-base font-semibold text-ink">Generate AI Reel / YouTube Short</h3>
              <p className="mt-0.5 text-xs text-muted">
                Powered by Gemini Omni Flash video synthesis. Renders vertical 9:16 Reels or 16:9 widescreen clips.
              </p>
            </div>

            <div>
              <label className="block font-mono text-[11px] uppercase text-muted">
                Visual Input Source
              </label>
              <select
                value={videoSourceMode}
                onChange={(e) =>
                  setVideoSourceMode(e.target.value as 'text' | 'slide-image' | 'listing-photo')
                }
                className="mt-1.5 h-10 w-full rounded-sm border border-muted/20 bg-surface-alt px-3 text-xs text-ink focus:border-ember focus:outline-none"
              >
                <option value="text">Text-to-Video (Direct Cinematic Prompt)</option>
                {activeSlide?.backgroundImageUrl && (
                  <option value="slide-image">
                    Animate Active Carousel Photo (Slide {activeSlideIdx + 1})
                  </option>
                )}
                {selectedListing?.imageUrls?.[0] && (
                  <option value="listing-photo">
                    Animate Selected Listing Hero Photo ({selectedListing.title})
                  </option>
                )}
              </select>
            </div>

            <div>
              <label className="block font-mono text-[11px] uppercase text-muted">
                Cinematic Motion Prompt *
              </label>
              <textarea
                required
                rows={4}
                value={videoPrompt}
                onChange={(e) => setVideoPrompt(e.target.value)}
                placeholder="Describe camera motion, vehicle spec, road/showroom setting, and lighting..."
                className="mt-1.5 w-full rounded-sm border border-muted/20 bg-surface-alt p-3 text-xs leading-relaxed text-ink focus:border-ember focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block font-mono text-[11px] uppercase text-muted">Format</label>
                <select
                  value={videoAspect}
                  onChange={(e) => setVideoAspect(e.target.value as '9:16' | '16:9')}
                  className="mt-1 h-10 w-full rounded-sm border border-muted/20 bg-surface-alt px-2.5 text-xs text-ink"
                >
                  <option value="9:16">9:16 Reel / Short</option>
                  <option value="16:9">16:9 YouTube / FB</option>
                </select>
              </div>
              <div>
                <label className="block font-mono text-[11px] uppercase text-muted">Duration</label>
                <select
                  value={videoDuration}
                  onChange={(e) => setVideoDuration(e.target.value as '5s' | '6s' | '8s' | '10s')}
                  className="mt-1 h-10 w-full rounded-sm border border-muted/20 bg-surface-alt px-2.5 text-xs text-ink"
                >
                  <option value="5s">5 Seconds</option>
                  <option value="6s">6 Seconds</option>
                  <option value="8s">8 Seconds</option>
                  <option value="10s">10 Seconds</option>
                </select>
              </div>
              <div>
                <label className="block font-mono text-[11px] uppercase text-muted">Quality</label>
                <select
                  value={videoResolution}
                  onChange={(e) => setVideoResolution(e.target.value as '720p' | '1080p')}
                  className="mt-1 h-10 w-full rounded-sm border border-muted/20 bg-surface-alt px-2.5 text-xs text-ink"
                >
                  <option value="720p">720p HD</option>
                  <option value="1080p">1080p Full HD</option>
                </select>
              </div>
            </div>

            <button
              type="submit"
              disabled={busyVideo}
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-sm bg-ember text-xs font-semibold text-white transition-colors hover:bg-ember-hover disabled:opacity-60"
            >
              {busyVideo ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Rendering AI Video ({videoElapsedSec}s elapsed)...
                </>
              ) : (
                <>
                  <Film className="h-4 w-4" />
                  Generate AI Reel / Video
                </>
              )}
            </button>
          </form>

          <div className="flex flex-col justify-between rounded-sm border border-muted/15 bg-surface p-6 lg:col-span-6">
            <div className="flex items-center justify-between border-b border-muted/15 pb-3">
              <span className="font-mono text-xs font-medium uppercase text-muted">
                Video Output Preview
              </span>
              {generatedVideoMeta && (
                <span className="font-mono text-[11px] text-ember">{generatedVideoMeta}</span>
              )}
            </div>

            <div className="my-4 flex min-h-[360px] flex-1 items-center justify-center overflow-hidden rounded-sm border border-muted/15 bg-[#0A0A0B]">
              {busyVideo ? (
                <div className="p-6 text-center">
                  <Loader2 className="mx-auto h-8 w-8 animate-spin text-ember" />
                  <p className="mt-3 text-xs font-medium text-white">
                    Synthesizing {videoAspect} video ({videoElapsedSec}s)...
                  </p>
                  <p className="mt-1 text-[11px] text-muted">
                    High-definition video typically takes 25–90 seconds. Keep this tab open.
                  </p>
                </div>
              ) : generatedVideoUrl ? (
                <video
                  src={generatedVideoUrl}
                  controls
                  playsInline
                  loop
                  className="max-h-[480px] w-full object-contain"
                />
              ) : (
                <div className="p-8 text-center">
                  <Film className="mx-auto h-7 w-7 text-muted" />
                  <p className="mt-3 text-xs text-muted">
                    Generated MP4 clips ready for Instagram Reels (<span className="font-mono">@supercarzng</span>),
                    YouTube Shorts (<span className="font-mono">@supercarsng</span>), and Facebook will appear here.
                  </p>
                </div>
              )}
            </div>

            {generatedVideoUrl && (
              <button
                type="button"
                onClick={() => triggerFileDownload('supercars-ng-ai-reel.mp4', generatedVideoUrl)}
                className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-sm bg-ember text-xs font-semibold text-white hover:bg-ember-hover"
              >
                <Download className="h-4 w-4" />
                Download MP4 Reel
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
