import React, { useEffect, useState, useCallback } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  IndianRupee,
  Lock,
  Plus,
  RefreshCw,
  ShieldAlert,
} from 'lucide-react';
import {
  approveEarningsRecordApi,
  createEarningsRecordApi,
  formatInrFromPaise,
  generateIdempotencyKey,
  getEarningsAuditLogsApi,
  getEarningsMeta,
  getEarningsRecordDetail,
  getMyEarnings,
  listAllEarningsRecords,
  markEarningsPaidApi,
  markEarningsProcessingApi,
  openEarningsDisputeApi,
  recordEarningsAdjustmentApi,
  recordEarningsRefundApi,
  resolveEarningsDisputeApi,
  type EarningsAuthActor,
} from '../../services/earningsApiClient';
import {
  NO_ESCROW_WALLET_NOTICE,
  type EarningsAuditLog,
  type EarningsDispute,
  type EarningsPaymentStatus,
  type EarningsRecord,
  type EarningsTransaction,
} from '../../types/earnings';
import type { UserRole } from '../../types/user';

interface EarningsLedgerPanelProps {
  uid: string;
  role: UserRole;
  displayName?: string;
  mode?: 'user' | 'finance-admin';
}

const STATUS_BADGE_CLASS: Record<EarningsPaymentStatus, string> = {
  unpaid: 'bg-slate-100 text-slate-700 border-slate-200',
  approved: 'bg-blue-50 text-blue-700 border-blue-200',
  processing: 'bg-amber-50 text-amber-800 border-amber-200',
  paid: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  disputed: 'bg-rose-50 text-rose-700 border-rose-200',
  refunded: 'bg-purple-50 text-purple-700 border-purple-200',
};

const STATUS_LABELS: Record<EarningsPaymentStatus, string> = {
  unpaid: 'बकाया (Unpaid)',
  approved: 'स्वीकृत (Approved)',
  processing: 'प्रक्रियाधीन (Processing)',
  paid: 'भुगतान पूर्ण (Paid)',
  disputed: 'विवादित (Disputed)',
  refunded: 'वापसी (Refunded)',
};

