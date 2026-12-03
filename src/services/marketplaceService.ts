import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { SEED_ARTICLES, SEED_DEALERS, SEED_LISTINGS, SEED_VERIFICATION_RECORDS } from '../data/seedData';
import { OperationType, db, handleFirestoreError, isFirebaseConfigured } from '../lib/firebase';
import { slugify } from '../lib/format';
import type {
  Article,
  ArticleCategory,
  AuditLog,
  AvailabilityStatus,
  Dealer,
  DealerDocument,
  Enquiry,
  ListingReport,
  ModerationStatus,
  PriceType,
  VehicleListing,
  VerificationRecord,
  VerificationType,
} from '../types/supercars';

function makeId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function makeSafeSlug(raw: string, fallback: string, suffix: string): string {
  const base = slugify(raw) || slugify(fallback) || 'item';
  const cleanSuffix = suffix.toLowerCase().replace(/[^a-z0-9]/g, '') || '01';
  const combined = `${base.slice(0, 150)}-${cleanSuffix}`.replace(/^-+|-+$/g, '');
  return combined.slice(0, 175);
}

function normalizeWebsiteUrl(raw?: string): string {
  const trimmed = (raw || '').trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed.slice(0, 300);
  return `https://${trimmed}`.slice(0, 300);
}

function requireDb() {
  if (!isFirebaseConfigured || !db) {
    throw new Error(
      'Firebase is not configured yet. Add your VITE_FIREBASE_* keys to .env or AI Studio Secrets to enable live database actions.'
    );
  }
  return db;
}

function normalizeListing(raw: Partial<VehicleListing>, docId: string): VehicleListing {
  return {
    id: raw.id || docId,
    sellerId: raw.sellerId || '',
    dealerId: raw.dealerId,
    sellerType: raw.sellerType || 'private_seller',
    sellerName: raw.sellerName || 'Verified Seller',
    sellerWhatsapp: raw.sellerWhatsapp || '',
    make: raw.make || 'Exotic',
    makeSlug: raw.makeSlug || slugify(raw.make || 'exotic'),
    model: raw.model || 'Vehicle',
    modelSlug: raw.modelSlug || slugify(raw.model || 'vehicle'),
    generationName: raw.generationName,
    variantName: raw.variantName,
    category: raw.category || 'Luxury',
    title: raw.title || `${raw.year || ''} ${raw.make || ''} ${raw.model || 'Vehicle'}`.trim(),
    slug: raw.slug || docId,
    year: typeof raw.year === 'number' ? raw.year : Number(raw.year || 2024),
    price: typeof raw.price === 'number' ? raw.price : Number(raw.price || 0),
    currency: raw.currency || 'NGN',
    priceType: raw.priceType || 'fixed',
    mileageKm: typeof raw.mileageKm === 'number' ? raw.mileageKm : Number(raw.mileageKm || 0),
    condition: raw.condition || 'foreign_used',
    bodyType: raw.bodyType || 'Coupe',
    transmission: raw.transmission || 'Automatic',
    fuelType: raw.fuelType || 'Petrol',
    drivetrain: raw.drivetrain,
    engine: raw.engine,
    horsepower: raw.horsepower,
    torque: raw.torque,
    zeroTo100: raw.zeroTo100,
    topSpeed: raw.topSpeed,
    exteriorColor: raw.exteriorColor,
    interiorColor: raw.interiorColor,
    description: raw.description || '',
    state: raw.state || 'Lagos',
    city: raw.city || 'Ikoyi',
    imageUrls: Array.isArray(raw.imageUrls) ? raw.imageUrls : [],
    walkaroundFrames: Array.isArray(raw.walkaroundFrames) ? raw.walkaroundFrames : undefined,
    cabinFrames: Array.isArray(raw.cabinFrames) ? raw.cabinFrames : undefined,
    listingStatus: raw.listingStatus || 'published',
    availabilityStatus: raw.availabilityStatus || 'available',
    moderationStatus: raw.moderationStatus || 'pending',
    moderationFeedback: raw.moderationFeedback,
    isFeatured: Boolean(raw.isFeatured),
    collectionTag: raw.collectionTag,
    enquiryCount: typeof raw.enquiryCount === 'number' ? raw.enquiryCount : 0,
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
  };
}

