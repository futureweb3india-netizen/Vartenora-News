import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ChevronRight,
  IndianRupee,
  Info,
  RefreshCw,
  ShieldCheck,
  Target,
  Trophy,
} from 'lucide-react';
import { useUserProfile } from '../../../hooks/useUserProfile';
import {
  fetchMyAnalyticsOverviewApi,
  type MyAnalyticsOverview,
} from '../../../services/performance/analyticsApiClient';
import { fetchLeaderboardRankingsApi } from '../../../services/performance/leaderboardApiClient';
import type { LeaderboardDisplayRow } from '../../../types/performance';

interface FreelancerPerformanceSectionProps {
  onNavigateView?: (view: string) => void;
}

export const FreelancerPerformanceSection: React.FC<FreelancerPerformanceSectionProps> = ({
  onNavigateView,
}) => {
  const { profile } = useUserProfile();
  const [overview, setOverview] = useState<MyAnalyticsOverview | null>(null);
  const [leaderboardRows, setLeaderboardRows] = useState<LeaderboardDisplayRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const auth = useMemo(
    () => (profile?.uid && profile?.role ? { uid: profile.uid, role: profile.role } : null),
    [profile?.uid, profile?.role]
  );

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [myData, boardData] = await Promise.all([
        auth ? fetchMyAnalyticsOverviewApi(auth) : Promise.resolve(null),
        fetchLeaderboardRankingsApi({
          category: 'national_top_freelancers',
          timeframe: 'monthly',
        }).catch(() => null),
      ]);
      setOverview(myData);
      setLeaderboardRows(boardData?.entries || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load freelancer performance.');
    } finally {
      setLoading(false);
    }
  }, [auth]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  return (
    <section className="space-y-6" aria-label="Freelancer Performance Dashboard">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-slate-200 pb-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-red-700">
            फ्रीलांसर प्रदर्शन · Freelancer Performance
          </p>
          <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
            Earnings, Points &amp; Standings
          </h2>
          <p className="text-xs text-slate-600 mt-1">
            Role-separated Freelancer ranking · Live backend metrics
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {onNavigateView && (
            <button
              type="button"
              onClick={() => onNavigateView('leaderboards')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
            >
              <Trophy className="w-3.5 h-3.5 text-amber-600" />
              Full Leaderboard
            </button>
          )}
          <button
            type="button"
            onClick={loadData}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 disabled:opacity-60 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {!auth && (
        <div className="bg-slate-50 border border-slate-200 rounded-lg px-4 py-3 text-xs text-slate-700">
          Sign in to view your personal monthly earnings, points, Trust Score, and assignment completion.
          The public Freelancer Leaderboard below remains visible.
        </div>
      )}

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-800 rounded-lg px-4 py-3 text-xs font-medium">
          {error}
        </div>
      )}

      {!loading && auth && overview && !overview.has_live_data && (
        <div className="bg-amber-50 border border-amber-200 rounded-lg px-4 py-3 flex items-start gap-3">
          <Info className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
          <p className="text-xs text-amber-900 leading-relaxed">
            <span className="font-bold">No verified freelancer records yet for {overview.period_id}.</span>{' '}
            Completed verified assignments, advertising collections, and approved awards will populate automatically.
          </p>
        </div>
      )}

      {/* 4 Core KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 flex items-center justify-between">
            <span>Monthly Earnings</span>
            <IndianRupee className="w-3.5 h-3.5 text-emerald-600" />
          </p>
          <p className="font-editorial text-3xl font-bold text-slate-900 tabular-nums mt-2">
            {loading || !auth ? '—' : `₹${(overview?.monthly_earnings_inr ?? 0).toLocaleString('en-IN')}`}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Approved awards &amp; ad-based payout
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Performance Points
          </p>
          <p className="font-editorial text-3xl font-bold text-slate-900 tabular-nums mt-2">
            {loading || !auth ? '—' : overview?.performance_points.current_month ?? 0}
          </p>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">
            Lifetime: {overview?.performance_points.lifetime ?? 0} · Ad pts: {overview?.ad_revenue_points ?? 0}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 flex items-center justify-between">
            <span>Trust Score</span>
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
          </p>
          <p className="font-editorial text-3xl font-bold text-slate-900 tabular-nums mt-2">
            {loading || !auth
              ? '—'
              : overview?.trust_score.is_provisional
              ? 'Provisional'
              : `${overview?.trust_score.score ?? 0}/100`}
          </p>
          <p className="text-xs text-slate-500 mt-1 truncate">
            {overview?.trust_score.display_label || 'Not Enough History'}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 flex items-center justify-between">
            <span>Assignment Completion</span>
            <Target className="w-3.5 h-3.5 text-red-700" />
          </p>
          <p className="font-editorial text-3xl font-bold text-slate-900 tabular-nums mt-2">
            {loading || !auth ? '—' : `${overview?.assignment_completion_pct ?? 0}%`}
          </p>
          <div className="w-full h-1.5 bg-slate-100 rounded-full mt-2 overflow-hidden">
            <div
              className="h-full bg-red-700 rounded-full transition-all"
              style={{ width: `${Math.min(100, overview?.assignment_completion_pct ?? 0)}%` }}
            />
          </div>
        </div>
      </div>

      {/* Freelancer Leaderboard + Available Rewards */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-editorial text-lg font-bold text-slate-900">
              Freelancer Leaderboard
            </h3>
            {onNavigateView && (
              <button
                type="button"
                onClick={() => onNavigateView('leaderboards')}
                className="inline-flex items-center gap-1 text-xs font-bold text-red-700 hover:text-red-800 cursor-pointer"
              >
                Explore All
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {!leaderboardRows.length ? (
            <div className="py-10 text-center text-xs text-slate-500 border border-dashed border-slate-200 rounded-lg">
              No freelancer rankings published for this month yet.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {leaderboardRows.slice(0, 6).map((row) => (
                <div key={row.user_id} className="py-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold tabular-nums shrink-0 ${
                        row.rank === 1
                          ? 'bg-amber-100 text-amber-800'
                          : row.rank === 2
                          ? 'bg-slate-200 text-slate-800'
                          : row.rank === 3
                          ? 'bg-orange-100 text-orange-800'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      #{row.rank}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 truncate">{row.name}</p>
                      <p className="text-[11px] text-slate-500 truncate">
                        {row.state} · {row.trust_is_provisional ? 'Provisional' : row.trust_level_label}
                      </p>
                    </div>
                  </div>
                  <span className="text-sm font-bold text-slate-900 tabular-nums shrink-0">
                    {row.period_points} pts
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-editorial text-lg font-bold text-slate-900">
              Available Rewards
            </h3>
            {onNavigateView && (
              <button
                type="button"
                onClick={() => onNavigateView('rewards')}
                className="inline-flex items-center gap-1 text-xs font-bold text-red-700 hover:text-red-800 cursor-pointer"
              >
                Rewards Hub
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {!overview?.available_rewards.length ? (
            <div className="py-10 text-center text-xs text-slate-500 border border-dashed border-slate-200 rounded-lg">
              No active reward programmes open right now. Check back when the monthly cycle launches.
            </div>
          ) : (
            <div className="space-y-3">
              {overview.available_rewards.slice(0, 5).map((prog) => (
                <div key={prog.id} className="border border-slate-200 rounded-lg p-3.5">
                  <p className="text-sm font-bold text-slate-900">{prog.title}</p>
                  <p className="text-xs text-slate-600 mt-1 line-clamp-2">{prog.description}</p>
                  <p className="text-[11px] font-semibold text-emerald-700 mt-2 tabular-nums">
                    {prog.prize_amount_inr > 0
                      ? `Up to ₹${prog.prize_amount_inr.toLocaleString('en-IN')}`
                      : 'Certificate & Recognition'}{' '}
                    · Min Trust {prog.eligibility_rules.min_trust_score}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
