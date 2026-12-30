/**
 * Thin Frontend API Client for Monthly Rewards & Recognition Management.
 * Zero client-side payout/approval logic — all mutations run authoritatively on `/api/rewards/*`.
 */

import { clearPerformanceSessionToken, ensurePerformanceSessionToken } from './pointsApiClient';
import type {
  MonthlyRewardBudget,
  RewardAuditLogEntry,
  RewardCategoryId,
  RewardCategoryMeta,
  RewardDisqualificationAppeal,
  RewardNotification,
  RewardOptionMeta,
  RewardOptionType,
  RewardProgramme,
  RewardProgrammeStatus,
  RewardReportSummary,
  RewardWinnerAllocation,
} from '../../types/performance';
import type { UserRole } from '../../types/user';

export interface RewardsMetaPayload {
  categories: RewardCategoryMeta[];
  reward_options: RewardOptionMeta[];
  safeguards: {
    no_auto_distribution: boolean;
    recruitment_only_blocked: boolean;
    zero_spam_policy: boolean;
    min_trust_score_floor: number;
  };
}

export interface PublicWinnerRow {
  id: string;
  programme_id: string;
  period_id: string;
  category_id: RewardCategoryId;
  programme_title: string;
  recipient_name: string;
  recipient_designation: string;
  recipient_location: string;
  rank: number;
  period_points: number;
  trust_score: number | null;
  trust_is_provisional: boolean;
  reward_options: RewardOptionType[];
  prize_amount_inr: number;
  status: string;
  certificate_code: string | null;
  approved_at: string | null;
}

export interface RewardsShowcasePayload {
  periods: string[];
  programmes: RewardProgramme[];
  winners: PublicWinnerRow[];
}

export interface UserRewardsPayload {
  allocations: RewardWinnerAllocation[];
  notifications: RewardNotification[];
  appeals: RewardDisqualificationAppeal[];
  earned_badges: Array<{ id: string; title: string; period_id: string }>;
  certificates: Array<{ code: string; title: string; period_id: string; awarded_at: string | null }>;
  unread_count: number;
}

export interface AdminRewardsOverviewPayload {
  period_id: string;
  budget: MonthlyRewardBudget | null;
  programmes: RewardProgramme[];
  allocations: RewardWinnerAllocation[];
  appeals: RewardDisqualificationAppeal[];
  report: RewardReportSummary;
  audit_logs: RewardAuditLogEntry[];
}

const rwFetch = async <T>(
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

  const res = await fetch(`/api/rewards${path}`, { ...options, headers });
  if (res.status === 401 && auth && !isRetry) {
    clearPerformanceSessionToken();
    return rwFetch<T>(path, options, auth, true);
  }
  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(payload.message || payload.error || `Rewards request failed (${res.status})`);
  }
  return payload as T;
};

export const fetchRewardsMetaApi = () => rwFetch<RewardsMetaPayload>('/meta');

export const fetchRewardsShowcaseApi = (periodId?: string) =>
  rwFetch<RewardsShowcasePayload>(`/showcase${periodId ? `?period_id=${encodeURIComponent(periodId)}` : ''}`);

export const fetchMyRewardsApi = (auth: { uid: string; role: UserRole }) =>
  rwFetch<UserRewardsPayload>('/my', {}, auth);

export const markRewardNotifReadApi = (auth: { uid: string; role: UserRole }, notifId: string) =>
  rwFetch(`/notifications/${encodeURIComponent(notifId)}/read`, { method: 'POST' }, auth);

export const submitRewardAppealApi = (
  auth: { uid: string; role: UserRole },
  input: { allocation_id: string; reason: string; evidence_reference: string }
) => rwFetch('/appeals', { method: 'POST', body: JSON.stringify(input) }, auth);

export const fetchAdminRewardsOverviewApi = (auth: { uid: string; role: UserRole }, periodId?: string) =>
  rwFetch<AdminRewardsOverviewPayload>(
    `/admin/overview${periodId ? `?period_id=${encodeURIComponent(periodId)}` : ''}`,
    {},
    auth
  );

export const setMonthlyBudgetApi = (
  auth: { uid: string; role: UserRole },
  periodId: string,
  totalBudgetInr: number
) =>
  rwFetch<{ budget: MonthlyRewardBudget }>(
    '/admin/budgets',
    { method: 'POST', body: JSON.stringify({ period_id: periodId, total_budget_inr: totalBudgetInr }) },
    auth
  );

export const createRewardProgrammeApi = (
  auth: { uid: string; role: UserRole },
  input: {
    period_id: string;
    category_id: RewardCategoryId;
    title?: string;
    description?: string;
    reward_options: RewardOptionType[];
    prize_amount_inr: number;
    budget_cap_inr: number;
    winner_count: number;
    announcement_date: string;
    min_trust_score: number;
    min_verified_activities: number;
    min_active_days: number;
    requires_established_trust?: boolean;
    eligibility_summary?: string;
    status?: RewardProgrammeStatus;
  }
) => rwFetch<{ programme: RewardProgramme }>('/admin/programmes', { method: 'POST', body: JSON.stringify(input) }, auth);

export const generateProgrammeNomineesApi = (
  auth: { uid: string; role: UserRole },
  programmeId: string
) =>
  rwFetch<{ nominees: RewardWinnerAllocation[]; skipped_ineligible_count: number }>(
    `/admin/programmes/${encodeURIComponent(programmeId)}/nominate`,
    { method: 'POST', body: JSON.stringify({}) },
    auth
  );

export const reviewRewardAllocationApi = (
  auth: { uid: string; role: UserRole },
  allocationId: string,
  action: 'mark_under_review' | 'approve',
  notes?: string
) =>
  rwFetch<{ allocation: RewardWinnerAllocation }>(
    `/admin/allocations/${encodeURIComponent(allocationId)}/review`,
    { method: 'POST', body: JSON.stringify({ action, notes }) },
    auth
  );

export const disburseRewardAllocationApi = (
  auth: { uid: string; role: UserRole },
  allocationId: string,
  input: { disbursement_method: string; disbursement_reference: string; notes?: string }
) =>
  rwFetch<{ allocation: RewardWinnerAllocation }>(
    `/admin/allocations/${encodeURIComponent(allocationId)}/disburse`,
    { method: 'POST', body: JSON.stringify(input) },
    auth
  );

export const disqualifyRewardAllocationApi = (
  auth: { uid: string; role: UserRole },
  allocationId: string,
  input: { reason: string; evidence_reference: string }
) =>
  rwFetch<{ allocation: RewardWinnerAllocation }>(
    `/admin/allocations/${encodeURIComponent(allocationId)}/disqualify`,
    { method: 'POST', body: JSON.stringify(input) },
    auth
  );

export const resolveRewardAppealApi = (
  auth: { uid: string; role: UserRole },
  appealId: string,
  input: { decision: 'approve_reinstate' | 'reject'; resolution: string }
) =>
  rwFetch<{ appeal: RewardDisqualificationAppeal; allocation: RewardWinnerAllocation }>(
    `/admin/appeals/${encodeURIComponent(appealId)}/resolve`,
    { method: 'POST', body: JSON.stringify(input) },
    auth
  );
