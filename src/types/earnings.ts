/**
 * Separated Earnings Ledger — Shared Types & Constants
 *
 * STRICTLY SEPARATE from Performance Points and Trust Score:
 *  - Performance Points NEVER auto-generate earnings.
 *  - Earnings records NEVER modify Trust Score.
 *  - Append-only transaction ledger (no destructive deletes or overwrites).
 *  - NO escrow, NO stored-value wallet, NO pooled balance transfers.
 *  - NEVER accepts or stores bank passwords, UPI PINs, CVVs, or raw card numbers.
 *  - All monetary amounts use integer PAISE (1 INR = 100 paise) for exact math.
 */

export const NO_ESCROW_WALLET_NOTICE =
  'Tracking ledger only: no escrow, stored-value wallet, or automated money transfer is implemented without explicit legal and payment-provider approval.';

export const DEFAULT_PLATFORM_FEE_BPS = 1000; // 10.00% configurable platform fee (basis points)
export const MAX_PLATFORM_FEE_BPS = 3000; // Hard cap 30.00%

export type EarningsPaymentStatus =
  | 'unpaid'
  | 'approved'
  | 'processing'
  | 'paid'
  | 'disputed'
  | 'refunded';

export type EarningsTransactionType =
  | 'agreed_recorded'
  | 'fee_assessed'
  | 'payable_approved'
  | 'processing_started'
  | 'payment_settled'
  | 'refund_recorded'
  | 'adjustment_credit'
  | 'adjustment_debit'
  | 'dispute_opened'
  | 'dispute_resolved';

/** Forbidden credential keys rejected at API and engine boundaries */
export const FORBIDDEN_PAYMENT_CREDENTIAL_KEYS: ReadonlySet<string> = new Set([
  'bankpassword',
  'password',
  'upipin',
  'pin',
  'mpin',
  'cardnumber',
  'rawcard',
  'cvv',
  'cvc',
  'securitycode',
  'netbankingpassword',
  'otp',
  'secretkey',
]);

export interface EarningsRecord {
  id: string;
  idempotencyKey: string;
  payeeUid: string;
  workId: string;
  workTitle: string;
  agreedAmountPaise: number; // Locked original agreed work amount
  platformFeeBps: number; // Applied basis points snapshot (e.g. 1000 = 10%)
  platformFeePaise: number; // Server-calculated fee
  grossPayablePaise: number; // agreed - fee (before adjustments/refunds)
  approvedPayablePaise: number; // Server-approved payable amount (net of adjustments)
  refundedTotalPaise: number; // Cumulative append-only refunds
  adjustmentNetPaise: number; // Signed cumulative adjustments (+credit / -debit)
  status: EarningsPaymentStatus;
  statusBeforeDispute?: EarningsPaymentStatus;
  txReference?: string; // Unique external payout/UTR reference recorded on paid
  approvedByUid?: string;
  approvedAt?: string;
  paidByUid?: string;
  paidAt?: string;
  isTestData?: boolean;
  createdAt: string;
  updatedAt: string;
}

/** Append-only immutable financial ledger entry */
export interface EarningsTransaction {
  readonly id: string;
  readonly recordId: string;
  readonly payeeUid: string;
  readonly idempotencyKey: string;
  readonly type: EarningsTransactionType;
  readonly amountPaise: number; // Signed delta where applicable
  readonly referenceCode?: string;
  readonly reason: string;
  readonly actorUid: string;
  readonly createdAt: string;
}

export interface EarningsDispute {
  id: string;
  recordId: string;
  payeeUid: string;
  raisedByUid: string;
  reason: string;
  evidenceUrl?: string;
  status: 'open' | 'resolved_payee' | 'resolved_platform' | 'resolved_partial';
  resolutionNote?: string;
  resolvedByUid?: string;
  createdAt: string;
  resolvedAt?: string;
}

/** Append-only immutable audit log for every earnings operation */
export interface EarningsAuditLog {
  readonly id: string;
  readonly action: string;
  readonly recordId?: string;
  readonly affectedUid?: string;
  readonly actorUid: string;
  readonly actorRole: string;
  readonly outcome: 'allowed' | 'blocked';
  readonly reason: string;
  readonly at: string;
}

export interface EarningsStoreState {
  platformFeeBps: number;
  records: Record<string, EarningsRecord>;
  transactions: EarningsTransaction[]; // Append-only array
  disputes: Record<string, EarningsDispute>;
  auditLogs: EarningsAuditLog[]; // Append-only array
  idempotencyLocks: Record<string, string>; // key -> recordId or txId
  txReferenceLocks: Record<string, string>; // txReference -> recordId
}
