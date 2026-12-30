import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Award,
  BarChart3,
  CheckCircle2,
  ChevronRight,
  Clock,
  Info,
  Lightbulb,
  Medal,
  RefreshCw,
  ShieldCheck,
  TrendingUp,
  Trophy,
} from 'lucide-react';
import { useUserProfile } from '../../../hooks/useUserProfile';
import {
  fetchMyAnalyticsOverviewApi,
  type MyAnalyticsOverview,
} from '../../../services/performance/analyticsApiClient';

interface ReporterPerformanceSectionProps {
  onNavigateView?: (view: string) => void;
  onOpenTrustTab?: () => void;
}

const formatActivityLabel = (activityType: string): string =>
  activityType
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase());

const formatRank = (rank: number | null): string => (rank ? `#${rank}` : '—');

export const ReporterPerformanceSection: React.FC<ReporterPerformanceSectionProps> = ({
  onNavigateView,
  onOpenTrustTab,
}) => {
  const { profile } = useUserProfile();
  const [data, setData] = useState<MyAnalyticsOverview | null>(null);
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
      const overview = await fetchMyAnalyticsOverviewApi(auth);
      setData(overview);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load performance overview.');
    } finally {
      setLoading(false);
    }
  }, [auth]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const maxChartPoints = useMemo(() => {
    if (!data?.monthly_chart.length) return 1;
    return Math.max(1, ...data.monthly_chart.map((item) => item.points));
  }, [data]);

  if (!auth) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-6 text-center">
        <ShieldCheck className="w-8 h-8 text-slate-400 mx-auto mb-2" />
        <p className="text-sm font-semibold text-slate-800">Sign in to view your live performance</p>
        <p className="text-xs text-slate-500 mt-1">
          Personal points, Trust Score, and rankings are protected behind your journalist account.
        </p>
      </div>
    );
  }

  return (
    <section className="space-y-6" aria-label="Reporter Performance Overview">
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-slate-200 pb-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-red-700">
            प्रदर्शन एवं रैंक · Performance &amp; Standings
          </p>
          <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
            My Performance Overview
          </h2>
          <p className="text-xs text-slate-600 mt-1">
            Period {data?.period_id || 'Current Month'} · Verified editorial contributions only
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {onNavigateView && (
            <button
              type="button"
              onClick={() => onNavigateView('leaderboards')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-800 hover:bg-slate-50 transition-colors cursor-pointer"
            >
              <Trophy className="w-3.5 h-3.5 text-amber-600" />
              Public Leaderboard
            </button>
          )}
          <button
            type="button"
            onClick={loadData}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 disabled:opacity-60 transition-colors cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-800 rounded-lg px-4 py-3 text-xs font-medium flex items-center justify-between gap-3">
          <span>{error}</span>
          <button
            type="button"
            onClick={loadData}
            className="underline font-bold hover:text-red-900 cursor-pointer shrink-0"
          >
            Retry
          </button>
        </div>
      )}

      {!loading && data && !data.has_live_data && (
        <div className="bg-amber-50 border border-amber-200 rounded-lg px-4 py-3 flex items-start gap-3">
          <Info className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
          <div className="text-xs text-amber-900 leading-relaxed">
            <span className="font-bold">Live Backend Connected · Awaiting Verified Records.</span>{' '}
            No approved point transactions or published snapshots exist for this account yet. Submit
            and get stories editorially approved to earn points and unlock national, state, and
            district ranks.
          </div>
        </div>
      )}

      {/* Primary KPI row: Points, Trust Score, National / State / District Rank */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            My Performance Points
          </p>
          <p className="font-editorial text-3xl font-bold text-slate-900 tabular-nums mt-2">
            {loading ? '—' : data?.performance_points.current_month ?? 0}
          </p>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">
            Lifetime: {data?.performance_points.lifetime ?? 0} · Prev: {data?.performance_points.previous_month ?? 0}
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenTrustTab}
          className="text-left bg-white border border-slate-200 hover:border-emerald-400 rounded-xl p-4 sm:p-5 transition-colors cursor-pointer"
        >
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 flex items-center justify-between">
            <span>My Trust Score</span>
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
          </p>
          <p className="font-editorial text-3xl font-bold text-slate-900 tabular-nums mt-2">
            {loading
              ? '—'
              : data?.trust_score.is_provisional
              ? 'Provisional'
              : `${data?.trust_score.score ?? 0}/100`}
          </p>
          <p className="text-xs text-slate-500 mt-1 truncate">
            {data?.trust_score.display_label || 'Not Enough History'}
          </p>
        </button>

        <div className="bg-slate-900 text-white rounded-xl p-4 sm:p-5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-300">
            My National Rank
          </p>
          <p className="font-editorial text-3xl font-bold text-amber-400 tabular-nums mt-2">
            {loading ? '—' : formatRank(data?.ranks.national ?? null)}
          </p>
          <p className="text-xs text-slate-300 mt-1">All-India Reporters</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            My State Rank
          </p>
          <p className="font-editorial text-3xl font-bold text-slate-900 tabular-nums mt-2">
            {loading ? '—' : formatRank(data?.ranks.state ?? null)}
          </p>
          <p className="text-xs text-slate-500 mt-1">State Unit Standing</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 col-span-2 lg:col-span-1">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            My District Rank
          </p>
          <p className="font-editorial text-3xl font-bold text-slate-900 tabular-nums mt-2">
            {loading ? '—' : formatRank(data?.ranks.district ?? null)}
          </p>
          <p className="text-xs text-slate-500 mt-1">Local Desk Standing</p>
        </div>
      </div>

      {/* Monthly Performance Chart + Recent Point Transactions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="font-editorial text-lg font-bold text-slate-900 flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-red-700" />
                Monthly Performance Chart
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Last 6 months · Approved points only
              </p>
            </div>
            <span className="text-xs font-semibold text-slate-600 tabular-nums">
              {data?.performance_points.active_days_this_month ?? 0} active days this month
            </span>
          </div>

          <div className="grid grid-cols-6 gap-2 sm:gap-4 items-end h-44 pt-4 border-b border-slate-200">
            {(data?.monthly_chart || []).map((month) => {
              const heightPct = month.points > 0 ? Math.max(8, Math.round((month.points / maxChartPoints) * 100)) : 3;
              return (
                <div key={month.period} className="flex flex-col items-center justify-end h-full gap-1.5">
                  <span className="text-[11px] font-bold text-slate-700 tabular-nums">
                    {month.points}
                  </span>
                  <div className="w-full max-w-[44px] h-28 flex items-end bg-slate-100 rounded-t-md overflow-hidden">
                    <div
                      className={`w-full rounded-t-md transition-all duration-500 ${
                        month.period === data?.period_id ? 'bg-red-700' : 'bg-slate-700'
                      }`}
                      style={{ height: `${heightPct}%` }}
                    />
                  </div>
                </div>
              );
            })}
            {!loading && (!data?.monthly_chart || data.monthly_chart.length === 0) && (
              <div className="col-span-6 text-center text-xs text-slate-400 pb-12">
                No monthly point history recorded yet.
              </div>
            )}
          </div>
          <div className="grid grid-cols-6 gap-2 sm:gap-4 pt-2">
            {(data?.monthly_chart || []).map((month) => (
              <div key={`${month.period}-label`} className="text-center text-[11px] font-medium text-slate-600">
                {month.label}
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-editorial text-lg font-bold text-slate-900 flex items-center gap-2">
              <Clock className="w-4 h-4 text-slate-700" />
              Recent Point Transactions
            </h3>
            <span className="text-xs text-slate-500 tabular-nums">
              {data?.recent_transactions.length ?? 0} latest
            </span>
          </div>

          {!data?.recent_transactions.length ? (
            <div className="py-10 text-center text-xs text-slate-500 border border-dashed border-slate-200 rounded-lg">
              No verified point transactions recorded yet.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {data.recent_transactions.map((tx) => (
                <div key={tx.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 truncate">
                      {formatActivityLabel(tx.activity_type)}
                    </p>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      {tx.status} · {new Date(tx.created_at).toLocaleDateString('en-IN')}
                    </p>
                  </div>
                  <span
                    className={`text-sm font-bold tabular-nums shrink-0 ${
                      tx.points_awarded >= 0 ? 'text-emerald-700' : 'text-red-700'
                    }`}
                  >
                    {tx.points_awarded >= 0 ? `+${tx.points_awarded}` : tx.points_awarded}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Achievements, Badges & Improvement Suggestions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <h3 className="font-editorial text-lg font-bold text-slate-900 flex items-center gap-2 mb-4">
            <Award className="w-4 h-4 text-amber-600" />
            My Achievements
          </h3>
          {!data?.achievements.length ? (
            <p className="text-xs text-slate-500">Milestones will appear once records are active.</p>
          ) : (
            <ul className="space-y-3">
              {data.achievements.map((item) => (
                <li key={item.id} className="flex items-start gap-2.5">
                  <CheckCircle2
                    className={`w-4 h-4 shrink-0 mt-0.5 ${
                      item.earned ? 'text-emerald-600' : 'text-slate-300'
                    }`}
                  />
                  <div>
                    <p className={`text-sm font-semibold ${item.earned ? 'text-slate-900' : 'text-slate-500'}`}>
                      {item.title}
                    </p>
                    <p className="text-xs text-slate-500">{item.detail}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <h3 className="font-editorial text-lg font-bold text-slate-900 flex items-center gap-2 mb-4">
            <Medal className="w-4 h-4 text-red-700" />
            My Badges
          </h3>
          {!data?.badges.length ? (
            <div className="py-6 text-center text-xs text-slate-500 border border-dashed border-slate-200 rounded-lg">
              Approved recognition badges will display here after monthly award approvals.
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {data.badges.map((badge) => (
                <li key={badge.id} className="py-2.5 flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-slate-900">{badge.title}</span>
                  <span className="text-xs text-slate-500 tabular-nums shrink-0">{badge.period_id}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <h3 className="font-editorial text-lg font-bold text-slate-900 flex items-center gap-2 mb-4">
            <Lightbulb className="w-4 h-4 text-amber-600" />
            My Improvement Suggestions
          </h3>
          <ul className="space-y-3">
            {(data?.improvement_suggestions || [
              'Submit verified ground reports and follow-up journalism after editorial approval.',
            ]).map((tip, idx) => (
              <li key={idx} className="flex items-start gap-2.5 text-xs text-slate-700 leading-relaxed">
                <TrendingUp className="w-3.5 h-3.5 text-slate-500 shrink-0 mt-0.5" />
                <span>{tip}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* My Rewards */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div>
            <h3 className="font-editorial text-lg font-bold text-slate-900 flex items-center gap-2">
              <Trophy className="w-4 h-4 text-amber-600" />
              My Rewards
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Only editorially reviewed and formally approved awards are shown here.
            </p>
          </div>
          {onNavigateView && (
            <button
              type="button"
              onClick={() => onNavigateView('rewards')}
              className="inline-flex items-center gap-1 text-xs font-bold text-red-700 hover:text-red-800 cursor-pointer shrink-0"
            >
              Open Rewards Dashboard
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {!data?.my_rewards.length ? (
          <div className="py-6 text-center text-xs text-slate-500 border border-dashed border-slate-200 rounded-lg">
            No approved awards assigned yet. Keep building verified journalism and high Trust Score.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 text-slate-500 uppercase tracking-wider">
                <tr>
                  <th className="py-2 pr-4 font-bold">Period</th>
                  <th className="py-2 pr-4 font-bold">Rank</th>
                  <th className="py-2 pr-4 font-bold">Status</th>
                  <th className="py-2 pr-4 font-bold">Award</th>
                  <th className="py-2 font-bold">Certificate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.my_rewards.map((reward) => (
                  <tr key={reward.id}>
                    <td className="py-3 pr-4 font-semibold text-slate-900 tabular-nums">{reward.period_id}</td>
                    <td className="py-3 pr-4 tabular-nums">#{reward.rank}</td>
                    <td className="py-3 pr-4 capitalize text-slate-700">{reward.status.replace(/_/g, ' ')}</td>
                    <td className="py-3 pr-4 font-semibold text-emerald-700 tabular-nums">
                      {reward.prize_amount_inr > 0 ? `₹${reward.prize_amount_inr.toLocaleString('en-IN')}` : 'Recognition'}
                    </td>
                    <td className="py-3 text-slate-600 tabular-nums">{reward.certificate_code || 'Pending'}</td>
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
