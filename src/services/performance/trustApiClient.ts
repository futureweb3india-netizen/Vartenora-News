/**
 * Thin Frontend API Client for the Authoritative Trust Score Engine.
 *
 * SECURITY:
 *  - ZERO trust calculations execute on the client. All scoring, provisional checks,
 *    investigation gates, appeals, restoration, and confidentiality redaction execute
 *    strictly on the backend (`/api/trust/*`).
 *  - Reuses in-memory session token acquisition from `pointsApiClient`.
 */

import { clearPerformanceSessionToken, ensurePerformanceSessionToken } from './pointsApiClient';
import type {
  TrustGrievanceCase,
  TrustPillarScores,
  TrustScoreAppeal,
  TrustScoreCorrectionEntry,
  TrustScoreDashboardView,
  TrustScoreHistoryEntry,
  TrustScoreLevel,
  TrustScorePillarKey,
  TrustScoreRecord,
} from '../../types/performance';
import type { UserRole } from '../../types/user';

export interface TrustOverviewReporter {
  user_id: string;
  display_label: string;
  level: TrustScoreLevel;
  is_provisional: boolean;
  current_trust_score: number | null;
  verified_activity_count: number;
  evaluated_at: string | null;
}

export interface TrustOverviewPayload {
  reporters: TrustOverviewReporter[];
  grievances: TrustGrievanceCase[];
  appeals: TrustScoreAppeal[];
  viewer_role: UserRole;
}

const trustFetch = async <T>(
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

  const res = await fetch(`/api/trust${path}`, { ...options, headers });
  if (res.status === 401 && auth && !isRetry) {
    clearPerformanceSessionToken();
    return trustFetch<T>(path, options, auth, true);
  }
  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(payload.message || payload.error || `Trust request failed (${res.status})`);
  }
  return payload as T;
};

export const fetchTrustDashboardApi = async (
  auth: { uid: string; role: UserRole },
  targetUserId: string
): Promise<TrustScoreDashboardView> => {
  const data = await trustFetch<{ dashboard: TrustScoreDashboardView }>(
    `/dashboard/${encodeURIComponent(targetUserId)}`,
    {},
    auth
  );
  return data.dashboard;
};

export const fetchTrustOverviewApi = async (
  auth: { uid: string; role: UserRole }
): Promise<TrustOverviewPayload> => {
  return trustFetch<TrustOverviewPayload>('/overview', {}, auth);
};

export const submitTrustEvaluationApi = async (
  auth: { uid: string; role: UserRole },
  input: {
    user_id: string;
    pillar_updates?: Partial<TrustPillarScores>;
    pillar_deltas?: Partial<TrustPillarScores>;
    evidence_verified: boolean;
    evidence_reference: string;
    explanation: string;
    confidential_note?: string;
  }
): Promise<{
  record: TrustScoreRecord;
  history: TrustScoreHistoryEntry;
  classification: { level: TrustScoreLevel; label: string; is_provisional: boolean };
}> => {
  return trustFetch('/evaluations', { method: 'POST', body: JSON.stringify(input) }, auth);
};

export const submitVerifiedCorrectionApi = async (
  auth: { uid: string; role: UserRole },
  input: {
    user_id: string;
    story_id: string;
    summary: string;
    proactive_disclosure: boolean;
    evidence_reference: string;
    confidential_note?: string;
  }
): Promise<{
  correction: TrustScoreCorrectionEntry;
  record: TrustScoreRecord;
  history: TrustScoreHistoryEntry;
}> => {
  return trustFetch('/corrections', { method: 'POST', body: JSON.stringify(input) }, auth);
};

export const fileGrievanceApi = async (
  auth: { uid: string; role: UserRole },
  input: {
    user_id: string;
    complaint_summary: string;
    alleged_pillar: TrustScorePillarKey;
    evidence_reference?: string;
  }
): Promise<TrustGrievanceCase> => {
  const data = await trustFetch<{ grievance: TrustGrievanceCase }>(
    '/grievances',
    { method: 'POST', body: JSON.stringify(input) },
    auth
  );
  return data.grievance;
};

export const startGrievanceInvestigationApi = async (
  auth: { uid: string; role: UserRole },
  caseId: string,
  input: { response_window_hours?: number; confidential_note?: string } = {}
): Promise<TrustGrievanceCase> => {
  const data = await trustFetch<{ grievance: TrustGrievanceCase }>(
    `/grievances/${encodeURIComponent(caseId)}/start-investigation`,
    { method: 'POST', body: JSON.stringify(input) },
    auth
  );
  return data.grievance;
};

export const submitReporterResponseApi = async (
  auth: { uid: string; role: UserRole },
  caseId: string,
  input: { response_text: string; counter_evidence?: string }
): Promise<TrustGrievanceCase> => {
  const data = await trustFetch<{ grievance: TrustGrievanceCase }>(
    `/grievances/${encodeURIComponent(caseId)}/respond`,
    { method: 'POST', body: JSON.stringify(input) },
    auth
  );
  return data.grievance;
};

export const resolveGrievanceApi = async (
  auth: { uid: string; role: UserRole },
  caseId: string,
  input: {
    outcome: 'dismissed' | 'resolved_no_action' | 'resolved_adverse_action';
    investigation_completed: boolean;
    evidence_verified: boolean;
    evidence_reference?: string;
    resolution_explanation: string;
    adverse_pillar_deltas?: Partial<TrustPillarScores>;
    response_window_expired_override?: boolean;
    confidential_note?: string;
  }
): Promise<{
  grievance: TrustGrievanceCase;
  record?: TrustScoreRecord;
  history?: TrustScoreHistoryEntry;
}> => {
  return trustFetch(
    `/grievances/${encodeURIComponent(caseId)}/resolve`,
    { method: 'POST', body: JSON.stringify(input) },
    auth
  );
};

export const submitTrustAppealApi = async (
  auth: { uid: string; role: UserRole },
  input: { history_entry_id: string; reason: string; evidence_reference?: string }
): Promise<TrustScoreAppeal> => {
  const data = await trustFetch<{ appeal: TrustScoreAppeal }>(
    '/appeals',
    { method: 'POST', body: JSON.stringify(input) },
    auth
  );
  return data.appeal;
};

export const reviewTrustAppealApi = async (
  auth: { uid: string; role: UserRole },
  appealId: string,
  input: { decision: 'approve_restore' | 'reject'; resolution: string; confidential_note?: string }
): Promise<{
  appeal: TrustScoreAppeal;
  record?: TrustScoreRecord;
  restoration_history?: TrustScoreHistoryEntry;
}> => {
  return trustFetch(
    `/appeals/${encodeURIComponent(appealId)}/review`,
    { method: 'POST', body: JSON.stringify(input) },
    auth
  );
};
