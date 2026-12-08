import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Check, Share2 } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { ResilientImage } from '../components/vehicles/ResilientImage';
import { VehicleCard } from '../components/vehicles/VehicleCard';
import { formatDateDisplay } from '../lib/format';
import { buildSocialShareUrls, getSiteOrigin, resolveAbsoluteSeoUrl, usePageSeo } from '../lib/seo';
import { fetchPublishedArticles, fetchPublishedListings } from '../services/marketplaceService';
import type { Article, ArticleCategory, VehicleListing } from '../types/supercars';

const ARTICLE_CATEGORIES: Array<'All' | ArticleCategory> = [
  'All',
  'News',
  'Reviews',
  'Buying guides',
  'Comparisons',
  'Ownership',
  'Market',
];

export function JournalPage() {
  const { slug } = useParams<{ slug?: string }>();
  const [articles, setArticles] = useState<Article[]>([]);
  const [listings, setListings] = useState<VehicleListing[]>([]);
  const [activeCat, setActiveCat] = useState<'All' | ArticleCategory>('All');
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const [a, l] = await Promise.all([fetchPublishedArticles(), fetchPublishedListings()]);
        if (!active) return;
        setArticles(a);
        setListings(l);
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [slug]);

  const currentArticle = useMemo(
    () => (slug ? articles.find((a) => a.slug === slug) : undefined),
    [articles, slug]
  );

  const journalSeo = useMemo(() => {
    const origin = getSiteOrigin();
    if (slug && currentArticle) {
      const articleUrl = `${origin}/journal/${currentArticle.slug}`;
      const toIso = (val: unknown): string | undefined => {
        if (!val) return undefined;
        if (typeof val === 'string') return val;
        if (
          typeof val === 'object' &&
          val !== null &&
          'toDate' in val &&
          typeof (val as { toDate: () => Date }).toDate === 'function'
        ) {
          return (val as { toDate: () => Date }).toDate().toISOString();
        }
        return undefined;
      };
      return {
        title: `${currentArticle.title} | Supercars.ng Journal`,
        description: currentArticle.excerpt,
        canonicalPath: `/journal/${currentArticle.slug}`,
        ogType: 'article' as const,
        ogImage: currentArticle.featuredImageUrl,
        ogImageAlt: currentArticle.title,
        publishedTime: toIso(currentArticle.publishedAt),
        modifiedTime: toIso(currentArticle.updatedAt || currentArticle.publishedAt),
        noIndex: false,
        jsonLd: [
          {
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Home', item: origin },
              { '@type': 'ListItem', position: 2, name: 'Journal', item: `${origin}/journal` },
              { '@type': 'ListItem', position: 3, name: currentArticle.title, item: articleUrl },
            ],
          },
          {
            '@type': 'NewsArticle',
            headline: currentArticle.title,
            description: currentArticle.excerpt,
            image: [resolveAbsoluteSeoUrl(currentArticle.featuredImageUrl)],
            datePublished: currentArticle.publishedAt,
            dateModified: currentArticle.updatedAt || currentArticle.publishedAt,
            author: {
              '@type': 'Person',
              name: currentArticle.authorName,
            },
            publisher: {
              '@type': 'Organization',
              name: 'Supercars.ng',
              logo: {
                '@type': 'ImageObject',
                url: resolveAbsoluteSeoUrl('/og-cover.jpg'),
              },
            },
            mainEntityOfPage: articleUrl,
          },
        ],
      };
    }

    return {
      title: 'Automotive Journal & Nigeria Car Guides | Supercars.ng',
      description:
        'Nigeria-focused luxury car reviews, customs & landed-cost intelligence, ownership economics, and pre-purchase inspection guides.',
      canonicalPath: slug ? undefined : '/journal',
      ogType: 'website' as const,
      ogImage: '/og-cover.jpg',
      noIndex: Boolean(slug && !loading && !currentArticle),
      jsonLd: {
        '@type': 'Blog',
        name: 'The Supercars.ng Automotive Journal',
        url: `${origin}/journal`,
      },
    };
  }, [slug, currentArticle, loading]);

  usePageSeo(journalSeo);

  // Article Detail View (/journal/:slug)
  if (slug) {
    if (loading) {
      return (
        <div className="w-full px-4 py-16 sm:px-8 lg:px-12 xl:px-16">
          <div className="h-96 animate-pulse rounded-sm bg-surface" />
        </div>
      );
    }
    if (!currentArticle) {
      return (
        <div className="w-full px-4 py-20 text-center sm:px-8 lg:px-12 xl:px-16">
          <h1 className="text-3xl font-semibold text-ink">Article not found</h1>
          <Link
            to="/journal"
            className="mt-6 inline-flex h-11 items-center rounded-sm bg-ember px-5 text-xs font-semibold text-white hover:bg-ember-hover"
          >
            Back to Journal
          </Link>
        </div>
      );
    }

    const relatedVehicles = listings.filter(
      (l) =>
        !currentArticle.relatedMake ||
        l.make.toLowerCase() === currentArticle.relatedMake.toLowerCase()
    ).slice(0, 3);
    const relatedArticles = articles.filter((a) => a.id !== currentArticle.id).slice(0, 2);

    const handleShare = async () => {
      try {
        await navigator.clipboard.writeText(window.location.href);
        setCopied(true);
        setTimeout(() => setCopied(false), 2500);
      } catch {
        setCopied(false);
      }
    };

    return (
      <article className="bg-canvas text-ink">
        <div className="w-full px-4 py-12 sm:px-8 lg:px-12 xl:px-16">
          <div className="flex items-center justify-between gap-4">
            <Link
              to="/journal"
              className="inline-flex items-center gap-2 text-xs font-medium text-muted hover:text-ember"
            >
              <ArrowLeft className="h-4 w-4" />
              Supercars.ng Journal
            </Link>
            <div className="flex flex-wrap items-center gap-2">
              {(() => {
                const articleUrl = `${getSiteOrigin()}/journal/${currentArticle.slug}`;
                const shareUrls = buildSocialShareUrls({
                  url: articleUrl,
                  title: currentArticle.title,
                  summary: currentArticle.excerpt,
                });
                return (
                  <>
                    <a
                      href={shareUrls.whatsapp}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-9 items-center rounded-sm border border-muted/25 bg-surface px-3 text-xs font-medium text-ink transition-colors hover:border-ember hover:text-ember whitespace-nowrap"
                    >
                      WhatsApp
                    </a>
                    <a
                      href={shareUrls.x}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-9 items-center rounded-sm border border-muted/25 bg-surface px-3 text-xs font-medium text-ink transition-colors hover:border-ember hover:text-ember whitespace-nowrap"
                    >
                      Post on X
                    </a>
                  </>
                );
              })()}
              <button
                type="button"
                onClick={handleShare}
                className="inline-flex h-9 items-center gap-1.5 rounded-sm border border-muted/25 bg-surface px-3 text-xs font-medium text-ink transition-colors hover:border-ember hover:text-ember whitespace-nowrap"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-ember" /> : <Share2 className="h-3.5 w-3.5" />}
                {copied ? 'Link Copied' : 'Copy Link'}
              </button>
            </div>
          </div>

          <header className="mt-8 border-b border-muted/15 pb-8">
            <p className="font-mono text-xs font-medium text-ember">
              {currentArticle.category}
              {currentArticle.seriesName ? ` · ${currentArticle.seriesName}` : ''}
            </p>
            <h1 className="mt-3 font-editorial text-4xl font-bold leading-[1.08] text-ink sm:text-5xl">
              {currentArticle.title}
            </h1>
            <p className="mt-4 text-lg leading-relaxed text-muted">
              {currentArticle.excerpt}
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
              <span>By {currentArticle.authorName}</span>
              <span aria-hidden="true">·</span>
              <span>Published {formatDateDisplay(currentArticle.publishedAt)}</span>
              {currentArticle.researchDate && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{currentArticle.researchDate}</span>
                </>
              )}
            </div>
          </header>

          <div className="mt-8 aspect-[16/9] overflow-hidden rounded-sm border border-muted/15 bg-[#111214]">
            <ResilientImage
              src={currentArticle.featuredImageUrl}
              alt={currentArticle.title}
              className="h-full w-full object-cover"
            />
          </div>

          <div className="mt-10 space-y-6 text-base leading-[1.8] text-ink/90">
            {currentArticle.body.split('\n\n').map((para, idx) => (
              <p key={idx}>{para}</p>
            ))}
          </div>

          {relatedArticles.length > 0 && (
            <section className="mt-14 border-t border-muted/15 pt-10">
              <h2 className="font-editorial text-2xl font-semibold text-ink">
                Further Reading
              </h2>
              <div className="mt-5 grid grid-cols-1 gap-6 sm:grid-cols-2">
                {relatedArticles.map((art) => (
                  <Link
                    key={art.id}
                    to={`/journal/${art.slug}`}
                    className="rounded-sm border border-muted/15 bg-surface p-5 transition-colors hover:border-ember/50"
                  >
                    <p className="text-xs font-medium text-ember">{art.category}</p>
                    <h3 className="mt-1.5 text-lg font-semibold text-ink">{art.title}</h3>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </div>

        {relatedVehicles.length > 0 && (
          <div className="border-t border-muted/15 bg-surface-alt py-14 text-ink">
            <div className="w-full px-4 sm:px-8 lg:px-12 xl:px-16">
              <h2 className="text-2xl font-semibold text-ink">
                Related Vehicles in the Marketplace
              </h2>
              <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-3">
                {relatedVehicles.map((item) => (
                  <VehicleCard key={item.id} listing={item} />
                ))}
              </div>
            </div>
          </div>
        )}
      </article>
    );
  }

  // Journal Index (/journal)
  const filteredArticles =
    activeCat === 'All'
      ? articles
      : articles.filter((a) => a.category === activeCat);

  return (
    <div className="bg-canvas text-ink">
      <div className="w-full px-4 py-12 sm:px-8 lg:px-12 xl:px-16">
        <div className="border-b border-muted/15 pb-8">
          <p className="font-mono text-xs font-medium text-ember">
            Editorial Publication
          </p>
          <h1 className="mt-2 font-editorial text-4xl font-bold tracking-tight text-ink sm:text-5xl">
            The Supercars.ng Automotive Journal
          </h1>
          <p className="mt-3 max-w-2xl text-sm text-muted">
            Nigeria-relevant buying guides, ownership economics, road tests, and luxury market intelligence.
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-1.5 rounded-sm border border-muted/15 bg-surface p-1">
            {ARTICLE_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveCat(cat)}
                className={`h-9 rounded-sm px-3.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  activeCat === cat
                    ? 'bg-ember text-white'
                    : 'text-muted hover:text-ink'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3">
          {filteredArticles.map((art) => (
            <Link
              key={art.id}
              to={`/journal/${art.slug}`}
              className="group flex flex-col overflow-hidden rounded-sm border border-muted/15 bg-surface transition-colors hover:border-ember/50"
            >
              <div className="aspect-[4/3] w-full overflow-hidden bg-[#111214]">
                <ResilientImage
                  src={art.featuredImageUrl}
                  alt={art.title}
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                />
              </div>
              <div className="flex flex-1 flex-col justify-between p-6">
                <div>
                  <p className="text-xs font-medium text-ember">
                    {art.category}
                    {art.seriesName ? ` · ${art.seriesName}` : ''}
                  </p>
                  <h2 className="mt-2 font-editorial text-2xl font-semibold leading-snug text-ink group-hover:underline">
                    {art.title}
                  </h2>
                  <p className="mt-2.5 line-clamp-3 text-sm text-muted">
                    {art.excerpt}
                  </p>
                </div>
                <p className="mt-5 border-t border-muted/15 pt-3 text-xs text-muted">
                  {art.authorName} · {formatDateDisplay(art.publishedAt)}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
