import { useEffect, useMemo } from 'react';

export interface PageSeoOptions {
  title: string;
  description: string;
  canonicalPath?: string;
  ogType?: 'website' | 'article' | 'product';
  ogImage?: string;
  ogImageAlt?: string;
  publishedTime?: string;
  modifiedTime?: string;
  noIndex?: boolean;
  keywords?: string;
  jsonLd?: Record<string, unknown> | Array<Record<string, unknown>>;
}

export const SOCIAL_CHANNELS = [
  { name: 'YouTube', handle: '@supercarsng', url: 'https://youtube.com/@supercarsng' },
  {
    name: 'Facebook',
    handle: 'Supercars.ng',
    url: 'https://www.facebook.com/profile.php?id=61597517662861',
  },
  { name: 'Instagram', handle: '@supercarzng', url: 'https://www.instagram.com/supercarzng' },
  { name: 'X', handle: '@supercarsng', url: 'https://x.com/supercarsng' },
  { name: 'TikTok', handle: '@supercarsng', url: 'https://www.tiktok.com/@supercarsng' },
] as const;

export const ORGANIZATION_SAME_AS = SOCIAL_CHANNELS.map((c) => c.url);

const DEFAULT_SITE_URL = 'https://supercars.ng';
const DEFAULT_OG_IMAGE = '/og-cover.jpg';
const DEFAULT_OG_ALT = 'Supercars.ng — Luxury and Exotic Automobiles in Nigeria';

export function clampSeoText(text: string, maxLength: number): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLength) return clean;
  const sliced = clean.slice(0, maxLength - 1);
  const lastSpace = sliced.lastIndexOf(' ');
  return `${(lastSpace > 40 ? sliced.slice(0, lastSpace) : sliced).trim()}…`;
}

export function resolveAbsoluteSeoUrl(pathOrUrl?: string): string {
  const origin =
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : DEFAULT_SITE_URL;

  if (!pathOrUrl || pathOrUrl.startsWith('data:')) {
    return `${origin}${DEFAULT_OG_IMAGE}`;
  }
  if (/^https?:\/\//i.test(pathOrUrl)) {
    return pathOrUrl;
  }
  const normalized = pathOrUrl.startsWith('/') ? pathOrUrl : `/${pathOrUrl}`;
  return `${origin}${normalized}`;
}

export function buildCanonicalUrl(canonicalPath?: string): string {
  const origin =
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : DEFAULT_SITE_URL;

  const rawPath =
    canonicalPath ??
    (typeof window !== 'undefined' ? window.location.pathname : '/');

  const normalized =
    rawPath === '/' ? '/' : rawPath.replace(/\/+$/, '');

  return `${origin}${normalized}`;
}

