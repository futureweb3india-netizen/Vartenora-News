import { auth as firebaseAuth, isFirebaseConfigured } from '../config/firebase';
import {
  clearPerformanceSessionToken,
  ensurePerformanceSessionToken,
} from './performance/pointsApiClient';
import type {
  EarningsAuditLog,
  EarningsDispute,
  EarningsRecord,
  EarningsTransaction,
} from '../types/earnings';
import type { UserRole } from '../types/user';

export interface EarningsAuthActor {
  uid: string;
  role: UserRole;
  displayName?: string;
}

export interface EarningsMetaResponse {
  platformFeeBps: number;
  noEscrowWalletNotice: string;
  appendOnlyLedger: boolean;
  separateFromPointsAndTrust: boolean;
}

export interface EarningsListResponse {
  items: EarningsRecord[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  noEscrowWalletNotice: string;
}

export interface MyEarningsResponse extends EarningsListResponse {
  transactions: EarningsTransaction[];
  disputes: EarningsDispute[];
}

export interface EarningsDetailResponse {
  record: EarningsRecord;
  transactions: EarningsTransaction[];
  disputes: EarningsDispute[];
  noEscrowWalletNotice: string;
}

export interface EarningsAuditLogsResponse {
  logs: EarningsAuditLog[];
  total: number;
}

export interface CreateEarningsRecordPayload {
  idempotencyKey: string;
  payeeUid: string;
  workId: string;
  workTitle: string;
  agreedAmountPaise: number;
  platformFeeBps?: number;
  isTestData?: boolean;
}

const getAuthToken = async (actor: EarningsAuthActor): Promise<string> => {
  if (isFirebaseConfigured && firebaseAuth.currentUser && firebaseAuth.currentUser.uid === actor.uid) {
    try {
      return await firebaseAuth.currentUser.getIdToken();
    } catch {
      // Fall back to server preview HMAC session token in local/dev preview
    }
  }
  return ensurePerformanceSessionToken(actor.uid, actor.role);
};

async function earningsFetch<T>(
  path: string,
  options: RequestInit = {},
  actor?: EarningsAuthActor | null,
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

  const res = await fetch(`/api/earnings${path}`, { ...options, headers });

  if (res.status === 401 && actor && !isRetry) {
    clearPerformanceSessionToken();
    return earningsFetch<T>(path, options, actor, true);
  }

  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(payload.message || payload.error || `Request failed (${res.status})`);
  }
  return payload as T;
}

export const formatInrFromPaise = (paise: number): string => {
  const rupees = Number.isFinite(paise) ? paise / 100 : 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(rupees);
};

export const generateIdempotencyKey = (prefix: string): string => {
  const rand =
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID().slice(0, 12)
      : Math.random().toString(36).slice(2, 14);
  return `${prefix}-${Date.now().toString(36)}-${rand}`;
};

export const getEarningsMeta = () => earningsFetch<EarningsMetaResponse>('/meta');

export const getMyEarnings = (actor: EarningsAuthActor, page = 1, limit = 20) =>
  earningsFetch<MyEarningsResponse>(`/my?page=${page}&limit=${limit}`, {}, actor);

export const listAllEarningsRecords = (actor: EarningsAuthActor, page = 1, limit = 25) =>
  earningsFetch<EarningsListResponse>(`/records?page=${page}&limit=${limit}`, {}, actor);

export const getEarningsRecordDetail = (actor: EarningsAuthActor, recordId: string) =>
  earningsFetch<EarningsDetailResponse>(`/records/${encodeURIComponent(recordId)}`, {}, actor);

export const createEarningsRecordApi = (
  actor: EarningsAuthActor,
  payload: CreateEarningsRecordPayload
) =>
  earningsFetch<{ record: EarningsRecord; noEscrowWalletNotice: string }>(
    '/records',
    { method: 'POST', body: JSON.stringify(payload) },
    actor
  );

export const approveEarningsRecordApi = (
  actor: EarningsAuthActor,
  recordId: string,
  idempotencyKey = generateIdempotencyKey('appr')
) =>
  earningsFetch<{ record: EarningsRecord }>(
    `/records/${encodeURIComponent(recordId)}/approve`,
    { method: 'POST', body: JSON.stringify({ idempotencyKey }) },
    actor
  );

export const markEarningsProcessingApi = (
  actor: EarningsAuthActor,
  recordId: string,
  idempotencyKey = generateIdempotencyKey('proc')
) =>
  earningsFetch<{ record: EarningsRecord }>(
    `/records/${encodeURIComponent(recordId)}/processing`,
    { method: 'POST', body: JSON.stringify({ idempotencyKey }) },
    actor
  );

export const markEarningsPaidApi = (
  actor: EarningsAuthActor,
  recordId: string,
  txReference: string,
  idempotencyKey = generateIdempotencyKey('paid')
) =>
  earningsFetch<{ record: EarningsRecord }>(
    `/records/${encodeURIComponent(recordId)}/mark-paid`,
    { method: 'POST', body: JSON.stringify({ txReference, idempotencyKey }) },
    actor
  );

export const recordEarningsRefundApi = (
  actor: EarningsAuthActor,
  recordId: string,
  refundAmountPaise: number,
  reason: string,
  referenceCode?: string,
  idempotencyKey = generateIdempotencyKey('rfnd')
) =>
  earningsFetch<{ record: EarningsRecord }>(
    `/records/${encodeURIComponent(recordId)}/refund`,
    {
      method: 'POST',
      body: JSON.stringify({ refundAmountPaise, reason, referenceCode, idempotencyKey }),
    },
    actor
  );

export const recordEarningsAdjustmentApi = (
  actor: EarningsAuthActor,
  recordId: string,
  deltaPaise: number,
  reason: string,
  idempotencyKey = generateIdempotencyKey('adj')
) =>
  earningsFetch<{ record: EarningsRecord }>(
    `/records/${encodeURIComponent(recordId)}/adjustment`,
    {
      method: 'POST',
      body: JSON.stringify({ deltaPaise, reason, idempotencyKey }),
    },
    actor
  );

export const openEarningsDisputeApi = (
  actor: EarningsAuthActor,
  recordId: string,
  reason: string,
  evidenceUrl?: string
) =>
  earningsFetch<{ dispute: EarningsDispute }>(
    `/records/${encodeURIComponent(recordId)}/disputes`,
    {
      method: 'POST',
      body: JSON.stringify({ reason, evidenceUrl }),
    },
    actor
  );

export const resolveEarningsDisputeApi = (
  actor: EarningsAuthActor,
  disputeId: string,
  outcome: 'resolved_payee' | 'resolved_platform' | 'resolved_partial',
  resolutionNote: string
) =>
  earningsFetch<{ record: EarningsRecord; dispute: EarningsDispute }>(
    `/disputes/${encodeURIComponent(disputeId)}/resolve`,
    {
      method: 'POST',
      body: JSON.stringify({ outcome, resolutionNote }),
    },
    actor
  );

export const getEarningsAuditLogsApi = (actor: EarningsAuthActor, limit = 50) =>
  earningsFetch<EarningsAuditLogsResponse>(`/audit-logs?limit=${limit}`, {}, actor);
