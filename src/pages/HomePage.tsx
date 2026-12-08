import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, Search, ShieldCheck } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { HeroShowreel } from '../components/vehicles/HeroShowreel';
import { ResilientImage } from '../components/vehicles/ResilientImage';
import { ShowroomOrbitViewer } from '../components/vehicles/ShowroomOrbitViewer';
import { VehicleCard } from '../components/vehicles/VehicleCard';
import { CATALOGUE_MANUFACTURERS } from '../data/catalogue';
import { formatDateDisplay } from '../lib/format';
import { ORGANIZATION_SAME_AS, getSiteOrigin, resolveAbsoluteSeoUrl, usePageSeo } from '../lib/seo';
import {
  fetchPublishedArticles,
  fetchPublishedListings,
  fetchVerifiedDealers,
  subscribeToNewsletter,
} from '../services/marketplaceService';
import type { Article, Dealer, VehicleCategory, VehicleListing } from '../types/supercars';

const CATEGORIES: Array<'All' | VehicleCategory> = [
  'All',
  'Exotic',
  'Luxury',
  'Executive',
  'Performance',
  'Luxury SUVs',
];

export function HomePage() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<'All' | VehicleCategory>('All');
  const [listings, setListings] = useState<VehicleListing[]>([]);
  const [dealers, setDealers] = useState<Dealer[]>([]);
  const [articles, setArticles] = useState<Article[]>([]);
  const [loading, setLoading] = useState(true);

  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterState, setNewsletterState] = useState<'idle' | 'submitting' | 'done' | 'error'>('idle');

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const [l, d, a] = await Promise.all([
          fetchPublishedListings(),
          fetchVerifiedDealers(),
          fetchPublishedArticles(),
        ]);
        if (!active) return;
        setListings(l);
        setDealers(d);
        setArticles(a);
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, []);

  const filteredListings = useMemo(() => {
    const base =
      activeCategory === 'All'
        ? listings
        : listings.filter((item) => item.category === activeCategory);
    return base.slice(0, 6);
  }, [listings, activeCategory]);

  const homeJsonLd = useMemo(() => {
    const origin = getSiteOrigin();
    return [
      {
        '@type': 'Organization',
        '@id': `${origin}/#organization`,
        name: 'Supercars.ng',
        alternateName: 'Supercars Nigeria',
        url: origin,
        logo: {
          '@type': 'ImageObject',
          url: resolveAbsoluteSeoUrl('/favicon.svg'),
        },
        image: resolveAbsoluteSeoUrl('/og-cover.jpg'),
        description:
          'Nigeria-focused luxury and exotic automotive marketplace, marque discovery catalogue, and editorial journal.',
        sameAs: ORGANIZATION_SAME_AS,
        areaServed: [
          { '@type': 'Country', name: 'Nigeria' },
          { '@type': 'City', name: 'Lagos' },
          { '@type': 'City', name: 'Abuja' },
          { '@type': 'City', name: 'Port Harcourt' },
          { '@type': 'City', name: 'Enugu' },
          { '@type': 'City', name: 'Kano' },
        ],
      },
      {
        '@type': 'AutoDealer',
        '@id': `${origin}/#autodealer`,
        name: 'Supercars.ng',
        url: origin,
        image: resolveAbsoluteSeoUrl('/og-cover.jpg'),
        priceRange: '₦₦₦₦',
        currenciesAccepted: 'NGN, USD',
        areaServed: ['Nigeria', 'Lagos', 'Abuja', 'Port Harcourt', 'Enugu', 'Kano', 'Ibadan'],
      },
      {
        '@type': 'WebSite',
        '@id': `${origin}/#website`,
        name: 'Supercars.ng',
        url: origin,
        inLanguage: 'en-NG',
        potentialAction: {
          '@type': 'SearchAction',
          target: `${origin}/cars?q={search_term_string}`,
          'query-input': 'required name=search_term_string',
        },
      },
      {
        '@type': 'ItemList',
        name: 'Featured Luxury & Exotic Vehicles in Nigeria',
        itemListElement: filteredListings.map((item, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          url: `${origin}/cars/${item.slug}`,
          name: item.title,
        })),
      },
    ];
  }, [filteredListings]);

  usePageSeo({
    title: 'Supercars.ng — Luxury & Exotic Cars in Nigeria',
    description:
      'Discover verified exotic, luxury, and executive automobiles across Nigeria. Browse NGN listings, trusted dealerships nationwide, and Nigerian car guides.',
    canonicalPath: '/',
    ogImage: '/og-cover.jpg',
    ogImageAlt: 'Obsidian Porsche 911 GT3 showcased on Supercars.ng in Nigeria',
    keywords:
      'supercars Nigeria, luxury cars Nigeria, exotic cars Lagos, Abuja supercars, Port Harcourt luxury cars, Porsche 911 Nigeria, Mercedes G63 Nigeria, verified car dealers Nigeria',
    jsonLd: homeJsonLd,
  });

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    navigate(q ? `/cars?q=${encodeURIComponent(q)}` : '/cars');
  };

  const handleNewsletterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail.trim()) return;
    setNewsletterState('submitting');
    try {
      await subscribeToNewsletter(newsletterEmail);
      setNewsletterEmail('');
      setNewsletterState('done');
    } catch {
      setNewsletterState('error');
    }
  };

  return (
    <div>
      {/* 1. Editorial Showroom Hero */}
      <section className="relative overflow-hidden border-b border-muted/15 bg-canvas">
        <div className="relative grid w-full grid-cols-1 items-stretch lg:grid-cols-12">
          <div className="z-10 flex flex-col justify-center px-4 py-14 sm:px-8 lg:col-span-5 lg:py-20 lg:pl-12 lg:pr-8 xl:pl-16">
            <p className="font-mono text-xs font-medium text-ember">
              Nigeria · Nationwide Verified Inventory
            </p>
            <h1 className="mt-4 max-w-xl text-balance text-4xl font-bold leading-[1.04] tracking-tight text-ink sm:text-5xl lg:text-[3.5rem]">
              The art of exceptional automobiles.
            </h1>
            <p className="mt-5 max-w-lg text-base leading-relaxed text-muted">
              Discover verified exotic, luxury, and executive vehicles from Nigeria’s trusted
              dealerships and private collectors, backed by auditable inspection records.
            </p>

            <form
              onSubmit={handleHeroSearch}
              className="mt-8 flex flex-col gap-3 sm:flex-row"
              role="search"
            >
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search make, model, or city (e.g. G 63, 911, Ikoyi)"
                  aria-label="Search vehicles"
                  className="h-12 w-full rounded-sm border border-muted/25 bg-surface pl-10 pr-4 text-sm text-ink placeholder:text-muted/60 focus:border-ember focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-sm bg-ember px-6 text-sm font-semibold text-white transition-colors hover:bg-ember-hover whitespace-nowrap"
              >
                Search Inventory
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>

            <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-muted">
              <span>NGN Asking Prices</span>
              <span aria-hidden="true" className="text-ember">·</span>
              <span>Auditable Verification Records</span>
              <span aria-hidden="true" className="text-ember">·</span>
              <span>Direct Dealer &amp; Collector Enquiries</span>
            </div>
          </div>

          <div className="relative min-h-[360px] lg:col-span-7 lg:min-h-[580px]">
            <HeroShowreel />
          </div>
        </div>
      </section>

      {/* 2. Featured & Recently Added Vehicles */}
      <section className="w-full px-4 pt-12 pb-16 sm:px-8 lg:px-12 xl:px-16 lg:pt-14 lg:pb-20">
        <div className="flex flex-col justify-between gap-6 border-b border-muted/15 pb-6 md:flex-row md:items-end">
          <div>
            <p className="font-mono text-xs font-medium text-ember">
              01 · Curated Marketplace
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-ink sm:text-4xl">
              Featured &amp; Recently Added Vehicles
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 rounded-sm border border-muted/15 bg-surface p-1">
            {CATEGORIES.map((category) => (
              <button
                key={category}
                type="button"
                onClick={() => setActiveCategory(category)}
                className={`h-9 rounded-sm px-3.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  activeCategory === category
                    ? 'bg-ember text-white'
                    : 'text-muted hover:text-ink'
                }`}
              >
                {category}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-[380px] animate-pulse rounded-sm border border-muted/15 bg-surface"
              />
            ))}
          </div>
        ) : filteredListings.length === 0 ? (
          <div className="mt-10 rounded-sm border border-muted/15 bg-surface p-10 text-center">
            <p className="text-sm text-muted">
              No active vehicles in this category right now.
            </p>
            <button
              type="button"
              onClick={() => setActiveCategory('All')}
              className="mt-4 inline-flex h-10 items-center rounded-sm border border-muted/30 px-4 text-xs font-medium text-ink hover:border-ember hover:text-ember"
            >
              Show All Vehicles
            </button>
          </div>
        ) : (
          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {filteredListings.map((listing) => (
              <VehicleCard key={listing.id} listing={listing} />
            ))}
          </div>
        )}

        <div className="mt-10 flex items-center justify-between border-t border-muted/15 pt-6">
          <p className="text-xs text-muted">
            Showing verified dealer and moderated private seller inventory in NGN.
          </p>
          <Link
            to="/cars"
            className="inline-flex items-center gap-2 text-sm font-medium text-ink hover:text-ember whitespace-nowrap"
          >
            View Full Marketplace
            <ArrowRight className="h-4 w-4 text-ember" />
          </Link>
        </div>
      </section>

      {/* 2B. Photorealistic 360° & Interior Studio Showroom */}
      <ShowroomOrbitViewer />

      {/* 3. Browse by Marque (Discovery Catalogue) */}
      <section className="border-y border-muted/15 bg-surface">
        <div className="w-full px-4 py-16 sm:px-8 lg:px-12 xl:px-16">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="font-mono text-xs font-medium text-ember">
                03 · Discovery Catalogue
              </p>
              <h2 className="mt-2 text-3xl font-bold tracking-tight text-ink">
                Explore Manufacturers &amp; Specifications
              </h2>
            </div>
            <Link
              to="/discover"
              className="inline-flex items-center gap-2 text-sm font-medium text-ink hover:text-ember whitespace-nowrap"
            >
              All 15 Marques
              <ArrowRight className="h-4 w-4 text-ember" />
            </Link>
          </div>

          <div className="mt-8 grid grid-cols-2 gap-px bg-muted/15 sm:grid-cols-3 lg:grid-cols-5">
            {CATALOGUE_MANUFACTURERS.slice(0, 10).map((brand) => (
              <Link
                key={brand.id}
                to={`/discover/${brand.slug}`}
                className="group flex flex-col justify-between bg-surface p-5 transition-colors hover:bg-canvas"
              >
                <div>
                  <span className="text-xs text-muted">{brand.countryOfOrigin}</span>
                  <h3 className="mt-1 text-lg font-semibold text-ink group-hover:text-ember transition-colors">
                    {brand.name}
                  </h3>
                </div>
                <p className="mt-3 truncate text-xs text-muted/85">
                  {brand.featuredMakesLine}
                </p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Automotive Journal (Editorial Contrast Band) */}
      <section className="bg-surface-alt text-ink dark:bg-white dark:text-[#0A0A0B]">
        <div className="w-full px-4 py-16 sm:px-8 lg:px-12 xl:px-16 lg:py-20">
          <div className="flex flex-col justify-between gap-4 border-b border-black/15 pb-6 sm:flex-row sm:items-end">
            <div>
              <p className="font-mono text-xs font-medium text-ember">
                04 · Editorial Journal
              </p>
              <h2 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
                Reviews, Buying Guides &amp; Market Intelligence
              </h2>
            </div>
            <Link
              to="/journal"
              className="inline-flex items-center gap-2 text-sm font-semibold hover:text-ember whitespace-nowrap"
            >
              Read All Stories
              <ArrowRight className="h-4 w-4 text-ember" />
            </Link>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12">
            {articles[0] && (
              <Link
                to={`/journal/${articles[0].slug}`}
                className="group lg:col-span-7"
              >
                <div className="aspect-[16/10] w-full overflow-hidden rounded-sm bg-[#17191C]">
                  <ResilientImage
                    src={articles[0].featuredImageUrl}
                    alt={articles[0].title}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                  />
                </div>
                <div className="mt-5">
                  <p className="text-xs font-medium opacity-75">
                    {articles[0].category}
                    {articles[0].seriesName ? ` · ${articles[0].seriesName}` : ''}
                    <span> · {formatDateDisplay(articles[0].publishedAt)}</span>
                  </p>
                  <h3 className="mt-2 font-editorial text-3xl font-semibold leading-tight group-hover:text-ember group-hover:underline">
                    {articles[0].title}
                  </h3>
                  <p className="mt-3 max-w-2xl text-sm leading-relaxed opacity-80">
                    {articles[0].excerpt}
                  </p>
                </div>
              </Link>
            )}

            <div className="flex flex-col divide-y divide-black/15 lg:col-span-5">
              {articles.slice(1, 4).map((article) => (
                <Link
                  key={article.id}
                  to={`/journal/${article.slug}`}
                  className="group py-5 first:pt-0 last:pb-0"
                >
                  <p className="text-xs font-medium opacity-70">
                    {article.category}
                    {article.seriesName ? ` · ${article.seriesName}` : ''}
                  </p>
                  <h3 className="mt-1.5 text-lg font-semibold leading-snug group-hover:text-ember group-hover:underline">
                    {article.title}
                  </h3>
                  <p className="mt-2 line-clamp-2 text-sm opacity-75">
                    {article.excerpt}
                  </p>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 5. Featured Dealerships & Newsletter */}
      <section className="w-full px-4 py-16 sm:px-8 lg:px-12 xl:px-16 lg:py-20">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <div className="flex items-end justify-between border-b border-muted/15 pb-4">
              <div>
                <p className="font-mono text-xs font-medium text-ember">
                  05 · Verified Showrooms
                </p>
                <h2 className="mt-1 text-2xl font-bold text-ink">
                  Featured Dealerships
                </h2>
              </div>
              <Link
                to="/dealers"
                className="text-xs font-medium text-ink hover:text-ember whitespace-nowrap"
              >
                All Dealerships
              </Link>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
              {dealers.slice(0, 4).map((dealer) => (
                <Link
                  key={dealer.id}
                  to={`/dealers/${dealer.slug}`}
                  className="group flex flex-col justify-between rounded-sm border border-muted/15 bg-surface p-5 transition-colors hover:border-ember/50"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs text-muted">
                      <span>
                        {dealer.city}, {dealer.state}
                      </span>
                      <span className="inline-flex items-center gap-1 font-medium text-ink">
                        <ShieldCheck className="h-3.5 w-3.5 text-ember" />
                        Verified
                      </span>
                    </div>
                    <h3 className="mt-2 text-base font-semibold text-ink group-hover:text-ember transition-colors">
                      {dealer.businessName}
                    </h3>
                    <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-muted">
                      {dealer.description}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </div>

          <div className="flex flex-col justify-between rounded-sm border border-muted/15 bg-surface p-7 lg:col-span-5">
            <div>
              <p className="font-mono text-xs font-medium text-ember">
                Weekly Dispatch
              </p>
              <h2 className="mt-2 text-2xl font-bold text-ink">
                The Supercars.ng Briefing
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-muted">
                Receive newly verified arrivals anywhere in Nigeria, luxury market reports,
                and independent buying guides.
              </p>
            </div>

            <form onSubmit={handleNewsletterSubmit} className="mt-6 space-y-3">
              <input
                type="email"
                required
                value={newsletterEmail}
                onChange={(e) => setNewsletterEmail(e.target.value)}
                placeholder="you@domain.com"
                aria-label="Email address for newsletter"
                className="h-11 w-full rounded-sm border border-muted/25 bg-canvas px-3.5 text-sm text-ink placeholder:text-muted/60 focus:border-ember focus:outline-none"
              />
              <button
                type="submit"
                disabled={newsletterState === 'submitting'}
                className="inline-flex h-11 w-full items-center justify-center rounded-sm bg-ember px-5 text-sm font-semibold text-white transition-colors hover:bg-ember-hover disabled:opacity-60"
              >
                {newsletterState === 'submitting' ? 'Subscribing...' : 'Subscribe to Dispatch'}
              </button>

              {newsletterState === 'done' && (
                <p className="flex items-center gap-2 text-xs text-ink">
                  <CheckCircle2 className="h-4 w-4 text-ember" />
                  Subscribed. You will receive our next Nigerian automotive briefing.
                </p>
              )}
              {newsletterState === 'error' && (
                <p className="text-xs text-red-500">
                  Unable to subscribe right now. Please verify your email address.
                </p>
              )}
            </form>
          </div>
        </div>
      </section>
    </div>
  );
}
