import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, CheckCircle2, Globe, MapPin, MessageCircle, Phone, ShieldCheck } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { ResilientImage } from '../components/vehicles/ResilientImage';
import { VehicleCard } from '../components/vehicles/VehicleCard';
import { useAuth } from '../context/AuthContext';
import { buildWhatsappUrl } from '../lib/format';
import { getSiteOrigin, resolveAbsoluteSeoUrl, usePageSeo } from '../lib/seo';
import {
  fetchPublishedListings,
  fetchVerifiedDealers,
  submitBuyerEnquiry,
} from '../services/marketplaceService';
import type { Dealer, VehicleListing } from '../types/supercars';

export function DealerDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { user } = useAuth();
  const [dealers, setDealers] = useState<Dealer[]>([]);
  const [listings, setListings] = useState<VehicleListing[]>([]);
  const [loading, setLoading] = useState(true);

  const [buyerName, setBuyerName] = useState(user?.displayName || '');
  const [buyerPhone, setBuyerPhone] = useState('');
  const [buyerEmail, setBuyerEmail] = useState(user?.email || '');
  const [message, setMessage] = useState('');
  const [sent, setSent] = useState(false);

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
  }, [slug]);

  const dealer = useMemo(() => dealers.find((d) => d.slug === slug), [dealers, slug]);
  const dealerInventory = useMemo(
    () => (dealer ? listings.filter((l) => l.dealerId === dealer.id) : []),
    [dealer, listings]
  );

  const dealerJsonLd = useMemo(() => {
    if (!dealer) return undefined;
    const origin = getSiteOrigin();
    const dealerUrl = `${origin}/dealers/${dealer.slug}`;
    return [
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: origin },
          { '@type': 'ListItem', position: 2, name: 'Dealerships', item: `${origin}/dealers` },
          { '@type': 'ListItem', position: 3, name: dealer.businessName, item: dealerUrl },
        ],
      },
      {
        '@type': 'AutoDealer',
        name: dealer.businessName,
        description: dealer.description,
        url: dealerUrl,
        image: resolveAbsoluteSeoUrl(dealer.coverImageUrl),
        telephone: dealer.phone || undefined,
        address: {
          '@type': 'PostalAddress',
          streetAddress: dealer.address || dealer.city,
          addressLocality: dealer.city,
          addressRegion: dealer.state,
          addressCountry: 'NG',
        },
      },
    ];
  }, [dealer]);

  usePageSeo({
    title: dealer
      ? `${dealer.businessName} · ${dealer.city}, ${dealer.state} | Supercars.ng`
      : 'Dealership Profile | Supercars.ng',
    description: dealer
      ? `${dealer.businessName} in ${dealer.city}, ${dealer.state}. ${dealer.description}`
      : 'Verified luxury and exotic vehicle dealership directory on Supercars.ng.',
    canonicalPath: dealer ? `/dealers/${dealer.slug}` : undefined,
    ogImage: dealer?.coverImageUrl,
    noIndex: !loading && !dealer,
    jsonLd: dealerJsonLd,
  });

  if (loading) {
    return (
      <div className="w-full px-4 py-16 sm:px-8 lg:px-12 xl:px-16">
        <div className="h-96 animate-pulse rounded-sm bg-surface" />
      </div>
    );
  }

  if (!dealer) {
    return (
      <div className="w-full px-4 py-20 text-center sm:px-8 lg:px-12 xl:px-16">
        <h1 className="text-3xl font-semibold text-ink">Dealership not found</h1>
        <Link
          to="/dealers"
          className="mt-6 inline-flex h-11 items-center rounded-sm bg-ember px-5 text-xs font-semibold text-white"
        >
          Back to Dealership Directory
        </Link>
      </div>
    );
  }

  const whatsappUrl = buildWhatsappUrl(
    dealer.whatsapp,
    `Hello ${dealer.businessName}, I am reaching out via Supercars.ng.`
  );

  const handleEnquiry = async (e: React.FormEvent) => {
    e.preventDefault();
    await submitBuyerEnquiry({
      dealerId: dealer.id,
      sellerId: dealer.ownerId,
      buyerUid: user?.uid || '',
      buyerName,
      buyerPhone,
      buyerEmail,
      message,
      preferredContact: 'whatsapp',
    });
    setSent(true);
  };

  return (
    <div className="w-full px-4 py-10 sm:px-8 lg:px-12 xl:px-16">
      <Link
        to="/dealers"
        className="inline-flex items-center gap-2 text-xs font-medium text-muted hover:text-ember"
      >
        <ArrowLeft className="h-4 w-4" />
        All Dealerships
      </Link>

      <div className="mt-6 grid grid-cols-1 gap-8 rounded-sm border border-muted/15 bg-surface lg:grid-cols-12">
        <div className="aspect-[16/10] w-full overflow-hidden bg-[#111214] lg:col-span-6 lg:aspect-auto">
          <ResilientImage
            src={dealer.coverImageUrl}
            alt={dealer.businessName}
            className="h-full w-full object-cover"
          />
        </div>
        <div className="flex flex-col justify-between p-7 lg:col-span-6">
          <div>
            <div className="flex items-center gap-3 text-xs text-muted">
              <span className="inline-flex items-center gap-1 font-medium text-ink">
                <ShieldCheck className="h-4 w-4 text-ember" />
                Verified Dealership
              </span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5 text-ember" />
                {dealer.city}, {dealer.state}
              </span>
            </div>

            <h1 className="mt-3 text-4xl font-semibold text-ink">{dealer.businessName}</h1>
            <p className="mt-4 text-sm leading-relaxed text-muted">{dealer.description}</p>

            <div className="mt-6 space-y-2 border-t border-muted/15 pt-4 text-xs text-muted">
              {dealer.address && <p>Showroom: {dealer.address}</p>}
              {dealer.phone && (
                <p className="inline-flex items-center gap-2">
                  <Phone className="h-3.5 w-3.5 text-ember" />
                  {dealer.phone}
                </p>
              )}
              {dealer.website && (
                <p>
                  <a
                    href={dealer.website}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 text-ink underline decoration-ember underline-offset-4 hover:text-ember"
                  >
                    <Globe className="h-3.5 w-3.5" />
                    {dealer.website}
                  </a>
                </p>
              )}
            </div>
          </div>

          {whatsappUrl && (
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noreferrer"
              className="mt-6 inline-flex h-11 items-center justify-center gap-2 rounded-sm bg-ember px-5 text-xs font-semibold text-white hover:bg-ember-hover"
            >
              <MessageCircle className="h-4 w-4" />
              Message Showroom on WhatsApp
            </a>
          )}
        </div>
      </div>

      {/* Active Inventory */}
      <section className="mt-14">
        <div className="border-b border-muted/15 pb-4">
          <h2 className="text-2xl font-semibold text-ink">
            Active Showroom Inventory ({dealerInventory.length})
          </h2>
        </div>

        {dealerInventory.length === 0 ? (
          <p className="mt-6 text-sm text-muted">
            No public vehicles currently listed under this showroom.
          </p>
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {dealerInventory.map((item) => (
              <VehicleCard key={item.id} listing={item} />
            ))}
          </div>
        )}
      </section>

      {/* General Showroom Enquiry */}
      <section className="mt-16 max-w-xl rounded-sm border border-muted/15 bg-surface p-6">
        <h2 className="text-xl font-semibold text-ink">
          Contact {dealer.businessName}
        </h2>
        <p className="mt-1 text-xs text-muted">
          Arrange a private showroom appointment or request bespoke sourcing.
        </p>

        {sent ? (
          <div className="mt-4 flex items-center gap-2 text-sm text-ink">
            <CheckCircle2 className="h-4 w-4 text-ember" />
            Enquiry sent directly to {dealer.businessName}.
          </div>
        ) : (
          <form onSubmit={handleEnquiry} className="mt-4 space-y-3">
            <input
              type="text"
              required
              value={buyerName}
              onChange={(e) => setBuyerName(e.target.value)}
              placeholder="Your full name"
              className="h-11 w-full rounded-sm border border-muted/25 bg-canvas px-3.5 text-sm text-ink focus:border-ember focus:outline-none"
            />
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <input
                type="tel"
                required
                value={buyerPhone}
                onChange={(e) => setBuyerPhone(e.target.value)}
                placeholder="Phone / WhatsApp"
                className="h-11 w-full rounded-sm border border-muted/25 bg-canvas px-3.5 text-sm text-ink focus:border-ember focus:outline-none"
              />
              <input
                type="email"
                required
                value={buyerEmail}
                onChange={(e) => setBuyerEmail(e.target.value)}
                placeholder="Email"
                className="h-11 w-full rounded-sm border border-muted/25 bg-canvas px-3.5 text-sm text-ink focus:border-ember focus:outline-none"
              />
            </div>
            <textarea
              required
              rows={3}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Tell the showroom what model or appointment window you are seeking..."
              className="w-full rounded-sm border border-muted/25 bg-canvas p-3.5 text-sm text-ink focus:border-ember focus:outline-none"
            />
            <button
              type="submit"
              className="h-11 w-full rounded-sm bg-ember text-xs font-semibold text-white hover:bg-ember-hover"
            >
              Send Showroom Enquiry
            </button>
          </form>
        )}
      </section>
    </div>
  );
}
