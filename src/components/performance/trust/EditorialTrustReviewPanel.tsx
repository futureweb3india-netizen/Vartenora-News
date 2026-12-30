import React, { useEffect, useState } from 'react';
import {
  ShieldCheck,
  AlertCircle,
  CheckCircle2,
  Scale,
  FileText,
  ClipboardCheck,
  Users,
  Lock,
} from 'lucide-react';
import { useUserProfile } from '../../../hooks/useUserProfile';
import {
  fetchTrustOverviewApi,
  fileGrievanceApi,
  resolveGrievanceApi,
  reviewTrustAppealApi,
  startGrievanceInvestigationApi,
  submitTrustEvaluationApi,
  submitVerifiedCorrectionApi,
  TrustOverviewPayload,
} from '../../../services/performance/trustApiClient';
import { TRUST_PILLAR_META } from '../../../services/performance/trustScoreEngine';
import {
  TrustAppealStatus,
  TrustGrievanceStatus,
  TrustScorePillarKey,
} from '../../../types/performance';
import { TrustScoreDashboardCard } from './TrustScoreDashboardCard';

export const EditorialTrustReviewPanel: React.FC = () => {
  const { profile } = useUserProfile();
  const [subTab, setSubTab] = useState<'overview' | 'evaluate' | 'grievances' | 'corrections' | 'appeals'>('overview');
  const [overview, setOverview] = useState<TrustOverviewPayload | null>(null);
  const [selectedUserId, setSelectedUserId] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Evidence Evaluation Form
  const [evalUserId, setEvalUserId] = useState('');
  const [evalPillar, setEvalPillar] = useState<TrustScorePillarKey>('accuracy_score');
  const [evalDelta, setEvalDelta] = useState('5');
  const [evalEvidenceRef, setEvalEvidenceRef] = useState('');
  const [evalVerified, setEvalVerified] = useState(true);
  const [evalExplanation, setEvalExplanation] = useState('');
  const [evalConfidential, setEvalConfidential] = useState('');

  // Verified Correction Form
  const [corUserId, setCorUserId] = useState('');
  const [corStoryId, setCorStoryId] = useState('');
  const [corSummary, setCorSummary] = useState('');
  const [corEvidenceRef, setCorEvidenceRef] = useState('');
  const [corProactive, setCorProactive] = useState(true);

  // Grievance Filing Form
  const [grvUserId, setGrvUserId] = useState('');
  const [grvPillar, setGrvPillar] = useState<TrustScorePillarKey>('accuracy_score');
  const [grvSummary, setGrvSummary] = useState('');
  const [grvEvidenceRef, setGrvEvidenceRef] = useState('');

  const auth = profile ? { uid: profile.uid, role: profile.role } : undefined;
  const isAuthorized =
    profile?.role === 'editor' || profile?.role === 'admin' || profile?.role === 'super_admin';

  const loadOverview = async () => {
    if (!auth || !isAuthorized) return;
    setLoading(true);
    try {
      const data = await fetchTrustOverviewApi(auth);
      setOverview(data);
    } catch (err: any) {
      setNotice({ type: 'err', text: err?.message || 'Unable to load Trust Score review overview.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOverview();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile?.uid, profile?.role]);

  if (!isAuthorized) {
    return (
      <div className="rounded-xl border border-rose-200 bg-rose-50 p-5 text-xs font-semibold text-rose-800 flex items-center gap-2">
        <Lock className="h-4 w-4 shrink-0" />
        <span>Restricted: Trust Score editorial review is limited to authorized editors and admins.</span>
      </div>
    );
  }

  const handleEvaluate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth) return;
    setNotice(null);
    const deltaNum = Number(evalDelta);
    if (!Number.isFinite(deltaNum) || Math.abs(deltaNum) > 40) {
      setNotice({ type: 'err', text: 'Pillar delta must be a finite number between -40 and +40.' });
      return;
    }
    try {
      await submitTrustEvaluationApi(auth, {
        user_id: evalUserId.trim(),
        pillar_deltas: { [evalPillar]: deltaNum },
        evidence_verified: evalVerified,
        evidence_reference: evalEvidenceRef.trim(),
        explanation: evalExplanation.trim(),
        confidential_note: evalConfidential.trim() || undefined,
      });
      setEvalExplanation('');
      setEvalEvidenceRef('');
      setEvalConfidential('');
      setNotice({ type: 'ok', text: 'Verified evidence evaluation recorded and audited.' });
      await loadOverview();
    } catch (err: any) {
      setNotice({ type: 'err', text: err?.message || 'Evaluation rejected by backend policy.' });
    }
  };

  const handleCorrection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth) return;
    setNotice(null);
    try {
      await submitVerifiedCorrectionApi(auth, {
        user_id: corUserId.trim(),
        story_id: corStoryId.trim(),
        summary: corSummary.trim(),
        proactive_disclosure: corProactive,
        evidence_reference: corEvidenceRef.trim(),
      });
      setCorStoryId('');
      setCorSummary('');
      setCorEvidenceRef('');
      setNotice({ type: 'ok', text: 'Verified correction logged and Trust Score updated transparently.' });
      await loadOverview();
    } catch (err: any) {
      setNotice({ type: 'err', text: err?.message || 'Could not record correction.' });
    }
  };

  const handleFileGrievance = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth) return;
    setNotice(null);
    try {
      await fileGrievanceApi(auth, {
        user_id: grvUserId.trim(),
        alleged_pillar: grvPillar,
        complaint_summary: grvSummary.trim(),
        evidence_reference: grvEvidenceRef.trim() || undefined,
      });
      setGrvSummary('');
      setGrvEvidenceRef('');
      setNotice({
        type: 'ok',
        text: 'Complaint logged with zero score penalty pending formal investigation.',
      });
      await loadOverview();
    } catch (err: any) {
      setNotice({ type: 'err', text: err?.message || 'Could not log grievance.' });
    }
  };

  const handleStartInvestigation = async (caseId: string) => {
    if (!auth) return;
    setNotice(null);
    try {
      await startGrievanceInvestigationApi(auth, caseId, { response_window_hours: 72 });
      setNotice({ type: 'ok', text: 'Investigation started. Reporter given 72 hours to respond.' });
      await loadOverview();
    } catch (err: any) {
      setNotice({ type: 'err', text: err?.message || 'Could not start investigation.' });
    }
  };

  const handleResolveGrievance = async (
    caseId: string,
    outcome: 'dismissed' | 'resolved_no_action' | 'resolved_adverse_action'
  ) => {
    if (!auth) return;
    setNotice(null);
    try {
      await resolveGrievanceApi(auth, caseId, {
        outcome,
        investigation_completed: true,
        evidence_verified: outcome === 'resolved_adverse_action',
        evidence_reference: outcome === 'resolved_adverse_action' ? `inv:${caseId}` : undefined,
        resolution_explanation:
          outcome === 'resolved_adverse_action'
            ? 'Adverse finding verified following completed investigation and reporter response opportunity.'
            : 'Complaint reviewed and closed with zero adverse Trust Score impact.',
      });
      setNotice({ type: 'ok', text: `Grievance resolved as ${outcome}.` });
      await loadOverview();
    } catch (err: any) {
      setNotice({ type: 'err', text: err?.message || 'Resolution blocked by due-process safeguard.' });
    }
  };

  const handleAppealDecision = async (appealId: string, decision: 'approve_restore' | 'reject') => {
    if (!auth) return;
    setNotice(null);
    try {
      await reviewTrustAppealApi(auth, appealId, {
        decision,
        resolution:
          decision === 'approve_restore'
            ? 'Appeal upheld after independent evidence review; prior score restored.'
            : 'Appeal denied after reviewing documented evidence and editorial record.',
      });
      setNotice({
        type: 'ok',
        text:
          decision === 'approve_restore'
            ? 'Appeal approved — Trust Score restored and history preserved.'
            : 'Appeal rejected with documented rationale.',
      });
      await loadOverview();
    } catch (err: any) {
      setNotice({ type: 'err', text: err?.message || 'Appeal decision failed.' });
    }
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-2xs space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
        <div>
          <h3 className="font-editorial text-base font-bold text-slate-900 flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-purple-600" />
            <span>Authorized Editorial Trust Score Review Panel</span>
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Separate from Performance Points • Franchise owners cannot alter Trust Scores • Evidence & due-process required
          </p>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-purple-50 border border-purple-200 px-3 py-1 text-[11px] font-bold text-purple-700">
          <Lock className="h-3.5 w-3.5" />
          Confidential Review
        </span>
      </div>

      {notice && (
        <div
          className={`flex items-center gap-2 rounded-xl border p-3 text-xs font-semibold ${
            notice.type === 'ok'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-rose-200 bg-rose-50 text-rose-800'
          }`}
        >
          {notice.type === 'ok' ? <CheckCircle2 className="h-4 w-4 shrink-0" /> : <AlertCircle className="h-4 w-4 shrink-0" />}
          <span>{notice.text}</span>
        </div>
      )}

      <div className="flex flex-wrap gap-2 text-xs">
        {([
          { id: 'overview', label: `Reporters (${overview?.reporters.length || 0})`, icon: Users },
          { id: 'evaluate', label: 'Evidence Evaluation', icon: ClipboardCheck },
          { id: 'corrections', label: 'Verified Corrections', icon: FileText },
          { id: 'grievances', label: `Grievances (${overview?.grievances.length || 0})`, icon: Scale },
          { id: 'appeals', label: `Appeals (${overview?.appeals.length || 0})`, icon: ShieldCheck },
        ] as const).map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-bold cursor-pointer transition-colors ${
                subTab === t.id ? 'bg-purple-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {loading && <p className="text-xs text-slate-500">Loading authorized review data...</p>}

      {subTab === 'overview' && (
        <div className="space-y-4">
          {!overview || overview.reporters.length === 0 ? (
            <p className="text-xs text-slate-500 py-4 text-center">
              No reporters have documented Trust Score evaluations yet. Use Evidence Evaluation to record the first verified review.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-slate-600 font-bold">
                    <th className="p-2.5">Reporter UID</th>
                    <th className="p-2.5">Trust Score</th>
                    <th className="p-2.5">Level</th>
                    <th className="p-2.5">Verified Reviews</th>
                    <th className="p-2.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {overview.reporters.map((r) => (
                    <tr key={r.user_id}>
                      <td className="p-2.5 font-mono font-bold text-slate-900">{r.user_id}</td>
                      <td className="p-2.5 font-bold">
                        {r.is_provisional ? 'Provisional' : `${r.current_trust_score} / 100`}
                      </td>
                      <td className="p-2.5">{r.display_label}</td>
                      <td className="p-2.5">{r.verified_activity_count}</td>
                      <td className="p-2.5 text-right">
                        <button
                          type="button"
                          onClick={() => setSelectedUserId(r.user_id)}
                          className="rounded border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-bold hover:bg-slate-50 cursor-pointer"
                        >
                          Inspect Record
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {selectedUserId && (
            <div className="pt-2">
              <div className="flex justify-end mb-2">
                <button
                  type="button"
                  onClick={() => setSelectedUserId('')}
                  className="text-xs font-bold text-slate-600 hover:text-slate-900 cursor-pointer"
                >
                  Close Inspected Record
                </button>
              </div>
              <TrustScoreDashboardCard targetUserId={selectedUserId} />
            </div>
          )}
        </div>
      )}

      {subTab === 'evaluate' && (
        <form onSubmit={handleEvaluate} className="max-w-2xl space-y-3 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Reporter UID</label>
              <input
                type="text"
                required
                value={evalUserId}
                onChange={(e) => setEvalUserId(e.target.value)}
                placeholder="e.g. staff-reporter"
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Pillar</label>
              <select
                value={evalPillar}
                onChange={(e) => setEvalPillar(e.target.value as TrustScorePillarKey)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 bg-white"
              >
                {TRUST_PILLAR_META.map((m) => (
                  <option key={m.key} value={m.key}>
                    {m.label} ({m.weightPercent}%)
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Delta (+/-)</label>
              <input
                type="number"
                required
                min={-40}
                max={40}
                value={evalDelta}
                onChange={(e) => setEvalDelta(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Evidence Reference (required)</label>
              <input
                type="text"
                required
                minLength={4}
                value={evalEvidenceRef}
                onChange={(e) => setEvalEvidenceRef(e.target.value)}
                placeholder="e.g. story_101:factcheck_log"
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
              />
            </div>
            <div className="flex items-end pb-2">
              <label className="inline-flex items-center gap-2 font-bold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={evalVerified}
                  onChange={(e) => setEvalVerified(e.target.checked)}
                />
                <span>Evidence is documented & verified</span>
              </label>
            </div>
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">
              Transparent Explanation (visible to reporter, min 10 chars)
            </label>
            <textarea
              required
              minLength={10}
              rows={2}
              value={evalExplanation}
              onChange={(e) => setEvalExplanation(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2"
            />
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">
              Confidential Reviewer Note (optional — never published or shown to reporter)
            </label>
            <textarea
              rows={2}
              value={evalConfidential}
              onChange={(e) => setEvalConfidential(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2"
            />
          </div>

          <button
            type="submit"
            className="rounded-lg bg-purple-600 hover:bg-purple-700 px-4 py-2 font-bold text-white cursor-pointer"
          >
            Submit Verified Evaluation
          </button>
        </form>
      )}

      {subTab === 'corrections' && (
        <form onSubmit={handleCorrection} className="max-w-2xl space-y-3 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Reporter UID</label>
              <input
                type="text"
                required
                value={corUserId}
                onChange={(e) => setCorUserId(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Story ID</label>
              <input
                type="text"
                required
                value={corStoryId}
                onChange={(e) => setCorStoryId(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Evidence Reference</label>
              <input
                type="text"
                required
                value={corEvidenceRef}
                onChange={(e) => setCorEvidenceRef(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
              />
            </div>
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Correction Summary (min 10 chars)</label>
            <textarea
              required
              minLength={10}
              rows={2}
              value={corSummary}
              onChange={(e) => setCorSummary(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2"
            />
          </div>
          <label className="inline-flex items-center gap-2 font-bold text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={corProactive}
              onChange={(e) => setCorProactive(e.target.checked)}
            />
            <span>Reporter proactively disclosed this correction</span>
          </label>
          <div>
            <button
              type="submit"
              className="rounded-lg bg-purple-600 hover:bg-purple-700 px-4 py-2 font-bold text-white cursor-pointer"
            >
              Record Verified Correction
            </button>
          </div>
        </form>
      )}

      {subTab === 'grievances' && (
        <div className="space-y-5 text-xs">
          <form onSubmit={handleFileGrievance} className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
            <h4 className="font-bold text-slate-900">Log Complaint (Zero Penalty Until Investigated)</h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                required
                placeholder="Reporter UID"
                value={grvUserId}
                onChange={(e) => setGrvUserId(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2"
              />
              <select
                value={grvPillar}
                onChange={(e) => setGrvPillar(e.target.value as TrustScorePillarKey)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2"
              >
                {TRUST_PILLAR_META.map((m) => (
                  <option key={m.key} value={m.key}>
                    {m.label}
                  </option>
                ))}
              </select>
              <input
                type="text"
                placeholder="Evidence Ref (optional)"
                value={grvEvidenceRef}
                onChange={(e) => setGrvEvidenceRef(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2"
              />
            </div>
            <textarea
              required
              minLength={10}
              rows={2}
              placeholder="Complaint summary (min 10 chars)..."
              value={grvSummary}
              onChange={(e) => setGrvSummary(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2"
            />
            <button
              type="submit"
              className="rounded-lg bg-slate-900 hover:bg-slate-800 px-4 py-2 font-bold text-white cursor-pointer"
            >
              Log Complaint for Investigation
            </button>
          </form>

          <div className="space-y-2.5">
            {(overview?.grievances || []).length === 0 ? (
              <p className="text-slate-500 text-center py-3">No grievances recorded.</p>
            ) : (
              (overview?.grievances || []).map((g) => (
                <div key={g.id} className="rounded-xl border border-slate-200 p-3 space-y-2">
                  <div className="flex flex-wrap justify-between gap-2">
                    <div className="font-bold text-slate-900">
                      {g.id} • Reporter: <span className="font-mono">{g.user_id}</span>
                    </div>
                    <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-700">
                      {g.status}
                    </span>
                  </div>
                  <p className="text-slate-600">{g.complaint_summary}</p>
                  {g.reporter_response && (
                    <p className="rounded bg-emerald-50 border border-emerald-100 p-2 text-[11px] text-emerald-800">
                      Reporter response: {g.reporter_response}
                    </p>
                  )}
                  <div className="flex flex-wrap gap-2">
                    {g.status === TrustGrievanceStatus.REPORTED && (
                      <button
                        type="button"
                        onClick={() => handleStartInvestigation(g.id)}
                        className="rounded bg-amber-600 px-3 py-1 font-bold text-white cursor-pointer"
                      >
                        Start Investigation (72h Response Window)
                      </button>
                    )}
                    {(g.status === TrustGrievanceStatus.REPORTED ||
                      g.status === TrustGrievanceStatus.AWAITING_REPORTER_RESPONSE ||
                      g.status === TrustGrievanceStatus.UNDER_INVESTIGATION) && (
                      <>
                        <button
                          type="button"
                          onClick={() => handleResolveGrievance(g.id, 'dismissed')}
                          className="rounded bg-slate-600 px-3 py-1 font-bold text-white cursor-pointer"
                        >
                          Dismiss (0 Penalty)
                        </button>
                        <button
                          type="button"
                          onClick={() => handleResolveGrievance(g.id, 'resolved_no_action')}
                          className="rounded bg-emerald-600 px-3 py-1 font-bold text-white cursor-pointer"
                        >
                          Resolve No Action
                        </button>
                        <button
                          type="button"
                          onClick={() => handleResolveGrievance(g.id, 'resolved_adverse_action')}
                          className="rounded bg-rose-600 px-3 py-1 font-bold text-white cursor-pointer"
                        >
                          Apply Verified Adverse Finding
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {subTab === 'appeals' && (
        <div className="space-y-2.5 text-xs">
          {(overview?.appeals || []).length === 0 ? (
            <p className="text-slate-500 text-center py-4">No Trust Score appeals pending.</p>
          ) : (
            (overview?.appeals || []).map((a) => (
              <div key={a.id} className="rounded-xl border border-slate-200 p-3 flex flex-wrap justify-between gap-2 items-center">
                <div>
                  <div className="font-bold text-slate-900">
                    {a.id} • Reporter: <span className="font-mono">{a.user_id}</span>
                  </div>
                  <div className="text-slate-600">{a.reason}</div>
                  <div className="text-[11px] text-slate-500">Status: {a.status}</div>
                </div>
                {a.status === TrustAppealStatus.OPEN && (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => handleAppealDecision(a.id, 'approve_restore')}
                      className="rounded bg-emerald-600 px-3 py-1 font-bold text-white cursor-pointer"
                    >
                      Overturn & Restore Score
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAppealDecision(a.id, 'reject')}
                      className="rounded bg-slate-700 px-3 py-1 font-bold text-white cursor-pointer"
                    >
                      Reject Appeal
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};