export function buildSocialShareUrls(params: { url: string; title: string; summary?: string }) {
  const encodedUrl = encodeURIComponent(params.url);
  const shareText = params.summary
    ? `${params.title} — ${clampSeoText(params.summary, 110)}`
    : params.title;
  const encodedText = encodeURIComponent(shareText);

  return {
    whatsapp: `https://wa.me/?text=${encodeURIComponent(`${shareText}\n${params.url}`)}`,
    x: `https://twitter.com/intent/tweet?text=${encodedText}&url=${encodedUrl}&via=supercarsng`,
    facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`,
  };
}

function upsertMetaTag(attr: 'name' | 'property', key: string, content: string): void {
  if (typeof document === 'undefined') return;
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function removeMetaTag(attr: 'name' | 'property', key: string): void {
  if (typeof document === 'undefined') return;
  const el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (el) el.remove();
}

function upsertLinkRel(rel: string, href: string, hreflang?: string): void {
  if (typeof document === 'undefined') return;
  const selector = hreflang
    ? `link[rel="${rel}"][hreflang="${hreflang}"]`
    : `link[rel="${rel}"]`;
  let link = document.head.querySelector<HTMLLinkElement>(selector);
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', rel);
    if (hreflang) link.setAttribute('hreflang', hreflang);
    document.head.appendChild(link);
  }
  link.setAttribute('href', href);
}

function upsertJsonLdScript(payload?: Record<string, unknown> | Array<Record<string, unknown>>): void {
  if (typeof document === 'undefined') return;
  const existing = document.getElementById('supercars-seo-jsonld');
  if (!payload) {
    if (existing) existing.remove();
    return;
  }

  const normalizedPayload = Array.isArray(payload)
    ? {
        '@context': 'https://schema.org',
        '@graph': payload.map((item) => {
          const clone = { ...item };
          delete clone['@context'];
          return clone;
        }),
      }
    : {
        '@context': 'https://schema.org',
        ...payload,
      };

  const script =
    existing instanceof HTMLScriptElement
      ? existing
      : document.createElement('script');
  script.id = 'supercars-seo-jsonld';
  script.type = 'application/ld+json';
  script.textContent = JSON.stringify(normalizedPayload);
  if (!existing) {
    document.head.appendChild(script);
  }
}

export function usePageSeo(options: PageSeoOptions): void {
  const serializedJsonLd = useMemo(
    () => (options.jsonLd ? JSON.stringify(options.jsonLd) : ''),
    [options.jsonLd]
  );

  useEffect(() => {
    const pageTitle = options.title.trim();
    const pageDescription = clampSeoText(options.description, 160);
    const canonicalUrl = buildCanonicalUrl(options.canonicalPath);
    const imageUrl = resolveAbsoluteSeoUrl(options.ogImage);
    const imageAlt = options.ogImageAlt || pageTitle || DEFAULT_OG_ALT;
    const robotsValue = options.noIndex
      ? 'noindex, nofollow'
      : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';

    document.title = pageTitle;
    upsertMetaTag('name', 'description', pageDescription);
    upsertMetaTag('name', 'robots', robotsValue);
    if (options.keywords) {
      upsertMetaTag('name', 'keywords', options.keywords);
    }

    upsertLinkRel('canonical', canonicalUrl);
    if (!options.noIndex) {
      upsertLinkRel('alternate', canonicalUrl, 'en-ng');
      upsertLinkRel('alternate', canonicalUrl, 'x-default');
    }

    upsertMetaTag('property', 'og:site_name', 'Supercars.ng');
    upsertMetaTag('property', 'og:locale', 'en_NG');
    upsertMetaTag('property', 'og:type', options.ogType || 'website');
    upsertMetaTag('property', 'og:title', pageTitle);
    upsertMetaTag('property', 'og:description', pageDescription);
    upsertMetaTag('property', 'og:url', canonicalUrl);
    upsertMetaTag('property', 'og:image', imageUrl);
    upsertMetaTag('property', 'og:image:secure_url', imageUrl);
    upsertMetaTag('property', 'og:image:alt', imageAlt);

    if (options.ogType === 'article' && options.publishedTime) {
      upsertMetaTag('property', 'article:published_time', options.publishedTime);
      if (options.modifiedTime) {
        upsertMetaTag('property', 'article:modified_time', options.modifiedTime);
      }
    } else {
      removeMetaTag('property', 'article:published_time');
      removeMetaTag('property', 'article:modified_time');
    }

    upsertMetaTag('name', 'twitter:card', 'summary_large_image');
    upsertMetaTag('name', 'twitter:site', '@supercarsng');
    upsertMetaTag('name', 'twitter:creator', '@supercarsng');
    upsertMetaTag('name', 'twitter:title', pageTitle);
    upsertMetaTag('name', 'twitter:description', pageDescription);
    upsertMetaTag('name', 'twitter:image', imageUrl);
    upsertMetaTag('name', 'twitter:image:alt', imageAlt);

    if (serializedJsonLd) {
      try {
        upsertJsonLdScript(JSON.parse(serializedJsonLd));
      } catch {
        // Ignore invalid JSON-LD serialization edge cases
      }
    } else {
      upsertJsonLdScript(undefined);
    }
  }, [
    options.title,
    options.description,
    options.canonicalPath,
    options.ogType,
    options.ogImage,
    options.ogImageAlt,
    options.publishedTime,
    options.modifiedTime,
    options.noIndex,
    options.keywords,
    serializedJsonLd,
  ]);
}

export function getSiteOrigin(): string {
  return typeof window !== 'undefined' && window.location?.origin
    ? window.location.origin
    : DEFAULT_SITE_URL;
}
