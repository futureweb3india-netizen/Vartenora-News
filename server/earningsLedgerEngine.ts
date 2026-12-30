/**
 * Authoritative Separated Earnings Ledger Engine
 *
 * Strictly separate from Performance Points and Trust Score.
 * Guarantees:
 *  - Integer-paise arithmetic (no floating point drift)
 *  - Append-only transactions and audit logs (zero update/delete on history)
 *  - Idempotency keys prevent duplicate records & duplicate financial events
 *  - Users can NEVER edit their own approved earnings, fees, or payment status
 *  - Admins/Finance Operators CANNOT self-approve their own earnings records
 *  - Rejects any payload containing forbidden payment credentials (UPI PIN, bank password, card, CVV)
 *  - NO escrow or stored-value wallet balances
 */

import crypto from 'node:crypto';
import {
  DEFAULT_PLATFORM_FEE_BPS,
  EarningsAuditLog,
  EarningsDispute,
  EarningsRecord,
  EarningsStoreState,
  EarningsTransaction,
  EarningsTransactionType,
  FORBIDDEN_PAYMENT_CREDENTIAL_KEYS,
  MAX_PLATFORM_FEE_BPS,
} from '../src/types/earnings';

export interface EarningsActor {
  uid: string;
  role: 'super_admin' | 'admin' | 'editor' | 'correspondent' | 'reporter' | 'user' | 'finance_operator';
}

const isFinanceAdmin = (actor: EarningsActor) =>
  actor.role === 'admin' || actor.role === 'super_admin' || actor.role === 'finance_operator';

const nowIso = () => new Date().toISOString();
const makeId = (prefix: string) => `${prefix}_${crypto.randomBytes(5).toString('hex')}`;
const cleanText = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

export function createEmptyEarningsStore(
  platformFeeBps: number = DEFAULT_PLATFORM_FEE_BPS
): EarningsStoreState {
  return {
    platformFeeBps: clampFeeBps(platformFeeBps),
    records: {},
    transactions: [],
    disputes: {},
    auditLogs: [],
    idempotencyLocks: {},
    txReferenceLocks: {},
  };
}

function clampFeeBps(bps: number): number {
  const n = Math.round(Number(bps));
  if (!Number.isFinite(n) || n < 0 || n > MAX_PLATFORM_FEE_BPS) {
    throw new Error(`INVALID_FEE_BPS: Platform fee must be between 0 and ${MAX_PLATFORM_FEE_BPS} basis points.`);
  }
  return n;
}

/** Rejects raw bank passwords, UPI PINs, CVVs, raw card numbers, etc. anywhere in payload */
export function assertNoForbiddenPaymentCredentials(input: unknown, depth = 0): void {
  if (depth > 4 || !input || typeof input !== 'object') return;
  for (const [k, v] of Object.entries(input as Record<string, unknown>)) {
    const normalized = k.toLowerCase().replace(/[^a-z0-9]/g, '');
    if (FORBIDDEN_PAYMENT_CREDENTIAL_KEYS.has(normalized)) {
      throw new Error(
        `FORBIDDEN_CREDENTIAL_FIELD: Storing sensitive credential field '${k}' is strictly prohibited.`
      );
    }
    if (v && typeof v === 'object') {
      assertNoForbiddenPaymentCredentials(v, depth + 1);
    }
  }
}

function appendAudit(
  store: EarningsStoreState,
  actor: EarningsActor,
  action: string,
  outcome: 'allowed' | 'blocked',
  reason: string,
  recordId?: string,
  affectedUid?: string
): void {
  const entry: EarningsAuditLog = {
    id: makeId('eaud'),
    action,
    recordId,
    affectedUid,
    actorUid: actor.uid,
    actorRole: actor.role,
    outcome,
    reason: cleanText(reason, 400),
    at: nowIso(),
  };
  store.auditLogs.push(entry);
}

function appendTx(
  store: EarningsStoreState,
  record: EarningsRecord,
  actor: EarningsActor,
  idempotencyKey: string,
  type: EarningsTransactionType,
  amountPaise: number,
  reason: string,
  referenceCode?: string
): EarningsTransaction {
  const tx: EarningsTransaction = {
    id: makeId('etx'),
    recordId: record.id,
    payeeUid: record.payeeUid,
    idempotencyKey,
    type,
    amountPaise: Math.round(amountPaise),
    referenceCode: referenceCode ? cleanText(referenceCode, 120) : undefined,
    reason: cleanText(reason, 500),
    actorUid: actor.uid,
    createdAt: nowIso(),
  };
  store.transactions.push(tx);
  store.idempotencyLocks[idempotencyKey] = tx.id;
  return tx;
}

