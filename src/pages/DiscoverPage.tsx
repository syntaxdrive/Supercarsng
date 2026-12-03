import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { ResilientImage } from '../components/vehicles/ResilientImage';
import { ShowroomOrbitViewer } from '../components/vehicles/ShowroomOrbitViewer';
import { VehicleCard } from '../components/vehicles/VehicleCard';
import { CATALOGUE_MANUFACTURERS, CATALOGUE_MODELS } from '../data/catalogue';
import { getSiteOrigin, usePageSeo } from '../lib/seo';
import { fetchPublishedArticles, fetchPublishedListings } from '../services/marketplaceService';
import type { Article, VehicleListing } from '../types/supercars';

export function DiscoverPage() {
  const { make, model } = useParams<{ make?: string; model?: string }>();
  const [listings, setListings] = useState<VehicleListing[]>([]);
  const [articles, setArticles] = useState<Article[]>([]);

  useEffect(() => {
    let active = true;
    async function load() {
      const [l, a] = await Promise.all([fetchPublishedListings(), fetchPublishedArticles()]);
      if (!active) return;
      setListings(l);
      setArticles(a);
    }
    void load();
    return () => {
      active = false;
    };
  }, []);

  const currentMake = useMemo(
    () => CATALOGUE_MANUFACTURERS.find((m) => m.slug === make),
    [make]
  );

  const modelsForMake = useMemo(
    () => (make ? CATALOGUE_MODELS.filter((mod) => mod.manufacturerSlug === make) : []),
    [make]
  );

  const currentModel = useMemo(
    () =>
      make && model
        ? CATALOGUE_MODELS.find((m) => m.manufacturerSlug === make && m.slug === model)
        : undefined,
    [make, model]
  );

  const discoverSeo = useMemo(() => {
    const origin = getSiteOrigin();
    if (make && model && currentMake && currentModel) {
      const modelUrl = `${origin}/discover/${currentMake.slug}/${currentModel.slug}`;
      return {
        title: `${currentMake.name} ${currentModel.name} Specs & Nigeria Guide | Supercars.ng`,
        description: `${currentMake.name} ${currentModel.name} generations, horsepower specs, Nigerian road notes, and live NGN listings on Supercars.ng.`,
        canonicalPath: `/discover/${currentMake.slug}/${currentModel.slug}`,
        ogImage: currentModel.heroImage,
        noIndex: false,
        jsonLd: [
          {
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Discover', item: `${origin}/discover` },
              {
                '@type': 'ListItem',
                position: 2,
                name: currentMake.name,
                item: `${origin}/discover/${currentMake.slug}`,
              },
              {
                '@type': 'ListItem',
                position: 3,
                name: `${currentMake.name} ${currentModel.name}`,
                item: modelUrl,
              },
            ],
          },
          {
            '@type': 'Car',
            name: `${currentMake.name} ${currentModel.name}`,
            brand: { '@type': 'Brand', name: currentMake.name },
            bodyType: currentModel.bodyType,
            description: currentModel.overview,
            url: modelUrl,
          },
        ],
      };
    }

    if (make && currentMake) {
      return {
        title: `${currentMake.name} Models & Listings in Nigeria | Supercars.ng`,
        description: `Explore ${currentMake.name} flagship models, specs (${currentMake.featuredMakesLine}), and verified listings in Lagos and Abuja.`,
        canonicalPath: `/discover/${currentMake.slug}`,
        ogImage: modelsForMake[0]?.heroImage || '/og-cover.jpg',
        noIndex: false,
        jsonLd: {
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Discover', item: `${origin}/discover` },
            {
              '@type': 'ListItem',
              position: 2,
              name: currentMake.name,
              item: `${origin}/discover/${currentMake.slug}`,
            },
          ],
        },
      };
    }

    if (make || model) {
      return {
        title: 'Discovery Catalogue | Supercars.ng',
        description: 'Explore luxury and exotic automotive manufacturers and specifications in Nigeria.',
        canonicalPath: '/discover',
        ogImage: '/og-cover.jpg',
        noIndex: true,
        jsonLd: undefined,
      };
    }

    return {
      title: '15 Luxury & Exotic Car Marques | Discovery Catalogue | Supercars.ng',
      description:
        'Explore 15 luxury and exotic manufacturers including Porsche, Mercedes-Benz, Ferrari, Rolls-Royce, Bentley, Lamborghini, and Range Rover in Nigeria.',
      canonicalPath: '/discover',
      ogImage: '/og-cover.jpg',
      noIndex: false,
      jsonLd: {
        '@type': 'CollectionPage',
        name: 'Supercars.ng Marque & Model Discovery Catalogue',
        url: `${origin}/discover`,
      },
    };
  }, [make, model, currentMake, currentModel, modelsForMake]);

  usePageSeo(discoverSeo);

  // 1. Model Detail View (/discover/:make/:model)
  if (make && model) {
    if (!currentMake || !currentModel) {
      return (
        <div className="w-full px-4 py-20 text-center sm:px-8 lg:px-12 xl:px-16">
          <h1 className="text-3xl font-semibold text-ink">Model profile not found</h1>
          <Link
            to="/discover"
            className="mt-6 inline-flex h-11 items-center rounded-sm bg-ember px-5 text-xs font-semibold text-white hover:bg-ember-hover"
          >
            Browse Manufacturer Directory
          </Link>
        </div>
      );
    }

    const relatedListings = listings.filter(
      (l) => l.makeSlug === currentMake.slug && l.modelSlug === currentModel.slug
    );
    const relatedArticles = articles.filter(
      (a) =>
        a.relatedMake?.toLowerCase() === currentMake.name.toLowerCase() ||
        a.relatedModel?.toLowerCase() === currentModel.name.toLowerCase()
    );

    return (
      <div className="w-full px-4 py-10 sm:px-8 lg:px-12 xl:px-16">
        <div className="flex items-center gap-2 text-xs text-muted">
          <Link to="/discover" className="hover:text-ember">
            Discover
          </Link>
          <span>/</span>
          <Link to={`/discover/${currentMake.slug}`} className="hover:text-ember">
            {currentMake.name}
          </Link>
          <span>/</span>
          <span className="font-medium text-ink">{currentModel.name}</span>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-8 border-b border-muted/15 pb-10 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <p className="font-mono text-xs font-medium text-ember">
              {currentMake.name} · {currentModel.bodyType} · Intro {currentModel.introductionYear}
            </p>
            <h1 className="mt-3 text-4xl font-bold text-ink sm:text-5xl">
              {currentMake.name} {currentModel.name}
            </h1>
            <p className="mt-4 text-base leading-relaxed text-muted">
              {currentModel.overview}
            </p>
            <div className="mt-6 rounded-sm border border-muted/15 bg-surface p-5">
              <p className="font-mono text-xs font-medium text-ink">
                Nigerian Ownership &amp; Sourcing Notes
              </p>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                {currentModel.nigeriaNotes}
              </p>
            </div>
          </div>

          <div className="aspect-[16/10] overflow-hidden rounded-sm border border-muted/15 bg-[#111214] lg:col-span-6">
            <ResilientImage
              src={currentModel.heroImage}
              alt={`${currentMake.name} ${currentModel.name}`}
              className="h-full w-full object-cover"
            />
          </div>
        </div>

        {currentMake.slug === 'porsche' && currentModel.slug === '911' && (
          <div className="-mx-4 mt-10 sm:-mx-8 lg:-mx-12 xl:-mx-16">
            <ShowroomOrbitViewer />
          </div>
        )}

        {/* Generations & Variants */}
        <section className="mt-12 space-y-10">
          <div>
            <h2 className="text-3xl font-semibold text-ink">
              Generations &amp; Technical Variants
            </h2>
            <p className="mt-1 text-xs text-muted">
              Reference model architecture and factory specifications (distinct from individual marketplace listings).
            </p>
          </div>

          {currentModel.generations.map((gen) => (
            <div
              key={gen.id}
              className="rounded-sm border border-muted/15 bg-surface p-6"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-muted/15 pb-4">
                <div>
                  <h3 className="text-xl font-semibold text-ink">{gen.generationName}</h3>
                  <p className="mt-1 text-xs text-muted">{gen.summary}</p>
                </div>
                <span className="font-mono text-xs text-ember">
                  {gen.generationCode} · {gen.startYear}–{gen.endYear ?? 'Present'}
                </span>
              </div>

              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[680px] text-left text-xs">
                  <thead>
                    <tr className="border-b border-muted/15 text-muted">
                      <th className="py-2.5 pr-4 font-medium">Variant</th>
                      <th className="py-2.5 pr-4 font-medium">Engine</th>
                      <th className="py-2.5 pr-4 font-medium">Output</th>
                      <th className="py-2.5 pr-4 font-medium">Transmission</th>
                      <th className="py-2.5 pr-4 font-medium">0–100 km/h</th>
                      <th className="py-2.5 font-medium">Top Speed</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-muted/10 text-ink">
                    {gen.variants.map((v) => (
                      <tr key={v.id}>
                        <td className="py-3 pr-4 font-semibold">{v.name}</td>
                        <td className="py-3 pr-4 text-muted">{v.engine}</td>
                        <td className="py-3 pr-4 tabular-nums">{v.horsepower}</td>
                        <td className="py-3 pr-4 text-muted">{v.transmission}</td>
                        <td className="py-3 pr-4 font-mono tabular-nums text-ember">{v.zeroTo100}</td>
                        <td className="py-3 font-mono tabular-nums">{v.topSpeed}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </section>

        {/* Related Marketplace Listings */}
        <section className="mt-14 border-t border-muted/15 pt-10">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-semibold text-ink">
              Available {currentMake.name} {currentModel.name} Listings in Nigeria
            </h2>
            <Link
              to={`/cars?make=${encodeURIComponent(currentMake.name)}`}
              className="text-xs font-medium text-ember hover:underline"
            >
              Browse All {currentMake.name}
            </Link>
          </div>
          {relatedListings.length === 0 ? (
            <p className="mt-4 text-sm text-muted">
              No active {currentMake.name} {currentModel.name} listings are published right now.
            </p>
          ) : (
            <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-3">
              {relatedListings.map((item) => (
                <VehicleCard key={item.id} listing={item} />
              ))}
            </div>
          )}
        </section>

        {/* Related Journal Stories */}
        {relatedArticles.length > 0 && (
          <section className="mt-12 border-t border-muted/15 pt-10">
            <h2 className="text-2xl font-semibold text-ink">Related Editorial</h2>
            <div className="mt-5 grid grid-cols-1 gap-6 md:grid-cols-2">
              {relatedArticles.map((art) => (
                <Link
                  key={art.id}
                  to={`/journal/${art.slug}`}
                  className="rounded-sm border border-muted/15 bg-surface p-5 transition-colors hover:border-ember/50"
                >
                  <p className="text-xs font-medium text-ember">{art.category}</p>
                  <h3 className="mt-1.5 text-lg font-semibold text-ink">{art.title}</h3>
                  <p className="mt-2 text-xs text-muted">{art.excerpt}</p>
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
    );
  }

  // 2. Manufacturer Detail View (/discover/:make)
  if (make) {
    if (!currentMake) {
      return (
        <div className="w-full px-4 py-20 text-center sm:px-8 lg:px-12 xl:px-16">
          <h1 className="text-3xl font-semibold text-ink">Manufacturer not found</h1>
          <Link
            to="/discover"
            className="mt-6 inline-flex h-11 items-center rounded-sm bg-ember px-5 text-xs font-semibold text-white hover:bg-ember-hover"
          >
            Back to Directory
          </Link>
        </div>
      );
    }

    const brandListings = listings.filter((l) => l.makeSlug === currentMake.slug);

    return (
      <div className="w-full px-4 py-10 sm:px-8 lg:px-12 xl:px-16">
        <Link
          to="/discover"
          className="inline-flex items-center gap-2 text-xs font-medium text-muted hover:text-ember"
        >
          <ArrowLeft className="h-4 w-4" />
          All Manufacturers
        </Link>

        <div className="mt-6 border-b border-muted/15 pb-8">
          <p className="font-mono text-xs font-medium text-ember">
            {currentMake.countryOfOrigin} · Est. {currentMake.foundedYear}
          </p>
          <h1 className="mt-2 text-4xl font-bold text-ink sm:text-5xl">
            {currentMake.name}
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted">
            {currentMake.description}
          </p>
        </div>

        <section className="mt-10">
          <h2 className="text-2xl font-semibold text-ink">Catalogue Models</h2>
          {modelsForMake.length === 0 ? (
            <div className="mt-6 rounded-sm border border-muted/15 bg-surface p-6 text-sm text-muted">
              Key models in this marque: {currentMake.featuredMakesLine}. Detailed specification sheets are being expanded for the Nigerian catalogue.
            </div>
          ) : (
            <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {modelsForMake.map((m) => (
                <Link
                  key={m.id}
                  to={`/discover/${currentMake.slug}/${m.slug}`}
                  className="group overflow-hidden rounded-sm border border-muted/15 bg-surface transition-colors hover:border-ember/50"
                >
                  <div className="aspect-[4/3] w-full overflow-hidden bg-[#111214]">
                    <ResilientImage
                      src={m.heroImage}
                      alt={`${currentMake.name} ${m.name}`}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                    />
                  </div>
                  <div className="p-5">
                    <p className="text-xs font-medium text-ember">
                      {m.category} · {m.bodyType}
                    </p>
                    <h3 className="mt-1 text-xl font-semibold text-ink">
                      {currentMake.name} {m.name}
                    </h3>
                    <p className="mt-2 line-clamp-2 text-xs text-muted">{m.overview}</p>
                    <p className="mt-4 text-xs font-medium text-ink transition-colors group-hover:text-ember">
                      View Generations &amp; Specs →
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>

        {brandListings.length > 0 && (
          <section className="mt-14 border-t border-muted/15 pt-10">
            <h2 className="text-2xl font-semibold text-ink">
              Active {currentMake.name} Marketplace Listings
            </h2>
            <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-3">
              {brandListings.map((item) => (
                <VehicleCard key={item.id} listing={item} />
              ))}
            </div>
          </section>
        )}
      </div>
    );
  }

  // 3. Manufacturer Directory (/discover)
  return (
    <div className="w-full px-4 py-12 sm:px-8 lg:px-12 xl:px-16">
      <div className="border-b border-muted/15 pb-8">
        <p className="font-mono text-xs font-medium text-ember">
          Discovery Catalogue · 15 Marques
        </p>
        <h1 className="mt-2 text-4xl font-bold tracking-tight text-ink">
          Manufacturers, Models &amp; Generations
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-muted">
          Research marque heritage, generation codes, powertrain variants, and Nigerian ownership context before contacting a seller.
        </p>
      </div>

      <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {CATALOGUE_MANUFACTURERS.map((brand) => {
          const modelCount = CATALOGUE_MODELS.filter(
            (m) => m.manufacturerSlug === brand.slug
          ).length;
          return (
            <Link
              key={brand.id}
              to={`/discover/${brand.slug}`}
              className="group flex flex-col justify-between rounded-sm border border-muted/15 bg-surface p-6 transition-colors hover:border-ember/50"
            >
              <div>
                <div className="flex items-center justify-between text-xs text-muted">
                  <span>{brand.countryOfOrigin}</span>
                  <span className="tabular-nums">Est. {brand.foundedYear}</span>
                </div>
                <h2 className="mt-2 text-2xl font-semibold text-ink transition-colors group-hover:text-ember">
                  {brand.name}
                </h2>
                <p className="mt-2 text-xs leading-relaxed text-muted">{brand.description}</p>
              </div>
              <div className="mt-6 flex items-center justify-between border-t border-muted/15 pt-4 text-xs">
                <span className="text-muted">{brand.featuredMakesLine}</span>
                <span className="inline-flex items-center gap-1 font-medium text-ink group-hover:text-ember whitespace-nowrap">
                  {modelCount > 0 ? `${modelCount} profiled` : 'Explore'}
                  <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </div>
            </Link>
          );
        })}
      </div>

      <div className="-mx-4 mt-16 sm:-mx-8 lg:-mx-12 xl:-mx-16">
        <ShowroomOrbitViewer />
      </div>
    </div>
  );
}
