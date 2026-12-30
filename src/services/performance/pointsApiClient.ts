/**
 * Frontend API Client for the Authoritative Performance Points Engine.
 *
 * SECURITY:
 *  - ZERO point calculations happen on the client. All scoring, caps, duplicate
 *    prevention, refunds, and adjustments execute strictly on the backend (`/api/performance/*`).
 *  - Preview bearer tokens are held ONLY in JS memory (never localStorage/sessionStorage).
 */

import type {
  ActivityEventInput,
  AdminAdjustmentInput,
  EngineEvaluationResult,
  RefundAdjustmentInput,
} from './pointsEngine';
import type {
  PerformanceAuditLog,
  PerformanceDispute,
  PerformancePointRule,
  PerformancePointTransaction,
  UserPerformanceSummary,
} from '../../types/performance';
import type { UserRole } from '../../types/user';

// In-memory token store (never persisted in localStorage)
let memorySessionToken: string | null = null;
let memorySessionUid: string | null = null;
let memorySessionRole: UserRole | null = null;
let inflightSessionPromise: Promise<string> | null = null;

export const ensurePerformanceSessionToken = async (
  uid: string,
  role: UserRole
): Promise<string> => {
  if (memorySessionToken && memorySessionUid === uid && memorySessionRole === role) {
    return memorySessionToken;
  }
  if (inflightSessionPromise && memorySessionUid === uid && memorySessionRole === role) {
    return inflightSessionPromise;
  }

  memorySessionUid = uid;
  memorySessionRole = role;

  inflightSessionPromise = (async () => {
    try {
      const res = await fetch('/api/performance/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ uid, role }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({ message: 'Session initialization failed' }));
        throw new Error(err.message || err.error || 'Could not acquire performance session token.');
      }

      const data = await res.json();
      memorySessionToken = data.token;
      return data.token as string;
    } catch (err) {
      memorySessionToken = null;
      memorySessionUid = null;
      memorySessionRole = null;
      throw err;
    } finally {
      inflightSessionPromise = null;
    }
  })();

  return inflightSessionPromise;
};

export const clearPerformanceSessionToken = (): void => {
  memorySessionToken = null;
  memorySessionUid = null;
  memorySessionRole = null;
  inflightSessionPromise = null;
};

const apiFetch = async <T>(
  path: string,
  options: RequestInit = {},
  auth?: { uid: string; role: UserRole },
  isRetry = false
): Promise<T> => {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };

  if (auth) {
    const token = await ensurePerformanceSessionToken(auth.uid, auth.role);
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`/api/performance${path}`, {
    ...options,
    headers,
  });
  if (res.status === 401 && auth && !isRetry) {
    clearPerformanceSessionToken();
    return apiFetch<T>(path, options, auth, true);
  }
  const payload = await res.json().catch(() => ({}));
  if (!res.ok && res.status !== 422) {
    throw new Error(payload.message || payload.error || `Request failed (${res.status})`);
  }
  return payload as T;
};

export const fetchPointRules = async (): Promise<PerformancePointRule[]> => {
  const data = await apiFetch<{ rules: PerformancePointRule[] }>('/rules');
  return data.rules || [];
};

export const updatePointRuleApi = async (
  auth: { uid: string; role: UserRole },
  ruleId: string,
  patch: Partial<
    Pick<
      PerformancePointRule,
      | 'points'
      | 'maximum_daily_limit'
      | 'maximum_monthly_limit'
      | 'active'
      | 'approval_required'
      | 'story_point_cap'
      | 'unit_amount_inr'
      | 'min_retention_days'
      | 'description'
    >
  >
): Promise<PerformancePointRule> => {
  const data = await apiFetch<{ rule: PerformancePointRule }>(
    `/rules/${encodeURIComponent(ruleId)}`,
    { method: 'PUT', body: JSON.stringify(patch) },
    auth
  );
  return data.rule;
};

export const submitApprovedPerformanceEvent = async (
  auth: { uid: string; role: UserRole },
  event: ActivityEventInput
): Promise<EngineEvaluationResult> => {
  return apiFetch<EngineEvaluationResult>(
    '/events',
    { method: 'POST', body: JSON.stringify(event) },
    auth
  );
};

export const submitRefundAdjustmentApi = async (
  auth: { uid: string; role: UserRole },
  input: RefundAdjustmentInput
): Promise<{
  original: PerformancePointTransaction;
  adjustment: PerformancePointTransaction;
  summary: UserPerformanceSummary;
}> => {
  return apiFetch('/refunds', { method: 'POST', body: JSON.stringify(input) }, auth);
};

export const submitAdminAdjustmentApi = async (
  auth: { uid: string; role: UserRole },
  input: AdminAdjustmentInput
): Promise<{
  transaction: PerformancePointTransaction;
  summary: UserPerformanceSummary;
}> => {
  return apiFetch('/adjustments', { method: 'POST', body: JSON.stringify(input) }, auth);
};

export const fetchPerformanceTransactions = async (
  auth: { uid: string; role: UserRole },
  params?: { user_id?: string; status?: string }
): Promise<PerformancePointTransaction[]> => {
  const q = new URLSearchParams();
  if (params?.user_id) q.set('user_id', params.user_id);
  if (params?.status) q.set('status', params.status);
  const suffix = q.toString() ? `?${q.toString()}` : '';
  const data = await apiFetch<{ transactions: PerformancePointTransaction[] }>(
    `/transactions${suffix}`,
    {},
    auth
  );
  return data.transactions || [];
};

export const fetchUserPerformanceSummary = async (
  auth: { uid: string; role: UserRole },
  userId: string
): Promise<UserPerformanceSummary> => {
  const data = await apiFetch<{ summary: UserPerformanceSummary }>(
    `/summary/${encodeURIComponent(userId)}`,
    {},
    auth
  );
  return data.summary;
};

export const fetchPerformanceDisputes = async (
  auth: { uid: string; role: UserRole }
): Promise<PerformanceDispute[]> => {
  const data = await apiFetch<{ disputes: PerformanceDispute[] }>('/disputes', {}, auth);
  return data.disputes || [];
};

export const submitPerformanceAppealApi = async (
  auth: { uid: string; role: UserRole },
  input: { transaction_id: string; dispute_reason: string; evidence?: string }
): Promise<PerformanceDispute> => {
  const data = await apiFetch<{ dispute: PerformanceDispute }>(
    '/disputes',
    { method: 'POST', body: JSON.stringify(input) },
    auth
  );
  return data.dispute;
};

export const reviewPerformanceAppealApi = async (
  auth: { uid: string; role: UserRole },
  disputeId: string,
  input: { decision: 'approve' | 'reject'; resolution: string; award_points_override?: number }
): Promise<{ dispute: PerformanceDispute; adjustment?: PerformancePointTransaction }> => {
  return apiFetch(
    `/disputes/${encodeURIComponent(disputeId)}/review`,
    { method: 'POST', body: JSON.stringify(input) },
    auth
  );
};

export const fetchPerformanceAuditLogs = async (
  auth: { uid: string; role: UserRole }
): Promise<PerformanceAuditLog[]> => {
  const data = await apiFetch<{ audit_logs: PerformanceAuditLog[] }>('/audit-logs', {}, auth);
  return data.audit_logs || [];
};
