import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Building2,
  ChevronRight,
  IndianRupee,
  Info,
  RefreshCw,
  ShieldCheck,
  Target,
  Trophy,
  Users,
} from 'lucide-react';
import { useUserProfile } from '../../../hooks/useUserProfile';
import {
  fetchFranchiseAnalyticsOverviewApi,
  type FranchiseAnalyticsOverview,
} from '../../../services/performance/analyticsApiClient';

interface FranchiseOwnerSectionProps {
  onNavigateView?: (view: string) => void;
}

export const FranchiseOwnerSection: React.FC<FranchiseOwnerSectionProps> = ({
  onNavigateView,
}) => {
  const { profile } = useUserProfile();
  const [data, setData] = useState<FranchiseAnalyticsOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const auth = useMemo(
    () => (profile?.uid && profile?.role ? { uid: profile.uid, role: profile.role } : null),
    [profile?.uid, profile?.role]
  );

  const loadData = useCallback(async () => {
    if (!auth) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const overview = await fetchFranchiseAnalyticsOverviewApi(auth);
      setData(overview);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load franchise performance.');
    } finally {
      setLoading(false);
    }
  }, [auth]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  if (!auth) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-6 text-center">
        <Building2 className="w-8 h-8 text-slate-400 mx-auto mb-2" />
        <p className="text-sm font-semibold text-slate-800">Sign in to view bureau performance</p>
      </div>
    );
  }

  return (
    <section className="space-y-6" aria-label="Franchise Owner Performance Dashboard">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-slate-200 pb-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-red-700">
            ब्यूरो एवं फ्रेंचाइज़ी · Franchise Operations
          </p>
          <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
            Franchise Performance Overview
          </h2>
          <p className="text-xs text-slate-600 mt-1">
            {data?.scope_label || 'Territory Scope'} · Period {data?.period_id || 'Current Month'}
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
              Franchise Leaderboard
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

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-800 rounded-lg px-4 py-3 text-xs font-medium">
          {error}
        </div>
      )}

      {!loading && data && !data.has_live_data && (
        <div className="bg-amber-50 border border-amber-200 rounded-lg px-4 py-3 flex items-start gap-3">
          <Info className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
          <p className="text-xs text-amber-900 leading-relaxed">
            <span className="font-bold">Live Backend Connected · No bureau activity recorded yet.</span>{' '}
            Aggregate Trust indicators only — franchise owners cannot view confidential disciplinary notes or arbitrarily adjust reporter Trust Scores.
          </p>
        </div>
      )}

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-slate-900 text-white rounded-xl p-5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-300">
            Franchise Performance Score
          </p>
          <p className="font-editorial text-3xl font-bold text-amber-400 tabular-nums mt-2">
            {loading ? '—' : data?.franchise_performance_score ?? 0}
          </p>
          <p className="text-xs text-slate-300 mt-1 tabular-nums">
            Monthly Points: {data?.monthly_points ?? 0}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Current Rank
          </p>
          <p className="font-editorial text-3xl font-bold text-slate-900 tabular-nums mt-2">
            {loading ? '—' : data?.current_rank ? `#${data.current_rank}` : '—'}
          </p>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">
            District: {data?.district_rank ? `#${data.district_rank}` : '—'} · State: {data?.state_rank ? `#${data.state_rank}` : '—'}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 flex items-center justify-between">
            <span>Active Team Members</span>
            <Users className="w-3.5 h-3.5 text-slate-600" />
          </p>
          <p className="font-editorial text-3xl font-bold text-slate-900 tabular-nums mt-2">
            {loading ? '—' : data?.active_team_members ?? 0}
          </p>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">
            Verified news: {data?.verified_news_contributions ?? 0}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 flex items-center justify-between">
            <span>Advertisement Revenue</span>
            <IndianRupee className="w-3.5 h-3.5 text-emerald-600" />
          </p>
          <p className="font-editorial text-3xl font-bold text-slate-900 tabular-nums mt-2">
            {loading ? '—' : `₹${(data?.ad_revenue_inr ?? 0).toLocaleString('en-IN')}`}
          </p>
          <p className="text-xs text-slate-500 mt-1">Net verified collection</p>
        </div>
      </div>

      {/* Team Trust Indicators + Monthly Targets */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
          <h3 className="font-editorial text-lg font-bold text-slate-900 flex items-center gap-2 mb-1">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            Team Trust Indicators
          </h3>
          <p className="text-xs text-slate-500 mb-5">
            Aggregate health summary only — individual confidential records remain restricted to editorial reviewers.
          </p>
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <span className="text-sm font-medium text-slate-700">Verified Strong (70+)</span>
              <span className="text-lg font-bold text-emerald-700 tabular-nums">
                {data?.team_trust_indicators.verified_strong ?? 0}
              </span>
            </div>
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <span className="text-sm font-medium text-slate-700">Provisional / New Contributors</span>
              <span className="text-lg font-bold text-slate-700 tabular-nums">
                {data?.team_trust_indicators.provisional ?? 0}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-slate-700">Needs Editorial Review (&lt;70)</span>
              <span className="text-lg font-bold text-amber-700 tabular-nums">
                {data?.team_trust_indicators.needs_review ?? 0}
              </span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
          <h3 className="font-editorial text-lg font-bold text-slate-900 flex items-center gap-2 mb-4">
            <Target className="w-4 h-4 text-red-700" />
            Monthly Targets
          </h3>
          {!data?.monthly_targets.length ? (
            <p className="text-xs text-slate-500">No targets configured for this period.</p>
          ) : (
            <div className="space-y-4">
              {data.monthly_targets.map((target) => {
                const pct = target.target > 0 ? Math.min(100, Math.round((target.current / target.target) * 100)) : 0;
                return (
                  <div key={target.id}>
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className="font-semibold text-slate-800">{target.label}</span>
                      <span className="text-slate-600 tabular-nums font-medium">
                        {target.current.toLocaleString('en-IN')} / {target.target.toLocaleString('en-IN')} ({pct}%)
                      </span>
                    </div>
                    <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          pct >= 100 ? 'bg-emerald-600' : 'bg-red-700'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Team Leaderboard */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-editorial text-lg font-bold text-slate-900">Team Leaderboard</h3>
          {onNavigateView && (
            <button
              type="button"
              onClick={() => onNavigateView('leaderboards')}
              className="inline-flex items-center gap-1 text-xs font-bold text-red-700 hover:text-red-800 cursor-pointer"
            >
              View National Rankings
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {!data?.team_leaderboard.length ? (
          <div className="py-8 text-center text-xs text-slate-500 border border-dashed border-slate-200 rounded-lg">
            No team contributors ranked in this territory for the current month yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 text-slate-500 uppercase tracking-wider">
                <tr>
                  <th className="py-2 pr-4 font-bold">Rank</th>
                  <th className="py-2 pr-4 font-bold">Contributor</th>
                  <th className="py-2 pr-4 font-bold">Role</th>
                  <th className="py-2 pr-4 font-bold">Trust Status</th>
                  <th className="py-2 text-right font-bold">Points</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.team_leaderboard.map((row) => (
                  <tr key={row.user_id}>
                    <td className="py-3 pr-4 font-bold text-slate-900 tabular-nums">#{row.rank}</td>
                    <td className="py-3 pr-4 font-semibold text-slate-900">{row.name}</td>
                    <td className="py-3 pr-4 text-slate-600">{row.designation}</td>
                    <td className="py-3 pr-4 text-slate-600">
                      {row.trust_is_provisional ? 'Provisional' : row.trust_level_label}
                    </td>
                    <td className="py-3 text-right font-bold text-slate-900 tabular-nums">
                      {row.period_points}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
};
