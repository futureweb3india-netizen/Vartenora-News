/**
 * Thin Frontend API Client for the Dynamic Leaderboard System.
 * Zero client-side ranking math — all rankings, tie-breakers, eligibility gates,
 * snapshots, and corrections run strictly on `/api/leaderboards/*`.
 */

import { clearPerformanceSessionToken, ensurePerformanceSessionToken } from './pointsApiClient';
import type {
  LeaderboardCategoryConfig,
  LeaderboardCategoryId,
  LeaderboardCorrectionRecord,
  LeaderboardGeoFilterLevel,
  LeaderboardParticipantProfile,
  LeaderboardPeriodRecord,
  LeaderboardQueryResult,
  LeaderboardRoleBucket,
  LeaderboardSnapshot,
  LeaderboardTimeframe,
} from '../../types/performance';
import type { UserRole } from '../../types/user';

export interface LeaderboardMetaPayload {
  categories: LeaderboardCategoryConfig[];
  timeframes: LeaderboardTimeframe[];
  geo_levels: LeaderboardGeoFilterLevel[];
  role_buckets: LeaderboardRoleBucket[];
  periods: LeaderboardPeriodRecord[];
}

const lbFetch = async <T>(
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

  const res = await fetch(`/api/leaderboards${path}`, { ...options, headers });
  if (res.status === 401 && auth && !isRetry) {
    clearPerformanceSessionToken();
    return lbFetch<T>(path, options, auth, true);
  }
  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(payload.message || payload.error || `Leaderboard request failed (${res.status})`);
  }
  return payload as T;
};

export const fetchLeaderboardMetaApi = async (): Promise<LeaderboardMetaPayload> => {
  return lbFetch<LeaderboardMetaPayload>('/meta');
};

export const fetchLeaderboardRankingsApi = async (params: {
  category: LeaderboardCategoryId;
  timeframe: LeaderboardTimeframe;
  period_id?: string;
  geo_level?: LeaderboardGeoFilterLevel;
  state?: string;
  division?: string;
  district?: string;
  block?: string;
  village?: string;
  role?: string;
}): Promise<LeaderboardQueryResult> => {
  const q = new URLSearchParams();
  q.set('category', params.category);
  q.set('timeframe', params.timeframe);
  if (params.period_id) q.set('period_id', params.period_id);
  if (params.geo_level) q.set('geo_level', params.geo_level);
  if (params.state) q.set('state', params.state);
  if (params.division) q.set('division', params.division);
  if (params.district) q.set('district', params.district);
  if (params.block) q.set('block', params.block);
  if (params.village) q.set('village', params.village);
  if (params.role && params.role !== 'all') q.set('role', params.role);
  return lbFetch<LeaderboardQueryResult>(`/rankings?${q.toString()}`);
};

export const upsertLeaderboardProfileApi = async (
  auth: { uid: string; role: UserRole },
  input: {
    user_id: string;
    name: string;
    photo_url?: string;
    designation: string;
    role_bucket: LeaderboardRoleBucket;
    state: string;
    division?: string;
    district?: string;
    block?: string;
    village?: string;
    franchise_level?: string;
    verified_badge?: boolean;
  }
): Promise<LeaderboardParticipantProfile> => {
  const data = await lbFetch<{ profile: LeaderboardParticipantProfile }>(
    '/profiles',
    { method: 'POST', body: JSON.stringify(input) },
    auth
  );
  return data.profile;
};

export const finalizeMonthlyPeriodApi = async (
  auth: { uid: string; role: UserRole },
  periodId: string
): Promise<{ period: LeaderboardPeriodRecord; snapshots_created: number }> => {
  return lbFetch('/periods/finalize', { method: 'POST', body: JSON.stringify({ period_id: periodId }) }, auth);
};

export const correctFinalizedPeriodApi = async (
  auth: { uid: string; role: UserRole },
  periodId: string,
  input: { category_id: LeaderboardCategoryId; reason: string; evidence_reference: string }
): Promise<{ snapshot: LeaderboardSnapshot; correction: LeaderboardCorrectionRecord }> => {
  return lbFetch(
    `/periods/${encodeURIComponent(periodId)}/correct`,
    { method: 'POST', body: JSON.stringify(input) },
    auth
  );
};
