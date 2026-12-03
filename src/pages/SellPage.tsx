import React, { useState } from 'react';
import { Building2, CheckCircle2, ShieldAlert, UserCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ImageUploader } from '../components/vehicles/ImageUploader';
import { Walkaround360Uploader } from '../components/vehicles/Walkaround360Uploader';
import { useAuth } from '../context/AuthContext';
import { slugify } from '../lib/format';
import { usePageSeo } from '../lib/seo';
import { submitVehicleListingForModeration } from '../services/marketplaceService';
import type { PriceType, VehicleCategory, VehicleCondition } from '../types/supercars';

export function SellPage() {
  const { user, authBusy, authError, isConfigured, signInWithGoogle } = useAuth();
  const [make, setMake] = useState('');
  const [model, setModel] = useState('');
  const [year, setYear] = useState('2024');
  const [category, setCategory] = useState<VehicleCategory>('Luxury SUVs');
  const [title, setTitle] = useState('');
  const [price, setPrice] = useState('');
  const [priceType, setPriceType] = useState<PriceType>('negotiable');
  const [mileageKm, setMileageKm] = useState('');
  const [condition, setCondition] = useState<VehicleCondition>('foreign_used');
  const [bodyType, setBodyType] = useState('SUV');
  const [transmission, setTransmission] = useState('Automatic');
  const [fuelType, setFuelType] = useState('Petrol');
  const [state, setState] = useState('Lagos');
  const [city, setCity] = useState('Victoria Island');
  const [whatsapp, setWhatsapp] = useState('');
  const [engineSpec, setEngineSpec] = useState('');
  const [horsepowerSpec, setHorsepowerSpec] = useState('');
  const [exteriorColor, setExteriorColor] = useState('');
  const [interiorColor, setInteriorColor] = useState('');
  const [imageUrls, setImageUrls] = useState<string[]>([]);
  const [walkaroundFrames, setWalkaroundFrames] = useState<string[]>([]);
  const [cabinFrames, setCabinFrames] = useState<string[]>([]);
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedId, setSubmittedId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  usePageSeo({
    title: 'Sell Your Luxury or Exotic Car in Nigeria | Supercars.ng',
    description:
      'Submit a private collector vehicle or join Supercars.ng Founding Dealer Onboarding at ₦0 onboarding fee across Lagos and Abuja.',
    canonicalPath: '/sell',
    ogImage: '/og-cover.jpg',
  });

  const handlePrivateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!isConfigured) {
      setErrorMsg('Showcase mode is active. Add your VITE_FIREBASE_* keys to enable live vehicle submissions.');
      return;
    }
    const activeUser = user ?? (await signInWithGoogle());
    if (!activeUser) {
      return;
    }
    if (priceType !== 'price_on_request' && (!price || Number(price) <= 0)) {
      setErrorMsg('Please enter an asking price in NGN, or choose "Price on Request".');
      return;
    }
    if (imageUrls.length === 0) {
      setErrorMsg('Please upload at least one photograph of your vehicle.');
      return;
    }
    setSubmitting(true);
    try {
      const id = await submitVehicleListingForModeration({
        sellerId: activeUser.uid,
        sellerType: 'private_seller',
        sellerName: activeUser.displayName || 'Private Collector',
        sellerWhatsapp: whatsapp,
        make: make.trim(),
        makeSlug: slugify(make),
        model: model.trim(),
        modelSlug: slugify(model),
        category,
        title: title.trim() || `${year} ${make.trim()} ${model.trim()}`,
        year: Number(year),
        price: priceType === 'price_on_request' ? 0 : Number(price || 0),
        currency: 'NGN',
        priceType,
        mileageKm: Number(mileageKm || 0),
        condition,
        bodyType,
        transmission,
        fuelType,
        engine: engineSpec.trim() || undefined,
        horsepower: horsepowerSpec.trim() || undefined,
        exteriorColor: exteriorColor.trim() || undefined,
        interiorColor: interiorColor.trim() || undefined,
        description: description.trim(),
        state,
        city,
        imageUrls,
        walkaroundFrames,
        cabinFrames,
      });
      setImageUrls([]);
      setWalkaroundFrames([]);
      setCabinFrames([]);
      setDescription('');
      setTitle('');
      setEngineSpec('');
      setHorsepowerSpec('');
      setExteriorColor('');
      setInteriorColor('');
      setSubmittedId(id);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Submission failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="w-full px-4 py-12 sm:px-8 lg:px-12 xl:px-16">
      <div className="border-b border-muted/15 pb-8">
        <p className="font-mono text-xs font-medium text-ember">
          Inventory Intake · Private &amp; Dealer
        </p>
        <h1 className="mt-2 text-4xl font-bold text-ink">
          Submit an Exceptional Automobile
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-muted">
          All private seller and dealership submissions undergo editorial and verification review before appearing publicly on Supercars.ng.
        </p>
      </div>

      {/* Two Seller Paths */}
      <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
        <div className="rounded-sm border border-ember/50 bg-surface p-6">
          <div className="flex items-center gap-2 font-mono text-xs font-medium text-ember">
            <UserCheck className="h-4 w-4" />
            Private Collector Path
          </div>
          <h2 className="mt-2 text-2xl font-bold text-ink">
            Private Seller Listing
          </h2>
          <p className="mt-2 text-sm text-muted">
            For individual owners selling a single verified exotic, luxury, or executive automobile in Nigeria. Complete the submission form below.
          </p>
        </div>

        <div className="flex flex-col justify-between rounded-sm border border-muted/15 bg-surface p-6">
          <div>
            <div className="flex items-center gap-2 font-mono text-xs font-medium text-muted">
              <Building2 className="h-4 w-4 text-ember" />
              Commercial Dealerships
            </div>
            <h2 className="mt-2 text-2xl font-semibold text-ink">
              Founding Dealership Onboarding (₦0)
            </h2>
            <p className="mt-2 text-sm text-muted">
              Licensed dealerships in Lagos, Abuja, and nationwide can register at no founding cost, upload CAC documentation, and publish multi-vehicle inventory.
            </p>
          </div>
          <Link
            to="/dealer/dashboard"
            className="mt-5 inline-flex h-11 w-fit items-center rounded-sm bg-cta-bg px-5 text-xs font-semibold text-cta-ink transition-colors hover:bg-ember hover:text-white"
          >
            Join Founding Showrooms
          </Link>
        </div>
      </div>

      {/* Private Seller Submission Form */}
      <div className="mt-10 rounded-sm border border-muted/15 bg-surface p-7">
        <div className="flex flex-col justify-between gap-4 border-b border-muted/15 pb-5 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-2xl font-semibold text-ink">
              Private Seller Vehicle Submission
            </h2>
            <p className="mt-1 text-xs text-muted">
              Submissions enter the moderation queue; they do not publish automatically.
            </p>
          </div>
          {!user && isConfigured && (
            <button
              type="button"
              disabled={authBusy}
              onClick={() => void signInWithGoogle()}
              className="inline-flex h-10 items-center rounded-sm bg-ember px-4 text-xs font-semibold text-white hover:bg-ember-hover disabled:opacity-60"
            >
              {authBusy ? 'Signing in...' : 'Sign in with Google to Submit'}
            </button>
          )}
          {!isConfigured && (
            <span className="rounded-sm border border-muted/20 bg-surface-alt px-3 py-1.5 text-[11px] text-muted">
              Showcase mode active: add <span className="font-mono text-ember">VITE_FIREBASE_*</span> keys to enable live submissions
            </span>
          )}
        </div>

        {submittedId ? (
          <div className="mt-6 rounded-sm border border-ember/30 bg-surface-alt p-6">
            <div className="flex items-center gap-2 text-base font-semibold text-ink">
              <CheckCircle2 className="h-5 w-5 text-ember" />
              Listing Submitted for Moderation
            </div>
            <p className="mt-2 text-sm text-muted">
              Your submission reference is <span className="font-mono text-ember">{submittedId}</span>. Our moderation desk will verify vehicle identity and provenance before publishing.
            </p>
            <div className="mt-5 flex gap-3">
              <Link
                to="/dashboard"
                className="inline-flex h-10 items-center rounded-sm bg-ember px-4 text-xs font-semibold text-white hover:bg-ember-hover"
              >
                Track in Customer Dashboard
              </Link>
              <button
                type="button"
                onClick={() => setSubmittedId(null)}
                className="inline-flex h-10 items-center rounded-sm border border-muted/30 px-4 text-xs text-ink hover:border-ember"
              >
                Submit Another
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handlePrivateSubmit} className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs text-muted">Manufacturer *</label>
              <input
                type="text"
                required
                value={make}
                onChange={(e) => setMake(e.target.value)}
                placeholder="e.g. Porsche, Mercedes-Benz, Ferrari"
                className="h-11 w-full rounded-sm border border-muted/20 bg-surface-alt px-3.5 text-sm text-ink focus:border-ember focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs text-muted">Model *</label>
              <input
                type="text"
                required
                value={model}
                onChange={(e) => setModel(e.target.value)}
                placeholder="e.g. 911 GT3, AMG G 63"
                className="h-11 w-full rounded-sm border border-muted/20 bg-surface-alt px-3.5 text-sm text-ink focus:border-ember focus:outline-none"
              />
            </div>

            <div className="md:col-span-2">
              <label className="mb-1.5 block text-xs text-muted">Listing Headline *</label>
              <input
                type="text"
                required
                minLength={5}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. 2023 Mercedes-AMG G 63 · Single Owner · Full Duty"
                className="h-11 w-full rounded-sm border border-muted/20 bg-surface-alt px-3.5 text-sm text-ink focus:border-ember focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs text-muted">Category *</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as VehicleCategory)}
                className="h-11 w-full rounded-sm border border-muted/20 bg-surface-alt px-3.5 text-sm text-ink focus:border-ember focus:outline-none"
              >
                <option value="Exotic">Exotic</option>
                <option value="Luxury">Luxury</option>
                <option value="Executive">Executive</option>
                <option value="Performance">Performance</option>
                <option value="Luxury SUVs">Luxury SUVs</option>
                <option value="Premium sedans">Premium sedans</option>
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs text-muted">Condition *</label>
              <select
                value={condition}
                onChange={(e) => setCondition(e.target.value as VehicleCondition)}
                className="h-11 w-full rounded-sm border border-muted/20 bg-surface-alt px-3.5 text-sm text-ink focus:border-ember focus:outline-none"
              >
                <option value="brand_new">Brand New</option>
                <option value="foreign_used">Foreign Used</option>
                <option value="nigeria_used">Nigerian Used</option>
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs text-muted">Model Year *</label>
              <input
                type="number"
                required
                min={1980}
                max={2027}
                value={year}
                onChange={(e) => setYear(e.target.value)}
                className="h-11 w-full rounded-sm border border-muted/20 bg-surface-alt px-3.5 text-sm text-ink focus:border-ember focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs text-muted">Mileage (km) *</label>
              <input
                type="number"
                required
                min={0}
                value={mileageKm}
                onChange={(e) => setMileageKm(e.target.value)}
                placeholder="e.g. 4200"
                className="h-11 w-full rounded-sm border border-muted/20 bg-surface-alt px-3.5 text-sm text-ink focus:border-ember focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs text-muted">Pricing Structure *</label>
              <select
                value={priceType}
                onChange={(e) => setPriceType(e.target.value as PriceType)}
                className="h-11 w-full rounded-sm border border-muted/20 bg-surface-alt px-3.5 text-sm text-ink focus:border-ember focus:outline-none"
              >
                <option value="negotiable">Negotiable (NGN)</option>
                <option value="fixed">Fixed Price (NGN)</option>
                <option value="price_on_request">Price on Request</option>
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs text-muted">Asking Price (NGN)</label>
              <input
                type="number"
                min={0}
                disabled={priceType === 'price_on_request'}
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder={priceType === 'price_on_request' ? 'Hidden (On Request)' : 'e.g. 320000000'}
                className="h-11 w-full rounded-sm border border-muted/20 bg-surface-alt px-3.5 text-sm text-ink focus:border-ember focus:outline-none disabled:opacity-50"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs text-muted">State *</label>
              <select
                value={state}
                onChange={(e) => setState(e.target.value)}
                className="h-11 w-full rounded-sm border border-muted/20 bg-surface-alt px-3.5 text-sm text-ink focus:border-ember focus:outline-none"
              >
                <option value="Lagos">Lagos</option>
                <option value="FCT Abuja">FCT Abuja</option>
                <option value="Rivers">Rivers</option>
                <option value="Ogun">Ogun</option>
                <option value="Enugu">Enugu</option>
                <option value="Kano">Kano</option>
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs text-muted">City / District *</label>
              <input
                type="text"
                required
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="e.g. Ikoyi, Victoria Island, Maitama"
                className="h-11 w-full rounded-sm border border-muted/20 bg-surface-alt px-3.5 text-sm text-ink focus:border-ember focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs text-muted">Body Type / Transmission / Fuel</label>
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="text"
                  value={bodyType}
                  onChange={(e) => setBodyType(e.target.value)}
                  placeholder="SUV"
                  className="h-11 rounded-sm border border-muted/20 bg-surface-alt px-2.5 text-xs text-ink focus:border-ember focus:outline-none"
                />
                <input
                  type="text"
                  value={transmission}
                  onChange={(e) => setTransmission(e.target.value)}
                  placeholder="Automatic"
                  className="h-11 rounded-sm border border-muted/20 bg-surface-alt px-2.5 text-xs text-ink focus:border-ember focus:outline-none"
                />
                <input
                  type="text"
                  value={fuelType}
                  onChange={(e) => setFuelType(e.target.value)}
                  placeholder="Petrol"
                  className="h-11 rounded-sm border border-muted/20 bg-surface-alt px-2.5 text-xs text-ink focus:border-ember focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs text-muted">WhatsApp Contact Number</label>
              <input
                type="tel"
                value={whatsapp}
                onChange={(e) => setWhatsapp(e.target.value)}
                placeholder="+234 800 000 0000"
                className="h-11 w-full rounded-sm border border-muted/20 bg-surface-alt px-3.5 text-sm text-ink focus:border-ember focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 md:col-span-2">
              <input
                type="text"
                value={engineSpec}
                onChange={(e) => setEngineSpec(e.target.value)}
                placeholder="Engine (optional)"
                className="h-11 rounded-sm border border-muted/20 bg-surface-alt px-3 text-xs text-ink focus:border-ember focus:outline-none"
              />
              <input
                type="text"
                value={horsepowerSpec}
                onChange={(e) => setHorsepowerSpec(e.target.value)}
                placeholder="Horsepower (e.g. 577 hp)"
                className="h-11 rounded-sm border border-muted/20 bg-surface-alt px-3 text-xs text-ink focus:border-ember focus:outline-none"
              />
              <input
                type="text"
                value={exteriorColor}
                onChange={(e) => setExteriorColor(e.target.value)}
                placeholder="Exterior Color"
                className="h-11 rounded-sm border border-muted/20 bg-surface-alt px-3 text-xs text-ink focus:border-ember focus:outline-none"
              />
              <input
                type="text"
                value={interiorColor}
                onChange={(e) => setInteriorColor(e.target.value)}
                placeholder="Interior Color"
                className="h-11 rounded-sm border border-muted/20 bg-surface-alt px-3 text-xs text-ink focus:border-ember focus:outline-none"
              />
            </div>

            <div className="md:col-span-2">
              <ImageUploader
                images={imageUrls}
                onChange={setImageUrls}
                maxImages={6}
                label="Vehicle Photographs *"
                helperText="Upload up to 6 clear exterior and interior photographs from your device."
              />
            </div>

            <div className="md:col-span-2">
              <Walkaround360Uploader
                walkaroundFrames={walkaroundFrames}
                cabinFrames={cabinFrames}
                onWalkaroundChange={setWalkaroundFrames}
                onCabinChange={setCabinFrames}
              />
            </div>

            <div className="md:col-span-2">
              <label className="mb-1.5 block text-xs text-muted">
                Vehicle History, Customs Provenance &amp; Options (min 20 characters) *
              </label>
              <textarea
                required
                minLength={20}
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe specification highlights, service history, customs duty clearance status, and inspection location..."
                className="w-full rounded-sm border border-muted/20 bg-surface-alt p-3.5 text-sm text-ink focus:border-ember focus:outline-none"
              />
            </div>

            {(errorMsg || authError) && (
              <div className="flex items-center gap-2 text-xs text-red-600 dark:text-red-400 md:col-span-2">
                <ShieldAlert className="h-4 w-4 shrink-0" />
                <span>{errorMsg || authError}</span>
              </div>
            )}

            <div className="md:col-span-2">
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex h-12 items-center justify-center rounded-sm bg-ember px-7 text-sm font-semibold text-white transition-colors hover:bg-ember-hover disabled:opacity-60"
              >
                {user
                  ? submitting
                    ? 'Submitting to Moderation...'
                    : 'Submit Vehicle for Review'
                  : 'Sign in with Google & Submit'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
