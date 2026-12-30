import React, { useEffect, useState } from 'react';
import {
  ShieldCheck,
  AlertCircle,
  CheckCircle2,
  Scale,
  History,
  FileText,
  TrendingUp,
  Info,
  Clock,
  Lock,
} from 'lucide-react';
import { useUserProfile } from '../../../hooks/useUserProfile';
import {
  fetchTrustDashboardApi,
  submitReporterResponseApi,
  submitTrustAppealApi,
} from '../../../services/performance/trustApiClient';
import { TRUST_PILLAR_META } from '../../../services/performance/trustScoreEngine';
import {
  TrustGrievanceStatus,
  TrustScoreDashboardView,
  TrustScoreLevel,
} from '../../../types/performance';

interface TrustScoreDashboardCardProps {
  targetUserId?: string;
}

const LEVEL_STYLES: Record<TrustScoreLevel, string> = {
  [TrustScoreLevel.PROVISIONAL]: 'bg-slate-100 text-slate-700 border-slate-300',
  [TrustScoreLevel.EXCELLENT_TRUST]: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  [TrustScoreLevel.VERY_GOOD]: 'bg-teal-50 text-teal-800 border-teal-200',
  [TrustScoreLevel.GOOD]: 'bg-sky-50 text-sky-800 border-sky-200',
  [TrustScoreLevel.NEEDS_IMPROVEMENT]: 'bg-amber-50 text-amber-800 border-amber-200',
  [TrustScoreLevel.REVIEW_REQUIRED]: 'bg-rose-50 text-rose-800 border-rose-200',
};

