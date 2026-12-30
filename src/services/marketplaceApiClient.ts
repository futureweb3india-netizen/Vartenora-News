import { ref, uploadBytes } from 'firebase/storage';
import { auth as firebaseAuth, isFirebaseConfigured, storage } from '../config/firebase';
import {
  clearPerformanceSessionToken,
  ensurePerformanceSessionToken,
} from './performance/pointsApiClient';
import {
  ALLOWED_DELIVERABLE_MIME_TYPES,
  DeliverableFileMeta,
  MAX_DELIVERABLE_FILE_BYTES,
  PublicWorkSummary,
  WorkApplication,
  WorkCategoryId,
  WorkCategoryMeta,
  WorkDeliverable,
  WorkDispute,
  WorkFeedback,
  WorkLifecycleStatus,
  WorkMode,
  WorkPost,
} from '../types/marketplace';
import type { UserRole } from '../types/user';

export interface MarketplaceAuthActor {
  uid: string;
  role: UserRole;
  displayName?: string;
}

export interface MarketplaceListResponse {
  items: PublicWorkSummary[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  simulatedPaymentsOnly: boolean;
}

export interface MarketplaceWorkDetailResponse {
  work: WorkPost | PublicWorkSummary;
  applications: WorkApplication[];
  deliverables: WorkDeliverable[];
  disputes: WorkDispute[];
  feedbacks: WorkFeedback[];
  permissions: {
    isClient: boolean;
    isFreelancer: boolean;
    isAdmin: boolean;
  };
  simulatedPaymentsOnly: boolean;
}

export interface MarketplaceDashboardResponse {
  clientWorks: WorkPost[];
  clientApplications: WorkApplication[];
  myApplications: WorkApplication[];
  assignedWorks: WorkPost[];
  adminDisputes: WorkDispute[];
  adminPendingPayments: WorkPost[];
  simulatedPaymentsOnly: boolean;
}

export interface CreateWorkPostPayload {
  title: string;
  description: string;
  category: WorkCategoryId;
  workMode: WorkMode;
  stateId: string;
  districtName: string;
  skillsRequired: string[];
  budgetMinRupees: number;
  budgetMaxRupees: number;
  deadlineDate: string;
  initialStatus: 'DRAFT' | 'PUBLISHED' | 'APPLICATIONS_OPEN';
}

const getAuthToken = async (actor: MarketplaceAuthActor): Promise<string> => {
  // Prefer a real Firebase ID token when signed into a live Firebase session
  if (isFirebaseConfigured && firebaseAuth.currentUser && firebaseAuth.currentUser.uid === actor.uid) {
    try {
      return await firebaseAuth.currentUser.getIdToken();
    } catch {
      // Fall back to server preview HMAC session token in local/dev preview
    }
  }
  return ensurePerformanceSessionToken(actor.uid, actor.role);
};

async function marketplaceFetch<T>(
  path: string,
  options: RequestInit = {},
  actor?: MarketplaceAuthActor | null,
  isRetry = false
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };

  if (actor) {
    const token = await getAuthToken(actor);
    headers.Authorization = `Bearer ${token}`;
    if (actor.displayName) {
      headers['x-actor-name'] = actor.displayName.slice(0, 120);
    }
  }

  const res = await fetch(`/api/marketplace${path}`, { ...options, headers });

  if (res.status === 401 && actor && !isRetry) {
    clearPerformanceSessionToken();
    return marketplaceFetch<T>(path, options, actor, true);
  }

  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(payload.message || payload.error || `Request failed (${res.status})`);
  }
  return payload as T;
}

export const fetchMarketplaceCategories = (): Promise<{
  categories: WorkCategoryMeta[];
  statusLabels: Record<WorkLifecycleStatus, { en: string; hi: string }>;
  simulatedPaymentsOnly: boolean;
}> => marketplaceFetch('/categories');

export const fetchPublicWorks = (params: {
  search?: string;
  category?: string;
  stateId?: string;
  workMode?: string;
  status?: string;
  minBudget?: string;
  maxBudget?: string;
  page?: number;
  limit?: number;
}): Promise<MarketplaceListResponse> => {
  const qs = new URLSearchParams();
  if (params.search?.trim()) qs.set('search', params.search.trim());
  if (params.category && params.category !== 'all') qs.set('category', params.category);
  if (params.stateId && params.stateId !== 'all') qs.set('stateId', params.stateId);
  if (params.workMode && params.workMode !== 'all') qs.set('workMode', params.workMode);
  if (params.status && params.status !== 'all') qs.set('status', params.status);
  if (params.minBudget?.trim()) qs.set('minBudget', params.minBudget.trim());
  if (params.maxBudget?.trim()) qs.set('maxBudget', params.maxBudget.trim());
  qs.set('page', String(params.page || 1));
  qs.set('limit', String(params.limit || 6));
  return marketplaceFetch(`/works?${qs.toString()}`);
};