function normalizeDealer(raw: Partial<Dealer>, docId: string): Dealer {
  return {
    id: raw.id || docId,
    ownerId: raw.ownerId || '',
    businessName: raw.businessName || 'Dealership',
    slug: raw.slug || docId,
    description: raw.description || '',
    coverImageUrl: raw.coverImageUrl,
    phone: raw.phone || '',
    whatsapp: raw.whatsapp || '',
    website: raw.website,
    state: raw.state || 'Lagos',
    city: raw.city || 'Victoria Island',
    address: raw.address || '',
    verificationStatus: raw.verificationStatus || 'pending',
    isFeatured: Boolean(raw.isFeatured),
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
  };
}

function normalizeArticle(raw: Partial<Article>, docId: string): Article {
  return {
    id: raw.id || docId,
    authorId: raw.authorId || '',
    authorName: raw.authorName || 'Supercars.ng Editorial',
    category: raw.category || 'Market',
    seriesName: raw.seriesName,
    title: raw.title || 'Editorial Story',
    slug: raw.slug || docId,
    excerpt: raw.excerpt || '',
    body: raw.body || '',
    featuredImageUrl: raw.featuredImageUrl || '',
    researchDate: raw.researchDate,
    relatedMake: raw.relatedMake,
    relatedModel: raw.relatedModel,
    status: raw.status || 'published',
    publishedAt: raw.publishedAt,
    updatedAt: raw.updatedAt,
  };
}

// Public readers with seed showcase fallback when Firestore collection is empty or unconfigured
export async function fetchPublishedListings(): Promise<VehicleListing[]> {
  if (!isFirebaseConfigured || !db) return SEED_LISTINGS;
  try {
    const q = query(
      collection(db, 'vehicle_listings'),
      where('listingStatus', '==', 'published')
    );
    const snap = await getDocs(q);
    if (snap.empty) {
      return SEED_LISTINGS;
    }
    return snap.docs.map((d) => normalizeListing(d.data() as Partial<VehicleListing>, d.id));
  } catch (error) {
    console.warn('Using curated showcase fallback while reading listings:', error);
    return SEED_LISTINGS;
  }
}

export async function fetchVerifiedDealers(): Promise<Dealer[]> {
  if (!isFirebaseConfigured || !db) return SEED_DEALERS;
  try {
    const q = query(
      collection(db, 'dealers'),
      where('verificationStatus', '==', 'verified')
    );
    const snap = await getDocs(q);
    if (snap.empty) {
      return SEED_DEALERS;
    }
    return snap.docs.map((d) => normalizeDealer(d.data() as Partial<Dealer>, d.id));
  } catch (error) {
    console.warn('Using curated dealership fallback:', error);
    return SEED_DEALERS;
  }
}

export async function fetchPublishedArticles(): Promise<Article[]> {
  if (!isFirebaseConfigured || !db) return SEED_ARTICLES;
  try {
    const q = query(
      collection(db, 'articles'),
      where('status', '==', 'published')
    );
    const snap = await getDocs(q);
    if (snap.empty) {
      return SEED_ARTICLES;
    }
    return snap.docs.map((d) => normalizeArticle(d.data() as Partial<Article>, d.id));
  } catch (error) {
    console.warn('Using curated journal fallback:', error);
    return SEED_ARTICLES;
  }
}

export async function fetchVerificationRecordsForListing(
  listingId: string
): Promise<VerificationRecord[]> {
  if (!isFirebaseConfigured || !db) {
    return SEED_VERIFICATION_RECORDS.filter((r) => r.listingId === listingId);
  }
  try {
    const q = query(
      collection(db, 'verification_records'),
      where('status', '==', 'verified')
    );
    const snap = await getDocs(q);
    if (snap.empty) {
      return SEED_VERIFICATION_RECORDS.filter((r) => r.listingId === listingId);
    }
    return snap.docs
      .map((d) => d.data() as VerificationRecord)
      .filter((r) => r.listingId === listingId);
  } catch {
    return SEED_VERIFICATION_RECORDS.filter((r) => r.listingId === listingId);
  }
}

