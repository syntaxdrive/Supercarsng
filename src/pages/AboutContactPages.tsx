import React, { useEffect, useState } from 'react';
import { CheckCircle2, Download, ShieldCheck } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { BrandCrest, BrandLogo, getOfficialLogoSvg } from '../components/common/BrandLogo';
import { useAuth } from '../context/AuthContext';
import { renderBrandAssetPng, triggerFileDownload } from '../lib/brandExports';
import { usePageSeo } from '../lib/seo';
import { submitBuyerEnquiry } from '../services/marketplaceService';

const ABOUT_FAQS = [
  {
    q: 'How does Supercars.ng verify luxury car dealerships in Nigeria?',
    a: 'Every dealership listed as verified submits CAC registration certificates, verifiable showroom address proof anywhere in Nigeria, and director identification reviewed by our moderation desk.',
  },
  {
    q: 'Are exotic and luxury vehicles priced in Naira (NGN)?',
    a: 'Yes. All marketplace listings default to transparent Nigerian Naira (NGN) pricing alongside clear fixed, negotiable, or on-request sale terms.',
  },
  {
    q: 'What is the 360° Interactive Vehicle Inspection View?',
    a: 'Verified sellers and showrooms upload high-resolution exterior walkarounds and interior cockpit captures so buyers can inspect every angle interactively before booking a physical viewing.',
  },
  {
    q: 'Does Supercars.ng handle vehicle inspections and buyer-seller introductions?',
    a: 'Buyers connect directly with verified dealers and private collectors via WhatsApp, phone, or structured enquiry forms, backed by auditable vehicle verification records.',
  },
];

