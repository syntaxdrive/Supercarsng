import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  Check,
  CheckCircle2,
  Flag,
  MessageCircle,
  Share2,
  ShieldCheck,
} from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { ResilientImage } from '../components/vehicles/ResilientImage';
import { Vehicle360Viewer } from '../components/vehicles/Vehicle360Viewer';
import { VehicleCard } from '../components/vehicles/VehicleCard';
import { useAuth } from '../context/AuthContext';
import {
  buildWhatsappUrl,
  formatAskingPrice,
  formatAvailabilityLabel,
  formatConditionLabel,
  formatDateDisplay,
  formatMileage,
  formatVerificationLabel,
} from '../lib/format';
import { buildSocialShareUrls, getSiteOrigin, resolveAbsoluteSeoUrl, usePageSeo } from '../lib/seo';
import {
  fetchPublishedArticles,
  fetchPublishedListings,
  fetchVerificationRecordsForListing,
  fetchVerifiedDealers,
  submitBuyerEnquiry,
  submitSuspiciousListingReport,
} from '../services/marketplaceService';
import type {
  Article,
  Dealer,
  VehicleListing,
  VerificationRecord,
} from '../types/supercars';

export function VehicleDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { user, savedListingIds, toggleSaveListing } = useAuth();

  const [allListings, setAllListings] = useState<VehicleListing[]>([]);
  const [dealers, setDealers] = useState<Dealer[]>([]);
  const [articles, setArticles] = useState<Article[]>([]);
  const [verifications, setVerifications] = useState<VerificationRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [mediaTab, setMediaTab] = useState<'360' | 'gallery'>('360');
  const [copiedLink, setCopiedLink] = useState(false);

  // Enquiry state
  const [buyerName, setBuyerName] = useState(user?.displayName || '');
  const [buyerPhone, setBuyerPhone] = useState('');
  const [buyerEmail, setBuyerEmail] = useState(user?.email || '');
  const [preferredContact, setPreferredContact] = useState<'whatsapp' | 'phone' | 'email'>('whatsapp');
  const [message, setMessage] = useState('');
  const [enquiryState, setEnquiryState] = useState<'idle' | 'submitting' | 'sent' | 'error'>('idle');

  // Report modal state
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState<
    'misleading_price' | 'fake_photos' | 'already_sold' | 'suspected_fraud' | 'other'
  >('misleading_price');
  const [reportDetails, setReportDetails] = useState('');
  const [reportEmail, setReportEmail] = useState('');
  const [reportSent, setReportSent] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const [listingsData, dealersData, articlesData] = await Promise.all([
          fetchPublishedListings(),
          fetchVerifiedDealers(),
          fetchPublishedArticles(),
        ]);
        if (!active) return;
        setAllListings(listingsData);
        setDealers(dealersData);
        setArticles(articlesData);
        const match = listingsData.find((l) => l.slug === slug);
        if (match) {
          const recs = await fetchVerificationRecordsForListing(match.id);
          if (active) setVerifications(recs);
          setMessage(
            `Hello, I am interested in your ${match.year} ${match.make} ${match.model} listed on Supercars.ng.`
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    setActiveImageIndex(0);
    setMediaTab('360');
    setEnquiryState('idle');
    setReportOpen(false);
    setReportSent(false);
    return () => {
      active = false;
    };
  }, [slug]);

  const listing = useMemo(
    () => allListings.find((item) => item.slug === slug),
    [allListings, slug]
  );

  const dealer = useMemo(
    () => dealers.find((d) => d.id === listing?.dealerId),
    [dealers, listing]
  );

  const similarListings = useMemo(() => {
    if (!listing) return [];
    return allListings
      .filter((l) => l.id !== listing.id && (l.category === listing.category || l.make === listing.make))
      .slice(0, 3);
  }, [allListings, listing]);

  const relatedArticles = useMemo(() => {
    if (!listing) return [];
    return articles
      .filter((a) => a.relatedMake === listing.make || a.category === 'Buying guides')
      .slice(0, 2);
  }, [articles, listing]);

  const vehicleJsonLd = useMemo(() => {
    if (!listing) return undefined;
    const origin = getSiteOrigin();
    const vehicleUrl = `${origin}/cars/${listing.slug}`;
    const availabilitySchema =
      listing.availabilityStatus === 'sold'
        ? 'https://schema.org/SoldOut'
        : listing.availabilityStatus === 'reserved'
        ? 'https://schema.org/LimitedAvailability'
        : 'https://schema.org/InStock';

    const offer: Record<string, unknown> = {
      '@type': 'Offer',
      url: vehicleUrl,
      priceCurrency: listing.currency || 'NGN',
      availability: availabilitySchema,
      itemCondition:
        listing.condition === 'brand_new'
          ? 'https://schema.org/NewCondition'
          : 'https://schema.org/UsedCondition',
      seller: {
        '@type': dealer ? 'AutoDealer' : 'Person',
        name: dealer?.businessName || listing.sellerName,
      },
    };
    if (listing.priceType !== 'price_on_request' && listing.price > 0) {
      offer.price = listing.price;
    }

    return [
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: origin },
          { '@type': 'ListItem', position: 2, name: 'Marketplace', item: `${origin}/cars` },
          { '@type': 'ListItem', position: 3, name: listing.title, item: vehicleUrl },
        ],
      },
      {
        '@type': 'Vehicle',
        name: listing.title,
        description: listing.description,
        image: resolveAbsoluteSeoUrl(listing.imageUrls?.[0]),
        url: vehicleUrl,
        brand: { '@type': 'Brand', name: listing.make },
        model: listing.model,
        vehicleModelDate: String(listing.year),
        bodyType: listing.bodyType,
        vehicleTransmission: listing.transmission,
        fuelType: listing.fuelType,
        mileageFromOdometer: {
          '@type': 'QuantitativeValue',
          value: listing.mileageKm,
          unitCode: 'KMT',
        },
        offers: offer,
      },
    ];
  }, [listing, dealer]);

  usePageSeo({
    title: listing
      ? `${listing.year} ${listing.make} ${listing.model} in ${listing.city} | Supercars.ng`
      : 'Vehicle Listing | Supercars.ng',
    description: listing
      ? `${listing.year} ${listing.make} ${listing.model} (${formatMileage(listing.mileageKm)}, ${formatConditionLabel(listing.condition)}) in ${listing.city}, ${listing.state}. ${listing.description}`
      : 'Explore verified luxury and exotic automobile specifications and seller inspection details on Supercars.ng.',
    canonicalPath: listing ? `/cars/${listing.slug}` : undefined,
    ogType: 'product',
    ogImage: listing?.imageUrls?.[0],
    ogImageAlt: listing
      ? `${listing.year} ${listing.make} ${listing.model} in ${listing.city}, ${listing.state}`
      : 'Verified vehicle on Supercars.ng',
    noIndex: !loading && !listing,
    jsonLd: vehicleJsonLd,
  });

  if (loading) {
    return (
      <div className="w-full px-4 py-16 sm:px-8 lg:px-12 xl:px-16">
        <div className="h-[520px] animate-pulse rounded-sm bg-surface" />
      </div>
    );
  }

  if (!listing) {
    return (
      <div className="w-full px-4 py-20 text-center sm:px-8 lg:px-12 xl:px-16">
        <h1 className="text-3xl font-semibold text-ink">Listing not found</h1>
        <p className="mt-2 text-sm text-muted">
          This vehicle may have been archived or removed from public view.
        </p>
        <Link
          to="/cars"
          className="mt-6 inline-flex h-11 items-center rounded-sm bg-ember px-5 text-xs font-semibold text-white hover:bg-ember-hover"
        >
          Return to Marketplace
        </Link>
      </div>
    );
  }

  const isSaved = savedListingIds.includes(listing.id);
  const whatsappUrl = buildWhatsappUrl(
    listing.sellerWhatsapp || dealer?.whatsapp,
    `Hello ${listing.sellerName}, I saw your ${listing.title} on Supercars.ng and would like to arrange a viewing.`
  );

  const handleEnquirySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setEnquiryState('submitting');
    try {
      await submitBuyerEnquiry({
        listingId: listing.id,
        listingTitle: listing.title,
        dealerId: listing.dealerId || '',
        sellerId: listing.sellerId,
        buyerUid: user?.uid || '',
        buyerName,
        buyerPhone,
        buyerEmail,
        message,
        preferredContact,
      });
      setEnquiryState('sent');
    } catch {
      setEnquiryState('error');
    }
  };

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await submitSuspiciousListingReport({
        listingId: listing.id,
        listingTitle: listing.title,
        reason: reportReason,
        details: reportDetails,
        reporterEmail: reportEmail,
      });
      setReportSent(true);
      setReportDetails('');
    } catch (error) {
      console.error('Report failed:', error);
    }
  };

  const specsRows = [
    ['Manufacturer', listing.make],
    ['Model', listing.model],
    ['Generation / Variant', [listing.generationName, listing.variantName].filter(Boolean).join(' · ') || 'Standard'],
    ['Engine', listing.engine || 'Not specified'],
    ['Horsepower', listing.horsepower || 'Not specified'],
    ['Torque', listing.torque || 'Not specified'],
    ['Transmission', listing.transmission],
    ['Drivetrain', listing.drivetrain || 'Not specified'],
    ['Fuel Type', listing.fuelType],
    ['0–100 km/h', listing.zeroTo100 || 'Not specified'],
    ['Top Speed', listing.topSpeed || 'Not specified'],
    ['Exterior / Interior', [listing.exteriorColor, listing.interiorColor].filter(Boolean).join(' / ') || 'Not specified'],
  ];

  const has360Tour =
    (listing.walkaroundFrames?.length || 0) > 0 || (listing.cabinFrames?.length || 0) > 0;

  return (
    <div className="w-full px-4 py-10 sm:px-8 lg:px-12 xl:px-16">
      <div className="mb-6 flex items-center justify-between gap-4">
        <Link
          to="/cars"
          className="inline-flex items-center gap-2 text-xs font-medium text-muted hover:text-ember"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Marketplace
        </Link>
        <div className="flex flex-wrap items-center gap-2.5">
          {(() => {
            const shareUrl = `${getSiteOrigin()}/cars/${listing.slug}`;
            const shareUrls = buildSocialShareUrls({
              url: shareUrl,
              title: `${listing.title} (${listing.city})`,
              summary: `${formatAskingPrice(listing.price, listing.currency, listing.priceType)} on Supercars.ng`,
            });
            return (
              <>
                <a
                  href={shareUrls.whatsapp}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-10 items-center gap-1.5 rounded-sm border border-muted/25 bg-surface px-3 text-xs font-medium text-ink transition-colors hover:border-ember hover:text-ember whitespace-nowrap"
                >
                  WhatsApp
                </a>
                <a
                  href={shareUrls.x}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-10 items-center gap-1.5 rounded-sm border border-muted/25 bg-surface px-3 text-xs font-medium text-ink transition-colors hover:border-ember hover:text-ember whitespace-nowrap"
                >
                  Post on X
                </a>
                <button
                  type="button"
                  onClick={() => {
                    void navigator.clipboard.writeText(shareUrl).then(() => {
                      setCopiedLink(true);
                      setTimeout(() => setCopiedLink(false), 2200);
                    });
                  }}
                  className="inline-flex h-10 items-center gap-1.5 rounded-sm border border-muted/25 bg-surface px-3 text-xs font-medium text-ink transition-colors hover:border-ember hover:text-ember whitespace-nowrap"
                >
                  {copiedLink ? (
                    <Check className="h-3.5 w-3.5 text-ember" />
                  ) : (
                    <Share2 className="h-3.5 w-3.5" />
                  )}
                  {copiedLink ? 'Copied' : 'Copy Link'}
                </button>
              </>
            );
          })()}
          <button
            type="button"
            onClick={() => void toggleSaveListing(listing.id)}
            className="inline-flex h-10 items-center gap-2 rounded-sm border border-muted/25 bg-surface px-3.5 text-xs font-medium text-ink hover:border-ember whitespace-nowrap"
          >
            <Bookmark
              className="h-3.5 w-3.5"
              fill={isSaved ? '#FF5722' : 'none'}
              stroke={isSaved ? '#FF5722' : 'currentColor'}
            />
            {isSaved ? 'Saved' : 'Save Vehicle'}
          </button>
          <button
            type="button"
            onClick={() => setReportOpen(true)}
            className="inline-flex h-10 items-center gap-1.5 rounded-sm border border-muted/20 px-3 text-xs text-muted hover:border-ember hover:text-ember whitespace-nowrap"
          >
            <Flag className="h-3.5 w-3.5" />
            Report
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
        {/* Left: 360° Walkaround + Gallery, Overview, Specs, Auditable Verification */}
        <div className="space-y-10 lg:col-span-7">
          <div className="space-y-4">
            {has360Tour && (
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-muted/15 pb-3">
                <div className="inline-flex rounded-sm border border-muted/20 bg-surface p-1">
                  <button
                    type="button"
                    onClick={() => setMediaTab('360')}
                    className={`h-9 rounded-sm px-4 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      mediaTab === '360'
                        ? 'bg-ember text-white'
                        : 'text-muted hover:text-ink'
                    }`}
                  >
                    360° Interactive View
                  </button>
                  <button
                    type="button"
                    onClick={() => setMediaTab('gallery')}
                    className={`h-9 rounded-sm px-4 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      mediaTab === 'gallery'
                        ? 'bg-ember text-white'
                        : 'text-muted hover:text-ink'
                    }`}
                  >
                    Gallery Photos ({listing.imageUrls?.length || 0})
                  </button>
                </div>
                <span className="font-mono text-[11px] text-muted">
                  Seller Recorded Walkaround · Interactive Control
                </span>
              </div>
            )}

            {has360Tour && mediaTab === '360' ? (
              <Vehicle360Viewer
                title={listing.title}
                exteriorFrames={listing.walkaroundFrames}
                cabinFrames={listing.cabinFrames}
              />
            ) : (
              <div>
                <div className="aspect-[4/3] w-full overflow-hidden rounded-sm border border-muted/15 bg-surface">
                  <ResilientImage
                    src={listing.imageUrls?.[activeImageIndex] || listing.imageUrls?.[0]}
                    alt={listing.title}
                    className="h-full w-full object-cover"
                  />
                </div>

                {listing.imageUrls && listing.imageUrls.length > 1 && (
                  <div className="mt-3 grid grid-cols-4 gap-3 sm:grid-cols-6">
                    {listing.imageUrls.map((url, idx) => (
                      <button
                        key={`${url}-${idx}`}
                        type="button"
                        onClick={() => setActiveImageIndex(idx)}
                        className={`aspect-[4/3] overflow-hidden rounded-sm border transition-opacity ${
                          activeImageIndex === idx
                            ? 'border-ember opacity-100'
                            : 'border-muted/20 opacity-60 hover:opacity-100'
                        }`}
                      >
                        <ResilientImage src={url} alt={`${listing.title} view ${idx + 1}`} />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          <section className="border-t border-muted/15 pt-8">
            <h2 className="text-2xl font-semibold text-ink">Vehicle Description</h2>
            <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-muted">
              {listing.description}
            </p>
            <div className="mt-4">
              <Link
                to={`/discover/${listing.makeSlug}/${listing.modelSlug}`}
                className="text-xs font-medium text-ink underline decoration-ember underline-offset-4 hover:text-ember"
              >
                Explore {listing.make} {listing.model} generations &amp; catalogue profile
              </Link>
            </div>
          </section>

          <section className="border-t border-muted/15 pt-8">
            <h2 className="text-2xl font-semibold text-ink">Technical Specifications</h2>
            <dl className="mt-5 divide-y divide-muted/15 border-y border-muted/15">
              {specsRows.map(([label, value]) => (
                <div key={label} className="grid grid-cols-2 gap-4 py-3 text-sm">
                  <dt className="text-muted">{label}</dt>
                  <dd className="text-right font-medium tabular-nums text-ink">{value}</dd>
                </div>
              ))}
            </dl>
          </section>

          {/* Auditable Verification Section */}
          <section className="border-t border-muted/15 pt-8">
            <div className="flex items-center justify-between gap-4">
              <h2 className="text-2xl font-semibold text-ink">
                Verification &amp; Checks Completed
              </h2>
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-ink">
                <ShieldCheck className="h-4 w-4 text-ember" />
                {verifications.length} {verifications.length === 1 ? 'Check' : 'Checks'} Recorded
              </span>
            </div>
            <p className="mt-2 text-xs text-muted">
              Supercars.ng reports only explicit, evidence-referenced checks recorded by our verification desk.
            </p>

            {verifications.length === 0 ? (
              <div className="mt-5 rounded-sm border border-muted/15 bg-surface p-5 text-sm text-muted">
                Seller identity reviewed during listing moderation. Buyers are advised to inspect customs papers and commission an independent inspection prior to payment.
              </div>
            ) : (
              <div className="mt-5 space-y-3">
                {verifications.map((rec) => (
                  <div
                    key={rec.id}
                    className="rounded-sm border border-muted/15 bg-surface p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-2 text-sm font-medium text-ink">
                        <CheckCircle2 className="h-4 w-4 text-ember" />
                        {formatVerificationLabel(rec.verificationType)}
                      </span>
                      <span className="font-mono text-xs text-muted">
                        Ref: {rec.evidenceReference}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-muted">{rec.notes}</p>
                    <p className="mt-2 text-[11px] text-muted/75">
                      Recorded by {rec.verifiedBy} · {formatDateDisplay(rec.verifiedAt)}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Right Sticky Purchase & Enquiry Module */}
        <aside className="lg:col-span-5">
          <div className="sticky top-24 space-y-6">
            <div className="rounded-sm border border-muted/20 bg-surface p-6">
              <p className="font-mono text-xs font-medium text-ember">
                {listing.category} · {listing.city}, {listing.state}
              </p>
              <h1 className="mt-2 text-3xl font-bold leading-tight text-ink">
                {listing.title}
              </h1>

              <div className="mt-4 border-y border-muted/15 py-4">
                <p className="font-mono text-xs text-muted">Asking Price</p>
                <p className="mt-1 font-mono text-2xl font-medium tabular-nums text-ink">
                  {formatAskingPrice(listing.price, listing.currency, listing.priceType)}
                </p>
                <p className="mt-1 text-[11px] text-muted/85">
                  Seller asking price. Buyers arrange inspection and settlement directly with the seller.
                </p>
              </div>

              <div className="mt-4 grid grid-cols-3 gap-3 text-xs">
                <div>
                  <span className="block text-muted">Year</span>
                  <span className="mt-0.5 block font-medium tabular-nums text-ink">
                    {listing.year}
                  </span>
                </div>
                <div>
                  <span className="block text-muted">Mileage</span>
                  <span className="mt-0.5 block font-medium tabular-nums text-ink">
                    {formatMileage(listing.mileageKm)}
                  </span>
                </div>
                <div>
                  <span className="block text-muted">Condition</span>
                  <span className="mt-0.5 block font-medium text-ink">
                    {formatConditionLabel(listing.condition)}
                  </span>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-muted/15 pt-4 text-xs">
                <span className="text-muted">
                  Availability:{' '}
                  <strong className="font-semibold text-ink">
                    {formatAvailabilityLabel(listing.availabilityStatus)}
                  </strong>
                </span>
                {dealer ? (
                  <Link
                    to={`/dealers/${dealer.slug}`}
                    className="font-medium text-ink underline decoration-ember underline-offset-4 hover:text-ember"
                  >
                    {dealer.businessName}
                  </Link>
                ) : (
                  <span className="text-ink">{listing.sellerName}</span>
                )}
              </div>

              {whatsappUrl && (
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-5 inline-flex h-11 w-full items-center justify-center gap-2 rounded-sm border border-muted/35 bg-canvas px-4 text-sm font-medium text-ink transition-colors hover:border-ember hover:bg-ember hover:text-white"
                >
                  <MessageCircle className="h-4 w-4" />
                  Contact Seller via WhatsApp
                </a>
              )}
            </div>

            {/* Direct Enquiry Form (Public — no sign-in required) */}
            <div className="rounded-sm border border-muted/20 bg-surface p-6">
              <h2 className="text-xl font-semibold text-ink">Submit Qualified Enquiry</h2>
              <p className="mt-1 text-xs text-muted">
                No account required. Your enquiry goes directly to {listing.sellerName}.
              </p>

              {enquiryState === 'sent' ? (
                <div className="mt-5 rounded-sm border border-ember/40 bg-canvas p-5">
                  <div className="flex items-center gap-2 text-sm font-semibold text-ink">
                    <CheckCircle2 className="h-4 w-4 text-ember" />
                    Enquiry Delivered
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-muted">
                    {listing.sellerName} has received your request and will contact you via{' '}
                    {preferredContact}.
                  </p>
                </div>
              ) : (
                <form onSubmit={handleEnquirySubmit} className="mt-4 space-y-3">
                  <input
                    type="text"
                    required
                    minLength={2}
                    value={buyerName}
                    onChange={(e) => setBuyerName(e.target.value)}
                    placeholder="Full name"
                    className="h-11 w-full rounded-sm border border-muted/25 bg-canvas px-3.5 text-sm text-ink placeholder:text-muted/60 focus:border-ember focus:outline-none"
                  />
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <input
                      type="tel"
                      required
                      minLength={6}
                      value={buyerPhone}
                      onChange={(e) => setBuyerPhone(e.target.value)}
                      placeholder="Phone / WhatsApp (+234...)"
                      className="h-11 w-full rounded-sm border border-muted/25 bg-canvas px-3.5 text-sm text-ink placeholder:text-muted/60 focus:border-ember focus:outline-none"
                    />
                    <input
                      type="email"
                      required
                      value={buyerEmail}
                      onChange={(e) => setBuyerEmail(e.target.value)}
                      placeholder="Email address"
                      className="h-11 w-full rounded-sm border border-muted/25 bg-canvas px-3.5 text-sm text-ink placeholder:text-muted/60 focus:border-ember focus:outline-none"
                    />
                  </div>
                  <select
                    value={preferredContact}
                    onChange={(e) =>
                      setPreferredContact(e.target.value as 'whatsapp' | 'phone' | 'email')
                    }
                    aria-label="Preferred contact method"
                    className="h-11 w-full rounded-sm border border-muted/25 bg-canvas px-3.5 text-sm text-ink focus:border-ember focus:outline-none"
                  >
                    <option value="whatsapp">Prefer WhatsApp</option>
                    <option value="phone">Prefer Phone Call</option>
                    <option value="email">Prefer Email</option>
                  </select>
                  <textarea
                    required
                    minLength={5}
                    rows={3}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Ask about inspection availability, customs papers, or viewing schedule..."
                    className="w-full rounded-sm border border-muted/25 bg-canvas p-3.5 text-sm text-ink placeholder:text-muted/60 focus:border-ember focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={enquiryState === 'submitting'}
                    className="inline-flex h-11 w-full items-center justify-center rounded-sm bg-ember px-5 text-sm font-semibold text-white transition-colors hover:bg-ember-hover disabled:opacity-60"
                  >
                    {enquiryState === 'submitting' ? 'Sending Enquiry...' : 'Send Enquiry'}
                  </button>
                  {enquiryState === 'error' && (
                    <p className="text-xs text-red-500">
                      Could not submit enquiry. Check all fields and retry.
                    </p>
                  )}
                </form>
              )}
            </div>
          </div>
        </aside>
      </div>

      {/* Similar Vehicles & Editorial */}
      {(similarListings.length > 0 || relatedArticles.length > 0) && (
        <section className="mt-16 border-t border-muted/15 pt-12">
          {similarListings.length > 0 && (
            <div>
              <h2 className="text-2xl font-semibold text-ink">Similar Automobiles</h2>
              <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-3">
                {similarListings.map((item) => (
                  <VehicleCard key={item.id} listing={item} />
                ))}
              </div>
            </div>
          )}

          {relatedArticles.length > 0 && (
            <div className="mt-12 border-t border-muted/15 pt-10">
              <h2 className="text-2xl font-semibold text-ink">Relevant Editorial Guides</h2>
              <div className="mt-5 grid grid-cols-1 gap-6 md:grid-cols-2">
                {relatedArticles.map((art) => (
                  <Link
                    key={art.id}
                    to={`/journal/${art.slug}`}
                    className="rounded-sm border border-muted/15 bg-surface p-5 transition-colors hover:border-ember/50"
                  >
                    <p className="text-xs text-ember">
                      {art.category}
                      {art.seriesName ? ` · ${art.seriesName}` : ''}
                    </p>
                    <h3 className="mt-2 text-lg font-semibold text-ink">{art.title}</h3>
                    <p className="mt-2 text-xs text-muted">{art.excerpt}</p>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {/* Report Modal */}
      {reportOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-md rounded-sm border border-muted/25 bg-surface p-6">
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-semibold text-ink">Report Suspicious Listing</h3>
              <button
                type="button"
                onClick={() => setReportOpen(false)}
                className="text-xs text-muted hover:text-ink"
              >
                Close
              </button>
            </div>
            {reportSent ? (
              <div className="mt-4 space-y-3 text-sm text-muted">
                <p className="text-ink">
                  Thank you. Our moderation team has logged this report for review.
                </p>
                <button
                  type="button"
                  onClick={() => setReportOpen(false)}
                  className="h-10 rounded-sm bg-ember px-4 text-xs font-semibold text-white"
                >
                  Done
                </button>
              </div>
            ) : (
              <form onSubmit={handleReportSubmit} className="mt-4 space-y-3">
                <select
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value as typeof reportReason)}
                  className="h-10 w-full rounded-sm border border-muted/25 bg-canvas px-3 text-xs text-ink"
                >
                  <option value="misleading_price">Misleading or inaccurate pricing</option>
                  <option value="fake_photos">Unverified or misleading photos</option>
                  <option value="already_sold">Vehicle already sold</option>
                  <option value="suspected_fraud">Suspected misrepresentation</option>
                  <option value="other">Other issue</option>
                </select>
                <textarea
                  required
                  minLength={5}
                  rows={3}
                  value={reportDetails}
                  onChange={(e) => setReportDetails(e.target.value)}
                  placeholder="Describe the discrepancy or concern..."
                  className="w-full rounded-sm border border-muted/25 bg-canvas p-3 text-xs text-ink"
                />
                <input
                  type="email"
                  value={reportEmail}
                  onChange={(e) => setReportEmail(e.target.value)}
                  placeholder="Optional contact email"
                  className="h-10 w-full rounded-sm border border-muted/25 bg-canvas px-3 text-xs text-ink"
                />
                <button
                  type="submit"
                  className="h-10 w-full rounded-sm bg-ember text-xs font-semibold text-white hover:bg-ember-hover"
                >
                  Submit Report
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
