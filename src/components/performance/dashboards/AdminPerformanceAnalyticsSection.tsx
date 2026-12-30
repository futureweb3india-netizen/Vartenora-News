import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  Building2,
  ChevronRight,
  Gift,
  Info,
  MapPin,
  RefreshCw,
  Settings,
  ShieldCheck,
  Trophy,
  Users,
} from 'lucide-react';
import { useUserProfile } from '../../../hooks/useUserProfile';
import {
  fetchAdminAnalyticsOverviewApi,
  type AdminAnalyticsOverview,
} from '../../../services/performance/analyticsApiClient';

interface AdminPerformanceAnalyticsSectionProps {
  onNavigateView?: (view: string) => void;
  onOpenScoringRules: () => void;
  onOpenTrustReview: () => void;
}

export const AdminPerformanceAnalyticsSection: React.FC<AdminPerformanceAnalyticsSectionProps> = ({
  onNavigateView,
  onOpenScoringRules,
  onOpenTrustReview,
}) => {
  const { profile } = useUserProfile();
  const [data, setData] = useState<AdminAnalyticsOverview | null>(null);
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
      const overview = await fetchAdminAnalyticsOverviewApi(auth);
      setData(overview);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load national analytics.');
    } finally {
      setLoading(false);
    }
  }, [auth]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const maxStatePts = useMemo(
    () => Math.max(1, ...(data?.state_comparison.map((s) => s.points) || [1])),
    [data]
  );

  const totalTrustCount = useMemo(() => {
    if (!data?.trust_overview) return 0;
    const t = data.trust_overview;
    return (
      t.excellent +
      t.very_good +
      t.good +
      t.needs_improvement +
      t.review_required +
      t.provisional
    );
  }, [data]);

  return (
    <section className="space-y-6" aria-label="National Admin Performance Analytics">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-slate-200 pb-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-red-700">
            राष्ट्रीय प्रदर्शन एनालिटिक्स · National Command
          </p>
          <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
            Performance &amp; Trust Analytics
          </h2>
          <p className="text-xs text-slate-600 mt-1">
            Period {data?.period_id || 'Current Month'} · Aggregate non-confidential oversight
          </p>
        </div>
        <button
          type="button"
          onClick={loadData}
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 disabled:opacity-60 cursor-pointer shrink-0"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh Analytics
        </button>
      </div>

      {/* Quick Action Controls: Scoring Configuration, Rewards Management, Trust Review, Public Leaderboard */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <button
          type="button"
          onClick={onOpenScoringRules}
          className="flex items-center justify-between gap-3 p-4 rounded-xl border border-slate-200 bg-white hover:border-slate-900 transition-colors text-left cursor-pointer"
        >
          <div>
            <p className="text-xs font-bold text-slate-900">Scoring Configuration</p>
            <p className="text-[11px] text-slate-500 mt-0.5">Manage point rules &amp; caps</p>
          </div>
          <Settings className="w-4 h-4 text-slate-700 shrink-0" />
        </button>

        <button
          type="button"
          onClick={() => onNavigateView?.('admin-rewards')}
          className="flex items-center justify-between gap-3 p-4 rounded-xl border border-slate-200 bg-white hover:border-amber-600 transition-colors text-left cursor-pointer"
        >
          <div>
            <p className="text-xs font-bold text-slate-900">Rewards Management</p>
            <p className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
              {data?.reward_programmes_count ?? 0} programmes configured
            </p>
          </div>
          <Gift className="w-4 h-4 text-amber-600 shrink-0" />
        </button>

        <button
          type="button"
          onClick={onOpenTrustReview}
          className="flex items-center justify-between gap-3 p-4 rounded-xl border border-slate-200 bg-white hover:border-emerald-600 transition-colors text-left cursor-pointer"
        >
          <div>
            <p className="text-xs font-bold text-slate-900">Trust Score Review</p>
            <p className="text-[11px] text-slate-500 mt-0.5">Authorized evidence desk</p>
          </div>
          <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
        </button>

        <button
          type="button"
          onClick={() => onNavigateView?.('leaderboards')}
          className="flex items-center justify-between gap-3 p-4 rounded-xl border border-slate-200 bg-white hover:border-red-700 transition-colors text-left cursor-pointer"
        >
          <div>
            <p className="text-xs font-bold text-slate-900">Public Leaderboard</p>
            <p className="text-[11px] text-slate-500 mt-0.5">Live podium &amp; archives</p>
          </div>
          <Trophy className="w-4 h-4 text-red-700 shrink-0" />
        </button>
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
            <span className="font-bold">Live Backend Connected · Empty Period.</span>{' '}
            Once verified newsroom activities and monthly snapshots are saved, national comparisons,
            franchise analytics, and monthly winners will appear here automatically.
          </p>
        </div>
      )}

      {/* Reporter & Franchise Analytics Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 flex items-center justify-between">
            <span>Reporters</span>
            <Users className="w-3.5 h-3.5 text-slate-600" />
          </p>
          <p className="font-editorial text-3xl font-bold text-slate-900 tabular-nums mt-2">
            {loading ? '—' : data?.reporter_analytics.total_reporters ?? 0}
          </p>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">
            Freelancers: {data?.reporter_analytics.total_freelancers ?? 0}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 flex items-center justify-between">
            <span>Franchise Partners</span>
            <Building2 className="w-3.5 h-3.5 text-amber-600" />
          </p>
          <p className="font-editorial text-3xl font-bold text-slate-900 tabular-nums mt-2">
            {loading ? '—' : data?.franchise_analytics.total_franchise_partners ?? 0}
          </p>
          <p className="text-xs text-slate-500 mt-1">Registered bureau partners</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Monthly Points Awarded
          </p>
          <p className="font-editorial text-3xl font-bold text-slate-900 tabular-nums mt-2">
            {loading ? '—' : (data?.reporter_analytics.total_month_points ?? 0).toLocaleString('en-IN')}
          </p>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">
            {data?.reporter_analytics.verified_activities_this_month ?? 0} verified activities
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Trust Profiles Tracked
          </p>
          <p className="font-editorial text-3xl font-bold text-slate-900 tabular-nums mt-2">
            {loading ? '—' : totalTrustCount}
          </p>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">
            Provisional: {data?.trust_overview.provisional ?? 0}
          </p>
        </div>
      </div>

      {/* National Leaderboard + Trust Score Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-editorial text-lg font-bold text-slate-900 flex items-center gap-2">
              <Trophy className="w-4 h-4 text-amber-600" />
              National Leaderboard
            </h3>
            {onNavigateView && (
              <button
                type="button"
                onClick={() => onNavigateView('leaderboards')}
                className="inline-flex items-center gap-1 text-xs font-bold text-red-700 hover:text-red-800 cursor-pointer"
              >
                Full View
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          {!data?.national_leaderboard.length ? (
            <div className="py-8 text-center text-xs text-slate-500 border border-dashed border-slate-200 rounded-lg">
              No national rankings calculated for this period yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 text-slate-500 uppercase tracking-wider">
                  <tr>
                    <th className="py-2 pr-3 font-bold">Rank</th>
                    <th className="py-2 pr-3 font-bold">Contributor</th>
                    <th className="py-2 pr-3 font-bold">State</th>
                    <th className="py-2 pr-3 font-bold">Trust</th>
                    <th className="py-2 text-right font-bold">Points</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.national_leaderboard.slice(0, 8).map((row) => (
                    <tr key={row.user_id}>
                      <td className="py-2.5 pr-3 font-bold tabular-nums">#{row.rank}</td>
                      <td className="py-2.5 pr-3 font-semibold text-slate-900">{row.name}</td>
                      <td className="py-2.5 pr-3 text-slate-600">{row.state}</td>
                      <td className="py-2.5 pr-3 text-slate-600">
                        {row.trust_is_provisional ? 'Provisional' : row.trust_level_label}
                      </td>
                      <td className="py-2.5 text-right font-bold tabular-nums">{row.period_points}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
          <h3 className="font-editorial text-lg font-bold text-slate-900 flex items-center gap-2 mb-4">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            Trust Score Overview
          </h3>
          <div className="space-y-3 text-xs">
            {[
              { label: '90–100 · Excellent Trust', count: data?.trust_overview.excellent ?? 0, color: 'bg-emerald-600' },
              { label: '80–89 · Very Good', count: data?.trust_overview.very_good ?? 0, color: 'bg-teal-600' },
              { label: '70–79 · Good', count: data?.trust_overview.good ?? 0, color: 'bg-sky-600' },
              { label: '60–69 · Needs Improvement', count: data?.trust_overview.needs_improvement ?? 0, color: 'bg-amber-500' },
              { label: 'Below 60 · Review Required', count: data?.trust_overview.review_required ?? 0, color: 'bg-red-600' },
              { label: 'Provisional / New Users', count: data?.trust_overview.provisional ?? 0, color: 'bg-slate-400' },
            ].map((band) => {
              const pct = totalTrustCount > 0 ? Math.round((band.count / totalTrustCount) * 100) : 0;
              return (
                <div key={band.label}>
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-medium text-slate-700">{band.label}</span>
                    <span className="font-bold text-slate-900 tabular-nums">{band.count}</span>
                  </div>
                  <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                    <div className={`h-full ${band.color} rounded-full`} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* State Comparison + District Comparison */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
          <h3 className="font-editorial text-lg font-bold text-slate-900 flex items-center gap-2 mb-4">
            <BarChart3 className="w-4 h-4 text-red-700" />
            State Comparison
          </h3>
          {!data?.state_comparison.length ? (
            <p className="text-xs text-slate-500 py-6 text-center border border-dashed border-slate-200 rounded-lg">
              No state-level data available for this month yet.
            </p>
          ) : (
            <div className="space-y-3">
              {data.state_comparison.slice(0, 8).map((row) => (
                <div key={row.state}>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-semibold text-slate-800">{row.state}</span>
                    <span className="text-slate-600 tabular-nums">
                      {row.points} pts · {row.contributors} active
                    </span>
                  </div>
                  <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-slate-800 rounded-full"
                      style={{ width: `${Math.max(4, Math.round((row.points / maxStatePts) * 100))}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
          <h3 className="font-editorial text-lg font-bold text-slate-900 flex items-center gap-2 mb-4">
            <MapPin className="w-4 h-4 text-slate-700" />
            District Comparison
          </h3>
          {!data?.district_comparison.length ? (
            <p className="text-xs text-slate-500 py-6 text-center border border-dashed border-slate-200 rounded-lg">
              No district-level data available for this month yet.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {data.district_comparison.slice(0, 8).map((row) => (
                <div key={`${row.state}-${row.district}`} className="py-2.5 flex items-center justify-between text-xs">
                  <div>
                    <p className="font-semibold text-slate-900">{row.district}</p>
                    <p className="text-[11px] text-slate-500">{row.state} · {row.contributors} contributors</p>
                  </div>
                  <span className="font-bold text-slate-900 tabular-nums">{row.points} pts</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Franchise Performance Analytics + Monthly Winners */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
          <h3 className="font-editorial text-lg font-bold text-slate-900 mb-4">
            Franchise Performance Analytics
          </h3>
          {!data?.franchise_analytics.top_franchises.length ? (
            <p className="text-xs text-slate-500 py-6 text-center border border-dashed border-slate-200 rounded-lg">
              No franchise partner rankings recorded yet.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {data.franchise_analytics.top_franchises.slice(0, 6).map((row) => (
                <div key={row.user_id} className="py-2.5 flex items-center justify-between text-xs">
                  <div>
                    <p className="font-semibold text-slate-900">
                      #{row.rank} · {row.name}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {row.state} · {row.trust_is_provisional ? 'Provisional' : row.trust_level_label}
                    </p>
                  </div>
                  <span className="font-bold tabular-nums">{row.period_points} pts</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-editorial text-lg font-bold text-slate-900">Monthly Winners</h3>
            <button
              type="button"
              onClick={() => onNavigateView?.('admin-rewards')}
              className="inline-flex items-center gap-1 text-xs font-bold text-red-700 hover:text-red-800 cursor-pointer"
            >
              Manage Approvals
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
          {!data?.monthly_winners.length ? (
            <p className="text-xs text-slate-500 py-6 text-center border border-dashed border-slate-200 rounded-lg">
              No approved monthly winners published yet.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {data.monthly_winners.slice(0, 6).map((w) => (
                <div key={w.id} className="py-2.5 flex items-center justify-between text-xs gap-2">
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-900 truncate">{w.recipient_name}</p>
                    <p className="text-[11px] text-slate-500 truncate">
                      {w.programme_title} · {w.recipient_location || 'India'}
                    </p>
                  </div>
                  <span className="font-bold text-amber-700 tabular-nums shrink-0">
                    Rank #{w.rank}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
