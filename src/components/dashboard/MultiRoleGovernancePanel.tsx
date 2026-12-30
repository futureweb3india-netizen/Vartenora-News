import React, { useCallback, useEffect, useState } from 'react';
import { Check, RefreshCw, ShieldCheck, X } from 'lucide-react';
import { auth as firebaseAuth, isFirebaseConfigured } from '../../config/firebase';
import { ensurePerformanceSessionToken } from '../../services/performance/pointsApiClient';
import { UserProfileData } from '../../services/userService';
import { MULTI_ROLE_DEFINITIONS, MultiRoleKey } from '../../types/multiRole';

interface MultiRoleGovernancePanelProps {
  profile: UserProfileData | null;
  onActionLog?: (action: string, target: string) => void;
}

export const MultiRoleGovernancePanel: React.FC<MultiRoleGovernancePanelProps> = ({
  profile,
  onActionLog,
}) => {
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'active' | 'revoked'>('all');
  const [assignments, setAssignments] = useState<any[]>([]);
  const [pendingCount, setPendingCount] = useState(0);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Quick manual grant form
  const [grantUid, setGrantUid] = useState('');
  const [grantRole, setGrantRole] = useState<MultiRoleKey>('freelancer');
  const [grantReason, setGrantReason] = useState('');

  const getBearer = useCallback(async () => {
    const uid = profile?.uid || 'staff-super_admin';
    const role = profile?.role || 'super_admin';
    if (isFirebaseConfigured && firebaseAuth.currentUser && firebaseAuth.currentUser.uid === uid) {
      try {
        return await firebaseAuth.currentUser.getIdToken();
      } catch {
        // dev preview token fallback
      }
    }
    return ensurePerformanceSessionToken(uid, role);
  }, [profile?.uid, profile?.role]);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const token = await getBearer();
      const headers = { Authorization: `Bearer ${token}` };
      const [assignRes, auditRes] = await Promise.all([
        fetch(`/api/auth/roles/assignments?status=${statusFilter}`, { headers }),
        fetch('/api/auth/audit-logs', { headers }),
      ]);
      const assignJson = await assignRes.json().catch(() => ({}));
      const auditJson = await auditRes.json().catch(() => ({}));
      if (!assignRes.ok) throw new Error(assignJson.error || 'Assignment load failed');
      setAssignments(assignJson.assignments || []);
      setPendingCount(assignJson.pendingCount || 0);
      setAuditLogs(auditJson.logs || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'डेटा लोड नहीं हो सका।');
    } finally {
      setLoading(false);
    }
  }, [getBearer, statusFilter]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const notifyRoleChange = async (targetUid: string, roleKey: MultiRoleKey, status: string) => {
    try {
      const token = await getBearer();
      await fetch('/api/notifications/role-event', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          targetUid,
          roleLabel: MULTI_ROLE_DEFINITIONS[roleKey]?.labelHi || roleKey,
          status,
        }),
      });
    } catch {
      // non-blocking notification dispatch
    }
  };

  const handleDecision = async (
    targetUid: string,
    roleKey: MultiRoleKey,
    action: 'approve' | 'revoke',
    reason?: string
  ) => {
    setError(null);
    setNotice(null);
    try {
      const token = await getBearer();
      const res = await fetch(`/api/auth/roles/${action}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          targetUid,
          roleKey,
          reason: reason || (action === 'approve' ? 'Approved via Governance Desk' : 'Revoked via Governance Desk'),
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || `Role ${action} failed`);
      await notifyRoleChange(targetUid, roleKey, action === 'approve' ? 'approved' : 'revoked');
      onActionLog?.(`Multi-role ${action}: ${roleKey}`, targetUid);
      setNotice(
        action === 'approve'
          ? `भूमिका '${MULTI_ROLE_DEFINITIONS[roleKey]?.labelHi}' स्वीकृत की गई।`
          : `भूमिका '${MULTI_ROLE_DEFINITIONS[roleKey]?.labelHi}' निरस्त की गई।`
      );
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'कार्रवाई असफल रही।');
    }
  };

  const handleManualGrant = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!grantUid.trim()) return;
    await handleDecision(grantUid.trim(), grantRole, 'approve', grantReason.trim() || undefined);
    setGrantUid('');
    setGrantReason('');
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">
            एकीकृत बहु-भूमिका शासन और सुरक्षा ऑडिट
          </h2>
          <p className="text-xs text-slate-600 mt-0.5">
            एक ही खाते (Single UID) पर 17 भूमिकाओं की स्वीकृति, निरस्तीकरण और अपरिवर्तनीय ऑडिट लॉग
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 rounded-md bg-slate-100 p-1">
            {(['all', 'pending', 'active', 'revoked'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-2.5 py-1 text-xs font-medium rounded cursor-pointer ${
                  statusFilter === st ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {st === 'all' ? 'सभी' : st === 'pending' ? `लंबित (${pendingCount})` : st === 'active' ? 'सक्रिय' : 'निरस्त'}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => void loadData()}
            className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>रिफ़्रेश</span>
          </button>
        </div>
      </div>

      {notice && (
        <div className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-800 flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}
      {error && (
        <div className="rounded-md border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs text-rose-800">
          {error}
        </div>
      )}

      {/* Manual Role Grant Form */}
      <form
        onSubmit={handleManualGrant}
        className="rounded-lg border border-slate-200 bg-slate-50 p-4 grid grid-cols-1 md:grid-cols-4 gap-3 items-end"
      >
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">उपयोगकर्ता UID</label>
          <input
            type="text"
            required
            value={grantUid}
            onChange={(e) => setGrantUid(e.target.value)}
            placeholder="उदा. user-abc-123"
            className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-xs"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">भूमिका चुनें</label>
          <select
            value={grantRole}
            onChange={(e) => setGrantRole(e.target.value as MultiRoleKey)}
            className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-xs"
          >
            {Object.values(MULTI_ROLE_DEFINITIONS).map((def) => (
              <option key={def.key} value={def.key}>
                {def.labelHi} ({def.key})
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">कारण / टिप्पणी</label>
          <input
            type="text"
            value={grantReason}
            onChange={(e) => setGrantReason(e.target.value)}
            placeholder="सत्यापन टिप्पणी"
            className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-xs"
          />
        </div>
        <button
          type="submit"
          className="rounded-md bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer"
        >
          भूमिका प्रदान करें
        </button>
      </form>

      {/* Role Assignments Table */}
      <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
            <tr>
              <th className="px-4 py-3 font-semibold">UID</th>
              <th className="px-4 py-3 font-semibold">भूमिका</th>
              <th className="px-4 py-3 font-semibold">क्षेत्रीय सीमा</th>
              <th className="px-4 py-3 font-semibold">स्थिति</th>
              <th className="px-4 py-3 font-semibold text-right">कार्रवाई</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {loading && assignments.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                  लोड हो रहा है...
                </td>
              </tr>
            ) : assignments.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                  इस फ़िल्टर में कोई भूमिका रिकॉर्ड नहीं मिला।
                </td>
              </tr>
            ) : (
              assignments.map((a) => (
                <tr key={a.id}>
                  <td className="px-4 py-3 font-mono text-[11px] text-slate-700">{a.userId}</td>
                  <td className="px-4 py-3 font-medium text-slate-900">
                    {MULTI_ROLE_DEFINITIONS[a.roleKey as MultiRoleKey]?.labelHi || a.roleKey}
                  </td>
                  <td className="px-4 py-3 text-slate-600">
                    {a.scope?.geoLevel || 'national'}
                    {a.scope?.stateId ? ` · ${a.scope.stateId}` : ''}
                    {a.scope?.districtId ? ` / ${a.scope.districtId}` : ''}
                  </td>
                  <td className="px-4 py-3 font-medium text-slate-700 capitalize">{a.status}</td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-2">
                      {a.status !== 'active' && (
                        <button
                          type="button"
                          onClick={() => handleDecision(a.userId, a.roleKey, 'approve')}
                          className="inline-flex items-center gap-1 rounded border border-emerald-700 px-2.5 py-1 text-[11px] font-semibold text-emerald-800 hover:bg-emerald-50 cursor-pointer"
                        >
                          <Check className="h-3 w-3" />
                          <span>स्वीकृत</span>
                        </button>
                      )}
                      {a.status === 'active' && a.roleKey !== 'public_user' && (
                        <button
                          type="button"
                          onClick={() => handleDecision(a.userId, a.roleKey, 'revoke')}
                          className="inline-flex items-center gap-1 rounded border border-rose-700 px-2.5 py-1 text-[11px] font-semibold text-rose-800 hover:bg-rose-50 cursor-pointer"
                        >
                          <X className="h-3 w-3" />
                          <span>निरस्त</span>
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Immutable Audit Trail */}
      <div className="space-y-3">
        <h3 className="text-base font-bold text-slate-900">सुरक्षा ऑडिट इतिहास (अपरिवर्तनीय)</h3>
        <div className="divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white">
          {auditLogs.length === 0 ? (
            <div className="px-5 py-8 text-center text-xs text-slate-500">
              कोई ऑडिट घटना दर्ज नहीं हुई है।
            </div>
          ) : (
            auditLogs.slice(0, 20).map((log) => (
              <div key={log.id} className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 px-5 py-3 text-xs">
                <div className="space-y-0.5">
                  <p className="font-semibold text-slate-900">{log.action}</p>
                  <p className="text-slate-600">
                    Actor: <span className="font-mono">{log.actorUid}</span>
                    <span aria-hidden="true"> · </span>
                    Target: <span className="font-mono">{log.targetUid}</span>
                    {log.roleKey ? ` · ${log.roleKey}` : ''}
                  </p>
                </div>
                <span className="font-mono text-[11px] text-slate-500 tabular-nums shrink-0">
                  {new Date(log.timestamp).toLocaleString('hi-IN')}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
