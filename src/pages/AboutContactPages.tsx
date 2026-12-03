import React, { useState } from 'react';
import { CheckCircle2, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { usePageSeo } from '../lib/seo';
import { submitBuyerEnquiry } from '../services/marketplaceService';

export function AboutPage() {
  usePageSeo({
    title: 'About Supercars.ng — Standards & Verification',
    description:
      'Learn how Supercars.ng connects discerning buyers with verified luxury dealerships and private collectors across Lagos and Abuja.',
    canonicalPath: '/about',
    ogImage: '/og-cover.jpg',
  });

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
          Supercars.ng combines the authority of a luxury automotive publication with the precision of a specialised vehicle marketplace across Lagos, Abuja, and Nigeria.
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
      'Contact the Supercars.ng Lagos and Abuja desk for concierge sourcing, founding dealer onboarding, or verification enquiries.',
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
            Reach our Lagos and Abuja team for bespoke vehicle sourcing, dealership onboarding support, editorial partnerships, or verification enquiries.
          </p>

          <div className="mt-8 space-y-4 border-t border-muted/15 pt-6 text-sm text-muted">
            <div>
              <p className="font-mono text-xs font-medium text-ink">Lagos Desk</p>
              <p className="mt-1">Victoria Island &amp; Ikoyi Coverage</p>
            </div>
            <div>
              <p className="font-mono text-xs font-medium text-ink">Abuja Desk</p>
              <p className="mt-1">Maitama &amp; Wuse II Coverage</p>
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