function requireSafeKey(key: unknown, label: string): string {
  const clean = cleanText(key, 160);
  if (clean.length < 4) {
    throw new Error(`INVALID_${label}: ${label} must be at least 4 characters.`);
  }
  return clean;
}

function safeHttpUrl(raw: unknown): string | undefined {
  if (typeof raw !== 'string' || !raw.trim()) return undefined;
  try {
    const parsed = new URL(raw.trim());
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      throw new Error('INVALID_URL: Only http/https URLs allowed.');
    }
    return parsed.toString().slice(0, 500);
  } catch {
    throw new Error('INVALID_URL: Invalid evidence URL.');
  }
}

export function createEarningsRecord(
  store: EarningsStoreState,
  actor: EarningsActor,
  input: {
    idempotencyKey: string;
    payeeUid: string;
    workId: string;
    workTitle: string;
    agreedAmountPaise: number;
    platformFeeBps?: number;
    isTestData?: boolean;
  }
): EarningsRecord {
  assertNoForbiddenPaymentCredentials(input);
  if (!isFinanceAdmin(actor)) {
    appendAudit(store, actor, 'create_earnings_record', 'blocked', 'Non-finance actor attempted to create earnings record.');
    throw new Error('FORBIDDEN: Only finance operators or administrators can create earnings records.');
  }

  const idempotencyKey = requireSafeKey(input.idempotencyKey, 'IDEMPOTENCY_KEY');
  if (store.idempotencyLocks[idempotencyKey]) {
    throw new Error('DUPLICATE_EVENT: An earnings record with this idempotency key already exists.');
  }

  const payeeUid = requireSafeKey(input.payeeUid, 'PAYEE_UID');
  const workId = requireSafeKey(input.workId, 'WORK_ID');
  const workTitle = cleanText(input.workTitle, 200);
  if (workTitle.length < 3) throw new Error('INVALID_TITLE: Work title is required.');

  const agreed = Math.round(Number(input.agreedAmountPaise));
  if (!Number.isFinite(agreed) || agreed < 10000) {
    throw new Error('INVALID_AMOUNT: Agreed work amount must be at least ₹100 (10000 paise).');
  }

  const feeBps = input.platformFeeBps !== undefined ? clampFeeBps(input.platformFeeBps) : store.platformFeeBps;
  const platformFeePaise = Math.round((agreed * feeBps) / 10000);
  const grossPayablePaise = Math.max(0, agreed - platformFeePaise);
  const ts = nowIso();
  const id = makeId('ern');

  const record: EarningsRecord = {
    id,
    idempotencyKey,
    payeeUid,
    workId,
    workTitle,
    agreedAmountPaise: agreed,
    platformFeeBps: feeBps,
    platformFeePaise,
    grossPayablePaise,
    approvedPayablePaise: 0, // Must be explicitly approved by authorized reviewer
    refundedTotalPaise: 0,
    adjustmentNetPaise: 0,
    status: 'unpaid',
    isTestData: Boolean(input.isTestData),
    createdAt: ts,
    updatedAt: ts,
  };

  store.records[id] = record;
  store.idempotencyLocks[idempotencyKey] = id;

  appendTx(store, record, actor, `${idempotencyKey}:agreed`, 'agreed_recorded', agreed, 'Locked agreed work amount recorded');
  appendTx(store, record, actor, `${idempotencyKey}:fee`, 'fee_assessed', -platformFeePaise, `Platform fee assessed at ${(feeBps / 100).toFixed(2)}%`);
  appendAudit(store, actor, 'create_earnings_record', 'allowed', `Created record ${id} for ${payeeUid}`, id, payeeUid);
  return record;
}