export const fetchWorkDetail = (
  workId: string,
  actor?: MarketplaceAuthActor | null
): Promise<MarketplaceWorkDetailResponse> =>
  marketplaceFetch(`/works/${encodeURIComponent(workId)}`, {}, actor);

export const fetchMarketplaceDashboard = (
  actor: MarketplaceAuthActor
): Promise<MarketplaceDashboardResponse> =>
  marketplaceFetch('/my/dashboard', {}, actor);

export const createMarketplaceWork = (
  payload: CreateWorkPostPayload,
  actor: MarketplaceAuthActor
): Promise<{ work: WorkPost }> =>
  marketplaceFetch(
    '/works',
    { method: 'POST', body: JSON.stringify({ ...payload, displayName: actor.displayName }) },
    actor
  );

export const publishMarketplaceWork = (
  workId: string,
  status: 'PUBLISHED' | 'APPLICATIONS_OPEN',
  actor: MarketplaceAuthActor
): Promise<{ work: WorkPost }> =>
  marketplaceFetch(
    `/works/${encodeURIComponent(workId)}/publish`,
    { method: 'POST', body: JSON.stringify({ status, displayName: actor.displayName }) },
    actor
  );

export const applyForMarketplaceWork = (
  workId: string,
  payload: {
    coverLetter: string;
    quotedAmountRupees: number;
    estimatedDays: number;
    portfolioUrl?: string;
  },
  actor: MarketplaceAuthActor
): Promise<{ application: WorkApplication }> =>
  marketplaceFetch(
    `/works/${encodeURIComponent(workId)}/apply`,
    { method: 'POST', body: JSON.stringify({ ...payload, displayName: actor.displayName }) },
    actor
  );

export const shortlistMarketplaceApplicant = (
  workId: string,
  appId: string,
  clientNote: string,
  actor: MarketplaceAuthActor
): Promise<{ application: WorkApplication }> =>
  marketplaceFetch(
    `/works/${encodeURIComponent(workId)}/applications/${encodeURIComponent(appId)}/shortlist`,
    { method: 'POST', body: JSON.stringify({ clientNote, displayName: actor.displayName }) },
    actor
  );

export const assignMarketplaceFreelancer = (
  workId: string,
  appId: string,
  agreedAmountRupees: number | undefined,
  actor: MarketplaceAuthActor
): Promise<{ work: WorkPost }> =>
  marketplaceFetch(
    `/works/${encodeURIComponent(workId)}/applications/${encodeURIComponent(appId)}/assign`,
    { method: 'POST', body: JSON.stringify({ agreedAmountRupees, displayName: actor.displayName }) },
    actor
  );

export const startMarketplaceWork = (
  workId: string,
  actor: MarketplaceAuthActor
): Promise<{ work: WorkPost }> =>
  marketplaceFetch(
    `/works/${encodeURIComponent(workId)}/start`,
    { method: 'POST', body: JSON.stringify({ displayName: actor.displayName }) },
    actor
  );

export const validateClientDeliverableFile = (file: File): string | null => {
  const mime = (file.type || '').toLowerCase();
  if (!ALLOWED_DELIVERABLE_MIME_TYPES.includes(mime)) {
    return `Unsupported file type (${mime || 'unknown'}). Allowed: PDF, JPG, PNG, WebP, MP4, TXT, DOC, DOCX.`;
  }
  if (file.size <= 0 || file.size > MAX_DELIVERABLE_FILE_BYTES) {
    return `File "${file.name}" exceeds the 15 MB limit.`;
  }
  return null;
};

/**
 * Uploads deliverable file to Firebase Storage private contract folder when Firebase
 * is configured. Otherwise returns validated metadata for the local test ledger.
 */
