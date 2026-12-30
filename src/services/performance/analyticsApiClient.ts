/**
 * Thin Frontend API Client for Live Role Dashboard Analytics & Public Profiles.
 * Zero client-side scoring or private PII exposure.
 */

import { clearPerformanceSessionToken, ensurePerformanceSessionToken } from './pointsApiClient';
import type { LeaderboardCategoryId, LeaderboardDisplayRow, RewardOptionType, RewardProgramme, RewardWinnerAllocation } from '../../types/performance';
import type { UserRole } from '../../types/user';
import type { PublicWinnerRow } from './rewardsApiClient';

export interface MyAnalyticsOverview {
  period_id: string;
  has_live_data: boolean;
  profile_registered: boolean;
  performance_points: {
    current_month: number;
    previous_month: number;
    lifetime: number;
    active_days_this_month: number;
    verified_contributions: number;
  };
  trust_score: {
    is_provisional: boolean;
    display_label: string;
    score: number | null;
    verified_activity_count: number;
  };
  ranks: {
    national: number | null;
    state: number | null;
    district: number | null;
    category_id: LeaderboardCategoryId;
  };
  monthly_chart: Array<{ period: string; label: string; points: number }>;
  recent_transactions: Array<{
    id: string;
    activity_type: string;
    points_awarded: number;
    status: string;
    created_at: string;
  }>;
  achievements: Array<{ id: string; title: string; detail: string; earned: boolean }>;
  badges: Array<{ id: string; title: string; period_id: string }>;
  improvement_suggestions: string[];
  my_rewards: RewardWinnerAllocation[];
  available_rewards: RewardProgramme[];
  unread_notifications: number;
  assignment_completion_pct: number;
  monthly_earnings_inr: number;
  ad_revenue_points: number;
}

export interface FranchiseAnalyticsOverview {
  period_id: string;
  has_live_data: boolean;
  scope_label: string;
  franchise_performance_score: number;
  monthly_points: number;
  current_rank: number | null;
  state_rank: number | null;
  district_rank: number | null;
  active_team_members: number;
  verified_news_contributions: number;
  ad_revenue_inr: number;
  team_trust_indicators: {
    verified_strong: number;
    provisional: number;
    needs_review: number;
  };
  monthly_targets: Array<{ id: string; label: string; current: number; target: number }>;
  team_leaderboard: LeaderboardDisplayRow[];
}

export interface AdminAnalyticsOverview {
  period_id: string;
  has_live_data: boolean;
  national_leaderboard: LeaderboardDisplayRow[];
  state_comparison: Array<{ state: string; points: number; contributors: number }>;
  district_comparison: Array<{ district: string; state: string; points: number; contributors: number }>;
  franchise_analytics: {
    total_franchise_partners: number;
    top_franchises: LeaderboardDisplayRow[];
  };
  reporter_analytics: {
    total_reporters: number;
    total_freelancers: number;
    total_month_points: number;
    verified_activities_this_month: number;
  };
  trust_overview: {
    excellent: number;
    very_good: number;
    good: number;
    needs_improvement: number;
    review_required: number;
    provisional: number;
  };
  monthly_winners: PublicWinnerRow[];
  reward_programmes_count: number;
}

export interface PublicLeaderboardProfilePayload {
  profile: {
    user_id: string;
    name: string;
    photo_url: string | null;
    designation: string;
    role_bucket: string;
    state: string;
    district: string | null;
    block: string | null;
    franchise_level: string | null;
    verified_badge: boolean;
    joined_at: string;
  };
  trust_badge: {
    display_label: string;
    is_provisional: boolean;
  };
  lifetime_points: number;
  published_contributions: number;
  awards: Array<{
    id: string;
    title: string;
    period_id: string;
    rank: number;
    certificate_code: string | null;
    reward_options: RewardOptionType[];
  }>;
}

const analyticsFetch = async <T>(
  path: string,
  auth?: { uid: string; role: UserRole },
  isRetry = false
): Promise<T> => {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (auth) {
    const token = await ensurePerformanceSessionToken(auth.uid, auth.role);
    headers.Authorization = `Bearer ${token}`;
  }
  const res = await fetch(path, { headers });
  if (res.status === 401 && auth && !isRetry) {
    clearPerformanceSessionToken();
    return analyticsFetch<T>(path, auth, true);
  }
  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(payload.message || payload.error || `Analytics request failed (${res.status})`);
  }
  return payload as T;
};

export const fetchMyAnalyticsOverviewApi = (auth: { uid: string; role: UserRole }) =>
  analyticsFetch<MyAnalyticsOverview>('/api/analytics/my-overview', auth);

export const fetchFranchiseAnalyticsOverviewApi = (auth: { uid: string; role: UserRole }) =>
  analyticsFetch<FranchiseAnalyticsOverview>('/api/analytics/franchise-overview', auth);

export const fetchAdminAnalyticsOverviewApi = (auth: { uid: string; role: UserRole }) =>
  analyticsFetch<AdminAnalyticsOverview>('/api/analytics/admin-overview', auth);

export const fetchPublicLeaderboardProfileApi = (userId: string) =>
  analyticsFetch<PublicLeaderboardProfilePayload>(`/api/leaderboards/profile/${encodeURIComponent(userId)}`);