export function approveEarningsPayable(
  store: EarningsStoreState,
  actor: EarningsActor,
  recordId: string,
  idempotencyKeyInput: string
): EarningsRecord {
  if (!isFinanceAdmin(actor)) {
    appendAudit(store, actor, 'approve_payable', 'blocked', 'Unauthorized payable approval attempt.', recordId);
    throw new Error('FORBIDDEN: Only finance operators or administrators can approve earnings.');
  }
  const record = store.records[recordId];
  if (!record) throw new Error('NOT_FOUND: Earnings record not found.');

  // Separation of duties: never allow self-approval!
  if (record.payeeUid === actor.uid) {
    appendAudit(store, actor, 'approve_payable', 'blocked', 'Self-approval blocked.', recordId, record.payeeUid);
    throw new Error('FORBIDDEN_SELF_APPROVAL: Users cannot approve their own earnings.');
  }

  const key = requireSafeKey(idempotencyKeyInput, 'IDEMPOTENCY_KEY');
  if (store.idempotencyLocks[key]) {
    throw new Error('DUPLICATE_EVENT: Duplicate payable approval event.');
  }
  if (record.status !== 'unpaid') {
    throw new Error('INVALID_STATE: Only unpaid records can be approved.');
  }

  const netPayable = Math.max(0, record.grossPayablePaise + record.adjustmentNetPaise - record.refundedTotalPaise);
  record.approvedPayablePaise = netPayable;
  record.status = 'approved';
  record.approvedByUid = actor.uid;
  record.approvedAt = nowIso();
  record.updatedAt = record.approvedAt;

  appendTx(store, record, actor, key, 'payable_approved', netPayable, 'Approved payable amount finalized');
  appendAudit(store, actor, 'approve_payable', 'allowed', `Approved ₹${(netPayable / 100).toFixed(2)}`, recordId, record.payeeUid);
  return record;
}

export function markEarningsProcessing(
  store: EarningsStoreState,
  actor: EarningsActor,
  recordId: string,
  idempotencyKeyInput: string
): EarningsRecord {
  if (!isFinanceAdmin(actor)) {
    throw new Error('FORBIDDEN: Only finance operators or administrators can start payment processing.');
  }
  const record = store.records[recordId];
  if (!record) throw new Error('NOT_FOUND: Earnings record not found.');
  const key = requireSafeKey(idempotencyKeyInput, 'IDEMPOTENCY_KEY');
  if (store.idempotencyLocks[key]) {
    throw new Error('DUPLICATE_EVENT: Duplicate processing event.');
  }
  if (record.status !== 'approved') {
    throw new Error('INVALID_STATE: Only approved records can move to processing.');
  }

  record.status = 'processing';
  record.updatedAt = nowIso();
  appendTx(store, record, actor, key, 'processing_started', 0, 'External settlement processing started (no stored wallet/escrow)');
  appendAudit(store, actor, 'mark_processing', 'allowed', 'Moved to processing', recordId, record.payeeUid);
  return record;
}

export function markEarningsPaid(
  store: EarningsStoreState,
  actor: EarningsActor,
  recordId: string,
  txReferenceInput: string,
  idempotencyKeyInput: string
): EarningsRecord {
  if (!isFinanceAdmin(actor)) {
    appendAudit(store, actor, 'mark_paid', 'blocked', 'Unauthorized paid status mutation attempt.', recordId);
    throw new Error('FORBIDDEN: Only finance operators or administrators can mark records paid.');
  }
  const record = store.records[recordId];
  if (!record) throw new Error('NOT_FOUND: Earnings record not found.');
  if (record.payeeUid === actor.uid) {
    appendAudit(store, actor, 'mark_paid', 'blocked', 'Self-settlement blocked.', recordId, record.payeeUid);
    throw new Error('FORBIDDEN_SELF_APPROVAL: Users cannot mark their own earnings as paid.');
  }

  const key = requireSafeKey(idempotencyKeyInput, 'IDEMPOTENCY_KEY');
  if (store.idempotencyLocks[key]) {
    throw new Error('DUPLICATE_EVENT: Duplicate payment settlement event.');
  }
  const txReference = requireSafeKey(txReferenceInput, 'TX_REFERENCE');
  if (store.txReferenceLocks[txReference]) {
    throw new Error('DUPLICATE_TX_REFERENCE: Transaction reference has already been used.');
  }
  if (record.status !== 'processing') {
    throw new Error('INVALID_STATE: Only processing records can be marked paid.');
  }

  record.status = 'paid';
  record.txReference = txReference;
  record.paidByUid = actor.uid;
  record.paidAt = nowIso();
  record.updatedAt = record.paidAt;
  store.txReferenceLocks[txReference] = record.id;

  appendTx(store, record, actor, key, 'payment_settled', record.approvedPayablePaise, 'External payment reference recorded', txReference);
  appendAudit(store, actor, 'mark_paid', 'allowed', `Settled with ref ${txReference}`, recordId, record.payeeUid);
  return record;
}

