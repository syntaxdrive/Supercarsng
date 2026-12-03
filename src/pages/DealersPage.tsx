import { useEffect, useMemo, useState } from 'react';
import { MapPin, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ResilientImage } from '../components/vehicles/ResilientImage';
import { getSiteOrigin, usePageSeo } from '../lib/seo';
import { fetchPublishedListings, fetchVerifiedDealers } from '../services/marketplaceService';
import type { Dealer, VehicleListing } from '../types/supercars';

export function DealersPage() {
  const [dealers, setDealers] = useState<Dealer[]>([]);
  const [listings, setListings] = useState<VehicleListing[]>([]);
  const [stateFilter, setStateFilter] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const [d, l] = await Promise.all([fetchVerifiedDealers(), fetchPublishedListings()]);
        if (!active) return;
        setDealers(d);
        setListings(l);
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, []);

  const states = useMemo(
    () => Array.from(new Set(dealers.map((d) => d.state))).sort(),
    [dealers]
  );

  const visibleDealers = useMemo(
    () => (stateFilter ? dealers.filter((d) => d.state === stateFilter) : dealers),
    [dealers, stateFilter]
  );

  const dealersJsonLd = useMemo(() => {
    const origin = getSiteOrigin();
    return {
      '@type': 'CollectionPage',
      name: 'Verified Luxury Car Dealerships in Nigeria | Supercars.ng',
      url: `${origin}/dealers`,
      mainEntity: {
        '@type': 'ItemList',
        itemListElement: visibleDealers.map((d, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          item: {
            '@type': 'AutoDealer',
            name: d.businessName,
            url: `${origin}/dealers/${d.slug}`,
            address: {
              '@type': 'PostalAddress',
              streetAddress: d.address || d.city,
              addressLocality: d.city,
              addressRegion: d.state,
              addressCountry: 'NG',
            },
          },
        })),
      },
    };
  }, [visibleDealers]);

  usePageSeo({
    title: 'Verified Luxury Car Dealerships in Nigeria | Supercars.ng',
    description:
      'Explore verified exotic and luxury car dealerships across Lagos and Abuja with CAC-reviewed showroom credentials and live NGN inventory.',
    canonicalPath: '/dealers',
    ogImage: '/og-cover.jpg',
    jsonLd: dealersJsonLd,
  });

  return (
    <div className="w-full px-4 py-12 sm:px-8 lg:px-12 xl:px-16">
      <div className="flex flex-col justify-between gap-6 border-b border-muted/15 pb-8 md:flex-row md:items-end">
        <div>
          <p className="font-mono text-xs font-medium text-ember">
            Dealership Directory
          </p>
          <h1 className="mt-2 text-4xl font-bold tracking-tight text-ink">
            Verified Nigerian Dealerships
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-muted">
            Every listed dealership has submitted business documentation and showroom details reviewed by Supercars.ng.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <select
            value={stateFilter}
            onChange={(e) => setStateFilter(e.target.value)}
            aria-label="Filter dealerships by state"
            className="h-11 rounded-sm border border-muted/25 bg-surface px-3.5 text-sm text-ink"
          >
            <option value="">All Locations</option>
            {states.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
          <Link
            to="/dealer/dashboard"
            className="inline-flex h-11 items-center rounded-sm bg-ember px-4 text-xs font-semibold text-white hover:bg-ember-hover whitespace-nowrap"
          >
            Apply as Dealer
          </Link>
        </div>
      </div>

      {loading ? (
        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-72 animate-pulse rounded-sm bg-surface" />
          ))}
        </div>
      ) : (
        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2">
          {visibleDealers.map((dealer) => {
            const count = listings.filter((l) => l.dealerId === dealer.id).length;
            return (
              <Link
                key={dealer.id}
                to={`/dealers/${dealer.slug}`}
                className="group flex flex-col overflow-hidden rounded-sm border border-muted/15 bg-surface transition-colors hover:border-ember/50"
              >
                <div className="aspect-[16/9] w-full overflow-hidden bg-[#111214]">
                  <ResilientImage
                    src={dealer.coverImageUrl}
                    alt={dealer.businessName}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                  />
                </div>
                <div className="flex flex-1 flex-col justify-between p-6">
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs text-muted">
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5 text-ember" />
                        {dealer.city}, {dealer.state}
                      </span>
                      <span className="inline-flex items-center gap-1 font-medium text-ink">
                        <ShieldCheck className="h-3.5 w-3.5 text-ember" />
                        Verified Showroom
                      </span>
                    </div>
                    <h2 className="mt-2 text-2xl font-semibold text-ink group-hover:text-ember transition-colors">
                      {dealer.businessName}
                    </h2>
                    <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-muted">
                      {dealer.description}
                    </p>
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-muted/15 pt-4 text-xs text-muted">
                    <span className="tabular-nums">
                      {count} active {count === 1 ? 'listing' : 'listings'}
                    </span>
                    <span className="font-medium text-ink group-hover:text-ember">View Showroom →</span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
