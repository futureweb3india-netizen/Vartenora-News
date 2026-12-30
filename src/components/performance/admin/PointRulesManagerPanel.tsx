import React, { useEffect, useState } from 'react';
import { Sliders, ShieldCheck, AlertCircle, CheckCircle2, History, Scale, PlusCircle } from 'lucide-react';
import { useUserProfile } from '../../../hooks/useUserProfile';
import {
  fetchPerformanceAuditLogs,
  fetchPerformanceDisputes,
  fetchPerformanceTransactions,
  fetchPointRules,
  reviewPerformanceAppealApi,
  submitAdminAdjustmentApi,
  updatePointRuleApi,
} from '../../../services/performance/pointsApiClient';
import type {
  PerformanceAuditLog,
  PerformanceDispute,
  PerformancePointRule,
  PerformancePointTransaction,
} from '../../../types/performance';

const CATEGORY_LABELS: Record<string, string> = {
  journalism: 'Journalism',
  team_development: 'Team Development',
  advertising: 'Advertising',
  community_impact: 'Community Impact',
};

export const PointRulesManagerPanel: React.FC = () => {
  const { profile } = useUserProfile();
  const [subTab, setSubTab] = useState<'rules' | 'transactions' | 'adjust' | 'disputes' | 'audit'>('rules');
  const [rules, setRules] = useState<PerformancePointRule[]>([]);
  const [transactions, setTransactions] = useState<PerformancePointTransaction[]>([]);
  const [disputes, setDisputes] = useState<PerformanceDispute[]>([]);
  const [auditLogs, setAuditLogs] = useState<PerformanceAuditLog[]>([]);
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Manual Adjustment state
  const [adjUserId, setAdjUserId] = useState('');
  const [adjDelta, setAdjDelta] = useState('10');
  const [adjReason, setAdjReason] = useState('');

  // Inline rule edits
  const [editingRuleId, setEditingRuleId] = useState<string | null>(null);
  const [draftPoints, setDraftPoints] = useState('');
  const [draftDaily, setDraftDaily] = useState('');
  const [draftMonthly, setDraftMonthly] = useState('');
  const [draftStoryCap, setDraftStoryCap] = useState('');

  const auth = profile ? { uid: profile.uid, role: profile.role } : undefined;

  const loadData = async () => {
    setLoading(true);
    try {
      const r = await fetchPointRules();
      setRules(r);
      if (auth) {
        const [txs, ds, logs] = await Promise.all([
          fetchPerformanceTransactions(auth),
          fetchPerformanceDisputes(auth),
          profile?.role === 'admin' || profile?.role === 'super_admin'
            ? fetchPerformanceAuditLogs(auth)
            : Promise.resolve([]),
        ]);
        setTransactions(txs);
        setDisputes(ds);
        setAuditLogs(logs);
      }
    } catch (err: any) {
      setNotice({ type: 'err', text: err?.message || 'Unable to load performance data.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile?.uid, profile?.role]);

  const startEdit = (rule: PerformancePointRule) => {
    setEditingRuleId(rule.id);
    setDraftPoints(String(rule.points));
    setDraftDaily(String(rule.maximum_daily_limit));
    setDraftMonthly(String(rule.maximum_monthly_limit));
    setDraftStoryCap(rule.story_point_cap != null ? String(rule.story_point_cap) : '');
  };

  const saveRule = async (ruleId: string) => {
    if (!auth) return;
    setNotice(null);
    const pointsNum = Number(draftPoints);
    const dailyNum = Number(draftDaily);
    const monthlyNum = Number(draftMonthly);
    const storyCapNum = draftStoryCap.trim() === '' ? null : Number(draftStoryCap);

    if (draftPoints.trim() === '' || !Number.isFinite(pointsNum)) {
      setNotice({ type: 'err', text: 'Please enter a valid numeric value for points.' });
      return;
    }
    if (draftDaily.trim() === '' || !Number.isFinite(dailyNum) || dailyNum < 0) {
      setNotice({ type: 'err', text: 'Daily cap must be a non-negative number.' });
      return;
    }
    if (draftMonthly.trim() === '' || !Number.isFinite(monthlyNum) || monthlyNum < 0) {
      setNotice({ type: 'err', text: 'Monthly cap must be a non-negative number.' });
      return;
    }
    if (storyCapNum !== null && (!Number.isFinite(storyCapNum) || storyCapNum < 0)) {
      setNotice({ type: 'err', text: 'Story cap must be a non-negative number or blank.' });
      return;
    }

    try {
      await updatePointRuleApi(auth, ruleId, {
        points: pointsNum,
        maximum_daily_limit: dailyNum,
        maximum_monthly_limit: monthlyNum,
        story_point_cap: storyCapNum,
      });
      setEditingRuleId(null);
      setNotice({ type: 'ok', text: 'Scoring rule updated on backend and logged to audit trail.' });
      await loadData();
    } catch (err: any) {
      setNotice({ type: 'err', text: err?.message || 'Failed to update rule.' });
    }
  };

  const toggleRuleActive = async (rule: PerformancePointRule) => {
    if (!auth) return;
    setNotice(null);
    try {
      await updatePointRuleApi(auth, rule.id, { active: !rule.active });
      setNotice({ type: 'ok', text: `${rule.activity_type} marked ${!rule.active ? 'active' : 'inactive'}.` });
      await loadData();
    } catch (err: any) {
      setNotice({ type: 'err', text: err?.message || 'Failed to toggle rule status.' });
    }
  };

  const handleManualAdjustment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth) return;
    setNotice(null);
    try {
      await submitAdminAdjustmentApi(auth, {
        user_id: adjUserId.trim(),
        points_delta: Number(adjDelta),
        reason: adjReason.trim(),
      });
      setAdjUserId('');
      setAdjDelta('10');
      setAdjReason('');
      setNotice({ type: 'ok', text: 'Admin manual adjustment recorded separately with audit log.' });
      await loadData();
    } catch (err: any) {
      setNotice({ type: 'err', text: err?.message || 'Failed to apply adjustment.' });
    }
  };

  const handleResolveDispute = async (disputeId: string, decision: 'approve' | 'reject') => {
    if (!auth) return;
    setNotice(null);
    try {
      await reviewPerformanceAppealApi(auth, disputeId, {
        decision,
        resolution:
          decision === 'approve'
            ? 'Appeal verified and approved by admin review.'
            : 'Appeal rejected after verifying original activity evidence.',
      });
      setNotice({ type: 'ok', text: `Dispute ${decision === 'approve' ? 'approved' : 'rejected'}.` });
      await loadData();
    } catch (err: any) {
      setNotice({ type: 'err', text: err?.message || 'Failed to review dispute.' });
    }
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-2xs space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
        <div>
          <h3 className="font-editorial text-base font-bold text-slate-900 flex items-center gap-2">
            <Sliders className="h-4 w-4 text-red-600" />
            <span>Performance Points Engine — Admin Control</span>
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Backend-authoritative scoring rules, limits, disputes, manual adjustments & audit trail
          </p>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-[11px] font-bold text-emerald-700">
          <ShieldCheck className="h-3.5 w-3.5" />
          Server-Authoritative
        </span>
      </div>

      {notice && (
        <div
          className={`flex items-center gap-2 rounded-xl border p-3 text-xs font-semibold ${
            notice.type === 'ok'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-red-200 bg-red-50 text-red-800'
          }`}
        >
          {notice.type === 'ok' ? <CheckCircle2 className="h-4 w-4" /> : <AlertCircle className="h-4 w-4" />}
          <span>{notice.text}</span>
        </div>
      )}

      <div className="flex flex-wrap gap-2 text-xs">
        {([
          { id: 'rules', label: `Scoring Rules (${rules.length})`, icon: Sliders },
          { id: 'transactions', label: `Transactions (${transactions.length})`, icon: History },
          { id: 'adjust', label: 'Manual Adjustment', icon: PlusCircle },
          { id: 'disputes', label: `Appeals (${disputes.length})`, icon: Scale },
          { id: 'audit', label: `Audit Trail (${auditLogs.length})`, icon: ShieldCheck },
        ] as const).map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubTab(tab.id)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-bold transition-colors cursor-pointer ${
                subTab === tab.id ? 'bg-red-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {loading && <p className="text-xs text-slate-500">Loading authoritative server data...</p>}

      {subTab === 'rules' && (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-600 font-bold">
                <th className="p-2.5">Category</th>
                <th className="p-2.5">Activity Type</th>
                <th className="p-2.5">Points</th>
                <th className="p-2.5">Daily / Monthly Cap</th>
                <th className="p-2.5">Story Cap</th>
                <th className="p-2.5">Status</th>
                <th className="p-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rules.map((rule) => {
                const isEditing = editingRuleId === rule.id;
                return (
                  <tr key={rule.id} className="hover:bg-slate-50/60">
                    <td className="p-2.5 font-semibold text-slate-700">
                      {CATEGORY_LABELS[rule.activity_category] || rule.activity_category}
                    </td>
                    <td className="p-2.5">
                      <div className="font-mono text-[11px] font-bold text-slate-900">{rule.activity_type}</div>
                      {rule.description && <div className="text-[11px] text-slate-500">{rule.description}</div>}
                    </td>
                    <td className="p-2.5">
                      {isEditing ? (
                        <input
                          type="number"
                          value={draftPoints}
                          onChange={(e) => setDraftPoints(e.target.value)}
                          className="w-20 rounded border border-slate-300 px-2 py-1"
                        />
                      ) : (
                        <span className="font-bold text-slate-900">
                          {rule.points} {rule.unit_amount_inr ? `/ ₹${rule.unit_amount_inr}` : 'pts'}
                        </span>
                      )}
                    </td>
                    <td className="p-2.5">
                      {isEditing ? (
                        <div className="flex items-center gap-1">
                          <input
                            type="number"
                            value={draftDaily}
                            onChange={(e) => setDraftDaily(e.target.value)}
                            className="w-14 rounded border border-slate-300 px-1.5 py-1"
                          />
                          <span>/</span>
                          <input
                            type="number"
                            value={draftMonthly}
                            onChange={(e) => setDraftMonthly(e.target.value)}
                            className="w-14 rounded border border-slate-300 px-1.5 py-1"
                          />
                        </div>
                      ) : (
                        <span>{rule.maximum_daily_limit} / {rule.maximum_monthly_limit}</span>
                      )}
                    </td>
                    <td className="p-2.5">
                      {isEditing ? (
                        <input
                          type="number"
                          placeholder="-"
                          value={draftStoryCap}
                          onChange={(e) => setDraftStoryCap(e.target.value)}
                          className="w-16 rounded border border-slate-300 px-1.5 py-1"
                        />
                      ) : (
                        <span>{rule.story_point_cap ?? '—'}</span>
                      )}
                    </td>
                    <td className="p-2.5">
                      <button
                        type="button"
                        onClick={() => toggleRuleActive(rule)}
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold cursor-pointer ${
                          rule.active ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'
                        }`}
                      >
                        {rule.active ? 'Active' : 'Inactive'}
                      </button>
                    </td>
                    <td className="p-2.5 text-right whitespace-nowrap">
                      {isEditing ? (
                        <div className="inline-flex gap-1.5">
                          <button
                            type="button"
                            onClick={() => saveRule(rule.id)}
                            className="rounded bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white cursor-pointer"
                          >
                            Save
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingRuleId(null)}
                            className="rounded bg-slate-200 px-2 py-1 text-[11px] font-bold text-slate-700 cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => startEdit(rule)}
                          className="rounded border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                        >
                          Edit
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {subTab === 'transactions' && (
        <div className="overflow-x-auto">
          {transactions.length === 0 ? (
            <p className="text-xs text-slate-500 py-4 text-center">No performance point transactions recorded yet.</p>
          ) : (
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-600 font-bold">
                  <th className="p-2.5">User</th>
                  <th className="p-2.5">Activity</th>
                  <th className="p-2.5">Points</th>
                  <th className="p-2.5">Status</th>
                  <th className="p-2.5">Reason / Note</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {transactions.map((tx) => (
                  <tr key={tx.id}>
                    <td className="p-2.5 font-mono text-[11px]">{tx.user_id}</td>
                    <td className="p-2.5">
                      <div className="font-semibold">{tx.activity_type}</div>
                      {tx.is_admin_adjustment && (
                        <span className="text-[10px] font-bold text-amber-700 bg-amber-50 border border-amber-200 px-1.5 rounded">
                          Admin Adjustment
                        </span>
                      )}
                    </td>
                    <td className={`p-2.5 font-bold ${tx.points_awarded >= 0 ? 'text-emerald-700' : 'text-red-700'}`}>
                      {tx.points_awarded > 0 ? `+${tx.points_awarded}` : tx.points_awarded}
                    </td>
                    <td className="p-2.5 font-semibold">{tx.status}</td>
                    <td className="p-2.5 text-[11px] text-slate-600">
                      {tx.rejection_reason || tx.adjustment_reason || '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {subTab === 'adjust' && (
        <form onSubmit={handleManualAdjustment} className="max-w-xl space-y-3 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Target User UID</label>
              <input
                type="text"
                required
                value={adjUserId}
                onChange={(e) => setAdjUserId(e.target.value)}
                placeholder="e.g. staff-reporter"
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Points Delta (+/-)</label>
              <input
                type="number"
                required
                value={adjDelta}
                onChange={(e) => setAdjDelta(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
              />
            </div>
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Mandatory Reason (min 10 characters)</label>
            <textarea
              required
              minLength={10}
              rows={2}
              value={adjReason}
              onChange={(e) => setAdjReason(e.target.value)}
              placeholder="Explain why this manual adjustment is being recorded..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2"
            />
          </div>
          <button
            type="submit"
            className="rounded-lg bg-red-600 hover:bg-red-700 px-4 py-2 font-bold text-white cursor-pointer"
          >
            Record Audited Adjustment
          </button>
        </form>
      )}

      {subTab === 'disputes' && (
        <div className="space-y-2.5 text-xs">
          {disputes.length === 0 ? (
            <p className="text-slate-500 py-4 text-center">No performance appeals pending.</p>
          ) : (
            disputes.map((d) => (
              <div key={d.id} className="rounded-xl border border-slate-200 p-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="font-bold text-slate-900">TX: {d.transaction_id} • User: {d.user_id}</div>
                  <div className="text-slate-600">{d.dispute_reason}</div>
                  <div className="text-[11px] text-slate-500">Status: {d.status}</div>
                </div>
                {d.status === 'open' && (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => handleResolveDispute(d.id, 'approve')}
                      className="rounded bg-emerald-600 px-3 py-1 font-bold text-white cursor-pointer"
                    >
                      Approve
                    </button>
                    <button
                      type="button"
                      onClick={() => handleResolveDispute(d.id, 'reject')}
                      className="rounded bg-slate-700 px-3 py-1 font-bold text-white cursor-pointer"
                    >
                      Reject
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {subTab === 'audit' && (
        <div className="space-y-2 text-xs">
          {auditLogs.length === 0 ? (
            <p className="text-slate-500 py-4 text-center">No audit entries yet.</p>
          ) : (
            auditLogs.slice(0, 50).map((log) => (
              <div key={log.id} className="rounded-lg border border-slate-200 bg-slate-50 p-2.5 flex flex-wrap justify-between gap-2">
                <div>
                  <span className="font-mono font-bold text-slate-900">{log.action}</span>
                  <span className="text-slate-500 ml-2">by {log.actor_id}</span>
                  {log.affected_user_id && <span className="text-slate-500 ml-2">→ {log.affected_user_id}</span>}
                </div>
                <span className="text-[10px] font-mono text-slate-500">{String(log.timestamp)}</span>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};