export const TrustScoreDashboardCard: React.FC<TrustScoreDashboardCardProps> = ({
  targetUserId,
}) => {
  const { profile } = useUserProfile();
  const [dashboard, setDashboard] = useState<TrustScoreDashboardView | null>(null);
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Reporter grievance response form
  const [respondingCaseId, setRespondingCaseId] = useState<string | null>(null);
  const [responseText, setResponseText] = useState('');
  const [counterEvidence, setCounterEvidence] = useState('');

  // Appeal form
  const [appealingHistoryId, setAppealingHistoryId] = useState<string | null>(null);
  const [appealReason, setAppealReason] = useState('');
  const [appealEvidence, setAppealEvidence] = useState('');

  const effectiveUid = targetUserId || profile?.uid;
  const auth = profile ? { uid: profile.uid, role: profile.role } : undefined;

  const loadDashboard = async () => {
    if (!auth || !effectiveUid) return;
    setLoading(true);
    try {
      const data = await fetchTrustDashboardApi(auth, effectiveUid);
      setDashboard(data);
    } catch (err: any) {
      setNotice({ type: 'err', text: err?.message || 'Unable to load Trust Score dashboard.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile?.uid, profile?.role, effectiveUid]);

  const handleSubmitResponse = async (caseId: string) => {
    if (!auth) return;
    setNotice(null);
    try {
      await submitReporterResponseApi(auth, caseId, {
        response_text: responseText.trim(),
        counter_evidence: counterEvidence.trim() || undefined,
      });
      setRespondingCaseId(null);
      setResponseText('');
      setCounterEvidence('');
      setNotice({ type: 'ok', text: 'Your response and evidence have been recorded for editorial review.' });
      await loadDashboard();
    } catch (err: any) {
      setNotice({ type: 'err', text: err?.message || 'Could not submit response.' });
    }
  };

  const handleSubmitAppeal = async (historyId: string) => {
    if (!auth) return;
    setNotice(null);
    try {
      await submitTrustAppealApi(auth, {
        history_entry_id: historyId,
        reason: appealReason.trim(),
        evidence_reference: appealEvidence.trim() || undefined,
      });
      setAppealingHistoryId(null);
      setAppealReason('');
      setAppealEvidence('');
      setNotice({ type: 'ok', text: 'Appeal filed successfully. An authorized reviewer will inspect the evidence.' });
      await loadDashboard();
    } catch (err: any) {
      setNotice({ type: 'err', text: err?.message || 'Could not submit appeal.' });
    }
  };

  if (!auth || !effectiveUid) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-5 text-xs text-slate-600">
        Sign in to view your Trust Score record.
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Header Summary */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-2xs">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <h3 className="font-editorial text-lg font-bold text-slate-900 flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-emerald-600" />
              <span>Trust Score & Editorial Credibility</span>
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Evaluated independently from Performance Points using verified editorial evidence only.
            </p>
          </div>
          {dashboard && (
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${
                LEVEL_STYLES[dashboard.level]
              }`}
            >
              {dashboard.is_provisional ? <Clock className="h-3.5 w-3.5" /> : <ShieldCheck className="h-3.5 w-3.5" />}
              <span>{dashboard.display_label}</span>
            </span>
          )}
        </div>

        {notice && (
          <div
            className={`mt-4 flex items-center gap-2 rounded-xl border p-3 text-xs font-semibold ${
              notice.type === 'ok'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                : 'border-rose-200 bg-rose-50 text-rose-800'
            }`}
          >
            {notice.type === 'ok' ? <CheckCircle2 className="h-4 w-4 shrink-0" /> : <AlertCircle className="h-4 w-4 shrink-0" />}
            <span>{notice.text}</span>
          </div>
        )}

        {loading && <p className="mt-4 text-xs text-slate-500">Loading verified Trust Score record...</p>}

        {dashboard && (
          <div className="mt-5 space-y-5">
            {/* Score Hero */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <span className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
                  Current Trust Score
                </span>
                {dashboard.is_provisional ? (
                  <div className="mt-2">
                    <p className="text-lg font-bold text-slate-800">Provisional / Not Enough History</p>
                    <p className="text-xs text-slate-500 mt-1">
                      {dashboard.verified_activity_count} / {dashboard.minimum_required_activity} verified evaluations completed.
                    </p>
                    <div className="mt-2 h-2 w-full rounded-full bg-slate-200 overflow-hidden">
                      <div
                        className="h-full bg-slate-600 transition-all"
                        style={{
                          width: `${Math.min(
                            100,
                            (dashboard.verified_activity_count / dashboard.minimum_required_activity) * 100
                          )}%`,
                        }}
                      />
                    </div>
                  </div>
                ) : (
                  <div className="mt-2">
                    <p className="text-3xl font-extrabold text-slate-900">
                      {dashboard.current_trust_score}
                      <span className="text-sm font-semibold text-slate-500"> / 100</span>
                    </p>
                    <p className="text-[11px] text-slate-500 mt-1">
                      Based on {dashboard.verified_activity_count} documented reviews
                    </p>
                  </div>
                )}
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <span className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
                  Evaluation Date
                </span>
                <p className="mt-2 text-sm font-bold text-slate-900">
                  {dashboard.evaluated_at
                    ? new Date(dashboard.evaluated_at).toLocaleString()
                    : 'Not evaluated yet'}
                </p>
                <p className="text-[11px] text-slate-500 mt-1 flex items-center gap-1">
                  <Lock className="h-3 w-3" />
                  <span>Confidential disciplinary notes are never published</span>
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <span className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
                  Appeals & Corrections
                </span>
                <p className="mt-2 text-sm font-bold text-slate-900">
                  {dashboard.appeals.length} Appeal(s) • {dashboard.verified_corrections.length} Correction(s)
                </p>
                <p className="text-[11px] text-slate-500 mt-1">
                  Open complaints have zero penalty until investigated
                </p>
              </div>
            </div>

            {/* 6 Weighted Pillars */}
            <div>
              <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wide mb-3">
                Weighted Trust Pillars (100-Point Model)
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {TRUST_PILLAR_META.map((meta) => {
                  const val = dashboard.pillars ? dashboard.pillars[meta.key] : null;
                  return (
                    <div key={meta.key} className="rounded-xl border border-slate-200 p-3 bg-white">
                      <div className="flex items-center justify-between text-xs gap-2">
                        <span className="font-bold text-slate-900">{meta.label}</span>
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-700">
                          {meta.weightPercent}%
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-1">{meta.description}</p>
                      <div className="mt-2 flex items-center justify-between text-xs font-bold">
                        <span className="text-slate-700">
                          {val !== null ? `${val} / 100` : 'Pending History'}
                        </span>
                      </div>
                      <div className="mt-1 h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className={`h-full transition-all ${
                            val === null
                              ? 'bg-slate-300'
                              : val >= 85
                              ? 'bg-emerald-500'
                              : val >= 70
                              ? 'bg-sky-500'
                              : 'bg-amber-500'
                          }`}
                          style={{ width: val !== null ? `${Math.min(100, val)}%` : '0%' }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Positive Indicators & Improvement Areas */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-4">
                <h4 className="text-xs font-bold text-emerald-900 flex items-center gap-1.5 mb-2">
                  <TrendingUp className="h-4 w-4 text-emerald-600" />
                  <span>Positive Performance Indicators</span>
                </h4>
                {dashboard.positive_indicators.length === 0 ? (
                  <p className="text-xs text-slate-600">No verified indicators recorded yet.</p>
                ) : (
                  <ul className="space-y-2 text-xs">
                    {dashboard.positive_indicators.slice(0, 5).map((item) => (
                      <li key={item.id} className="rounded-lg bg-white border border-emerald-100 p-2.5">
                        <div className="font-bold text-emerald-900">{item.label}</div>
                        <div className="text-slate-600 mt-0.5">{item.detail}</div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="rounded-xl border border-amber-200 bg-amber-50/40 p-4">
                <h4 className="text-xs font-bold text-amber-900 flex items-center gap-1.5 mb-2">
                  <Info className="h-4 w-4 text-amber-600" />
                  <span>Improvement Areas</span>
                </h4>
                {dashboard.improvement_areas.length === 0 ? (
                  <p className="text-xs text-slate-600">No improvement flags currently active.</p>
                ) : (
                  <ul className="space-y-2 text-xs">
                    {dashboard.improvement_areas.slice(0, 5).map((item) => (
                      <li key={item.id} className="rounded-lg bg-white border border-amber-100 p-2.5">
                        <div className="font-bold text-amber-900">{item.label}</div>
                        <div className="text-slate-600 mt-0.5">{item.detail}</div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>

            {/* Verified Corrections */}
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <h4 className="text-xs font-bold text-slate-900 flex items-center gap-1.5 mb-2">
                <FileText className="h-4 w-4 text-slate-600" />
                <span>Verified Corrections ({dashboard.verified_corrections.length})</span>
              </h4>
              {dashboard.verified_corrections.length === 0 ? (
                <p className="text-xs text-slate-500">No verified corrections logged.</p>
              ) : (
                <div className="space-y-2 text-xs">
                  {dashboard.verified_corrections.map((c) => (
                    <div key={c.id} className="rounded-lg border border-slate-200 bg-slate-50 p-2.5 flex flex-wrap justify-between gap-2">
                      <div>
                        <span className="font-bold text-slate-900">Story {c.story_id}</span>
                        <span
                          className={`ml-2 rounded px-1.5 py-0.5 text-[10px] font-bold ${
                            c.proactive_disclosure ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {c.proactive_disclosure ? 'Proactive Disclosure' : 'Post-Review Correction'}
                        </span>
                        <p className="text-slate-600 mt-0.5">{c.summary}</p>
                      </div>
                      <span className="font-mono text-[10px] text-slate-500">Ref: {c.evidence_reference}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Grievance Cases & Opportunity to Respond */}
            {dashboard.grievances.length > 0 && (
              <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2.5">
                <h4 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                  <Scale className="h-4 w-4 text-slate-600" />
                  <span>Grievance & Response Status</span>
                </h4>
                {dashboard.grievances.map((g) => (
                  <div key={g.id} className="rounded-lg border border-slate-200 p-3 text-xs space-y-2">
                    <div className="flex flex-wrap justify-between gap-2">
                      <div>
                        <span className="font-bold text-slate-900">Case {g.id}</span>
                        <span className="ml-2 rounded bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-700">
                          {g.status}
                        </span>
                      </div>
                      <span className="text-[11px] font-semibold text-slate-600">
                        Score impact: {g.score_delta_applied}
                      </span>
                    </div>
                    <p className="text-slate-600">{g.complaint_summary}</p>
                    {g.reporter_response && (
                      <p className="text-[11px] text-emerald-800 bg-emerald-50 border border-emerald-100 rounded p-2">
                        Your response: {g.reporter_response}
                      </p>
                    )}
                    {g.resolution_explanation && (
                      <p className="text-[11px] text-slate-700 bg-slate-50 border border-slate-200 rounded p-2">
                        Resolution: {g.resolution_explanation}
                      </p>
                    )}
                    {g.status === TrustGrievanceStatus.AWAITING_REPORTER_RESPONSE &&
                      !g.reporter_response &&
                      profile?.uid === g.user_id && (
                        <div>
                          {respondingCaseId === g.id ? (
                            <div className="space-y-2 pt-2">
                              <textarea
                                rows={2}
                                value={responseText}
                                onChange={(e) => setResponseText(e.target.value)}
                                placeholder="Provide your factual response (min 10 chars)..."
                                className="w-full rounded border border-slate-300 p-2 text-xs"
                              />
                              <input
                                type="text"
                                value={counterEvidence}
                                onChange={(e) => setCounterEvidence(e.target.value)}
                                placeholder="Counter-evidence reference (optional)"
                                className="w-full rounded border border-slate-300 px-2 py-1.5 text-xs"
                              />
                              <div className="flex gap-2">
                                <button
                                  type="button"
                                  onClick={() => handleSubmitResponse(g.id)}
                                  className="rounded bg-emerald-600 px-3 py-1 font-bold text-white cursor-pointer"
                                >
                                  Submit Response
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setRespondingCaseId(null)}
                                  className="rounded bg-slate-200 px-3 py-1 font-bold text-slate-700 cursor-pointer"
                                >
                                  Cancel
                                </button>
                              </div>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setRespondingCaseId(g.id)}
                              className="rounded bg-amber-600 px-3 py-1 text-[11px] font-bold text-white cursor-pointer"
                            >
                              Submit Your Response
                            </button>
                          )}
                        </div>
                      )}
                  </div>
                ))}
              </div>
            )}

            {/* Appeals Status */}
            {dashboard.appeals.length > 0 && (
              <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2">
                <h4 className="text-xs font-bold text-slate-900">Appeal Status ({dashboard.appeals.length})</h4>
                {dashboard.appeals.map((a) => (
                  <div key={a.id} className="rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-xs">
                    <div className="flex justify-between gap-2">
                      <span className="font-bold text-slate-900">Appeal {a.id}</span>
                      <span className="rounded bg-white border border-slate-200 px-2 py-0.5 text-[10px] font-bold text-slate-700">
                        {a.status}
                      </span>
                    </div>
                    <p className="text-slate-600 mt-1">{a.reason}</p>
                    {a.resolution && <p className="text-[11px] text-slate-700 mt-1">Decision: {a.resolution}</p>}
                  </div>
                ))}
              </div>
            )}

            {/* Score & Review History */}
            <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2.5">
              <h4 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                <History className="h-4 w-4 text-slate-600" />
                <span>Score & Review History ({dashboard.review_history.length})</span>
              </h4>
              {dashboard.review_history.length === 0 ? (
                <p className="text-xs text-slate-500">No documented editorial reviews recorded yet.</p>
              ) : (
                <div className="space-y-2 text-xs">
                  {dashboard.review_history.map((h) => (
                    <div key={h.id} className="rounded-lg border border-slate-200 p-3 space-y-1.5">
                      <div className="flex flex-wrap justify-between gap-2">
                        <div className="font-bold text-slate-900">
                          {h.previous_score} → {h.new_score}
                          {h.is_restored && (
                            <span className="ml-2 rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] text-emerald-800">
                              Overturned & Restored
                            </span>
                          )}
                        </div>
                        <span className="text-[10px] font-mono text-slate-500">
                          {new Date(String(h.created_at)).toLocaleString()}
                        </span>
                      </div>
                      <p className="text-slate-700">{h.reason}</p>
                      <div className="text-[11px] text-slate-500">
                        Evidence: <span className="font-mono">{h.evidence_reference}</span> • Reviewer: {h.reviewer_id}
                      </div>
                      {h.is_adverse && !h.is_restored && profile?.uid === h.user_id && (
                        <div>
                          {appealingHistoryId === h.id ? (
                            <div className="space-y-2 pt-2">
                              <textarea
                                rows={2}
                                value={appealReason}
                                onChange={(e) => setAppealReason(e.target.value)}
                                placeholder="Explain why this assessment should be reviewed (min 10 chars)..."
                                className="w-full rounded border border-slate-300 p-2 text-xs"
                              />
                              <input
                                type="text"
                                value={appealEvidence}
                                onChange={(e) => setAppealEvidence(e.target.value)}
                                placeholder="Supporting evidence reference (optional)"
                                className="w-full rounded border border-slate-300 px-2 py-1.5 text-xs"
                              />
                              <div className="flex gap-2">
                                <button
                                  type="button"
                                  onClick={() => handleSubmitAppeal(h.id)}
                                  className="rounded bg-red-600 px-3 py-1 font-bold text-white cursor-pointer"
                                >
                                  Submit Appeal
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setAppealingHistoryId(null)}
                                  className="rounded bg-slate-200 px-3 py-1 font-bold text-slate-700 cursor-pointer"
                                >
                                  Cancel
                                </button>
                              </div>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setAppealingHistoryId(h.id)}
                              className="rounded border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                            >
                              Appeal Assessment
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