export function AboutPage() {
  const location = useLocation();
  const [coverStyle, setCoverStyle] = useState<'showroom' | 'obsidian'>('showroom');
  const [fbCoverPng, setFbCoverPng] = useState<string>('');
  const [appIconPng, setAppIconPng] = useState<string>('');
  const [exportBusy, setExportBusy] = useState<string | null>(null);

  usePageSeo({
    title: 'About Supercars.ng — Standards, Verification & Brand Kit',
    description:
      'Learn how Supercars.ng verifies luxury dealerships and private supercar sellers across Nigeria, and download the official logo and Facebook cover banner.',
    canonicalPath: '/about',
    ogImage: '/og-cover.jpg',
    ogImageAlt: 'Supercars.ng Verification Standards and Official Brand Mark',
    jsonLd: {
      '@type': 'FAQPage',
      mainEntity: ABOUT_FAQS.map((item) => ({
        '@type': 'Question',
        name: item.q,
        acceptedAnswer: {
          '@type': 'Answer',
          text: item.a,
        },
      })),
    },
  });

  useEffect(() => {
    if (location.hash === '#brand-kit') {
      const el = document.getElementById('brand-kit');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [location.hash]);

  useEffect(() => {
    let active = true;
    async function buildPreviews() {
      try {
        const [coverUrl, iconUrl] = await Promise.all([
          renderBrandAssetPng({
            kind: 'facebook-cover',
            theme: 'dark',
            coverBackdrop: coverStyle,
          }),
          renderBrandAssetPng({
            kind: 'app-icon',
            theme: 'dark',
          }),
        ]);
        if (!active) return;
        setFbCoverPng(coverUrl);
        setAppIconPng(iconUrl);
      } catch (err) {
        console.warn('Brand preview export skipped:', err);
      }
    }
    void buildPreviews();
    return () => {
      active = false;
    };
  }, [coverStyle]);

  const handleDownloadPng = async (
    id: string,
    filename: string,
    options: Parameters<typeof renderBrandAssetPng>[0]
  ) => {
    setExportBusy(id);
    try {
      const dataUrl = await renderBrandAssetPng(options);
      triggerFileDownload(filename, dataUrl);
    } finally {
      setExportBusy(null);
    }
  };

  return (
    <div className="w-full px-4 py-12 sm:px-8 lg:px-12 xl:px-16">
      <div className="max-w-3xl border-b border-muted/15 pb-10">
        <p className="font-mono text-xs font-medium text-ember">
          About Supercars.ng
        </p>
        <h1 className="mt-3 text-4xl font-bold tracking-tight text-ink sm:text-5xl">
          Nigeria’s Curated Automotive Destination
        </h1>
        <p className="mt-4 text-base leading-relaxed text-muted">
          Supercars.ng combines the authority of a luxury automotive publication with the precision of a specialised vehicle marketplace serving collectors and showrooms across all of Nigeria.
        </p>
      </div>

      <div className="mt-12 grid grid-cols-1 gap-8 md:grid-cols-2">
        <div className="rounded-sm border border-muted/15 bg-surface p-7">
          <h2 className="text-2xl font-semibold text-ink">Product Principles</h2>
          <ul className="mt-5 space-y-4 text-sm text-muted">
            <li>
              <strong className="text-ink">Exclusivity:</strong> Quality, presentation, and verified provenance take precedence over raw listing volume.
            </li>
            <li>
              <strong className="text-ink">Evidence-Based Trust:</strong> Every verification badge reflects specific, auditable checks recorded by our moderation desk.
            </li>
            <li>
              <strong className="text-ink">Direct Connections:</strong> Supercars.ng does not hold buyer funds, operate escrow, or take inventory ownership. Buyers and sellers coordinate inspections and transactions directly.
            </li>
            <li>
              <strong className="text-ink">Transparent Pricing:</strong> Asking prices default to NGN and distinguish fixed, negotiable, and on-request terms without fabricated market valuations.
            </li>
          </ul>
        </div>

        <div className="rounded-sm border border-muted/15 bg-surface p-7">
          <h2 className="text-2xl font-semibold text-ink">Photography &amp; Verification Standards</h2>
          <ul className="mt-5 space-y-4 text-sm text-muted">
            <li className="flex items-start gap-2.5">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-ember" />
              <span>Front three-quarter, rear three-quarter, side profile, cabin, and engine detail coverage.</span>
            </li>
            <li className="flex items-start gap-2.5">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-ember" />
              <span>Dealership CAC &amp; showroom premises documents held in private access-controlled records, never exposed publicly.</span>
            </li>
            <li className="flex items-start gap-2.5">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-ember" />
              <span>Every dealer and private seller submission enters administrative moderation prior to public listing.</span>
            </li>
          </ul>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              to="/cars"
              className="inline-flex h-11 items-center rounded-sm bg-ember px-5 text-xs font-semibold text-white transition-colors hover:bg-ember-hover"
            >
              Browse Marketplace
            </Link>
            <Link
              to="/sell"
              className="inline-flex h-11 items-center rounded-sm border border-muted/30 px-5 text-xs font-semibold text-ink transition-colors hover:border-ember hover:text-ember"
            >
              Submit a Vehicle
            </Link>
          </div>
        </div>
      </div>

      <section id="brand-kit" className="mt-12 rounded-sm border border-muted/15 bg-surface p-7 sm:p-9">
        <div className="flex flex-col justify-between gap-4 border-b border-muted/15 pb-6 md:flex-row md:items-end">
          <div>
            <p className="font-mono text-xs font-medium text-ember">Official Brand Kit &amp; Media Assets</p>
            <h2 className="mt-2 text-2xl font-semibold text-ink sm:text-3xl">
              App Logo, Social Avatars &amp; Facebook Cover Banner
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-muted">
              Download ready-to-upload high-resolution PNG files for Facebook, Instagram, X, and WhatsApp Business, or scalable SVG vectors for web and print.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5 shrink-0">
            <button
              type="button"
              disabled={exportBusy === 'icon-dark'}
              onClick={() =>
                void handleDownloadPng('icon-dark', 'supercars-ng-app-logo-1024.png', {
                  kind: 'app-icon',
                  theme: 'dark',
                })
              }
              className="inline-flex h-10 items-center gap-2 rounded-sm bg-ember px-4 text-xs font-semibold text-white transition-colors hover:bg-ember-hover disabled:opacity-60 whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5" />
              {exportBusy === 'icon-dark' ? 'Exporting...' : 'App Logo PNG (1024×1024)'}
            </button>
            <button
              type="button"
              disabled={exportBusy === 'lockup-trans'}
              onClick={() =>
                void handleDownloadPng('lockup-trans', 'supercars-ng-logo-transparent.png', {
                  kind: 'lockup',
                  theme: 'transparent',
                })
              }
              className="inline-flex h-10 items-center gap-2 rounded-sm border border-muted/30 px-4 text-xs font-semibold text-ink transition-colors hover:border-ember hover:text-ember disabled:opacity-60 whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5" />
              Transparent Logo PNG
            </button>
            <button
              type="button"
              disabled={exportBusy === 'lockup-dark'}
              onClick={() =>
                void handleDownloadPng('lockup-dark', 'supercars-ng-logo-dark.png', {
                  kind: 'lockup',
                  theme: 'dark',
                })
              }
              className="inline-flex h-10 items-center gap-2 rounded-sm border border-muted/30 px-4 text-xs font-semibold text-ink transition-colors hover:border-ember hover:text-ember disabled:opacity-60 whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5" />
              Dark Lockup PNG
            </button>
          </div>
        </div>

        {/* Facebook Cover Banner Studio */}
        <div className="mt-8 rounded-sm border border-muted/20 bg-surface-alt p-5 sm:p-7">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <p className="font-mono text-xs font-medium text-ember">
                Facebook Cover Banner · 1640 × 624 px PNG
              </p>
              <h3 className="mt-1 text-lg font-semibold text-ink">
                Official Supercars.ng Facebook Page Cover
              </h3>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-sm border border-muted/25 bg-surface p-1">
                <button
                  type="button"
                  onClick={() => setCoverStyle('showroom')}
                  className={`h-8 rounded-sm px-3 text-xs font-medium transition-colors whitespace-nowrap ${
                    coverStyle === 'showroom'
                      ? 'bg-ember text-white'
                      : 'text-muted hover:text-ink'
                  }`}
                >
                  Showroom GT3
                </button>
                <button
                  type="button"
                  onClick={() => setCoverStyle('obsidian')}
                  className={`h-8 rounded-sm px-3 text-xs font-medium transition-colors whitespace-nowrap ${
                    coverStyle === 'obsidian'
                      ? 'bg-ember text-white'
                      : 'text-muted hover:text-ink'
                  }`}
                >
                  Obsidian Pure
                </button>
              </div>
              <button
                type="button"
                disabled={exportBusy === 'fb-cover'}
                onClick={() =>
                  void handleDownloadPng(
                    'fb-cover',
                    `supercars-ng-facebook-cover-${coverStyle}.png`,
                    {
                      kind: 'facebook-cover',
                      theme: 'dark',
                      coverBackdrop: coverStyle,
                    }
                  )
                }
                className="inline-flex h-10 items-center gap-2 rounded-sm bg-cta-bg px-4 text-xs font-semibold text-cta-ink transition-colors hover:bg-ember hover:text-white disabled:opacity-60 whitespace-nowrap"
              >
                <Download className="h-3.5 w-3.5" />
                {exportBusy === 'fb-cover' ? 'Exporting...' : 'Download Facebook Cover PNG'}
              </button>
            </div>
          </div>

          <div className="mt-5 overflow-hidden rounded-sm border border-white/10 bg-[#0a0a0b]">
            {fbCoverPng ? (
              <img
                src={fbCoverPng}
                alt="Supercars.ng Official Facebook Cover Banner 1640x624"
                className="block w-full aspect-[1640/624] object-cover"
              />
            ) : (
              <div className="flex aspect-[1640/624] w-full items-center justify-center bg-[#0a0a0b] text-xs text-muted">
                Rendering 1640 × 624 Facebook cover banner...
              </div>
            )}
          </div>
          <p className="mt-2.5 text-xs text-muted">
            Tip: Click <strong>Download Facebook Cover PNG</strong> above, or right-click / long-press the banner image and choose <strong>Save image as</strong>.
          </p>
        </div>

        {/* Square Profile Icon & Vector Lockup Previews */}
        <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="flex flex-col justify-between rounded-sm border border-white/10 bg-[#0a0a0b] p-6 text-white">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[11px] text-[#a8adb5]">Profile Avatar · 1024×1024 PNG</span>
              <button
                type="button"
                onClick={() =>
                  void handleDownloadPng('icon-card', 'supercars-ng-profile-icon-1024.png', {
                    kind: 'app-icon',
                    theme: 'dark',
                  })
                }
                className="text-xs font-medium text-ember hover:underline"
              >
                Save PNG
              </button>
            </div>
            <div className="my-4 flex items-center justify-center">
              {appIconPng ? (
                <img
                  src={appIconPng}
                  alt="Supercars.ng Square App Logo"
                  className="h-32 w-32 rounded-sm border border-white/10 object-contain"
                />
              ) : (
                <BrandLogo variant="mark" size="lg" tone="dark" />
              )}
            </div>
            <span className="text-xs text-[#a8adb5]">Facebook Profile, Instagram &amp; WhatsApp DP</span>
          </div>

          <div className="flex flex-col justify-between rounded-sm border border-black/10 bg-white p-6 text-[#0d0e10]">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[11px] text-[#585c65]">Ivory Lockup · PNG &amp; SVG</span>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() =>
                    void handleDownloadPng('lockup-light', 'supercars-ng-logo-light.png', {
                      kind: 'lockup',
                      theme: 'light',
                    })
                  }
                  className="text-xs font-medium text-ember hover:underline"
                >
                  PNG
                </button>
                <button
                  type="button"
                  onClick={() =>
                    triggerFileDownload(
                      'supercars-ng-logo-light.svg',
                      getOfficialLogoSvg('lockup', 'light'),
                      'image/svg+xml;charset=utf-8'
                    )
                  }
                  className="text-xs font-medium text-[#0d0e10] hover:text-ember"
                >
                  SVG
                </button>
              </div>
            </div>
            <div className="my-auto py-6">
              <BrandLogo variant="lockup" size="md" tone="light" />
            </div>
            <span className="text-xs text-[#585c65]">Light Mode, Print &amp; Editorial</span>
          </div>

          <div className="flex flex-col justify-between rounded-sm border border-muted/20 bg-surface-alt p-6 text-ink">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[11px] text-muted">Vector Crest · SVG</span>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() =>
                    triggerFileDownload(
                      'supercars-ng-crest-dark.svg',
                      getOfficialLogoSvg('crest', 'dark'),
                      'image/svg+xml;charset=utf-8'
                    )
                  }
                  className="text-xs font-medium text-ember hover:underline"
                >
                  Crest SVG
                </button>
                <button
                  type="button"
                  onClick={() =>
                    triggerFileDownload(
                      'supercars-ng-logo-dark.svg',
                      getOfficialLogoSvg('lockup', 'dark'),
                      'image/svg+xml;charset=utf-8'
                    )
                  }
                  className="text-xs font-medium text-ink hover:text-ember"
                >
                  Lockup SVG
                </button>
              </div>
            </div>
            <div className="my-auto flex flex-wrap items-center gap-5 py-4">
              <BrandCrest size={48} className="text-ink" />
              <BrandCrest size={34} className="text-ink" />
              <BrandCrest size={24} className="text-ink" />
            </div>
            <span className="text-xs text-muted">Scalable Vector for Designers &amp; Signage</span>
          </div>
        </div>
      </section>

      <section className="mt-12 border-t border-muted/15 pt-10">
        <p className="font-mono text-xs font-medium text-ember">Frequently Asked Questions</p>
        <h2 className="mt-2 text-2xl font-semibold text-ink sm:text-3xl">
          Buying &amp; Verification in Nigeria
        </h2>
        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
          {ABOUT_FAQS.map((item) => (
            <div key={item.q} className="rounded-sm border border-muted/15 bg-surface p-6">
              <h3 className="text-base font-semibold text-ink">{item.q}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">{item.a}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

export function ContactPage() {
  const { user } = useAuth();
  const [name, setName] = useState(user?.displayName || '');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState(user?.email || '');
  const [topic, setTopic] = useState('Concierge Sourcing Request');
  const [message, setMessage] = useState('');
  const [sent, setSent] = useState(false);

  usePageSeo({
    title: 'Contact & Concierge Sourcing | Supercars.ng',
    description:
      'Contact the Supercars.ng nationwide desk for concierge sourcing, founding dealer onboarding, or verification enquiries across Nigeria.',
    canonicalPath: '/contact',
    ogImage: '/og-cover.jpg',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await submitBuyerEnquiry({
      sellerId: 'curated_system',
      listingTitle: topic,
      buyerUid: user?.uid || '',
      buyerName: name,
      buyerPhone: phone,
      buyerEmail: email,
      message: `[${topic}] ${message}`,
      preferredContact: 'email',
    });
    setSent(true);
  };

  return (
    <div className="w-full px-4 py-12 sm:px-8 lg:px-12 xl:px-16">
      <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <p className="font-mono text-xs font-medium text-ember">
            Contact &amp; Concierge
          </p>
          <h1 className="mt-3 text-4xl font-bold text-ink">
            Speak with the Supercars.ng Desk
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-muted">
            Reach our nationwide team for bespoke vehicle sourcing, dealership onboarding support, editorial partnerships, or verification enquiries anywhere in Nigeria.
          </p>

          <div className="mt-8 space-y-4 border-t border-muted/15 pt-6 text-sm text-muted">
            <div>
              <p className="font-mono text-xs font-medium text-ink">Nationwide Verification</p>
              <p className="mt-1">Lagos, Abuja, Port Harcourt, Enugu, Kano &amp; all 36 States</p>
            </div>
            <div>
              <p className="font-mono text-xs font-medium text-ink">Concierge &amp; Listings</p>
              <p className="mt-1">Open to verified dealers &amp; private supercar owners across Nigeria</p>
            </div>
          </div>
        </div>

        <div className="rounded-sm border border-muted/15 bg-surface p-7 lg:col-span-7">
          {sent ? (
            <div className="py-8">
              <div className="flex items-center gap-2 text-lg font-semibold text-ink">
                <CheckCircle2 className="h-5 w-5 text-ember" />
                Message Received
              </div>
              <p className="mt-2 text-sm text-muted">
                Our concierge and editorial desk has logged your enquiry and will respond shortly.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-muted">Topic</label>
                <select
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  className="h-11 w-full rounded-sm border border-muted/20 bg-surface-alt px-3.5 text-sm text-ink focus:border-ember focus:outline-none"
                >
                  <option value="Concierge Sourcing Request">Concierge Sourcing Request</option>
                  <option value="Dealership Onboarding">Dealership Onboarding</option>
                  <option value="Sponsored Editorial & Brand Partnerships">Sponsored Editorial &amp; Brand Partnerships</option>
                  <option value="Inspection Partner Inquiry">Inspection Partner Inquiry</option>
                  <option value="General Support">General Support</option>
                </select>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Full name"
                  className="h-11 w-full rounded-sm border border-muted/20 bg-surface-alt px-3.5 text-sm text-ink focus:border-ember focus:outline-none"
                />
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Phone / WhatsApp"
                  className="h-11 w-full rounded-sm border border-muted/20 bg-surface-alt px-3.5 text-sm text-ink focus:border-ember focus:outline-none"
                />
              </div>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email address"
                className="h-11 w-full rounded-sm border border-muted/20 bg-surface-alt px-3.5 text-sm text-ink focus:border-ember focus:outline-none"
              />
              <textarea
                required
                rows={4}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="How can we assist you?"
                className="w-full rounded-sm border border-muted/20 bg-surface-alt p-3.5 text-sm text-ink focus:border-ember focus:outline-none"
              />
              <button
                type="submit"
                className="h-11 w-full rounded-sm bg-ember text-xs font-semibold text-white transition-colors hover:bg-ember-hover"
              >
                Send Message
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