export function recordEarningsRefund(
  store: EarningsStoreState,
  actor: EarningsActor,
  recordId: string,
  refundAmountPaise: number,
  reason: string,
  idempotencyKeyInput: string,
  referenceCode?: string
): EarningsRecord {
  if (!isFinanceAdmin(actor)) {
    throw new Error('FORBIDDEN: Only finance operators or administrators can record refunds.');
  }
  const record = store.records[recordId];
  if (!record) throw new Error('NOT_FOUND: Earnings record not found.');
  if (!['approved', 'processing', 'paid'].includes(record.status)) {
    throw new Error('INVALID_STATE: Refunds can only be recorded for approved, processing, or paid records.');
  }
  const key = requireSafeKey(idempotencyKeyInput, 'IDEMPOTENCY_KEY');
  if (store.idempotencyLocks[key]) {
    throw new Error('DUPLICATE_EVENT: Duplicate refund event.');
  }

  const amount = Math.round(Number(refundAmountPaise));
  const maxRefundable = record.approvedPayablePaise;
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new Error('INVALID_AMOUNT: Refund amount must be a positive integer in paise.');
  }
  if (record.refundedTotalPaise + amount > maxRefundable) {
    throw new Error('INVALID_REFUND_EXCEEDS_PAYABLE: Cumulative refunds cannot exceed the approved payable amount.');
  }
  const cleanReason = cleanText(reason, 500);
  if (cleanReason.length < 8) {
    throw new Error('INVALID_REASON: Refund requires a documented reason.');
  }

  record.refundedTotalPaise += amount;
  if (record.refundedTotalPaise >= record.approvedPayablePaise) {
    record.status = 'refunded';
  }
  record.updatedAt = nowIso();

  appendTx(store, record, actor, key, 'refund_recorded', -amount, cleanReason, referenceCode);
  appendAudit(store, actor, 'record_refund', 'allowed', `Refunded ₹${(amount / 100).toFixed(2)}: ${cleanReason}`, recordId, record.payeeUid);
  return record;
}

export function recordEarningsAdjustment(
  store: EarningsStoreState,
  actor: EarningsActor,
  recordId: string,
  deltaPaise: number,
  reason: string,
  idempotencyKeyInput: string
): EarningsRecord {
  if (!isFinanceAdmin(actor)) {
    throw new Error('FORBIDDEN: Only finance operators or administrators can record adjustments.');
  }
  const record = store.records[recordId];
  if (!record) throw new Error('NOT_FOUND: Earnings record not found.');
  if (record.payeeUid === actor.uid) {
    throw new Error('FORBIDDEN_SELF_APPROVAL: Users cannot record adjustments on their own earnings.');
  }
  if (['paid', 'refunded'].includes(record.status)) {
    throw new Error('INVALID_STATE: Cannot adjust a settled or fully refunded record directly; use refund or a new adjustment record.');
  }
  const key = requireSafeKey(idempotencyKeyInput, 'IDEMPOTENCY_KEY');
  if (store.idempotencyLocks[key]) {
    throw new Error('DUPLICATE_EVENT: Duplicate adjustment event.');
  }

  const delta = Math.round(Number(deltaPaise));
  if (!Number.isFinite(delta) || delta === 0) {
    throw new Error('INVALID_AMOUNT: Adjustment delta must be a non-zero integer in paise.');
  }
  const cleanReason = cleanText(reason, 500);
  if (cleanReason.length < 8) {
    throw new Error('INVALID_REASON: Adjustment requires a documented reason.');
  }

  const projectedNet = record.grossPayablePaise + record.adjustmentNetPaise + delta;
  if (projectedNet < 0) {
    throw new Error('INVALID_AMOUNT: Adjustment cannot reduce net payable below zero.');
  }

  record.adjustmentNetPaise += delta;
  if (record.status === 'approved' || record.status === 'processing') {
    record.approvedPayablePaise = Math.max(0, projectedNet - record.refundedTotalPaise);
  }
  record.updatedAt = nowIso();

  appendTx(
    store,
    record,
    actor,
    key,
    delta > 0 ? 'adjustment_credit' : 'adjustment_debit',
    delta,
    cleanReason
  );
  appendAudit(store, actor, 'record_adjustment', 'allowed', `Adjustment ₹${(delta / 100).toFixed(2)}: ${cleanReason}`, recordId, record.payeeUid);
  return record;
}