// Public submissions (no authentication required)
export async function submitBuyerEnquiry(input: {
  listingId?: string;
  listingTitle?: string;
  dealerId?: string;
  sellerId: string;
  buyerUid?: string;
  buyerName: string;
  buyerPhone: string;
  buyerEmail: string;
  message: string;
  preferredContact: 'whatsapp' | 'phone' | 'email';
}): Promise<string> {
  const firestore = requireDb();
  const id = makeId('enq');
  const path = `enquiries/${id}`;
  try {
    await setDoc(doc(firestore, 'enquiries', id), {
      id,
      listingId: input.listingId || '',
      listingTitle: input.listingTitle || '',
      dealerId: input.dealerId || '',
      sellerId: input.sellerId,
      buyerUid: input.buyerUid || '',
      buyerName: input.buyerName.trim(),
      buyerPhone: input.buyerPhone.trim(),
      buyerEmail: input.buyerEmail.trim(),
      message: input.message.trim(),
      preferredContact: input.preferredContact,
      enquiryStatus: 'new',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function submitSuspiciousListingReport(input: {
  listingId: string;
  listingTitle: string;
  reason: 'misleading_price' | 'fake_photos' | 'already_sold' | 'suspected_fraud' | 'other';
  details: string;
  reporterEmail?: string;
}): Promise<string> {
  const firestore = requireDb();
  const id = makeId('rep');
  const path = `listing_reports/${id}`;
  try {
    await setDoc(doc(firestore, 'listing_reports', id), {
      id,
      listingId: input.listingId,
      listingTitle: input.listingTitle,
      reason: input.reason,
      details: input.details.trim(),
      reporterEmail: input.reporterEmail?.trim() || '',
      status: 'open',
      createdAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function subscribeToNewsletter(email: string): Promise<string> {
  const firestore = requireDb();
  const id = makeId('sub');
  const path = `newsletter_subscribers/${id}`;
  try {
    await setDoc(doc(firestore, 'newsletter_subscribers', id), {
      id,
      email: email.trim().toLowerCase(),
      createdAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

// Authenticated Seller & Dealer operations
export async function fetchSellerListings(sellerId: string): Promise<VehicleListing[]> {
  const firestore = requireDb();
  const path = 'vehicle_listings';
  try {
    const q = query(
      collection(firestore, path),
      where('sellerId', '==', sellerId)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => normalizeListing(d.data() as Partial<VehicleListing>, d.id));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchOwnerDealer(ownerId: string): Promise<Dealer | null> {
  const firestore = requireDb();
  const path = 'dealers';
  try {
    const q = query(collection(firestore, path), where('ownerId', '==', ownerId));
    const snap = await getDocs(q);
    if (snap.empty) return null;
    return normalizeDealer(snap.docs[0].data() as Partial<Dealer>, snap.docs[0].id);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchOwnerDealerDocuments(ownerId: string): Promise<DealerDocument[]> {
  const firestore = requireDb();
  const path = 'dealer_documents';
  try {
    const q = query(collection(firestore, path), where('ownerId', '==', ownerId));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as DealerDocument);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function registerDealerApplication(input: {
  ownerId: string;
  businessName: string;
  description: string;
  coverImageUrl?: string;
  phone: string;
  whatsapp: string;
  website?: string;
  state: string;
  city: string;
  address: string;
  documentType: 'cac_certificate' | 'showroom_proof' | 'director_id' | 'import_permit';
  documentReference: string;
  documentNotes?: string;
}): Promise<string> {
  const firestore = requireDb();
  const dealerId = makeId('dlr');
  const docId = makeId('ddoc');
  const slug = makeSafeSlug(input.businessName, 'showroom', dealerId.slice(-4));

  try {
    await setDoc(doc(firestore, 'dealers', dealerId), {
      id: dealerId,
      ownerId: input.ownerId,
      businessName: input.businessName.trim().slice(0, 140),
      slug,
      description: input.description.trim().slice(0, 2000),
      coverImageUrl: (
        input.coverImageUrl?.trim() ||
        '/src/assets/images/listing_g63_obsidian_1794813252119.jpg'
      ).slice(0, 250000),
      phone: input.phone.trim().slice(0, 40),
      whatsapp: input.whatsapp.trim().slice(0, 40),
      website: normalizeWebsiteUrl(input.website),
      state: input.state.trim().slice(0, 80),
      city: input.city.trim().slice(0, 80),
      address: input.address.trim().slice(0, 300),
      verificationStatus: 'pending',
      isFeatured: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await setDoc(doc(firestore, 'dealer_documents', docId), {
      id: docId,
      dealerId,
      ownerId: input.ownerId,
      documentType: input.documentType,
      referenceCode: input.documentReference.trim().slice(0, 180),
      notes: (input.documentNotes?.trim() || '').slice(0, 1000),
      reviewStatus: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    return dealerId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `dealers/${dealerId}`);
  }
}

export async function updateOwnerDealerProfile(
  dealerId: string,
  updates: {
    businessName: string;
    description: string;
    coverImageUrl?: string;
    phone: string;
    whatsapp: string;
    website?: string;
    state: string;
    city: string;
    address: string;
  }
): Promise<void> {
  const firestore = requireDb();
  const path = `dealers/${dealerId}`;
  try {
    const payload: Record<string, unknown> = {
      businessName: updates.businessName.trim().slice(0, 140),
      description: updates.description.trim().slice(0, 2000),
      phone: updates.phone.trim().slice(0, 40),
      whatsapp: updates.whatsapp.trim().slice(0, 40),
      website: normalizeWebsiteUrl(updates.website),
      state: updates.state.trim().slice(0, 80),
      city: updates.city.trim().slice(0, 80),
      address: updates.address.trim().slice(0, 300),
      updatedAt: serverTimestamp(),
    };
    if (updates.coverImageUrl && updates.coverImageUrl.trim()) {
      payload.coverImageUrl = updates.coverImageUrl.trim().slice(0, 250000);
    }
    await updateDoc(doc(firestore, 'dealers', dealerId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function submitDealerSupportingDoc(input: {
  dealerId: string;
  ownerId: string;
  documentType: 'cac_certificate' | 'showroom_proof' | 'director_id' | 'import_permit';
  referenceCode: string;
  notes?: string;
}): Promise<string> {
  const firestore = requireDb();
  const docId = makeId('ddoc');
  try {
    await setDoc(doc(firestore, 'dealer_documents', docId), {
      id: docId,
      dealerId: input.dealerId,
      ownerId: input.ownerId,
      documentType: input.documentType,
      referenceCode: input.referenceCode.trim(),
      notes: input.notes?.trim() || '',
      reviewStatus: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return docId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `dealer_documents/${docId}`);
  }
}

export async function submitVehicleListingForModeration(
  input: Omit<
    VehicleListing,
    | 'id'
    | 'slug'
    | 'listingStatus'
    | 'availabilityStatus'
    | 'moderationStatus'
    | 'isFeatured'
    | 'enquiryCount'
    | 'createdAt'
    | 'updatedAt'
  >
): Promise<string> {
  const firestore = requireDb();
  const id = makeId('lst');
  const slug = makeSafeSlug(
    `${input.year}-${input.make}-${input.model}-${input.city}`,
    'vehicle',
    id.slice(-4)
  );
  const path = `vehicle_listings/${id}`;

  try {
    const cleanImages = (input.imageUrls || []).filter(
      (url) => typeof url === 'string' && url.trim().length > 0
    );
    if (cleanImages.length === 0) {
      throw new Error('Please upload at least one vehicle photograph.');
    }

    const payload: Record<string, unknown> = {
      id,
      sellerId: input.sellerId,
      sellerType: input.sellerType,
      sellerName: input.sellerName.trim().slice(0, 140),
      sellerWhatsapp: (input.sellerWhatsapp || '').trim().slice(0, 40),
      make: input.make.trim().slice(0, 80),
      makeSlug: (slugify(input.make) || 'marque').slice(0, 80),
      model: input.model.trim().slice(0, 100),
      modelSlug: (slugify(input.model) || 'model').slice(0, 100),
      category: input.category,
      title: input.title.trim().slice(0, 160),
      slug,
      year: Math.min(2030, Math.max(1960, Number(input.year) || 2024)),
      price: Math.max(0, Number(input.price || 0)),
      currency: input.currency || 'NGN',
      priceType: input.priceType,
      mileageKm: Math.max(0, Number(input.mileageKm || 0)),
      condition: input.condition,
      bodyType: (input.bodyType.trim() || 'Coupe').slice(0, 60),
      transmission: (input.transmission.trim() || 'Automatic').slice(0, 60),
      fuelType: (input.fuelType.trim() || 'Petrol').slice(0, 60),
      description: input.description.trim().slice(0, 5000),
      state: (input.state.trim() || 'Lagos').slice(0, 80),
      city: (input.city.trim() || 'Ikoyi').slice(0, 80),
      imageUrls: cleanImages.slice(0, 8),
      listingStatus: 'pending',
      availabilityStatus: 'available',
      moderationStatus: 'pending',
      isFeatured: false,
      enquiryCount: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    if (input.dealerId?.trim()) payload.dealerId = input.dealerId.trim().slice(0, 128);
    if (input.generationName?.trim()) payload.generationName = input.generationName.trim().slice(0, 100);
    if (input.variantName?.trim()) payload.variantName = input.variantName.trim().slice(0, 100);
    if (input.drivetrain?.trim()) payload.drivetrain = input.drivetrain.trim().slice(0, 60);
    if (input.engine?.trim()) payload.engine = input.engine.trim().slice(0, 100);
    if (input.horsepower?.trim()) payload.horsepower = input.horsepower.trim().slice(0, 40);
    if (input.torque?.trim()) payload.torque = input.torque.trim().slice(0, 40);
    if (input.zeroTo100?.trim()) payload.zeroTo100 = input.zeroTo100.trim().slice(0, 40);
    if (input.topSpeed?.trim()) payload.topSpeed = input.topSpeed.trim().slice(0, 40);
    if (input.exteriorColor?.trim()) payload.exteriorColor = input.exteriorColor.trim().slice(0, 60);
    if (input.interiorColor?.trim()) payload.interiorColor = input.interiorColor.trim().slice(0, 60);

    const cleanWalkaround = (input.walkaroundFrames || [])
      .filter((u): u is string => typeof u === 'string' && u.trim().length > 0)
      .slice(0, 24);
    const cleanCabin = (input.cabinFrames || [])
      .filter((u): u is string => typeof u === 'string' && u.trim().length > 0)
      .slice(0, 12);

    const totalMediaBytes =
      cleanImages.slice(0, 8).reduce((acc, s) => acc + s.length, 0) +
      cleanWalkaround.reduce((acc, s) => acc + s.length, 0) +
      cleanCabin.reduce((acc, s) => acc + s.length, 0);

    if (totalMediaBytes > 860000) {
      throw new Error(
        'Combined photo and 360° video payload exceeds storage limit. Reduce gallery photos or re-extract walkaround frames.'
      );
    }

    if (cleanWalkaround.length > 0) payload.walkaroundFrames = cleanWalkaround;
    if (cleanCabin.length > 0) payload.cabinFrames = cleanCabin;

    await setDoc(doc(firestore, 'vehicle_listings', id), payload);
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateSellerListingDetails(
  listingId: string,
  updates: {
    title: string;
    price: number;
    priceType: PriceType;
    availabilityStatus: AvailabilityStatus;
    mileageKm: number;
    description: string;
    imageUrls?: string[];
    walkaroundFrames?: string[];
    cabinFrames?: string[];
    resubmit?: boolean;
  }
): Promise<void> {
  const firestore = requireDb();
  const path = `vehicle_listings/${listingId}`;
  try {
    const payload: Record<string, unknown> = {
      title: updates.title.trim(),
      price: Number(updates.price || 0),
      priceType: updates.priceType,
      availabilityStatus: updates.availabilityStatus,
      mileageKm: Number(updates.mileageKm || 0),
      description: updates.description.trim(),
      updatedAt: serverTimestamp(),
    };
    if (updates.imageUrls && updates.imageUrls.length > 0) {
      payload.imageUrls = updates.imageUrls.slice(0, 8);
    }
    if (updates.walkaroundFrames !== undefined) {
      payload.walkaroundFrames = updates.walkaroundFrames
        .filter((u) => typeof u === 'string' && u.trim().length > 0)
        .slice(0, 24);
    }
    if (updates.cabinFrames !== undefined) {
      payload.cabinFrames = updates.cabinFrames
        .filter((u) => typeof u === 'string' && u.trim().length > 0)
        .slice(0, 12);
    }
    const mediaBytes =
      (Array.isArray(payload.imageUrls) ? (payload.imageUrls as string[]).reduce((a, b) => a + b.length, 0) : 0) +
      (Array.isArray(payload.walkaroundFrames)
        ? (payload.walkaroundFrames as string[]).reduce((a, b) => a + b.length, 0)
        : 0) +
      (Array.isArray(payload.cabinFrames)
        ? (payload.cabinFrames as string[]).reduce((a, b) => a + b.length, 0)
        : 0);
    if (mediaBytes > 860000) {
      throw new Error(
        'Combined photo and 360° video payload exceeds storage limit. Please remove extra photos or frames.'
      );
    }
    if (updates.resubmit) {
      payload.listingStatus = 'pending';
    }
    await updateDoc(doc(firestore, 'vehicle_listings', listingId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchSellerEnquiries(sellerId: string): Promise<Enquiry[]> {
  const firestore = requireDb();
  const path = 'enquiries';
  try {
    const q = query(collection(firestore, path), where('sellerId', '==', sellerId));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as Enquiry);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchBuyerEnquiries(buyerUid: string): Promise<Enquiry[]> {
  const firestore = requireDb();
  const path = 'enquiries';
  try {
    const q = query(collection(firestore, path), where('buyerUid', '==', buyerUid));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as Enquiry);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateEnquiryPipelineStatus(
  enquiryId: string,
  status: 'new' | 'contacted' | 'qualified' | 'closed'
): Promise<void> {
  const firestore = requireDb();
  const path = `enquiries/${enquiryId}`;
  try {
    await updateDoc(doc(firestore, 'enquiries', enquiryId), {
      enquiryStatus: status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// Administrator Control Centre operations
export async function fetchAllAdminData(): Promise<{
  listings: VehicleListing[];
  dealers: Dealer[];
  dealerDocs: DealerDocument[];
  enquiries: Enquiry[];
  reports: ListingReport[];
  articles: Article[];
  auditLogs: AuditLog[];
  verifications: VerificationRecord[];
}> {
  const firestore = requireDb();
  try {
    const [
      listingsSnap,
      dealersSnap,
      docsSnap,
      enquiriesSnap,
      reportsSnap,
      articlesSnap,
      logsSnap,
      verSnap,
    ] = await Promise.all([
      getDocs(collection(firestore, 'vehicle_listings')),
      getDocs(collection(firestore, 'dealers')),
      getDocs(collection(firestore, 'dealer_documents')),
      getDocs(collection(firestore, 'enquiries')),
      getDocs(collection(firestore, 'listing_reports')),
      getDocs(collection(firestore, 'articles')),
      getDocs(collection(firestore, 'audit_logs')),
      getDocs(collection(firestore, 'verification_records')),
    ]);

    const toMillis = (val: unknown): number => {
      if (!val) return 0;
      if (typeof val === 'string') return Date.parse(val) || 0;
      if (typeof val === 'object' && val !== null && 'toMillis' in val && typeof (val as { toMillis: () => number }).toMillis === 'function') {
        return (val as { toMillis: () => number }).toMillis();
      }
      return 0;
    };

    const auditLogs = logsSnap.docs
      .map((d) => d.data() as AuditLog)
      .sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));

    return {
      listings: listingsSnap.docs.map((d) => normalizeListing(d.data() as Partial<VehicleListing>, d.id)),
      dealers: dealersSnap.docs.map((d) => normalizeDealer(d.data() as Partial<Dealer>, d.id)),
      dealerDocs: docsSnap.docs.map((d) => d.data() as DealerDocument),
      enquiries: enquiriesSnap.docs.map((d) => d.data() as Enquiry),
      reports: reportsSnap.docs.map((d) => d.data() as ListingReport),
      articles: articlesSnap.docs.map((d) => normalizeArticle(d.data() as Partial<Article>, d.id)),
      auditLogs,
      verifications: verSnap.docs.map((d) => d.data() as VerificationRecord),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'admin_dashboard');
  }
}

async function writeAuditLog(
  actorId: string,
  actorEmail: string,
  action: string,
  targetType: string,
  targetId: string,
  summary: string
): Promise<void> {
  if (!db) return;
  const id = makeId('aud');
  try {
    await setDoc(doc(db, 'audit_logs', id), {
      id,
      actorId,
      actorEmail: (actorEmail || 'admin@supercars.ng').slice(0, 180),
      action: action.slice(0, 100),
      targetType: targetType.slice(0, 80),
      targetId,
      summary: summary.slice(0, 480),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    console.warn('Audit log write warning:', err);
  }
}

export async function adminModerateListing(input: {
  listingId: string;
  moderationStatus: ModerationStatus;
  listingStatus: 'published' | 'rejected' | 'pending' | 'archived';
  isFeatured?: boolean;
  feedback: string;
  actorId: string;
  actorEmail: string;
}): Promise<void> {
  const firestore = requireDb();
  const path = `vehicle_listings/${input.listingId}`;
  try {
    await updateDoc(doc(firestore, 'vehicle_listings', input.listingId), {
      moderationStatus: input.moderationStatus,
      listingStatus: input.listingStatus,
      isFeatured: Boolean(input.isFeatured),
      moderationFeedback: (input.feedback || '').trim().slice(0, 990),
      updatedAt: serverTimestamp(),
    });
    await writeAuditLog(
      input.actorId,
      input.actorEmail,
      `listing_${input.moderationStatus}`,
      'vehicle_listing',
      input.listingId,
      `Set listing to ${input.listingStatus} (${input.moderationStatus})${input.feedback ? `: ${input.feedback}` : ''}`
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function adminAddVerificationRecord(input: {
  listingId: string;
  verificationType: VerificationType;
  status: 'verified' | 'pending' | 'failed';
  notes: string;
  evidenceReference: string;
  actorId: string;
  actorEmail: string;
}): Promise<void> {
  const firestore = requireDb();
  const id = makeId('ver');
  try {
    await setDoc(doc(firestore, 'verification_records', id), {
      id,
      listingId: input.listingId,
      verificationType: input.verificationType,
      status: input.status,
      notes: input.notes.trim(),
      evidenceReference: input.evidenceReference.trim(),
      verifiedBy: input.actorEmail,
      verifiedAt: serverTimestamp(),
    });
    await writeAuditLog(
      input.actorId,
      input.actorEmail,
      'verification_recorded',
      'vehicle_listing',
      input.listingId,
      `Recorded ${input.verificationType} as ${input.status} (${input.evidenceReference})`
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `verification_records/${id}`);
  }
}

export async function adminReviewDealer(input: {
  dealerId: string;
  verificationStatus: 'verified' | 'rejected' | 'info_requested';
  isFeatured: boolean;
  actorId: string;
  actorEmail: string;
}): Promise<void> {
  const firestore = requireDb();
  try {
    await updateDoc(doc(firestore, 'dealers', input.dealerId), {
      verificationStatus: input.verificationStatus,
      isFeatured: input.isFeatured,
      updatedAt: serverTimestamp(),
    });
    await writeAuditLog(
      input.actorId,
      input.actorEmail,
      `dealer_${input.verificationStatus}`,
      'dealer',
      input.dealerId,
      `Updated dealer verification status to ${input.verificationStatus}`
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `dealers/${input.dealerId}`);
  }
}

export async function adminReviewDealerDocument(input: {
  docId: string;
  reviewStatus: 'approved' | 'rejected';
  actorId: string;
  actorEmail: string;
}): Promise<void> {
  const firestore = requireDb();
  try {
    await updateDoc(doc(firestore, 'dealer_documents', input.docId), {
      reviewStatus: input.reviewStatus,
      reviewedBy: input.actorEmail.slice(0, 128),
      updatedAt: serverTimestamp(),
    });
    await writeAuditLog(
      input.actorId,
      input.actorEmail,
      `dealer_doc_${input.reviewStatus}`,
      'dealer_document',
      input.docId,
      `Marked dealer document as ${input.reviewStatus}`
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `dealer_documents/${input.docId}`);
  }
}

export async function adminPublishArticle(input: {
  title: string;
  category: ArticleCategory;
  seriesName?: string;
  excerpt: string;
  body: string;
  featuredImageUrl: string;
  researchDate?: string;
  relatedMake?: string;
  relatedModel?: string;
  status?: 'draft' | 'published';
  actorId: string;
  actorEmail: string;
  authorName: string;
}): Promise<string> {
  const firestore = requireDb();
  const id = makeId('art');
  const slug = makeSafeSlug(input.title, 'story', id.slice(-4));
  try {
    await setDoc(doc(firestore, 'articles', id), {
      id,
      authorId: input.actorId,
      authorName: (input.authorName.trim() || 'Supercars.ng Editorial').slice(0, 120),
      category: input.category,
      seriesName: (input.seriesName?.trim() || '').slice(0, 100),
      title: input.title.trim().slice(0, 180),
      slug,
      excerpt: input.excerpt.trim().slice(0, 600),
      body: input.body.trim().slice(0, 15000),
      featuredImageUrl: input.featuredImageUrl.trim().slice(0, 250000),
      researchDate: (input.researchDate?.trim() || 'Research dated December 2026').slice(0, 60),
      relatedMake: (input.relatedMake?.trim() || '').slice(0, 80),
      relatedModel: (input.relatedModel?.trim() || '').slice(0, 100),
      status: input.status || 'published',
      publishedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await writeAuditLog(
      input.actorId,
      input.actorEmail,
      'article_published',
      'article',
      id,
      `Published journal article "${input.title.trim()}"`
    );
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `articles/${id}`);
  }
}

export async function adminUpdateArticle(input: {
  articleId: string;
  title: string;
  category: ArticleCategory;
  seriesName?: string;
  excerpt: string;
  body: string;
  featuredImageUrl: string;
  relatedMake?: string;
  relatedModel?: string;
  status: 'draft' | 'published';
  actorId: string;
  actorEmail: string;
}): Promise<void> {
  const firestore = requireDb();
  try {
    await updateDoc(doc(firestore, 'articles', input.articleId), {
      category: input.category,
      seriesName: (input.seriesName?.trim() || '').slice(0, 100),
      title: input.title.trim().slice(0, 180),
      excerpt: input.excerpt.trim().slice(0, 600),
      body: input.body.trim().slice(0, 15000),
      featuredImageUrl: input.featuredImageUrl.trim().slice(0, 250000),
      relatedMake: (input.relatedMake?.trim() || '').slice(0, 80),
      relatedModel: (input.relatedModel?.trim() || '').slice(0, 100),
      status: input.status,
      updatedAt: serverTimestamp(),
    });
    await writeAuditLog(
      input.actorId,
      input.actorEmail,
      'article_updated',
      'article',
      input.articleId,
      `Updated journal article "${input.title.trim()}" (${input.status})`
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `articles/${input.articleId}`);
  }
}

export async function adminDeleteArticle(
  articleId: string,
  title: string,
  actorId: string,
  actorEmail: string
): Promise<void> {
  const firestore = requireDb();
  try {
    await deleteDoc(doc(firestore, 'articles', articleId));
    await writeAuditLog(
      actorId,
      actorEmail,
      'article_deleted',
      'article',
      articleId,
      `Deleted journal article "${title}"`
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `articles/${articleId}`);
  }
}

export async function adminResolveReport(
  reportId: string,
  status: 'reviewed' | 'resolved',
  actorId: string,
  actorEmail: string
): Promise<void> {
  const firestore = requireDb();
  try {
    await updateDoc(doc(firestore, 'listing_reports', reportId), {
      status,
    });
    await writeAuditLog(
      actorId,
      actorEmail,
      `report_${status}`,
      'listing_report',
      reportId,
      `Marked report as ${status}`
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `listing_reports/${reportId}`);
  }
}

export async function adminSeedCuratedLaunchInventory(
  actorId: string,
  actorEmail: string
): Promise<number> {
  const firestore = requireDb();
  try {
    const batch = writeBatch(firestore);
    let count = 0;

    for (const dealer of SEED_DEALERS) {
      batch.set(doc(firestore, 'dealers', dealer.id), {
        ...dealer,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      count += 1;
    }

    for (const listing of SEED_LISTINGS) {
      batch.set(doc(firestore, 'vehicle_listings', listing.id), {
        ...listing,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      count += 1;
    }

    for (const record of SEED_VERIFICATION_RECORDS) {
      batch.set(doc(firestore, 'verification_records', record.id), {
        ...record,
        verifiedAt: serverTimestamp(),
      });
      count += 1;
    }

    for (const article of SEED_ARTICLES) {
      batch.set(doc(firestore, 'articles', article.id), {
        ...article,
        publishedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      count += 1;
    }

    await batch.commit();
    await writeAuditLog(
      actorId,
      actorEmail,
      'seed_launch_inventory',
      'system',
      'launch_v1',
      `Seeded ${count} curated dealers, listings, verification records, and articles`
    );
    return count;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'batch_seed');
  }
}
