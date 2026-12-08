import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Database, ShieldAlert, ShieldCheck, Star } from 'lucide-react';
import { AiSocialStudio } from '../components/admin/AiSocialStudio';
import { ImageUploader } from '../components/vehicles/ImageUploader';
import { ResilientImage } from '../components/vehicles/ResilientImage';
import { useAuth } from '../context/AuthContext';
import { formatAskingPrice, formatDateDisplay } from '../lib/format';
import { usePageSeo } from '../lib/seo';
import {
  adminAddVerificationRecord,
  adminDeleteArticle,
  adminModerateListing,
  adminPublishArticle,
  adminResolveReport,
  adminReviewDealer,
  adminReviewDealerDocument,
  adminSeedCuratedLaunchInventory,
  adminUpdateArticle,
  fetchAllAdminData,
} from '../services/marketplaceService';
import type {
  Article,
  ArticleCategory,
  AuditLog,
  Dealer,
  DealerDocument,
  Enquiry,
  ListingReport,
  ModerationStatus,
  VehicleListing,
  VerificationRecord,
  VerificationType,
} from '../types/supercars';

export function AdminPage() {
  const { user, loading, authBusy, authError, isAdmin, isConfigured, signInWithGoogle } = useAuth();
  const [tab, setTab] = useState<'listings' | 'dealers' | 'editorial' | 'social' | 'reports' | 'audit'>('listings');
  const [listingFilter, setListingFilter] = useState<'all' | 'pending' | 'published' | 'other'>('all');

  usePageSeo({
    title: 'Administration & Moderation Console | Supercars.ng',
    description: 'Internal moderation, verification desk, and editorial CMS console.',
    canonicalPath: '/admin',
    noIndex: true,
  });

  const [listings, setListings] = useState<VehicleListing[]>([]);
  const [dealers, setDealers] = useState<Dealer[]>([]);
  const [dealerDocs, setDealerDocs] = useState<DealerDocument[]>([]);
  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
  const [reports, setReports] = useState<ListingReport[]>([]);
  const [articles, setArticles] = useState<Article[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [verifications, setVerifications] = useState<VerificationRecord[]>([]);
  const [busy, setBusy] = useState(false);
  const [actionId, setActionId] = useState<string | null>(null);
  const [statusBanner, setStatusBanner] = useState<string | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  // Moderation feedback & verification check state per listing
  const [feedbackMap, setFeedbackMap] = useState<Record<string, string>>({});
  const [verListingId, setVerListingId] = useState('');
  const [verType, setVerType] = useState<VerificationType>('vehicle_identity');
  const [verRef, setVerRef] = useState('');
  const [verNotes, setVerNotes] = useState('');

  // Editorial publish / edit form
  const [editingArticleId, setEditingArticleId] = useState<string | null>(null);
  const [artTitle, setArtTitle] = useState('');
  const [artCategory, setArtCategory] = useState<ArticleCategory>('Market');
  const [artSeries, setArtSeries] = useState('Nigerian Luxury Car Watch');
  const [artRelatedMake, setArtRelatedMake] = useState('');
  const [artRelatedModel, setArtRelatedModel] = useState('');
  const [artStatus, setArtStatus] = useState<'published' | 'draft'>('published');
  const [artExcerpt, setArtExcerpt] = useState('');
  const [artBody, setArtBody] = useState('');
  const [artImages, setArtImages] = useState<string[]>([
    '/src/assets/images/journal_cockpit_showroom_1794813253671.jpg',
  ]);

  const loadAdmin = useCallback(async () => {
    if (!user || !isAdmin) return;
    setBusy(true);
    try {
      const data = await fetchAllAdminData();
      setListings(data.listings);
      setDealers(data.dealers);
      setDealerDocs(data.dealerDocs);
      setEnquiries(data.enquiries);
      setReports(data.reports);
      setArticles(data.articles);
      setAuditLogs(data.auditLogs);
      setVerifications(data.verifications);
    } catch (err) {
      setErrorBanner(
        err instanceof Error ? err.message : 'Unable to load administration data from Firestore.'
      );
    } finally {
      setBusy(false);
    }
  }, [user, isAdmin]);

  useEffect(() => {
    void loadAdmin();
  }, [loadAdmin]);

  const sortedListings = useMemo(() => {
    const priority = (l: VehicleListing) => {
      if (l.moderationStatus === 'pending' || l.listingStatus === 'pending') return 0;
      if (l.moderationStatus === 'revision_required') return 1;
      if (l.listingStatus === 'published') return 2;
      return 3;
    };
    const filtered = listings.filter((l) => {
      if (listingFilter === 'pending') {
        return l.moderationStatus === 'pending' || l.listingStatus === 'pending';
      }
      if (listingFilter === 'published') {
        return l.listingStatus === 'published';
      }
      if (listingFilter === 'other') {
        return l.moderationStatus === 'revision_required' || l.listingStatus === 'archived' || l.listingStatus === 'rejected';
      }
      return true;
    });
    return [...filtered].sort((a, b) => priority(a) - priority(b));
  }, [listings, listingFilter]);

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
        <h1 className="text-3xl font-semibold text-ink">Administrator Access</h1>
        <p className="mt-2 text-sm text-muted">Sign in with your administrator Google account.</p>
        {!isConfigured ? (
          <div className="mt-6 rounded-sm border border-muted/20 bg-surface p-6 text-left text-xs leading-relaxed text-muted">
            <p className="font-semibold text-ink">
              Firebase Keys Required for Administrator Console
            </p>
            <p className="mt-2">
              Add your <span className="font-mono text-ember">VITE_FIREBASE_*</span> variables in{' '}
              <span className="font-mono text-ink">.env</span> or AI Studio Secrets to authenticate and moderate listings.
            </p>
          </div>
        ) : (
          <div className="mt-6 space-y-4">
            <button
              type="button"
              disabled={authBusy}
              onClick={() => void signInWithGoogle()}
              className="inline-flex h-11 items-center rounded-sm bg-ember px-6 text-xs font-semibold text-white hover:bg-ember-hover disabled:opacity-60"
            >
              {authBusy ? 'Signing in...' : 'Sign in with Google'}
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

  if (!isAdmin) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <h1 className="text-3xl font-semibold text-ink">Access Restricted</h1>
        <p className="mt-2 text-sm text-muted">
          Signed in as {user.email}. Administrative permissions are required to access moderation and audit logs.
        </p>
      </div>
    );
  }

  const handleSeed = async () => {
    setBusy(true);
    setErrorBanner(null);
    try {
      const count = await adminSeedCuratedLaunchInventory(user.uid, user.email || '');
      setStatusBanner(`Synced ${count} curated launch records into Firestore.`);
      await loadAdmin();
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Failed to sync launch inventory.');
    } finally {
      setBusy(false);
    }
  };

  const handleModerate = async (
    item: VehicleListing,
    opts: {
      moderationStatus: ModerationStatus;
      listingStatus: 'published' | 'rejected' | 'pending' | 'archived';
      isFeatured: boolean;
      defaultFeedback?: string;
      successLabel: string;
    }
  ) => {
    setActionId(item.id);
    setErrorBanner(null);
    setStatusBanner(null);
    try {
      const feedback =
        feedbackMap[item.id] !== undefined
          ? feedbackMap[item.id]
          : opts.defaultFeedback ?? item.moderationFeedback ?? '';
      await adminModerateListing({
        listingId: item.id,
        moderationStatus: opts.moderationStatus,
        listingStatus: opts.listingStatus,
        isFeatured: opts.isFeatured,
        feedback,
        actorId: user.uid,
        actorEmail: user.email || 'admin@supercars.ng',
      });
      setStatusBanner(`${item.title}: ${opts.successLabel}`);
      await loadAdmin();
    } catch (err) {
      setErrorBanner(
        err instanceof Error
          ? err.message
          : `Failed to update "${item.title}". Please verify administrator permissions.`
      );
    } finally {
      setActionId(null);
    }
  };

  const handleReviewDealer = async (
    dealer: Dealer,
    verificationStatus: 'verified' | 'rejected' | 'info_requested',
    isFeatured: boolean
  ) => {
    setActionId(dealer.id);
    setErrorBanner(null);
    try {
      await adminReviewDealer({
        dealerId: dealer.id,
        verificationStatus,
        isFeatured,
        actorId: user.uid,
        actorEmail: user.email || 'admin@supercars.ng',
      });
      setStatusBanner(`${dealer.businessName} marked as ${verificationStatus}.`);
      await loadAdmin();
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Unable to update dealership status.');
    } finally {
      setActionId(null);
    }
  };

  const handleAddVerification = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!verListingId) return;
    setBusy(true);
    setErrorBanner(null);
    try {
      await adminAddVerificationRecord({
        listingId: verListingId,
        verificationType: verType,
        status: 'verified',
        notes: verNotes,
        evidenceReference: verRef,
        actorId: user.uid,
        actorEmail: user.email || 'admin@supercars.ng',
      });
      setVerRef('');
      setVerNotes('');
      setStatusBanner('Auditable verification check recorded.');
      await loadAdmin();
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Unable to save verification record.');
    } finally {
      setBusy(false);
    }
  };

  const handleReviewDealerDoc = async (docId: string, reviewStatus: 'approved' | 'rejected') => {
    setActionId(docId);
    setErrorBanner(null);
    try {
      await adminReviewDealerDocument({
        docId,
        reviewStatus,
        actorId: user.uid,
        actorEmail: user.email || 'admin@supercars.ng',
      });
      setStatusBanner(`Verification document marked as ${reviewStatus}.`);
      await loadAdmin();
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Unable to review verification document.');
    } finally {
      setActionId(null);
    }
  };

  const resetArticleForm = () => {
    setEditingArticleId(null);
    setArtTitle('');
    setArtCategory('Market');
    setArtSeries('Nigerian Luxury Car Watch');
    setArtRelatedMake('');
    setArtRelatedModel('');
    setArtStatus('published');
    setArtExcerpt('');
    setArtBody('');
    setArtImages(['/src/assets/images/journal_cockpit_showroom_1794813253671.jpg']);
  };

  const startEditingArticle = (art: Article) => {
    setEditingArticleId(art.id);
    setArtTitle(art.title);
    setArtCategory(art.category);
    setArtSeries(art.seriesName || '');
    setArtRelatedMake(art.relatedMake || '');
    setArtRelatedModel(art.relatedModel || '');
    setArtStatus(art.status);
    setArtExcerpt(art.excerpt);
    setArtBody(art.body);
    setArtImages(art.featuredImageUrl ? [art.featuredImageUrl] : []);
  };

  const handlePublishArticle = async (e: React.FormEvent) => {
    e.preventDefault();
    const coverImg = artImages[0];
    if (!coverImg) {
      setErrorBanner('Upload or select a featured cover image for the journal article.');
      return;
    }
    setBusy(true);
    setErrorBanner(null);
    try {
      if (editingArticleId) {
        await adminUpdateArticle({
          articleId: editingArticleId,
          title: artTitle,
          category: artCategory,
          seriesName: artSeries,
          excerpt: artExcerpt,
          body: artBody,
          featuredImageUrl: coverImg,
          relatedMake: artRelatedMake,
          relatedModel: artRelatedModel,
          status: artStatus,
          actorId: user.uid,
          actorEmail: user.email || 'admin@supercars.ng',
        });
        setStatusBanner('Journal article updated.');
      } else {
        await adminPublishArticle({
          title: artTitle,
          category: artCategory,
          seriesName: artSeries,
          excerpt: artExcerpt,
          body: artBody,
          featuredImageUrl: coverImg,
          relatedMake: artRelatedMake,
          relatedModel: artRelatedModel,
          status: artStatus,
          actorId: user.uid,
          actorEmail: user.email || 'admin@supercars.ng',
          authorName: user.displayName || 'Supercars.ng Editorial',
        });
        setStatusBanner('Journal article saved.');
      }
      resetArticleForm();
      await loadAdmin();
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Unable to save journal article.');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteArticle = async (art: Article) => {
    setActionId(art.id);
    setErrorBanner(null);
    try {
      await adminDeleteArticle(art.id, art.title, user.uid, user.email || 'admin@supercars.ng');
      if (editingArticleId === art.id) resetArticleForm();
      setStatusBanner(`Deleted "${art.title}".`);
      await loadAdmin();
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Unable to delete article.');
    } finally {
      setActionId(null);
    }
  };

  const handleResolveReport = async (reportId: string) => {
    setActionId(reportId);
    setErrorBanner(null);
    try {
      await adminResolveReport(reportId, 'resolved', user.uid, user.email || 'admin@supercars.ng');
      setStatusBanner('Report marked resolved.');
      await loadAdmin();
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Unable to resolve report.');
    } finally {
      setActionId(null);
    }
  };

  const pendingListingsCount = listings.filter(
    (l) => l.moderationStatus === 'pending' || l.listingStatus === 'pending'
  ).length;
  const publishedListingsCount = listings.filter((l) => l.listingStatus === 'published').length;
  const otherListingsCount = listings.filter(
    (l) =>
      l.moderationStatus === 'revision_required' ||
      l.listingStatus === 'archived' ||
      l.listingStatus === 'rejected'
  ).length;
  const pendingDealersCount = dealers.filter((d) => d.verificationStatus === 'pending').length;

  return (
    <div className="w-full px-4 py-12 sm:px-8 lg:px-12 xl:px-16">
      <div className="flex flex-col justify-between gap-6 border-b border-muted/15 pb-8 lg:flex-row lg:items-end">
        <div>
          <p className="font-mono text-xs font-medium text-ember">
            Control Centre · {user.email}
          </p>
          <h1 className="mt-2 text-4xl font-bold text-ink">
            Supercars.ng Administration
          </h1>
          <p className="mt-1 text-xs text-muted tabular-nums">
            {pendingListingsCount} pending listings · {pendingDealersCount} pending dealerships ·{' '}
            {reports.filter((r) => r.status === 'open').length} open reports · {enquiries.length} total enquiries
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleSeed()}
            className="inline-flex h-10 items-center gap-2 rounded-sm border border-muted/30 bg-surface px-4 text-xs font-medium text-ink transition-colors hover:border-ember hover:text-ember disabled:opacity-50"
          >
            <Database className="h-3.5 w-3.5 text-ember" />
            Sync Launch Inventory to Firestore
          </button>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-1.5 rounded-sm border border-muted/15 bg-surface p-1">
        {(['listings', 'dealers', 'editorial', 'social', 'reports', 'audit'] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`h-9 rounded-sm px-4 text-xs font-medium capitalize transition-colors ${
              tab === t ? 'bg-ember text-white' : 'text-muted hover:text-ink'
            }`}
          >
            {t === 'social' ? 'Social Studio' : t}
            {t === 'listings' && pendingListingsCount > 0 ? ` (${pendingListingsCount} pending)` : ''}
            {t === 'dealers' && pendingDealersCount > 0 ? ` (${pendingDealersCount} pending)` : ''}
          </button>
        ))}
      </div>

      {statusBanner && (
        <div className="mt-5 flex items-center justify-between rounded-sm border border-ember/30 bg-surface px-4 py-3 text-xs text-ink">
          <span className="inline-flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-ember" />
            {statusBanner}
          </span>
          <button type="button" onClick={() => setStatusBanner(null)} className="text-muted hover:text-ink">
            Close
          </button>
        </div>
      )}

      {errorBanner && (
        <div
          role="alert"
          className="mt-5 flex items-center justify-between rounded-sm border border-red-500/40 bg-red-500/10 px-4 py-3 text-xs text-red-700 dark:text-red-200"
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

      {/* 1. Listings & Verification Tab */}
      {tab === 'listings' && (
        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-8">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <h2 className="text-xl font-semibold text-ink">
                Listings &amp; Moderation Queue ({sortedListings.length})
              </h2>
              <div className="flex flex-wrap gap-1.5">
                {[
                  { id: 'all' as const, label: `All (${listings.length})` },
                  { id: 'pending' as const, label: `Pending (${pendingListingsCount})` },
                  { id: 'published' as const, label: `Published (${publishedListingsCount})` },
                  { id: 'other' as const, label: `Revision / Archived (${otherListingsCount})` },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setListingFilter(f.id)}
                    className={`h-8 rounded-sm border px-3 text-[11px] font-medium transition-colors ${
                      listingFilter === f.id
                        ? 'border-ember bg-ember text-white'
                        : 'border-muted/20 bg-surface text-muted hover:text-ink'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            {sortedListings.length === 0 ? (
              <p className="rounded-sm border border-muted/15 bg-surface p-6 text-sm text-muted">
                No listings match this filter. Switch to All or click &quot;Sync Launch Inventory to Firestore&quot; above.
              </p>
            ) : (
              sortedListings.map((item) => {
                const verCount = verifications.filter((v) => v.listingId === item.id).length;
                const isRowBusy = actionId === item.id;
                const isPublished = item.listingStatus === 'published' && item.moderationStatus === 'approved';
                return (
                  <div
                    key={item.id}
                    className="rounded-sm border border-muted/15 bg-surface p-5"
                  >
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                      <div className="flex gap-4">
                        <div className="h-20 w-28 shrink-0 overflow-hidden rounded-sm border border-muted/15 bg-[#111214]">
                          <ResilientImage
                            src={item.imageUrls?.[0]}
                            alt={item.title}
                            className="h-full w-full object-cover"
                          />
                        </div>
                        <div>
                          <p className="text-xs text-muted">
                            {item.sellerName} ({item.sellerType}) · {item.city}, {item.state}
                          </p>
                          <h3 className="mt-1 text-lg font-semibold text-ink">{item.title}</h3>
                          <p className="mt-1 font-mono text-xs text-muted tabular-nums">
                            {formatAskingPrice(item.price, item.currency, item.priceType)} ·{' '}
                            {item.imageUrls?.length || 0} photos · {verCount} verification checks
                          </p>
                          <p className="mt-1.5 line-clamp-2 text-xs text-muted">
                            {item.description}
                          </p>
                        </div>
                      </div>
                      <div className="flex shrink-0 flex-col items-end gap-1.5">
                        <span className="text-xs font-medium uppercase text-ink">
                          {item.listingStatus} / {item.moderationStatus}
                        </span>
                        {item.isFeatured && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-ember">
                            <Star className="h-3 w-3 fill-ember text-ember" />
                            Featured
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="mt-4 flex flex-col gap-3 sm:flex-row">
                      <input
                        type="text"
                        value={feedbackMap[item.id] ?? item.moderationFeedback ?? ''}
                        onChange={(e) =>
                          setFeedbackMap((prev) => ({ ...prev, [item.id]: e.target.value }))
                        }
                        placeholder="Moderator notes / revision instructions..."
                        className="h-10 flex-1 rounded-sm border border-muted/20 bg-surface-alt px-3 text-xs text-ink focus:border-ember focus:outline-none"
                      />
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          disabled={isRowBusy}
                          onClick={() =>
                            void handleModerate(item, {
                              moderationStatus: 'approved',
                              listingStatus: 'published',
                              isFeatured: Boolean(item.isFeatured),
                              successLabel: 'Approved and published to marketplace.',
                            })
                          }
                          className="h-10 rounded-sm bg-ember px-3.5 text-xs font-semibold text-white transition-colors hover:bg-ember-hover disabled:opacity-50"
                        >
                          {isRowBusy ? 'Saving...' : isPublished ? 'Re-Approve' : 'Approve & Publish'}
                        </button>
                        <button
                          type="button"
                          disabled={isRowBusy}
                          onClick={() =>
                            void handleModerate(item, {
                              moderationStatus: isPublished ? 'approved' : item.moderationStatus,
                              listingStatus: isPublished ? 'published' : item.listingStatus === 'draft' ? 'pending' : item.listingStatus,
                              isFeatured: !item.isFeatured,
                              successLabel: !item.isFeatured ? 'Marked as Featured.' : 'Removed from Featured.',
                            })
                          }
                          className="h-10 rounded-sm border border-muted/25 px-3 text-xs text-ink transition-colors hover:border-ember hover:text-ember disabled:opacity-50"
                        >
                          {item.isFeatured ? 'Unfeature' : 'Feature'}
                        </button>
                        <button
                          type="button"
                          disabled={isRowBusy}
                          onClick={() =>
                            void handleModerate(item, {
                              moderationStatus: 'revision_required',
                              listingStatus: 'pending',
                              isFeatured: false,
                              defaultFeedback: 'Please update listing photos or pricing details.',
                              successLabel: 'Returned to seller for revision.',
                            })
                          }
                          className="h-10 rounded-sm border border-muted/25 px-3 text-xs text-ink hover:border-muted/50 disabled:opacity-50"
                        >
                          Request Revision
                        </button>
                        <button
                          type="button"
                          disabled={isRowBusy}
                          onClick={() =>
                            void handleModerate(item, {
                              moderationStatus: 'rejected',
                              listingStatus: 'archived',
                              isFeatured: false,
                              defaultFeedback: 'Does not meet curation standards.',
                              successLabel: 'Listing archived.',
                            })
                          }
                          className="h-10 rounded-sm border border-red-500/40 px-3 text-xs text-red-600 dark:text-red-300 hover:bg-red-500/10 disabled:opacity-50"
                        >
                          Archive
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <form
            onSubmit={handleAddVerification}
            className="h-fit space-y-3 rounded-sm border border-muted/15 bg-surface p-6 lg:col-span-4"
          >
            <div className="flex items-center gap-2 text-sm font-semibold text-ink">
              <ShieldCheck className="h-4 w-4 text-ember" />
              Record Auditable Verification Check
            </div>
            <p className="text-xs text-muted">
              Only recorded checks appear on public vehicle detail pages.
            </p>
            <select
              required
              value={verListingId}
              onChange={(e) => setVerListingId(e.target.value)}
              className="h-10 w-full rounded-sm border border-muted/20 bg-surface-alt px-3 text-xs text-ink focus:border-ember focus:outline-none"
            >
              <option value="">Select listing...</option>
              {listings.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.title}
                </option>
              ))}
            </select>
            <select
              value={verType}
              onChange={(e) => setVerType(e.target.value as VerificationType)}
              className="h-10 w-full rounded-sm border border-muted/20 bg-surface-alt px-3 text-xs text-ink focus:border-ember focus:outline-none"
            >
              <option value="vehicle_identity">Vehicle Identity (VIN / Chassis)</option>
              <option value="ownership_documentation">Ownership &amp; Customs Docs</option>
              <option value="physical_inspection">Physical Inspection</option>
              <option value="dealer_business">Dealer Business Verification</option>
              <option value="seller_identity">Seller Identity</option>
            </select>
            <input
              type="text"
              required
              value={verRef}
              onChange={(e) => setVerRef(e.target.value)}
              placeholder="Evidence Reference (e.g. VIN-992-041)"
              className="h-10 w-full rounded-sm border border-muted/20 bg-surface-alt px-3 text-xs text-ink focus:border-ember focus:outline-none"
            />
            <textarea
              required
              rows={3}
              value={verNotes}
              onChange={(e) => setVerNotes(e.target.value)}
              placeholder="Specific findings observed..."
              className="w-full rounded-sm border border-muted/20 bg-surface-alt p-3 text-xs text-ink focus:border-ember focus:outline-none"
            />
            <button
              type="submit"
              disabled={busy}
              className="h-10 w-full rounded-sm bg-ember text-xs font-semibold text-white transition-colors hover:bg-ember-hover disabled:opacity-50"
            >
              Save Verification Record
            </button>
          </form>
        </div>
      )}

      {/* 2. Dealers & Private Documents Tab */}
      {tab === 'dealers' && (
        <div className="mt-8 space-y-4">
          <h2 className="text-xl font-semibold text-ink">
            Dealerships &amp; Onboarding Documents ({dealers.length})
          </h2>
          {dealers.map((d) => {
            const dDocs = dealerDocs.filter((docItem) => docItem.dealerId === d.id);
            const isRowBusy = actionId === d.id;
            return (
              <div
                key={d.id}
                className="rounded-sm border border-muted/15 bg-surface p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <p className="text-xs text-muted">
                      {d.city}, {d.state} · Status: <strong className="text-ember">{d.verificationStatus}</strong>
                    </p>
                    <h3 className="mt-1 text-lg font-semibold text-ink">{d.businessName}</h3>
                    <p className="mt-1 text-xs text-muted">{d.description}</p>
                    {dDocs.length > 0 && (
                      <div className="mt-3 space-y-2 border-t border-muted/15 pt-2.5 text-xs text-muted">
                        {dDocs.map((docItem) => (
                          <div key={docItem.id} className="flex flex-wrap items-center justify-between gap-2">
                            <span>
                              Doc: <strong className="text-ink">{docItem.documentType}</strong> · Ref:{' '}
                              <span className="font-mono text-ink">{docItem.referenceCode}</span> ({docItem.reviewStatus})
                            </span>
                            {docItem.reviewStatus !== 'approved' && (
                              <div className="flex gap-1.5">
                                <button
                                  type="button"
                                  disabled={actionId === docItem.id}
                                  onClick={() => void handleReviewDealerDoc(docItem.id, 'approved')}
                                  className="rounded-sm bg-ember px-2.5 py-1 text-[11px] font-medium text-white hover:bg-ember-hover"
                                >
                                  Approve Doc
                                </button>
                                <button
                                  type="button"
                                  disabled={actionId === docItem.id}
                                  onClick={() => void handleReviewDealerDoc(docItem.id, 'rejected')}
                                  className="rounded-sm border border-red-500/40 px-2.5 py-1 text-[11px] text-red-600 dark:text-red-300"
                                >
                                  Reject
                                </button>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={isRowBusy}
                      onClick={() => void handleReviewDealer(d, 'verified', true)}
                      className="h-10 rounded-sm bg-ember px-4 text-xs font-semibold text-white transition-colors hover:bg-ember-hover disabled:opacity-50"
                    >
                      Verify Dealer
                    </button>
                    <button
                      type="button"
                      disabled={isRowBusy}
                      onClick={() => void handleReviewDealer(d, 'rejected', false)}
                      className="h-10 rounded-sm border border-red-500/40 px-3 text-xs text-red-600 dark:text-red-300 hover:bg-red-500/10 disabled:opacity-50"
                    >
                      Reject
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 3. Editorial CMS Tab */}
      {tab === 'editorial' && (
        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <form
            onSubmit={handlePublishArticle}
            className="space-y-4 rounded-sm border border-muted/15 bg-surface p-6 lg:col-span-6"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-semibold text-ink">
                {editingArticleId ? 'Edit Journal Article' : 'Publish Journal Article'}
              </h2>
              {editingArticleId && (
                <button
                  type="button"
                  onClick={resetArticleForm}
                  className="text-xs text-muted hover:text-ink"
                >
                  Cancel Edit
                </button>
              )}
            </div>
            <input
              type="text"
              required
              minLength={5}
              value={artTitle}
              onChange={(e) => setArtTitle(e.target.value)}
              placeholder="Headline *"
              className="h-11 w-full rounded-sm border border-muted/20 bg-surface-alt px-3.5 text-sm text-ink focus:border-ember focus:outline-none"
            />
            <div className="grid grid-cols-3 gap-3">
              <select
                value={artCategory}
                onChange={(e) => setArtCategory(e.target.value as ArticleCategory)}
                className="h-11 rounded-sm border border-muted/20 bg-surface-alt px-3 text-xs text-ink focus:border-ember focus:outline-none"
              >
                <option value="News">News</option>
                <option value="Reviews">Reviews</option>
                <option value="Buying guides">Buying guides</option>
                <option value="Comparisons">Comparisons</option>
                <option value="Ownership">Ownership</option>
                <option value="Market">Market</option>
              </select>
              <input
                type="text"
                value={artSeries}
                onChange={(e) => setArtSeries(e.target.value)}
                placeholder="Series (e.g. Market Watch)"
                className="h-11 rounded-sm border border-muted/20 bg-surface-alt px-3 text-xs text-ink focus:border-ember focus:outline-none"
              />
              <select
                value={artStatus}
                onChange={(e) => setArtStatus(e.target.value as 'published' | 'draft')}
                className="h-11 rounded-sm border border-muted/20 bg-surface-alt px-3 text-xs text-ink focus:border-ember focus:outline-none"
              >
                <option value="published">Published</option>
                <option value="draft">Draft</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <input
                type="text"
                value={artRelatedMake}
                onChange={(e) => setArtRelatedMake(e.target.value)}
                placeholder="Related Make (optional, e.g. Porsche)"
                className="h-10 rounded-sm border border-muted/20 bg-surface-alt px-3 text-xs text-ink focus:border-ember focus:outline-none"
              />
              <input
                type="text"
                value={artRelatedModel}
                onChange={(e) => setArtRelatedModel(e.target.value)}
                placeholder="Related Model (optional, e.g. 911 GT3)"
                className="h-10 rounded-sm border border-muted/20 bg-surface-alt px-3 text-xs text-ink focus:border-ember focus:outline-none"
              />
            </div>

            <ImageUploader
              images={artImages}
              onChange={setArtImages}
              maxImages={1}
              label="Featured Cover Image *"
              helperText="Upload a cover image from your computer or choose a URL/studio preset."
            />

            <textarea
              required
              minLength={10}
              rows={2}
              value={artExcerpt}
              onChange={(e) => setArtExcerpt(e.target.value)}
              placeholder="Editorial excerpt..."
              className="w-full rounded-sm border border-muted/20 bg-surface-alt p-3 text-xs text-ink focus:border-ember focus:outline-none"
            />
            <textarea
              required
              minLength={50}
              rows={6}
              value={artBody}
              onChange={(e) => setArtBody(e.target.value)}
              placeholder="Full article body (use blank lines between paragraphs)..."
              className="w-full rounded-sm border border-muted/20 bg-surface-alt p-3 text-xs text-ink focus:border-ember focus:outline-none"
            />
            <button
              type="submit"
              disabled={busy}
              className="h-11 w-full rounded-sm bg-ember text-xs font-semibold text-white transition-colors hover:bg-ember-hover disabled:opacity-50"
            >
              {editingArticleId ? 'Save Article Changes' : artStatus === 'draft' ? 'Save Draft' : 'Publish Article'}
            </button>
          </form>

          <div className="space-y-3 lg:col-span-6">
            <h2 className="text-xl font-semibold text-ink">
              Journal Articles ({articles.length})
            </h2>
            {articles.map((art) => (
              <div
                key={art.id}
                className="flex items-start justify-between gap-4 rounded-sm border border-muted/15 bg-surface p-4"
              >
                <div>
                  <p className="font-mono text-xs font-medium text-ember">
                    {art.category} · {art.status} · {formatDateDisplay(art.publishedAt)}
                  </p>
                  <h3 className="mt-1 text-base font-semibold text-ink">{art.title}</h3>
                  <p className="mt-1 line-clamp-2 text-xs text-muted">{art.excerpt}</p>
                </div>
                <div className="flex shrink-0 gap-2">
                  <button
                    type="button"
                    onClick={() => startEditingArticle(art)}
                    className="h-8 rounded-sm border border-muted/25 px-3 text-[11px] font-medium text-ink hover:border-ember hover:text-ember"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    disabled={actionId === art.id}
                    onClick={() => void handleDeleteArticle(art)}
                    className="h-8 rounded-sm border border-red-500/40 px-2.5 text-[11px] text-red-600 dark:text-red-300 hover:bg-red-500/10 disabled:opacity-50"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 3B. AI Social Content & Reels Studio Tab */}
      {tab === 'social' && <AiSocialStudio user={user} listings={listings} />}

      {/* 4. Reports & Enquiries Tab */}
      {tab === 'reports' && (
        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-2">
          <div className="space-y-3">
            <h2 className="text-xl font-semibold text-ink">
              Suspicious Listing Reports ({reports.length})
            </h2>
            {reports.map((rep) => (
              <div
                key={rep.id}
                className="rounded-sm border border-muted/15 bg-surface p-4 text-xs"
              >
                <div className="flex items-center justify-between">
                  <strong className="text-ink">{rep.listingTitle || rep.listingId}</strong>
                  <span className="uppercase text-ember">{rep.status}</span>
                </div>
                <p className="mt-1 text-muted">
                  Reason: {rep.reason} · {rep.details}
                </p>
                {rep.status === 'open' && (
                  <button
                    type="button"
                    disabled={actionId === rep.id}
                    onClick={() => void handleResolveReport(rep.id)}
                    className="mt-3 h-8 rounded-sm bg-ember px-3 text-[11px] font-semibold text-white hover:bg-ember-hover disabled:opacity-50"
                  >
                    Mark Resolved
                  </button>
                )}
              </div>
            ))}
          </div>

          <div className="space-y-3">
            <h2 className="text-xl font-semibold text-ink">
              All Buyer Enquiries ({enquiries.length})
            </h2>
            {enquiries.map((enq) => (
              <div
                key={enq.id}
                className="rounded-sm border border-muted/15 bg-surface p-4 text-xs"
              >
                <p className="font-semibold text-ink">
                  {enq.buyerName} · {enq.listingTitle || 'Showroom / Concierge'}
                </p>
                <p className="mt-1 text-muted">
                  {enq.buyerPhone} · {enq.buyerEmail} · Status: {enq.enquiryStatus}
                </p>
                <p className="mt-1.5 text-muted">{enq.message}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 5. Immutable Audit Logs Tab */}
      {tab === 'audit' && (
        <div className="mt-8 space-y-3">
          <h2 className="text-xl font-semibold text-ink">
            Administrative Audit Trail ({auditLogs.length})
          </h2>
          {auditLogs.map((log) => (
            <div
              key={log.id}
              className="flex flex-col justify-between gap-2 rounded-sm border border-muted/15 bg-surface p-4 text-xs sm:flex-row sm:items-center"
            >
              <div>
                <p className="font-semibold text-ink">
                  {log.action} · {log.targetType} ({log.targetId})
                </p>
                <p className="mt-1 text-muted">{log.summary}</p>
              </div>
              <div className="text-right text-muted">
                <p>{log.actorEmail}</p>
                <p>{formatDateDisplay(log.createdAt)}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