export function openEarningsDispute(
  store: EarningsStoreState,
  actor: EarningsActor,
  recordId: string,
  reason: string,
  evidenceUrl?: string
): EarningsDispute {
  const record = store.records[recordId];
  if (!record) throw new Error('NOT_FOUND: Earnings record not found.');
  if (record.payeeUid !== actor.uid && !isFinanceAdmin(actor)) {
    throw new Error('FORBIDDEN: Only the payee or finance administrator can dispute this record.');
  }
  const cleanReason = cleanText(reason, 1500);
  if (cleanReason.length < 10) {
    throw new Error('INVALID_REASON: Dispute reason must be at least 10 characters.');
  }
  const disputeId = makeId('edsp');
  const dispute: EarningsDispute = {
    id: disputeId,
    recordId,
    payeeUid: record.payeeUid,
    raisedByUid: actor.uid,
    reason: cleanReason,
    evidenceUrl: safeHttpUrl(evidenceUrl),
    status: 'open',
    createdAt: nowIso(),
  };

  store.disputes[disputeId] = dispute;
  if (record.status !== 'disputed') {
    record.statusBeforeDispute = record.status;
    record.status = 'disputed';
    record.updatedAt = nowIso();
  }

  appendTx(store, record, actor, `${disputeId}:open`, 'dispute_opened', 0, cleanReason);
  appendAudit(store, actor, 'open_dispute', 'allowed', cleanReason, recordId, record.payeeUid);
  return dispute;
}

export function resolveEarningsDispute(
  store: EarningsStoreState,
  actor: EarningsActor,
  disputeId: string,
  outcome: 'resolved_payee' | 'resolved_platform' | 'resolved_partial',
  resolutionNote: string
): { record: EarningsRecord; dispute: EarningsDispute } {
  if (!isFinanceAdmin(actor)) {
    throw new Error('FORBIDDEN: Only finance operators or administrators can resolve disputes.');
  }
  const dispute = store.disputes[disputeId];
  if (!dispute) throw new Error('NOT_FOUND: Dispute not found.');
  const record = store.records[dispute.recordId];
  if (!record) throw new Error('NOT_FOUND: Associated earnings record not found.');
  const note = cleanText(resolutionNote, 1500);
  if (note.length < 10) {
    throw new Error('INVALID_REASON: Resolution note must be at least 10 characters.');
  }

  dispute.status = outcome;
  dispute.resolutionNote = note;
  dispute.resolvedByUid = actor.uid;
  dispute.resolvedAt = nowIso();

  record.status = record.statusBeforeDispute || 'approved';
  record.statusBeforeDispute = undefined;
  record.updatedAt = nowIso();

  appendTx(store, record, actor, `${disputeId}:resolved`, 'dispute_resolved', 0, `${outcome}: ${note}`);
  appendAudit(store, actor, 'resolve_dispute', 'allowed', `${outcome}: ${note}`, record.id, record.payeeUid);
  return { record, dispute };
}

/** Privacy-safe single-record reader */
export function getEarningsRecordForActor(
  store: EarningsStoreState,
  actor: EarningsActor,
  recordId: string
): { record: EarningsRecord; transactions: EarningsTransaction[]; disputes: EarningsDispute[] } {
  const record = store.records[recordId];
  if (!record) throw new Error('NOT_FOUND: Earnings record not found.');
  if (record.payeeUid !== actor.uid && !isFinanceAdmin(actor)) {
    appendAudit(store, actor, 'read_earnings_record', 'blocked', 'Cross-user financial data read blocked.', recordId, record.payeeUid);
    throw new Error('FORBIDDEN: You do not have permission to view this earnings record.');
  }
  return {
    record,
    transactions: store.transactions.filter((t) => t.recordId === recordId),
    disputes: Object.values(store.disputes).filter((d) => d.recordId === recordId),
  };
}

export function listEarningsForActor(
  store: EarningsStoreState,
  actor: EarningsActor,
  params: { page?: number; limit?: number; scope?: 'own' | 'all' } = {}
): { items: EarningsRecord[]; total: number; page: number; limit: number; totalPages: number } {
  const wantAll = params.scope === 'all';
  if (wantAll && !isFinanceAdmin(actor)) {
    throw new Error('FORBIDDEN: Only finance operators or administrators can list all earnings records.');
  }
  const page = Math.max(1, Math.round(Number(params.page) || 1));
  const limit = Math.max(1, Math.min(50, Math.round(Number(params.limit) || 10)));
  const pool = Object.values(store.records)
    .filter((r) => (wantAll ? true : r.payeeUid === actor.uid))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const total = pool.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const start = (page - 1) * limit;
  return {
    items: pool.slice(start, start + limit),
    total,
    page: Math.min(page, totalPages),
    limit,
    totalPages,
  };
}