export const uploadDeliverableToStorageIfAvailable = async (
  workId: string,
  file: File
): Promise<DeliverableFileMeta> => {
  const err = validateClientDeliverableFile(file);
  if (err) throw new Error(err);

  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
  const storagePath = `private/contracts/${workId}/${Date.now()}_${safeName}`;

  if (isFirebaseConfigured && firebaseAuth.currentUser) {
    try {
      const storageRef = ref(storage, storagePath);
      await uploadBytes(storageRef, file, { contentType: file.type });
      return {
        name: file.name,
        mimeType: file.type,
        sizeBytes: file.size,
        storagePath: `/${storagePath}`,
      };
    } catch {
      // If live Storage rules aren't deployed yet, preserve metadata path in test ledger
    }
  }

  return {
    name: file.name,
    mimeType: file.type,
    sizeBytes: file.size,
    storagePath: `/${storagePath}`,
  };
};

export const submitMarketplaceDeliverable = (
  workId: string,
  payload: { summary: string; externalUrl?: string; files: DeliverableFileMeta[] },
  actor: MarketplaceAuthActor
): Promise<{ work: WorkPost; deliverable: WorkDeliverable }> =>
  marketplaceFetch(
    `/works/${encodeURIComponent(workId)}/deliverables`,
    { method: 'POST', body: JSON.stringify({ ...payload, displayName: actor.displayName }) },
    actor
  );

export const requestMarketplaceRevision = (
  workId: string,
  note: string,
  actor: MarketplaceAuthActor
): Promise<{ work: WorkPost }> =>
  marketplaceFetch(
    `/works/${encodeURIComponent(workId)}/revision`,
    { method: 'POST', body: JSON.stringify({ note, displayName: actor.displayName }) },
    actor
  );

export const reviewMarketplaceWork = (
  workId: string,
  decision: 'accept' | 'reject',
  note: string,
  actor: MarketplaceAuthActor
): Promise<{ work: WorkPost }> =>
  marketplaceFetch(
    `/works/${encodeURIComponent(workId)}/review`,
    { method: 'POST', body: JSON.stringify({ decision, note, displayName: actor.displayName }) },
    actor
  );

export const advanceMarketplaceStatus = (
  workId: string,
  targetStatus: 'COMPLETED' | 'PAYMENT_PROCESSING' | 'PAID',
  actor: MarketplaceAuthActor
): Promise<{ work: WorkPost }> =>
  marketplaceFetch(
    `/works/${encodeURIComponent(workId)}/status`,
    { method: 'POST', body: JSON.stringify({ targetStatus, displayName: actor.displayName }) },
    actor
  );

export const requestPaymentRevision = (
  workId: string,
  proposedAmountRupees: number,
  reason: string,
  actor: MarketplaceAuthActor
): Promise<{ work: WorkPost }> =>
  marketplaceFetch(
    `/works/${encodeURIComponent(workId)}/payment-revision`,
    { method: 'POST', body: JSON.stringify({ proposedAmountRupees, reason, displayName: actor.displayName }) },
    actor
  );

export const respondPaymentRevision = (
  workId: string,
  revId: string,
  decision: 'accept' | 'reject',
  actor: MarketplaceAuthActor
): Promise<{ work: WorkPost }> =>
  marketplaceFetch(
    `/works/${encodeURIComponent(workId)}/payment-revision/${encodeURIComponent(revId)}/respond`,
    { method: 'POST', body: JSON.stringify({ decision, displayName: actor.displayName }) },
    actor
  );

export const raiseMarketplaceDispute = (
  workId: string,
  reason: string,
  evidenceUrl: string,
  actor: MarketplaceAuthActor
): Promise<{ work: WorkPost; dispute: WorkDispute }> =>
  marketplaceFetch(
    `/works/${encodeURIComponent(workId)}/disputes`,
    { method: 'POST', body: JSON.stringify({ reason, evidenceUrl: evidenceUrl || undefined, displayName: actor.displayName }) },
    actor
  );

export const resolveMarketplaceDispute = (
  disputeId: string,
  outcome: 'resolved_client' | 'resolved_freelancer' | 'resolved_split',
  resolutionNote: string,
  actor: MarketplaceAuthActor
): Promise<{ work: WorkPost; dispute: WorkDispute }> =>
  marketplaceFetch(
    `/disputes/${encodeURIComponent(disputeId)}/resolve`,
    { method: 'POST', body: JSON.stringify({ outcome, resolutionNote, displayName: actor.displayName }) },
    actor
  );

export const submitMarketplaceFeedback = (
  workId: string,
  rating: number,
  comment: string,
  actor: MarketplaceAuthActor
): Promise<{ feedback: WorkFeedback }> =>
  marketplaceFetch(
    `/works/${encodeURIComponent(workId)}/feedback`,
    { method: 'POST', body: JSON.stringify({ rating, comment, displayName: actor.displayName }) },
    actor
  );