export const EarningsLedgerPanel: React.FC<EarningsLedgerPanelProps> = ({
  uid,
  role,
  displayName,
  mode = 'user',
}) => {
  const isFinanceAdmin = mode === 'finance-admin' && (role === 'admin' || role === 'super_admin');
  const actor: EarningsAuthActor = { uid, role, displayName };

  const [records, setRecords] = useState<EarningsRecord[]>([]);
  const [transactions, setTransactions] = useState<EarningsTransaction[]>([]);
  const [disputes, setDisputes] = useState<EarningsDispute[]>([]);
  const [auditLogs, setAuditLogs] = useState<EarningsAuditLog[]>([]);
  const [platformFeeBps, setPlatformFeeBps] = useState<number>(1000);
  const [notice, setNotice] = useState<string>(NO_ESCROW_WALLET_NOTICE);

  const [selectedRecordId, setSelectedRecordId] = useState<string | null>(null);
  const [selectedDetail, setSelectedDetail] = useState<{
    record: EarningsRecord;
    transactions: EarningsTransaction[];
    disputes: EarningsDispute[];
  } | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [subTab, setSubTab] = useState<'records' | 'transactions' | 'audit'>('records');

  // Create form (finance admin)
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newPayeeUid, setNewPayeeUid] = useState('');
  const [newWorkId, setNewWorkId] = useState('');
  const [newWorkTitle, setNewWorkTitle] = useState('');
  const [newAmountRupees, setNewAmountRupees] = useState('');

  // Action inputs
  const [txRefInput, setTxRefInput] = useState('');
  const [refundRupees, setRefundRupees] = useState('');
  const [refundReason, setRefundReason] = useState('');
  const [adjustRupees, setAdjustRupees] = useState('');
  const [adjustReason, setAdjustReason] = useState('');
  const [disputeReason, setDisputeReason] = useState('');
  const [resolveNote, setResolveNote] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const meta = await getEarningsMeta().catch(() => null);
      if (meta) {
        setPlatformFeeBps(meta.platformFeeBps);
        setNotice(meta.noEscrowWalletNotice || NO_ESCROW_WALLET_NOTICE);
      }

      if (isFinanceAdmin) {
        const [listRes, logsRes] = await Promise.all([
          listAllEarningsRecords({ uid, role, displayName }, 1, 50),
          getEarningsAuditLogsApi({ uid, role, displayName }, 50).catch(() => ({ logs: [], total: 0 })),
        ]);
        setRecords(listRes.items);
        setAuditLogs(logsRes.logs);
      } else {
        const myRes = await getMyEarnings({ uid, role, displayName }, 1, 50);
        setRecords(myRes.items);
        setTransactions(myRes.transactions);
        setDisputes(myRes.disputes);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load earnings ledger.');
    } finally {
      setLoading(false);
    }
  }, [uid, role, displayName, isFinanceAdmin]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const openRecord = async (recordId: string) => {
    setSelectedRecordId(recordId);
    setError(null);
    try {
      const detail = await getEarningsRecordDetail(actor, recordId);
      setSelectedDetail({
        record: detail.record,
        transactions: detail.transactions,
        disputes: detail.disputes,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load record details.');
    }
  };

  const runAction = async (fn: () => Promise<void>, successMessage: string) => {
    setBusy(true);
    setError(null);
    setFeedback(null);
    try {
      await fn();
      setFeedback(successMessage);
      await loadData();
      if (selectedRecordId) {
        await openRecord(selectedRecordId);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Action failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleCreateRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    const rupees = Number(newAmountRupees);
    if (!newPayeeUid.trim() || !newWorkId.trim() || !newWorkTitle.trim() || !Number.isFinite(rupees) || rupees <= 0) {
      setError('कृपया सभी आवश्यक फ़ील्ड और मान्य राशि दर्ज करें।');
      return;
    }
    await runAction(async () => {
      await createEarningsRecordApi(actor, {
        idempotencyKey: generateIdempotencyKey('earn-rec'),
        payeeUid: newPayeeUid.trim(),
        workId: newWorkId.trim(),
        workTitle: newWorkTitle.trim(),
        agreedAmountPaise: Math.round(rupees * 100),
      });
      setNewPayeeUid('');
      setNewWorkId('');
      setNewWorkTitle('');
      setNewAmountRupees('');
      setShowCreateForm(false);
    }, 'नया अर्निंग रिकॉर्ड सुरक्षित रूप से जोड़ा गया।');
  };

  const totalAgreedPaise = records.reduce((acc, r) => acc + r.agreedAmountPaise, 0);
  const totalApprovedPaise = records
    .filter((r) => ['approved', 'processing', 'paid'].includes(r.status))
    .reduce((acc, r) => acc + r.approvedPayablePaise, 0);
  const totalPaidPaise = records
    .filter((r) => r.status === 'paid')
    .reduce((acc, r) => acc + r.approvedPayablePaise, 0);
  const totalDisputedCount = records.filter((r) => r.status === 'disputed').length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <IndianRupee className="w-5 h-5 text-emerald-700" />
            <span>{isFinanceAdmin ? 'अर्निंग्स एवं भुगतान लेज़र (Finance Admin)' : 'मेरी आय एवं भुगतान रिकॉर्ड (Earnings Ledger)'}</span>
          </h2>
          <p className="text-xs text-slate-600 mt-1">
            Append-only tracking ledger • Platform Fee Snapshot: {(platformFeeBps / 100).toFixed(2)}% • Separate from Performance Points & Trust Score
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void loadData()}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>रिफ्रेश</span>
          </button>
          {isFinanceAdmin && (
            <button
              type="button"
              onClick={() => setShowCreateForm((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-slate-900 rounded-md hover:bg-slate-800"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>नया रिकॉर्ड जोड़ें</span>
            </button>
          )}
        </div>
      </div>

      {/* Compliance Notice */}
      <div className="flex items-start gap-2.5 p-3.5 bg-amber-50 border border-amber-200 rounded-md text-xs text-amber-900">
        <Lock className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
        <div>
          <span className="font-semibold">सुरक्षा व अनुपालन सूचना: </span>
          {notice} कभी भी बैंक पासवर्ड, UPI PIN, CVV या कार्ड नंबर दर्ज न करें।
        </div>
      </div>

      {/* Alerts */}
      {error && (
        <div className="flex items-center gap-2 p-3 bg-rose-50 border border-rose-200 rounded-md text-xs text-rose-800">
          <ShieldAlert className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}
      {feedback && (
        <div className="flex items-center gap-2 p-3 bg-emerald-50 border border-emerald-200 rounded-md text-xs text-emerald-800">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {/* Summary KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white border border-slate-200 rounded-md p-4">
          <div className="text-xs text-slate-500">कुल स्वीकृत कार्य राशि</div>
          <div className="font-mono text-lg font-bold text-slate-900 tabular-nums mt-1">
            {formatInrFromPaise(totalAgreedPaise)}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-md p-4">
          <div className="text-xs text-slate-500">अनुमोदित देय (Net Payable)</div>
          <div className="font-mono text-lg font-bold text-blue-700 tabular-nums mt-1">
            {formatInrFromPaise(totalApprovedPaise)}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-md p-4">
          <div className="text-xs text-slate-500">कुल भुगतान पूर्ण (Paid)</div>
          <div className="font-mono text-lg font-bold text-emerald-700 tabular-nums mt-1">
            {formatInrFromPaise(totalPaidPaise)}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-md p-4">
          <div className="text-xs text-slate-500">सक्रिय विवाद (Disputes)</div>
          <div className="font-mono text-lg font-bold text-rose-700 tabular-nums mt-1">
            {totalDisputedCount}
          </div>
        </div>
      </div>

      {/* Create Record Form (Finance Admin only) */}
      {isFinanceAdmin && showCreateForm && (
        <form onSubmit={handleCreateRecord} className="bg-slate-50 border border-slate-200 rounded-md p-4 space-y-3">
          <h3 className="text-sm font-bold text-slate-900">नया अर्निंग रिकॉर्ड दर्ज करें</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <input
              type="text"
              value={newPayeeUid}
              onChange={(e) => setNewPayeeUid(e.target.value)}
              placeholder="Payee UID"
              className="px-3 py-2 text-xs bg-white border border-slate-300 rounded-md"
              required
            />
            <input
              type="text"
              value={newWorkId}
              onChange={(e) => setNewWorkId(e.target.value)}
              placeholder="Work ID (e.g. wrk-101)"
              className="px-3 py-2 text-xs bg-white border border-slate-300 rounded-md"
              required
            />
            <input
              type="text"
              value={newWorkTitle}
              onChange={(e) => setNewWorkTitle(e.target.value)}
              placeholder="कार्य का शीर्षक"
              className="px-3 py-2 text-xs bg-white border border-slate-300 rounded-md"
              required
            />
            <input
              type="number"
              min="1"
              step="0.01"
              value={newAmountRupees}
              onChange={(e) => setNewAmountRupees(e.target.value)}
              placeholder="राशि (INR ₹)"
              className="px-3 py-2 text-xs bg-white border border-slate-300 rounded-md"
              required
            />
          </div>
          <div className="flex items-center gap-2">
            <button
              type="submit"
              disabled={busy}
              className="px-4 py-2 text-xs font-semibold text-white bg-emerald-700 rounded-md hover:bg-emerald-800 disabled:opacity-50"
            >
              रिकॉर्ड सहेजें
            </button>
            <button
              type="button"
              onClick={() => setShowCreateForm(false)}
              className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-md"
            >
              रद्द करें
            </button>
          </div>
        </form>
      )}

      {/* Sub-navigation */}
      <div className="flex items-center gap-2 border-b border-slate-200">
        <button
          type="button"
          onClick={() => setSubTab('records')}
          className={`px-3 py-2 text-xs font-semibold border-b-2 ${
            subTab === 'records' ? 'border-slate-900 text-slate-900' : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          रिकॉर्ड्स ({records.length})
        </button>
        {!isFinanceAdmin && (
          <button
            type="button"
            onClick={() => setSubTab('transactions')}
            className={`px-3 py-2 text-xs font-semibold border-b-2 ${
              subTab === 'transactions' ? 'border-slate-900 text-slate-900' : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            लेज़र प्रविष्टियां ({transactions.length})
          </button>
        )}
        {isFinanceAdmin && (
          <button
            type="button"
            onClick={() => setSubTab('audit')}
            className={`px-3 py-2 text-xs font-semibold border-b-2 ${
              subTab === 'audit' ? 'border-slate-900 text-slate-900' : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            ऑडिट लॉग ({auditLogs.length})
          </button>
        )}
      </div>

      {/* Records Table */}
      {subTab === 'records' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2 bg-white border border-slate-200 rounded-md overflow-hidden">
            {loading ? (
              <div className="p-8 text-center text-xs text-slate-500">लेज़र लोड हो रहा है...</div>
            ) : records.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500">
                <ClipboardList className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                अभी कोई अर्निंग रिकॉर्ड उपलब्ध नहीं है।
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                    <tr>
                      <th className="px-3 py-2.5 font-semibold">कार्य</th>
                      <th className="px-3 py-2.5 font-semibold">तय राशि</th>
                      <th className="px-3 py-2.5 font-semibold">शुल्क</th>
                      <th className="px-3 py-2.5 font-semibold">देय राशि</th>
                      <th className="px-3 py-2.5 font-semibold">स्थिति</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {records.map((rec) => (
                      <tr
                        key={rec.id}
                        onClick={() => void openRecord(rec.id)}
                        className={`cursor-pointer hover:bg-slate-50 ${
                          selectedRecordId === rec.id ? 'bg-slate-100' : ''
                        }`}
                      >
                        <td className="px-3 py-2.5">
                          <div className="font-semibold text-slate-900">{rec.workTitle}</div>
                          <div className="text-[11px] text-slate-500 font-mono">
                            {rec.workId} • {rec.payeeUid}
                          </div>
                        </td>
                        <td className="px-3 py-2.5 font-mono tabular-nums">{formatInrFromPaise(rec.agreedAmountPaise)}</td>
                        <td className="px-3 py-2.5 font-mono tabular-nums text-slate-600">{formatInrFromPaise(rec.platformFeePaise)}</td>
                        <td className="px-3 py-2.5 font-mono tabular-nums font-semibold text-slate-900">{formatInrFromPaise(rec.approvedPayablePaise)}</td>
                        <td className="px-3 py-2.5">
                          <span className={`inline-block px-2 py-0.5 text-[11px] font-medium border rounded ${STATUS_BADGE_CLASS[rec.status]}`}>
                            {STATUS_LABELS[rec.status]}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Detail & Action Drawer */}
          <div className="bg-white border border-slate-200 rounded-md p-4 space-y-4">
            {!selectedDetail ? (
              <div className="text-xs text-slate-500 py-8 text-center">
                विवरण एवं लेनदेन इतिहास देखने के लिए किसी भी रिकॉर्ड पर क्लिक करें।
              </div>
            ) : (
              <>
                <div className="border-b border-slate-200 pb-3">
                  <div className="text-xs text-slate-500 font-mono">{selectedDetail.record.id}</div>
                  <div className="text-sm font-bold text-slate-900 mt-0.5">{selectedDetail.record.workTitle}</div>
                  <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <span className="text-slate-500 block">तय राशि</span>
                      <span className="font-mono font-semibold">{formatInrFromPaise(selectedDetail.record.agreedAmountPaise)}</span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">देय राशि</span>
                      <span className="font-mono font-semibold text-emerald-700">{formatInrFromPaise(selectedDetail.record.approvedPayablePaise)}</span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">रिफंड</span>
                      <span className="font-mono">{formatInrFromPaise(selectedDetail.record.refundedTotalPaise)}</span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">समायोजन (Adj.)</span>
                      <span className="font-mono">{formatInrFromPaise(selectedDetail.record.adjustmentNetPaise)}</span>
                    </div>
                  </div>
                  {selectedDetail.record.txReference && (
                    <div className="mt-2 text-[11px] font-mono text-emerald-700">
                      UTR/Ref: {selectedDetail.record.txReference}
                    </div>
                  )}
                </div>

                {/* Finance Admin Actions */}
                {isFinanceAdmin && (
                  <div className="space-y-2.5 border-b border-slate-200 pb-3">
                    <div className="text-xs font-semibold text-slate-900">प्रशासनिक कार्रवाई (Finance Admin)</div>
                    {selectedDetail.record.status === 'unpaid' && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          void runAction(
                            () => approveEarningsRecordApi(actor, selectedDetail.record.id).then(() => undefined),
                            'देय राशि स्वीकृत की गई।'
                          )
                        }
                        className="w-full py-1.5 text-xs font-semibold text-white bg-blue-700 rounded-md hover:bg-blue-800 disabled:opacity-50"
                      >
                        Approve Payable
                      </button>
                    )}
                    {selectedDetail.record.status === 'approved' && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          void runAction(
                            () => markEarningsProcessingApi(actor, selectedDetail.record.id).then(() => undefined),
                            'रिकॉर्ड Payment Processing में स्थानांतरित।'
                          )
                        }
                        className="w-full py-1.5 text-xs font-semibold text-white bg-amber-600 rounded-md hover:bg-amber-700 disabled:opacity-50"
                      >
                        Mark Processing
                      </button>
                    )}
                    {selectedDetail.record.status === 'processing' && (
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={txRefInput}
                          onChange={(e) => setTxRefInput(e.target.value)}
                          placeholder="UTR / Tx Reference"
                          className="flex-1 px-2.5 py-1.5 text-xs border border-slate-300 rounded-md"
                        />
                        <button
                          type="button"
                          disabled={busy || !txRefInput.trim()}
                          onClick={() =>
                            void runAction(async () => {
                              await markEarningsPaidApi(actor, selectedDetail.record.id, txRefInput.trim());
                              setTxRefInput('');
                            }, 'भुगतान पूर्ण (PAID) दर्ज हुआ।')
                          }
                          className="px-3 py-1.5 text-xs font-semibold text-white bg-emerald-700 rounded-md hover:bg-emerald-800 disabled:opacity-50"
                        >
                          Mark Paid
                        </button>
                      </div>
                    )}

                    {/* Adjustment */}
                    <div className="pt-2 border-t border-slate-100 space-y-1.5">
                      <div className="text-[11px] text-slate-600">समायोजन (Adjustment +/- ₹)</div>
                      <div className="flex gap-1.5">
                        <input
                          type="number"
                          step="0.01"
                          value={adjustRupees}
                          onChange={(e) => setAdjustRupees(e.target.value)}
                          placeholder="+/- ₹"
                          className="w-24 px-2 py-1 text-xs border border-slate-300 rounded"
                        />
                        <input
                          type="text"
                          value={adjustReason}
                          onChange={(e) => setAdjustReason(e.target.value)}
                          placeholder="कारण"
                          className="flex-1 px-2 py-1 text-xs border border-slate-300 rounded"
                        />
                        <button
                          type="button"
                          disabled={busy || !adjustRupees || !adjustReason.trim()}
                          onClick={() =>
                            void runAction(async () => {
                              await recordEarningsAdjustmentApi(
                                actor,
                                selectedDetail.record.id,
                                Math.round(Number(adjustRupees) * 100),
                                adjustReason.trim()
                              );
                              setAdjustRupees('');
                              setAdjustReason('');
                            }, 'समायोजन लेज़र में जोड़ा गया।')
                          }
                          className="px-2.5 py-1 text-[11px] font-semibold bg-slate-800 text-white rounded disabled:opacity-50"
                        >
                          Apply
                        </button>
                      </div>
                    </div>

                    {/* Refund */}
                    {selectedDetail.record.status === 'paid' && (
                      <div className="pt-2 border-t border-slate-100 space-y-1.5">
                        <div className="text-[11px] text-slate-600">रिफंड दर्ज करें (₹)</div>
                        <div className="flex gap-1.5">
                          <input
                            type="number"
                            min="1"
                            step="0.01"
                            value={refundRupees}
                            onChange={(e) => setRefundRupees(e.target.value)}
                            placeholder="₹"
                            className="w-24 px-2 py-1 text-xs border border-slate-300 rounded"
                          />
                          <input
                            type="text"
                            value={refundReason}
                            onChange={(e) => setRefundReason(e.target.value)}
                            placeholder="कारण"
                            className="flex-1 px-2 py-1 text-xs border border-slate-300 rounded"
                          />
                          <button
                            type="button"
                            disabled={busy || !refundRupees || !refundReason.trim()}
                            onClick={() =>
                              void runAction(async () => {
                                await recordEarningsRefundApi(
                                  actor,
                                  selectedDetail.record.id,
                                  Math.round(Number(refundRupees) * 100),
                                  refundReason.trim()
                                );
                                setRefundRupees('');
                                setRefundReason('');
                              }, 'रिफंड रिकॉर्ड जोड़ा गया।')
                            }
                            className="px-2.5 py-1 text-[11px] font-semibold bg-purple-700 text-white rounded disabled:opacity-50"
                          >
                            Refund
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Dispute Form (User or Admin) */}
                {selectedDetail.record.status !== 'disputed' && (
                  <div className="space-y-2 border-b border-slate-200 pb-3">
                    <div className="text-xs font-semibold text-slate-900 flex items-center gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5 text-rose-600" />
                      <span>भुगतान विवाद दर्ज करें</span>
                    </div>
                    <textarea
                      value={disputeReason}
                      onChange={(e) => setDisputeReason(e.target.value)}
                      rows={2}
                      placeholder="विवाद का स्पष्ट कारण लिखें..."
                      className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md"
                    />
                    <button
                      type="button"
                      disabled={busy || disputeReason.trim().length < 5}
                      onClick={() =>
                        void runAction(async () => {
                          await openEarningsDisputeApi(actor, selectedDetail.record.id, disputeReason.trim());
                          setDisputeReason('');
                        }, 'विवाद दर्ज किया गया।')
                      }
                      className="px-3 py-1.5 text-xs font-semibold text-white bg-rose-700 rounded-md hover:bg-rose-800 disabled:opacity-50"
                    >
                      Open Dispute
                    </button>
                  </div>
                )}

                {/* Disputes list & resolution */}
                {selectedDetail.disputes.length > 0 && (
                  <div className="space-y-2">
                    <div className="text-xs font-semibold text-slate-900">विवाद ({selectedDetail.disputes.length})</div>
                    {selectedDetail.disputes.map((d) => (
                      <div key={d.id} className="p-2.5 bg-slate-50 border border-slate-200 rounded text-xs space-y-1.5">
                        <div className="font-medium text-slate-800">{d.reason}</div>
                        <div className="text-[11px] text-slate-500">Status: {d.status}</div>
                        {isFinanceAdmin && d.status === 'open' && (
                          <div className="space-y-1.5 pt-1">
                            <input
                              type="text"
                              value={resolveNote}
                              onChange={(e) => setResolveNote(e.target.value)}
                              placeholder="समाधान टिप्पणी"
                              className="w-full px-2 py-1 text-xs border border-slate-300 rounded"
                            />
                            <div className="flex gap-1.5">
                              {(['resolved_payee', 'resolved_platform', 'resolved_partial'] as const).map((out) => (
                                <button
                                  key={out}
                                  type="button"
                                  disabled={busy || !resolveNote.trim()}
                                  onClick={() =>
                                    void runAction(async () => {
                                      await resolveEarningsDisputeApi(actor, d.id, out, resolveNote.trim());
                                      setResolveNote('');
                                    }, 'विवाद का समाधान दर्ज किया गया।')
                                  }
                                  className="px-2 py-1 text-[10px] font-semibold bg-slate-800 text-white rounded disabled:opacity-50"
                                >
                                  {out.replace('resolved_', '')}
                                </button>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {/* Append-only transactions */}
                <div className="space-y-1.5">
                  <div className="text-xs font-semibold text-slate-900">अपरिवर्तनीय प्रविष्टियां ({selectedDetail.transactions.length})</div>
                  <div className="max-h-48 overflow-y-auto space-y-1.5">
                    {selectedDetail.transactions.map((tx) => (
                      <div key={tx.id} className="p-2 bg-slate-50 border border-slate-200 rounded text-[11px]">
                        <div className="flex justify-between gap-2">
                          <span className="font-semibold text-slate-800">{tx.type}</span>
                          <span className="font-mono tabular-nums">{formatInrFromPaise(tx.amountPaise)}</span>
                        </div>
                        <div className="text-slate-600">{tx.reason}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* User Transactions Tab */}
      {!isFinanceAdmin && subTab === 'transactions' && (
        <div className="bg-white border border-slate-200 rounded-md overflow-x-auto">
          {transactions.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">कोई लेज़र प्रविष्टि उपलब्ध नहीं है।</div>
          ) : (
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <tr>
                  <th className="px-3 py-2 font-semibold">प्रकार</th>
                  <th className="px-3 py-2 font-semibold">राशि</th>
                  <th className="px-3 py-2 font-semibold">विवरण</th>
                  <th className="px-3 py-2 font-semibold">तिथि</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {transactions.map((tx) => (
                  <tr key={tx.id}>
                    <td className="px-3 py-2 font-mono text-[11px]">{tx.type}</td>
                    <td className="px-3 py-2 font-mono tabular-nums">{formatInrFromPaise(tx.amountPaise)}</td>
                    <td className="px-3 py-2 text-slate-700">{tx.reason}</td>
                    <td className="px-3 py-2 text-slate-500">{new Date(tx.createdAt).toLocaleString('en-IN')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {disputes.length > 0 && (
            <div className="p-3 border-t border-slate-200 text-xs text-slate-600">
              Active/Past Disputes: {disputes.length}
            </div>
          )}
        </div>
      )}

      {/* Audit Logs Tab (Finance Admin only) */}
      {isFinanceAdmin && subTab === 'audit' && (
        <div className="bg-white border border-slate-200 rounded-md overflow-x-auto">
          {auditLogs.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">कोई ऑडिट लॉग उपलब्ध नहीं है।</div>
          ) : (
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <tr>
                  <th className="px-3 py-2 font-semibold">कार्रवाई</th>
                  <th className="px-3 py-2 font-semibold">स्थिति</th>
                  <th className="px-3 py-2 font-semibold">अभिनेता</th>
                  <th className="px-3 py-2 font-semibold">विवरण</th>
                  <th className="px-3 py-2 font-semibold">समय</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {auditLogs.map((log) => (
                  <tr key={log.id}>
                    <td className="px-3 py-2 font-mono text-[11px]">{log.action}</td>
                    <td className="px-3 py-2">
                      <span
                        className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${
                          log.outcome === 'allowed' ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                        }`}
                      >
                        {log.outcome}
                      </span>
                    </td>
                    <td className="px-3 py-2 font-mono text-[11px]">{log.actorUid} ({log.actorRole})</td>
                    <td className="px-3 py-2 text-slate-700">{log.reason}</td>
                    <td className="px-3 py-2 text-slate-500">{new Date(log.at).toLocaleString('en-IN')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  );
};

export default EarningsLedgerPanel;
