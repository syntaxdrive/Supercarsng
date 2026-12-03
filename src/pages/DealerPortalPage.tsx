import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, FileText, Plus, ShieldAlert, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ImageUploader } from '../components/vehicles/ImageUploader';
import { ResilientImage } from '../components/vehicles/ResilientImage';
import { Walkaround360Uploader } from '../components/vehicles/Walkaround360Uploader';
import { useAuth } from '../context/AuthContext';
import { formatAskingPrice, formatDateDisplay, slugify } from '../lib/format';
import { usePageSeo } from '../lib/seo';
import {
  fetchOwnerDealer,
  fetchOwnerDealerDocuments,
  fetchSellerEnquiries,
  fetchSellerListings,
  registerDealerApplication,
  submitDealerSupportingDoc,
  submitVehicleListingForModeration,
  updateEnquiryPipelineStatus,
  updateOwnerDealerProfile,
  updateSellerListingDetails,
} from '../services/marketplaceService';
import type {
  AvailabilityStatus,
  Dealer,
  DealerDocument,
  Enquiry,
  PriceType,
  VehicleCategory,
  VehicleCondition,
  VehicleListing,
} from '../types/supercars';

export function DealerPortalPage() {
  const { user, loading, authBusy, authError, isConfigured, signInWithGoogle } = useAuth();
  const [dealer, setDealer] = useState<Dealer | null>(null);
  const [docs, setDocs] = useState<DealerDocument[]>([]);
  const [listings, setListings] = useState<VehicleListing[]>([]);
  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
  const [fetching, setFetching] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [activeTab, setActiveTab] = useState<'inventory' | 'submit' | 'enquiries' | 'documents' | 'profile'>('inventory');

  usePageSeo({
    title: 'Founding Dealership Portal | Supercars.ng',
    description: 'Manage your Nigerian showroom inventory, founding partner onboarding, and buyer enquiries.',
    canonicalPath: '/dealer/dashboard',
    noIndex: true,
  });

  // Dealer registration form
  const [businessName, setBusinessName] = useState('');
  const [regDesc, setRegDesc] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regWhatsapp, setRegWhatsapp] = useState('');
  const [regWebsite, setRegWebsite] = useState('');
  const [regState, setRegState] = useState('Lagos');
  const [regCity, setRegCity] = useState('Victoria Island');
  const [regAddress, setRegAddress] = useState('');
  const [dealerCoverImages, setDealerCoverImages] = useState<string[]>([]);
  const [docType, setDocType] = useState<'cac_certificate' | 'showroom_proof' | 'director_id' | 'import_permit'>('cac_certificate');
  const [docRef, setDocRef] = useState('');

  // New listing form
  const [make, setMake] = useState('');
  const [model, setModel] = useState('');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<VehicleCategory>('Luxury SUVs');
  const [year, setYear] = useState('2024');
  const [price, setPrice] = useState('');
  const [priceType, setPriceType] = useState<PriceType>('fixed');
  const [mileageKm, setMileageKm] = useState('1000');
  const [condition, setCondition] = useState<VehicleCondition>('foreign_used');
  const [bodyType, setBodyType] = useState('SUV');
  const [transmission, setTransmission] = useState('Automatic');
  const [fuelType, setFuelType] = useState('Petrol');
  const [engineSpec, setEngineSpec] = useState('');
  const [horsepowerSpec, setHorsepowerSpec] = useState('');
  const [exteriorColor, setExteriorColor] = useState('');
  const [interiorColor, setInteriorColor] = useState('');
  const [imageUrls, setImageUrls] = useState<string[]>([]);
  const [walkaroundFrames, setWalkaroundFrames] = useState<string[]>([]);
  const [cabinFrames, setCabinFrames] = useState<string[]>([]);
  const [description, setDescription] = useState('');
  const [notice, setNotice] = useState<string | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  // Listing edit state
  const [editingListingId, setEditingListingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editPrice, setEditPrice] = useState('');
  const [editPriceType, setEditPriceType] = useState<PriceType>('fixed');
  const [editAvailability, setEditAvailability] = useState<AvailabilityStatus>('available');
  const [editMileage, setEditMileage] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editImages, setEditImages] = useState<string[]>([]);
  const [editWalkaroundFrames, setEditWalkaroundFrames] = useState<string[]>([]);
  const [editCabinFrames, setEditCabinFrames] = useState<string[]>([]);

  // Showroom profile edit state
  const [profName, setProfName] = useState('');
  const [profDesc, setProfDesc] = useState('');
  const [profPhone, setProfPhone] = useState('');
  const [profWhatsapp, setProfWhatsapp] = useState('');
  const [profWebsite, setProfWebsite] = useState('');
  const [profState, setProfState] = useState('Lagos');
  const [profCity, setProfCity] = useState('');
  const [profAddress, setProfAddress] = useState('');
  const [profCover, setProfCover] = useState<string[]>([]);

  // Additional doc form
  const [extraDocType, setExtraDocType] = useState<'cac_certificate' | 'showroom_proof' | 'director_id' | 'import_permit'>('showroom_proof');
  const [extraDocRef, setExtraDocRef] = useState('');
  const [extraDocNotes, setExtraDocNotes] = useState('');

  const loadPortalData = useCallback(async () => {
    if (!user) return;
    setFetching(true);
    try {
      const [d, dDocs, dListings, dEnqs] = await Promise.all([
        fetchOwnerDealer(user.uid),
        fetchOwnerDealerDocuments(user.uid),
        fetchSellerListings(user.uid),
        fetchSellerEnquiries(user.uid),
      ]);
      setDealer(d);
      setDocs(dDocs);
      setListings(dListings);
      setEnquiries(dEnqs);
      if (d) {
        setProfName(d.businessName);
        setProfDesc(d.description);
        setProfPhone(d.phone || '');
        setProfWhatsapp(d.whatsapp || '');
        setProfWebsite(d.website || '');
        setProfState(d.state);
        setProfCity(d.city);
        setProfAddress(d.address || '');
        setProfCover(d.coverImageUrl ? [d.coverImageUrl] : []);
      }
    } catch (err) {
      setErrorBanner(
        err instanceof Error ? err.message : 'Unable to load dealership portal records.'
      );
    } finally {
      setFetching(false);
    }
  }, [user]);

  useEffect(() => {
    void loadPortalData();
  }, [loadPortalData]);

  if (loading) {
    return (
      <div className="w-full px-4 py-16 sm:px-8 lg:px-12 xl:px-16">
        <div className="h-64 animate-pulse rounded-sm bg-surface" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <p className="font-mono text-xs font-medium text-ember">
          Dealership Portal
        </p>
        <h1 className="mt-3 text-4xl font-bold text-ink">
          Dealer Onboarding &amp; Inventory Management
        </h1>
        <p className="mt-3 text-sm text-muted">
          Sign in with Google to register your showroom, upload verification documents, and manage vehicle submissions.
        </p>
        {!isConfigured ? (
          <div className="mt-8 rounded-sm border border-muted/20 bg-surface p-6 text-left text-xs leading-relaxed text-muted">
            <p className="font-semibold text-ink">
              Showcase Mode Active: Connect Firebase Keys to Enable Dealer Portal
            </p>
            <p className="mt-2">
              Add your <span className="font-mono text-ember">VITE_FIREBASE_*</span> environment variables in{' '}
              <span className="font-mono text-ink">.env</span> or AI Studio Secrets to sign in and register your showroom.
            </p>
          </div>
        ) : (
          <div className="mt-8 space-y-4">
            <button
              type="button"
              disabled={authBusy}
              onClick={() => void signInWithGoogle()}
              className="inline-flex h-12 items-center rounded-sm bg-ember px-7 text-sm font-semibold text-white transition-colors hover:bg-ember-hover disabled:opacity-60"
            >
              {authBusy ? 'Signing in with Google...' : 'Sign in to Dealer Portal'}
            </button>
            {authError && (
              <p role="alert" className="text-xs text-red-600 dark:text-red-400">
                {authError}
              </p>
            )}
          </div>
        )}
      </div>
    );
  }

  const handleRegisterDealer = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorBanner(null);
    setSubmitting(true);
    try {
      await registerDealerApplication({
        ownerId: user.uid,
        businessName,
        description: regDesc,
        coverImageUrl: dealerCoverImages[0],
        phone: regPhone,
        whatsapp: regWhatsapp,
        website: regWebsite,
        state: regState,
        city: regCity,
        address: regAddress,
        documentType: docType,
        documentReference: docRef,
      });
      setNotice('Dealership application and private verification document submitted for Supercars.ng review.');
      await loadPortalData();
    } catch (err) {
      setErrorBanner(
        err instanceof Error ? err.message : 'Unable to submit dealership application.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitListing = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dealer) return;
    setErrorBanner(null);

    if (priceType !== 'price_on_request' && (!price || Number(price) <= 0)) {
      setErrorBanner('Enter an asking price in NGN, or select "Price on Request".');
      return;
    }

    if (imageUrls.length === 0) {
      setErrorBanner('Please upload at least one photograph of the vehicle before submitting.');
      return;
    }

    setSubmitting(true);
    try {
      await submitVehicleListingForModeration({
        sellerId: user.uid,
        dealerId: dealer.id,
        sellerType: 'dealer',
        sellerName: dealer.businessName,
        sellerWhatsapp: dealer.whatsapp || dealer.phone || '',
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
        state: dealer.state,
        city: dealer.city,
        imageUrls,
        walkaroundFrames,
        cabinFrames,
      });
      setMake('');
      setModel('');
      setTitle('');
      setPrice('');
      setEngineSpec('');
      setHorsepowerSpec('');
      setExteriorColor('');
      setInteriorColor('');
      setImageUrls([]);
      setWalkaroundFrames([]);
      setCabinFrames([]);
      setDescription('');
      setNotice('Listing submitted into moderation queue. It will go live upon administrator approval.');
      setActiveTab('inventory');
      await loadPortalData();
    } catch (err) {
      setErrorBanner(
        err instanceof Error ? err.message : 'Unable to submit vehicle listing. Please check all fields.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickUpdateListing = async (
    listing: VehicleListing,
    availabilityStatus: AvailabilityStatus,
    newPrice?: number
  ) => {
    setErrorBanner(null);
    try {
      await updateSellerListingDetails(listing.id, {
        title: listing.title,
        price: typeof newPrice === 'number' ? newPrice : listing.price,
        priceType: listing.priceType,
        availabilityStatus,
        mileageKm: listing.mileageKm,
        description: listing.description,
        resubmit: listing.moderationStatus === 'revision_required',
      });
      setNotice(`Updated ${listing.title}.`);
      await loadPortalData();
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Unable to update vehicle status.');
    }
  };

  const startEditingListing = (item: VehicleListing) => {
    setEditingListingId(item.id);
    setEditTitle(item.title);
    setEditPrice(item.price ? String(item.price) : '');
    setEditPriceType(item.priceType);
    setEditAvailability(item.availabilityStatus);
    setEditMileage(String(item.mileageKm));
    setEditDesc(item.description);
    setEditImages(item.imageUrls || []);
    setEditWalkaroundFrames(item.walkaroundFrames || []);
    setEditCabinFrames(item.cabinFrames || []);
  };

  const handleSaveEditedListing = async (item: VehicleListing) => {
    setErrorBanner(null);
    if (editPriceType !== 'price_on_request' && (!editPrice || Number(editPrice) <= 0)) {
      setErrorBanner('Enter a valid asking price in NGN, or choose Price on Request.');
      return;
    }
    if (editImages.length === 0) {
      setErrorBanner('Keep at least one photograph on the listing.');
      return;
    }
    setSubmitting(true);
    try {
      await updateSellerListingDetails(item.id, {
        title: editTitle,
        price: editPriceType === 'price_on_request' ? 0 : Number(editPrice || 0),
        priceType: editPriceType,
        availabilityStatus: editAvailability,
        mileageKm: Number(editMileage || 0),
        description: editDesc,
        imageUrls: editImages,
        walkaroundFrames: editWalkaroundFrames,
        cabinFrames: editCabinFrames,
        resubmit: item.moderationStatus === 'revision_required',
      });
      setEditingListingId(null);
      setNotice(
        item.moderationStatus === 'revision_required'
          ? `Updated & resubmitted "${editTitle}" for moderation.`
          : `Saved changes to "${editTitle}".`
      );
      await loadPortalData();
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Unable to save listing changes.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dealer) return;
    setErrorBanner(null);
    setSubmitting(true);
    try {
      await updateOwnerDealerProfile(dealer.id, {
        businessName: profName,
        description: profDesc,
        coverImageUrl: profCover[0],
        phone: profPhone,
        whatsapp: profWhatsapp,
        website: profWebsite,
        state: profState,
        city: profCity,
        address: profAddress,
      });
      setNotice('Showroom profile updated.');
      await loadPortalData();
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Unable to update showroom profile.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleExtraDoc = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dealer) return;
    setErrorBanner(null);
    setSubmitting(true);
    try {
      await submitDealerSupportingDoc({
        dealerId: dealer.id,
        ownerId: user.uid,
        documentType: extraDocType,
        referenceCode: extraDocRef,
        notes: extraDocNotes,
      });
      setExtraDocRef('');
      setExtraDocNotes('');
      setNotice('Supporting verification document recorded in private storage.');
      await loadPortalData();
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Unable to record supporting document.');
    } finally {
      setSubmitting(false);
    }
  };

  if (fetching) {
    return (
      <div className="w-full px-4 py-16 sm:px-8 lg:px-12 xl:px-16">
        <div className="h-64 animate-pulse rounded-sm bg-surface" />
      </div>
    );
  }

  // Dealer Registration View
  if (!dealer) {
    return (
      <div className="w-full px-4 py-12 sm:px-8 lg:px-12 xl:px-16">
        <div className="border-b border-muted/15 pb-6">
          <p className="font-mono text-xs font-medium text-ember">
            Founding Partner Program · ₦0 Onboarding Fee
          </p>
          <h1 className="mt-2 text-4xl font-bold text-ink">
            Register Your Founding Dealership
          </h1>
          <p className="mt-2 text-sm text-muted">
            Complimentary founding onboarding for verified Nigerian showrooms: public dealership profile, unlimited vehicle uploads, buyer enquiry inbox, and direct WhatsApp routing. Supporting CAC/premises records remain private to you and Supercars.ng administrators.
          </p>
        </div>

        {errorBanner && (
          <div
            role="alert"
            className="mt-6 flex items-center justify-between rounded-sm border border-red-500/40 bg-red-500/10 px-4 py-3 text-xs text-red-700 dark:text-red-200"
          >
            <span className="inline-flex items-center gap-2">
              <ShieldAlert className="h-4 w-4 shrink-0 text-red-600 dark:text-red-400" />
              {errorBanner}
            </span>
          </div>
        )}

        <form onSubmit={handleRegisterDealer} className="mt-8 space-y-5 rounded-sm border border-muted/15 bg-surface p-7">
          <div>
            <label className="mb-1.5 block text-xs text-muted">Registered Business Name *</label>
            <input
              type="text"
              required
              value={businessName}
              onChange={(e) => setBusinessName(e.target.value)}
              placeholder="e.g. Ikoyi Motor Atelier Ltd"
              className="h-11 w-full rounded-sm border border-muted/20 bg-surface-alt px-3.5 text-sm text-ink focus:border-ember focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs text-muted">State *</label>
              <select
                value={regState}
                onChange={(e) => setRegState(e.target.value)}
                className="h-11 w-full rounded-sm border border-muted/20 bg-surface-alt px-3.5 text-sm text-ink focus:border-ember focus:outline-none"
              >
                <option value="Lagos">Lagos</option>
                <option value="FCT Abuja">FCT Abuja</option>
                <option value="Rivers">Rivers</option>
                <option value="Ogun">Ogun</option>
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs text-muted">City / District *</label>
              <input
                type="text"
                required
                value={regCity}
                onChange={(e) => setRegCity(e.target.value)}
                placeholder="Victoria Island / Ikoyi / Maitama"
                className="h-11 w-full rounded-sm border border-muted/20 bg-surface-alt px-3.5 text-sm text-ink focus:border-ember focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs text-muted">Showroom Street Address *</label>
            <input
              type="text"
              required
              value={regAddress}
              onChange={(e) => setRegAddress(e.target.value)}
              placeholder="Street address"
              className="h-11 w-full rounded-sm border border-muted/20 bg-surface-alt px-3.5 text-sm text-ink focus:border-ember focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <input
              type="tel"
              required
              value={regPhone}
              onChange={(e) => setRegPhone(e.target.value)}
              placeholder="Showroom Phone *"
              className="h-11 rounded-sm border border-muted/20 bg-surface-alt px-3.5 text-sm text-ink focus:border-ember focus:outline-none"
            />
            <input
              type="tel"
              required
              value={regWhatsapp}
              onChange={(e) => setRegWhatsapp(e.target.value)}
              placeholder="WhatsApp Number *"
              className="h-11 rounded-sm border border-muted/20 bg-surface-alt px-3.5 text-sm text-ink focus:border-ember focus:outline-none"
            />
            <input
              type="text"
              value={regWebsite}
              onChange={(e) => setRegWebsite(e.target.value)}
              placeholder="Website (optional, e.g. showroom.ng)"
              className="h-11 rounded-sm border border-muted/20 bg-surface-alt px-3.5 text-sm text-ink focus:border-ember focus:outline-none"
            />
          </div>

          <ImageUploader
            images={dealerCoverImages}
            onChange={setDealerCoverImages}
            maxImages={1}
            label="Showroom Cover Photograph (Optional)"
            helperText="Upload a showroom exterior or flagship gallery photo for your public dealership profile."
          />

          <div>
            <label className="mb-1.5 block text-xs text-muted">Dealership Profile Description (min 10 chars) *</label>
            <textarea
              required
              minLength={10}
              rows={3}
              value={regDesc}
              onChange={(e) => setRegDesc(e.target.value)}
              placeholder="Specialties, marques handled, and inspection standards..."
              className="w-full rounded-sm border border-muted/20 bg-surface-alt p-3.5 text-sm text-ink focus:border-ember focus:outline-none"
            />
          </div>

          <div className="border-t border-muted/15 pt-5">
            <h2 className="text-base font-semibold text-ink">
              Private Verification Document Reference
            </h2>
            <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <select
                value={docType}
                onChange={(e) => setDocType(e.target.value as typeof docType)}
                className="h-11 rounded-sm border border-muted/20 bg-surface-alt px-3.5 text-sm text-ink focus:border-ember focus:outline-none"
              >
                <option value="cac_certificate">CAC Registration Certificate (RC / BN)</option>
                <option value="showroom_proof">Showroom Lease / Utility Proof</option>
                <option value="director_id">Director Government ID</option>
                <option value="import_permit">Import / Dealership Permit</option>
              </select>
              <input
                type="text"
                required
                value={docRef}
                onChange={(e) => setDocRef(e.target.value)}
                placeholder="Document Reference / RC Number *"
                className="h-11 rounded-sm border border-muted/20 bg-surface-alt px-3.5 text-sm text-ink focus:border-ember focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="h-12 w-full rounded-sm bg-ember text-sm font-semibold text-white transition-colors hover:bg-ember-hover disabled:opacity-50"
          >
            {submitting ? 'Submitting Dealership...' : 'Submit Dealership Application'}
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="w-full px-4 py-12 sm:px-8 lg:px-12 xl:px-16">
      <div className="flex flex-col justify-between gap-6 border-b border-muted/15 pb-8 md:flex-row md:items-end">
        <div>
          <div className="flex items-center gap-3 font-mono text-xs text-muted">
            <span className="font-medium text-ember">Dealer Portal</span>
            <span>·</span>
            <span className="inline-flex items-center gap-1 text-ink">
              <ShieldCheck className="h-3.5 w-3.5 text-ember" />
              Status: {dealer.verificationStatus}
            </span>
          </div>
          <h1 className="mt-2 text-4xl font-bold text-ink">{dealer.businessName}</h1>
          <p className="mt-1 text-xs text-muted">
            {dealer.city}, {dealer.state} · {listings.length} total listings · {enquiries.length} buyer enquiries
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 rounded-sm border border-muted/15 bg-surface p-1">
          {(['inventory', 'submit', 'enquiries', 'documents', 'profile'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              className={`h-9 rounded-sm px-3.5 text-xs font-medium capitalize transition-colors whitespace-nowrap ${
                activeTab === tab ? 'bg-ember text-white' : 'text-muted hover:text-ink'
              }`}
            >
              {tab === 'submit' ? '+ Submit Listing' : tab === 'profile' ? 'Showroom Profile' : tab}
            </button>
          ))}
        </div>
      </div>

      {notice && (
        <div className="mt-6 flex items-center justify-between rounded-sm border border-ember/30 bg-surface px-4 py-3 text-xs text-ink">
          <span className="inline-flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-ember" />
            {notice}
          </span>
          <button type="button" onClick={() => setNotice(null)} className="text-muted hover:text-ink">
            Dismiss
          </button>
        </div>
      )}

      {errorBanner && (
        <div
          role="alert"
          className="mt-6 flex items-center justify-between rounded-sm border border-red-500/40 bg-red-500/10 px-4 py-3 text-xs text-red-700 dark:text-red-200"
        >
          <span className="inline-flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 shrink-0 text-red-600 dark:text-red-400" />
            {errorBanner}
          </span>
          <button type="button" onClick={() => setErrorBanner(null)} className="text-red-600 dark:text-red-300">
            Dismiss
          </button>
        </div>
      )}

      {activeTab === 'inventory' && (
        <section className="mt-8 space-y-4">
          {listings.length === 0 ? (
            <div className="rounded-sm border border-muted/15 bg-surface p-8 text-center">
              <p className="text-sm text-muted">No dealer vehicle listings submitted yet.</p>
              <button
                type="button"
                onClick={() => setActiveTab('submit')}
                className="mt-4 inline-flex h-10 items-center gap-1.5 rounded-sm bg-ember px-4 text-xs font-semibold text-white hover:bg-ember-hover"
              >
                <Plus className="h-4 w-4" />
                Submit First Vehicle
              </button>
            </div>
          ) : (
              listings.map((item) => {
                const isEditing = editingListingId === item.id;
                return (
                  <div
                    key={item.id}
                    className="rounded-sm border border-muted/15 bg-surface p-5"
                  >
                    <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                      <div className="flex items-start gap-4">
                        <div className="h-16 w-24 shrink-0 overflow-hidden rounded-sm border border-muted/15 bg-[#111214]">
                          <ResilientImage
                            src={item.imageUrls?.[0]}
                            alt={item.title}
                            className="h-full w-full object-cover"
                          />
                        </div>
                        <div>
                          <p className="text-xs text-muted">
                            {item.make} {item.model} · Status:{' '}
                            <strong className="text-ink">{item.listingStatus}</strong> · Moderation:{' '}
                            <strong className="text-ember">{item.moderationStatus}</strong>
                          </p>
                          <h2 className="mt-1 text-lg font-semibold text-ink">{item.title}</h2>
                          <p className="mt-1 font-mono text-xs text-muted tabular-nums">
                            {formatAskingPrice(item.price, item.currency, item.priceType)} ·{' '}
                            {item.imageUrls?.length || 0} photos
                            {item.walkaroundFrames && item.walkaroundFrames.length > 0 && (
                              <span className="text-ember">
                                {' '}· 360° ({item.walkaroundFrames.length} angles)
                              </span>
                            )}
                          </p>
                          {item.moderationFeedback && (
                            <p className="mt-2 text-xs text-ink">
                              Moderator note: {item.moderationFeedback}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-3">
                        <select
                          value={item.availabilityStatus}
                          onChange={(e) =>
                            void handleQuickUpdateListing(item, e.target.value as AvailabilityStatus)
                          }
                          aria-label="Update availability"
                          className="h-10 rounded-sm border border-muted/20 bg-surface-alt px-3 text-xs text-ink focus:border-ember focus:outline-none"
                        >
                          <option value="available">Available</option>
                          <option value="reserved">Reserved</option>
                          <option value="sold">Sold</option>
                          <option value="unavailable">Unavailable</option>
                        </select>
                        <button
                          type="button"
                          onClick={() => (isEditing ? setEditingListingId(null) : startEditingListing(item))}
                          className="inline-flex h-10 items-center rounded-sm border border-muted/25 px-3.5 text-xs text-ink hover:border-ember hover:text-ember"
                        >
                          {isEditing ? 'Cancel Edit' : item.moderationStatus === 'revision_required' ? 'Edit & Resubmit' : 'Edit'}
                        </button>
                        {item.listingStatus === 'published' && (
                          <Link
                            to={`/cars/${item.slug}`}
                            className="inline-flex h-10 items-center rounded-sm border border-muted/25 px-3.5 text-xs text-ink hover:border-ember hover:text-ember"
                          >
                            View Live
                          </Link>
                        )}
                      </div>
                    </div>

                    {isEditing && (
                      <div className="mt-5 space-y-4 border-t border-muted/15 pt-5">
                        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                          <input
                            type="text"
                            value={editTitle}
                            onChange={(e) => setEditTitle(e.target.value)}
                            placeholder="Listing Title"
                            className="h-10 rounded-sm border border-muted/20 bg-surface-alt px-3 text-xs text-ink md:col-span-2"
                          />
                          <select
                            value={editPriceType}
                            onChange={(e) => setEditPriceType(e.target.value as PriceType)}
                            className="h-10 rounded-sm border border-muted/20 bg-surface-alt px-3 text-xs text-ink"
                          >
                            <option value="fixed">Fixed Price (NGN)</option>
                            <option value="negotiable">Negotiable (NGN)</option>
                            <option value="price_on_request">Price on Request</option>
                          </select>
                          <input
                            type="number"
                            disabled={editPriceType === 'price_on_request'}
                            value={editPrice}
                            onChange={(e) => setEditPrice(e.target.value)}
                            placeholder="Asking Price (NGN)"
                            className="h-10 rounded-sm border border-muted/20 bg-surface-alt px-3 text-xs text-ink disabled:opacity-50"
                          />
                          <input
                            type="number"
                            value={editMileage}
                            onChange={(e) => setEditMileage(e.target.value)}
                            placeholder="Mileage (km)"
                            className="h-10 rounded-sm border border-muted/20 bg-surface-alt px-3 text-xs text-ink"
                          />
                          <select
                            value={editAvailability}
                            onChange={(e) => setEditAvailability(e.target.value as AvailabilityStatus)}
                            className="h-10 rounded-sm border border-muted/20 bg-surface-alt px-3 text-xs text-ink"
                          >
                            <option value="available">Available</option>
                            <option value="reserved">Reserved</option>
                            <option value="sold">Sold</option>
                            <option value="unavailable">Unavailable</option>
                          </select>
                        </div>

                        <ImageUploader
                          images={editImages}
                          onChange={setEditImages}
                          maxImages={6}
                          label="Update Vehicle Photographs"
                        />

                        <Walkaround360Uploader
                          walkaroundFrames={editWalkaroundFrames}
                          cabinFrames={editCabinFrames}
                          onWalkaroundChange={setEditWalkaroundFrames}
                          onCabinChange={setEditCabinFrames}
                        />

                        <textarea
                          rows={3}
                          value={editDesc}
                          onChange={(e) => setEditDesc(e.target.value)}
                          placeholder="Vehicle description..."
                          className="w-full rounded-sm border border-muted/20 bg-surface-alt p-3 text-xs text-ink"
                        />

                        <button
                          type="button"
                          disabled={submitting}
                          onClick={() => void handleSaveEditedListing(item)}
                          className="inline-flex h-10 items-center rounded-sm bg-ember px-5 text-xs font-semibold text-white hover:bg-ember-hover disabled:opacity-50"
                        >
                          {submitting
                            ? 'Saving...'
                            : item.moderationStatus === 'revision_required'
                              ? 'Save & Resubmit for Review'
                              : 'Save Changes'}
                        </button>
                      </div>
                    )}
                  </div>
                );
              })
          )}
        </section>
      )}

      {activeTab === 'submit' && (
        <form onSubmit={handleSubmitListing} className="mt-8 grid grid-cols-1 gap-4 rounded-sm border border-muted/15 bg-surface p-7 md:grid-cols-2">
          <div className="md:col-span-2">
            <h2 className="text-2xl font-semibold text-ink">Submit Vehicle to Moderation</h2>
            <p className="mt-1 text-xs text-muted">
              Upload crisp exterior and interior photographs. All dealer submissions require administrator approval before public visibility.
            </p>
          </div>
          <input
            type="text"
            required
            value={make}
            onChange={(e) => setMake(e.target.value)}
            placeholder="Manufacturer (e.g. Porsche) *"
            className="h-11 rounded-sm border border-muted/20 bg-surface-alt px-3.5 text-sm text-ink focus:border-ember focus:outline-none"
          />
          <input
            type="text"
            required
            value={model}
            onChange={(e) => setModel(e.target.value)}
            placeholder="Model (e.g. 911 GT3) *"
            className="h-11 rounded-sm border border-muted/20 bg-surface-alt px-3.5 text-sm text-ink focus:border-ember focus:outline-none"
          />
          <input
            type="text"
            required
            minLength={5}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Listing Title *"
            className="h-11 rounded-sm border border-muted/20 bg-surface-alt px-3.5 text-sm text-ink focus:border-ember focus:outline-none md:col-span-2"
          />
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as VehicleCategory)}
            className="h-11 rounded-sm border border-muted/20 bg-surface-alt px-3.5 text-sm text-ink focus:border-ember focus:outline-none"
          >
            <option value="Exotic">Exotic</option>
            <option value="Luxury">Luxury</option>
            <option value="Executive">Executive</option>
            <option value="Performance">Performance</option>
            <option value="Luxury SUVs">Luxury SUVs</option>
            <option value="Premium sedans">Premium sedans</option>
          </select>
          <select
            value={condition}
            onChange={(e) => setCondition(e.target.value as VehicleCondition)}
            className="h-11 rounded-sm border border-muted/20 bg-surface-alt px-3.5 text-sm text-ink focus:border-ember focus:outline-none"
          >
            <option value="brand_new">Brand New</option>
            <option value="foreign_used">Foreign Used</option>
            <option value="nigeria_used">Nigerian Used</option>
          </select>
          <input
            type="number"
            required
            value={year}
            onChange={(e) => setYear(e.target.value)}
            placeholder="Year"
            className="h-11 rounded-sm border border-muted/20 bg-surface-alt px-3.5 text-sm text-ink focus:border-ember focus:outline-none"
          />
          <input
            type="number"
            required
            value={mileageKm}
            onChange={(e) => setMileageKm(e.target.value)}
            placeholder="Mileage (km)"
            className="h-11 rounded-sm border border-muted/20 bg-surface-alt px-3.5 text-sm text-ink focus:border-ember focus:outline-none"
          />
          <select
            value={priceType}
            onChange={(e) => setPriceType(e.target.value as PriceType)}
            className="h-11 rounded-sm border border-muted/20 bg-surface-alt px-3.5 text-sm text-ink focus:border-ember focus:outline-none"
          >
            <option value="fixed">Fixed Price (NGN)</option>
            <option value="negotiable">Negotiable (NGN)</option>
            <option value="price_on_request">Price on Request</option>
          </select>
          <input
            type="number"
            disabled={priceType === 'price_on_request'}
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            placeholder="Asking Price (NGN)"
            className="h-11 rounded-sm border border-muted/20 bg-surface-alt px-3.5 text-sm text-ink focus:border-ember focus:outline-none disabled:opacity-50"
          />
          <div className="grid grid-cols-3 gap-2 md:col-span-2">
            <input
              type="text"
              value={bodyType}
              onChange={(e) => setBodyType(e.target.value)}
              placeholder="Body Type"
              className="h-11 rounded-sm border border-muted/20 bg-surface-alt px-3 text-xs text-ink focus:border-ember focus:outline-none"
            />
            <input
              type="text"
              value={transmission}
              onChange={(e) => setTransmission(e.target.value)}
              placeholder="Transmission"
              className="h-11 rounded-sm border border-muted/20 bg-surface-alt px-3 text-xs text-ink focus:border-ember focus:outline-none"
            />
            <input
              type="text"
              value={fuelType}
              onChange={(e) => setFuelType(e.target.value)}
              placeholder="Fuel Type"
              className="h-11 rounded-sm border border-muted/20 bg-surface-alt px-3 text-xs text-ink focus:border-ember focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 md:col-span-2">
            <input
              type="text"
              value={engineSpec}
              onChange={(e) => setEngineSpec(e.target.value)}
              placeholder="Engine (optional)"
              className="h-10 rounded-sm border border-muted/20 bg-surface-alt px-3 text-xs text-ink focus:border-ember focus:outline-none"
            />
            <input
              type="text"
              value={horsepowerSpec}
              onChange={(e) => setHorsepowerSpec(e.target.value)}
              placeholder="Power (e.g. 577 hp)"
              className="h-10 rounded-sm border border-muted/20 bg-surface-alt px-3 text-xs text-ink focus:border-ember focus:outline-none"
            />
            <input
              type="text"
              value={exteriorColor}
              onChange={(e) => setExteriorColor(e.target.value)}
              placeholder="Exterior Color"
              className="h-10 rounded-sm border border-muted/20 bg-surface-alt px-3 text-xs text-ink focus:border-ember focus:outline-none"
            />
            <input
              type="text"
              value={interiorColor}
              onChange={(e) => setInteriorColor(e.target.value)}
              placeholder="Interior Color"
              className="h-10 rounded-sm border border-muted/20 bg-surface-alt px-3 text-xs text-ink focus:border-ember focus:outline-none"
            />
          </div>

          <div className="md:col-span-2">
            <ImageUploader
              images={imageUrls}
              onChange={setImageUrls}
              maxImages={6}
              label="Vehicle Photographs *"
              helperText="Upload up to 6 showroom photos from your device (JPG, PNG, WEBP). Click 'Set Cover' to choose the primary gallery shot."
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

          <textarea
            required
            minLength={20}
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Detailed vehicle specification, options, and customs clearance summary..."
            className="rounded-sm border border-muted/20 bg-surface-alt p-3.5 text-sm text-ink focus:border-ember focus:outline-none md:col-span-2"
          />
          <button
            type="submit"
            disabled={submitting}
            className="h-12 rounded-sm bg-ember text-sm font-semibold text-white transition-colors hover:bg-ember-hover disabled:opacity-50 md:col-span-2"
          >
            {submitting ? 'Uploading & Submitting...' : 'Submit Listing for Approval'}
          </button>
        </form>
      )}

      {activeTab === 'enquiries' && (
        <section className="mt-8 space-y-4">
          {enquiries.length === 0 ? (
            <p className="text-sm text-muted">No buyer enquiries received yet.</p>
          ) : (
            enquiries.map((enq) => (
              <div
                key={enq.id}
                className="flex flex-col justify-between gap-4 rounded-sm border border-muted/15 bg-surface p-5 sm:flex-row sm:items-center"
              >
                <div>
                  <p className="text-xs text-muted">
                    {enq.listingTitle || 'General Showroom Enquiry'} · {formatDateDisplay(enq.createdAt)}
                  </p>
                  <h3 className="mt-1 text-base font-semibold text-ink">
                    {enq.buyerName} · {enq.buyerPhone} · {enq.buyerEmail}
                  </h3>
                  <p className="mt-2 text-xs text-muted">{enq.message}</p>
                </div>
                <select
                  value={enq.enquiryStatus}
                  onChange={(e) =>
                    void updateEnquiryPipelineStatus(
                      enq.id,
                      e.target.value as Enquiry['enquiryStatus']
                    ).then(loadPortalData)
                  }
                  className="h-10 rounded-sm border border-muted/20 bg-surface-alt px-3 text-xs text-ink focus:border-ember focus:outline-none"
                >
                  <option value="new">New</option>
                  <option value="contacted">Contacted</option>
                  <option value="qualified">Qualified</option>
                  <option value="closed">Closed</option>
                </select>
              </div>
            ))
          )}
        </section>
      )}

      {activeTab === 'documents' && (
        <section className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-2">
          <div className="space-y-3">
            <h2 className="text-xl font-semibold text-ink">
              Submitted Private Verification Documents ({docs.length})
            </h2>
            {docs.map((docItem) => (
              <div
                key={docItem.id}
                className="flex items-center justify-between rounded-sm border border-muted/15 bg-surface p-4 text-xs"
              >
                <div className="flex items-center gap-3">
                  <FileText className="h-4 w-4 text-ember" />
                  <div>
                    <p className="font-semibold text-ink">{docItem.documentType}</p>
                    <p className="font-mono text-muted">Ref: {docItem.referenceCode}</p>
                  </div>
                </div>
                <span className="uppercase text-ink">{docItem.reviewStatus}</span>
              </div>
            ))}
          </div>

          <form onSubmit={handleExtraDoc} className="space-y-3 rounded-sm border border-muted/15 bg-surface p-6">
            <h3 className="text-lg font-semibold text-ink">Upload Additional Document Reference</h3>
            <select
              value={extraDocType}
              onChange={(e) => setExtraDocType(e.target.value as typeof extraDocType)}
              className="h-10 w-full rounded-sm border border-muted/20 bg-surface-alt px-3 text-xs text-ink focus:border-ember focus:outline-none"
            >
              <option value="showroom_proof">Showroom Lease / Address Proof</option>
              <option value="cac_certificate">CAC Certificate</option>
              <option value="director_id">Director ID</option>
              <option value="import_permit">Import / Customs Permit</option>
            </select>
            <input
              type="text"
              required
              value={extraDocRef}
              onChange={(e) => setExtraDocRef(e.target.value)}
              placeholder="Document Reference Number"
              className="h-10 w-full rounded-sm border border-muted/20 bg-surface-alt px-3 text-xs text-ink focus:border-ember focus:outline-none"
            />
            <textarea
              rows={2}
              value={extraDocNotes}
              onChange={(e) => setExtraDocNotes(e.target.value)}
              placeholder="Optional verification notes"
              className="w-full rounded-sm border border-muted/20 bg-surface-alt p-3 text-xs text-ink focus:border-ember focus:outline-none"
            />
            <button
              type="submit"
              disabled={submitting}
              className="h-10 w-full rounded-sm bg-ember text-xs font-semibold text-white transition-colors hover:bg-ember-hover disabled:opacity-50"
            >
              Submit Private Document
            </button>
          </form>
        </section>
      )}
      {activeTab === 'profile' && (
        <form onSubmit={handleSaveProfile} className="mt-8 w-full space-y-5 rounded-sm border border-muted/15 bg-surface p-7">
          <div>
            <h2 className="text-2xl font-semibold text-ink">Showroom Profile Settings</h2>
            <p className="mt-1 text-xs text-muted">
              Update your public showroom biography, contact lines, and cover photography.
            </p>
          </div>
          <input
            type="text"
            required
            value={profName}
            onChange={(e) => setProfName(e.target.value)}
            placeholder="Business Name *"
            className="h-11 w-full rounded-sm border border-muted/20 bg-surface-alt px-3.5 text-sm text-ink focus:border-ember focus:outline-none"
          />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <select
              value={profState}
              onChange={(e) => setProfState(e.target.value)}
              className="h-11 rounded-sm border border-muted/20 bg-surface-alt px-3.5 text-sm text-ink focus:border-ember focus:outline-none"
            >
              <option value="Lagos">Lagos</option>
              <option value="FCT Abuja">FCT Abuja</option>
              <option value="Rivers">Rivers</option>
              <option value="Ogun">Ogun</option>
            </select>
            <input
              type="text"
              required
              value={profCity}
              onChange={(e) => setProfCity(e.target.value)}
              placeholder="City / District *"
              className="h-11 rounded-sm border border-muted/20 bg-surface-alt px-3.5 text-sm text-ink focus:border-ember focus:outline-none"
            />
          </div>
          <input
            type="text"
            required
            value={profAddress}
            onChange={(e) => setProfAddress(e.target.value)}
            placeholder="Showroom Street Address *"
            className="h-11 w-full rounded-sm border border-muted/20 bg-surface-alt px-3.5 text-sm text-ink focus:border-ember focus:outline-none"
          />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <input
              type="tel"
              required
              value={profPhone}
              onChange={(e) => setProfPhone(e.target.value)}
              placeholder="Showroom Phone *"
              className="h-11 rounded-sm border border-muted/20 bg-surface-alt px-3.5 text-sm text-ink focus:border-ember focus:outline-none"
            />
            <input
              type="tel"
              required
              value={profWhatsapp}
              onChange={(e) => setProfWhatsapp(e.target.value)}
              placeholder="WhatsApp Number *"
              className="h-11 rounded-sm border border-muted/20 bg-surface-alt px-3.5 text-sm text-ink focus:border-ember focus:outline-none"
            />
            <input
              type="text"
              value={profWebsite}
              onChange={(e) => setProfWebsite(e.target.value)}
              placeholder="Website (optional)"
              className="h-11 rounded-sm border border-muted/20 bg-surface-alt px-3.5 text-sm text-ink focus:border-ember focus:outline-none"
            />
          </div>
          <ImageUploader
            images={profCover}
            onChange={setProfCover}
            maxImages={1}
            label="Showroom Cover Photograph"
          />
          <textarea
            required
            minLength={10}
            rows={3}
            value={profDesc}
            onChange={(e) => setProfDesc(e.target.value)}
            placeholder="Dealership description *"
            className="w-full rounded-sm border border-muted/20 bg-surface-alt p-3.5 text-sm text-ink focus:border-ember focus:outline-none"
          />
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex h-11 items-center rounded-sm bg-ember px-6 text-xs font-semibold text-white hover:bg-ember-hover disabled:opacity-50"
          >
            {submitting ? 'Saving Profile...' : 'Save Showroom Profile'}
          </button>
        </form>
      )}
    </div>
  );
}
