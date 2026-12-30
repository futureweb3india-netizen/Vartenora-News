/**
 * Transactional Performance Database Service
 * Uses Firestore `runTransaction` to guarantee:
 *  - Duplicate-free point transactions via `performance_tx_locks`
 *  - Atomic `user_performance_summaries` updates
 *  - Atomic `trust_score_records` + immutable `trust_score_history` updates
 *  - Immutable `performance_audit_logs` recorded inside the same transaction
 *  - Safe reversal via compensating ledger entries (never deletes history)
 */

import { doc, runTransaction, serverTimestamp } from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../../config/firebase';
import { FIRESTORE_COLLECTIONS } from '../firestoreCollections';
import {
  PERFORMANCE_VALIDATION_BOUNDS,
  PerformanceAuditAction,
  PerformancePointTransaction,
  PerformanceTxLock,
  PointTransactionStatus,
  TrustScoreHistory,
  TrustScoreRecord,
  UserPerformanceSummary,
  VerificationStatus,
} from '../../types/performance';
import {
  buildPerformanceAuditPayload,
  generatePerfId,
  sanitizeTxLockKey,
  saveLocalAuditLog,
} from './performanceAuditService';

export const PERFORMANCE_CACHE_KEYS = {
  RULES: 'vartenora_cached_performance_point_rules',
  TRANSACTIONS: 'vartenora_cached_performance_point_transactions',
  TX_LOCKS: 'vartenora_cached_performance_tx_locks',
  SUMMARIES: 'vartenora_cached_user_performance_summaries',
  TRUST_RECORDS: 'vartenora_cached_trust_score_records',
  TRUST_HISTORY: 'vartenora_cached_trust_score_history',
  PERIODS: 'vartenora_cached_leaderboard_periods',
  ENTRIES: 'vartenora_cached_leaderboard_entries',
  REWARD_DEFS: 'vartenora_cached_reward_definitions',
  REWARD_ALLOCS: 'vartenora_cached_reward_allocations',
  DISPUTES: 'vartenora_cached_performance_disputes',
  MIGRATIONS: 'vartenora_cached_performance_migrations',
} as const;

const readLocalMap = <T>(key: string): Record<string, T> => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
};

const writeLocalMap = <T>(key: string, data: Record<string, T>): void => {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch (e) {
    console.warn(`Could not persist local cache key ${key}:`, e);
  }
};

const clampScore = (score: number): number => {
  const clamped = Math.max(
    PERFORMANCE_VALIDATION_BOUNDS.MIN_TRUST_SCORE,
    Math.min(PERFORMANCE_VALIDATION_BOUNDS.MAX_TRUST_SCORE, Number(score))
  );
  return Math.round(clamped * 100) / 100;
};

/**
 * Authoritative weighted formula matching the 6 Trust Score pillars (total = 100%).
 *  1. Factual Accuracy: 35%
 *  2. Source & Evidence Quality: 20%
 *  3. Editorial & Ethical Compliance: 20%
 *  4. Timeliness & Professional Responsibility: 10%
 *  5. Verified Grievance Resolution & Accountability: 10%
 *  6. Corrections & Transparency: 5%
 */
export const TRUST_SCORE_WEIGHTS = {
  accuracy_score: 0.35,
  source_quality_score: 0.20,
  editorial_compliance_score: 0.20,
  responsibility_score: 0.10,
  grievance_resolution_score: 0.10,
  correction_transparency_score: 0.05,
} as const;

export const calculateCompositeTrustScore = (scores: {
  accuracy_score: number;
  source_quality_score: number;
  editorial_compliance_score: number;
  responsibility_score: number;
  grievance_resolution_score: number;
  correction_transparency_score: number;
}): number => {
  const weighted =
    clampScore(scores.accuracy_score) * TRUST_SCORE_WEIGHTS.accuracy_score +
    clampScore(scores.source_quality_score) * TRUST_SCORE_WEIGHTS.source_quality_score +
    clampScore(scores.editorial_compliance_score) * TRUST_SCORE_WEIGHTS.editorial_compliance_score +
    clampScore(scores.responsibility_score) * TRUST_SCORE_WEIGHTS.responsibility_score +
    clampScore(scores.grievance_resolution_score) * TRUST_SCORE_WEIGHTS.grievance_resolution_score +
    clampScore(scores.correction_transparency_score) * TRUST_SCORE_WEIGHTS.correction_transparency_score;
  return clampScore(weighted);
};

export interface RecordPointTransactionInput {
  actor_id: string;
  user_id: string;
  activity_id: string;
  activity_type: string;
  points_awarded: number;
  status: PointTransactionStatus;
  verification_status: VerificationStatus;
  approved_by?: string | null;
  transaction_reference: string;
}

export interface RecordPointTransactionResult {
  transaction: PerformancePointTransaction;
  summary: UserPerformanceSummary;
  duplicate: boolean;
}

/**
 * Atomically records a point transaction with duplicate protection (`performance_tx_locks`),
 * updates `user_performance_summaries` when `status === 'approved'`, and appends an audit log.
 */
export const recordPointTransactionAtomic = async (
  input: RecordPointTransactionInput
): Promise<RecordPointTransactionResult> => {
  if (!PERFORMANCE_VALIDATION_BOUNDS.TX_REF_REGEX.test(input.transaction_reference)) {
    throw new Error('Invalid transaction_reference format.');
  }
  if (
    input.points_awarded < PERFORMANCE_VALIDATION_BOUNDS.MIN_POINTS_PER_TX ||
    input.points_awarded > PERFORMANCE_VALIDATION_BOUNDS.MAX_POINTS_PER_TX
  ) {
    throw new Error('points_awarded is outside permitted schema bounds.');
  }

  const lockKey = sanitizeTxLockKey(input.transaction_reference);
  const txId = generatePerfId('ptx');
  const nowIso = new Date().toISOString();

  if (isFirebaseConfigured && db) {
    return runTransaction(db, async (trx) => {
      const lockRef = doc(db, FIRESTORE_COLLECTIONS.PERFORMANCE_TX_LOCKS, lockKey);
      const summaryRef = doc(db, FIRESTORE_COLLECTIONS.USER_PERFORMANCE_SUMMARIES, input.user_id);

      const lockSnap = await trx.get(lockRef);
      if (lockSnap.exists()) {
        const existingLock = lockSnap.data() as PerformanceTxLock;
        const existingTxRef = doc(
          db,
          FIRESTORE_COLLECTIONS.PERFORMANCE_POINT_TRANSACTIONS,
          existingLock.transaction_id
        );
        const existingTxSnap = await trx.get(existingTxRef);
        const summarySnap = await trx.get(summaryRef);
        return {
          transaction: existingTxSnap.data() as PerformancePointTransaction,
          summary: (summarySnap.data() as UserPerformanceSummary) || {
            user_id: input.user_id,
            total_lifetime_points: 0,
            current_month_points: 0,
            previous_month_points: 0,
            current_rank: null,
            last_calculated_at: nowIso,
          },
          duplicate: true,
        };
      }

      const summarySnap = await trx.get(summaryRef);
      const prevSummary: UserPerformanceSummary = summarySnap.exists()
        ? (summarySnap.data() as UserPerformanceSummary)
        : {
            user_id: input.user_id,
            total_lifetime_points: 0,
            current_month_points: 0,
            previous_month_points: 0,
            current_rank: null,
            last_calculated_at: nowIso,
          };

      const txDoc: PerformancePointTransaction = {
        id: txId,
        user_id: input.user_id,
        activity_id: input.activity_id,
        activity_type: input.activity_type,
        points_awarded: input.points_awarded,
        status: input.status,
        verification_status: input.verification_status,
        approved_by: input.approved_by ?? null,
        transaction_reference: input.transaction_reference,
        created_at: serverTimestamp(),
      };

      const lockDoc: PerformanceTxLock = {
        id: lockKey,
        transaction_id: txId,
        transaction_reference: input.transaction_reference,
        user_id: input.user_id,
        created_at: serverTimestamp(),
      };

      const delta = input.status === PointTransactionStatus.APPROVED ? input.points_awarded : 0;
      const nextSummary: UserPerformanceSummary = {
        ...prevSummary,
        total_lifetime_points: prevSummary.total_lifetime_points + delta,
        current_month_points: prevSummary.current_month_points + delta,
        last_calculated_at: serverTimestamp(),
      };

      const auditDoc = buildPerformanceAuditPayload(
        {
          actor_id: input.actor_id,
          action: PerformanceAuditAction.POINTS_AWARDED,
          affected_user_id: input.user_id,
          reference_id: txId,
          old_value: {
            total_lifetime_points: prevSummary.total_lifetime_points,
            current_month_points: prevSummary.current_month_points,
          },
          new_value: {
            points_awarded: input.points_awarded,
            status: input.status,
            transaction_reference: input.transaction_reference,
          },
        },
        true
      );

      trx.set(lockRef, lockDoc);
      trx.set(doc(db, FIRESTORE_COLLECTIONS.PERFORMANCE_POINT_TRANSACTIONS, txId), txDoc);
      trx.set(summaryRef, nextSummary);
      trx.set(doc(db, FIRESTORE_COLLECTIONS.PERFORMANCE_AUDIT_LOGS, auditDoc.id), auditDoc);

      return {
        transaction: { ...txDoc, created_at: nowIso },
        summary: { ...nextSummary, last_calculated_at: nowIso },
        duplicate: false,
      };
    });
  }

  // Local fallback with duplicate lock enforcement
  const locks = readLocalMap<PerformanceTxLock>(PERFORMANCE_CACHE_KEYS.TX_LOCKS);
  const txs = readLocalMap<PerformancePointTransaction>(PERFORMANCE_CACHE_KEYS.TRANSACTIONS);
  const summaries = readLocalMap<UserPerformanceSummary>(PERFORMANCE_CACHE_KEYS.SUMMARIES);

  if (locks[lockKey]) {
    const existingTx = txs[locks[lockKey].transaction_id];
    const existingSummary = summaries[input.user_id] || {
      user_id: input.user_id,
      total_lifetime_points: 0,
      current_month_points: 0,
      previous_month_points: 0,
      current_rank: null,
      last_calculated_at: nowIso,
    };
    return { transaction: existingTx, summary: existingSummary, duplicate: true };
  }

  const prevSummary: UserPerformanceSummary = summaries[input.user_id] || {
    user_id: input.user_id,
    total_lifetime_points: 0,
    current_month_points: 0,
    previous_month_points: 0,
    current_rank: null,
    last_calculated_at: nowIso,
  };

  const txDoc: PerformancePointTransaction = {
    id: txId,
    user_id: input.user_id,
    activity_id: input.activity_id,
    activity_type: input.activity_type,
    points_awarded: input.points_awarded,
    status: input.status,
    verification_status: input.verification_status,
    approved_by: input.approved_by ?? null,
    transaction_reference: input.transaction_reference,
    created_at: nowIso,
  };

  const lockDoc: PerformanceTxLock = {
    id: lockKey,
    transaction_id: txId,
    transaction_reference: input.transaction_reference,
    user_id: input.user_id,
    created_at: nowIso,
  };

  const delta = input.status === PointTransactionStatus.APPROVED ? input.points_awarded : 0;
  const nextSummary: UserPerformanceSummary = {
    ...prevSummary,
    total_lifetime_points: prevSummary.total_lifetime_points + delta,
    current_month_points: prevSummary.current_month_points + delta,
    last_calculated_at: nowIso,
  };

  locks[lockKey] = lockDoc;
  txs[txId] = txDoc;
  summaries[input.user_id] = nextSummary;

  writeLocalMap(PERFORMANCE_CACHE_KEYS.TX_LOCKS, locks);
  writeLocalMap(PERFORMANCE_CACHE_KEYS.TRANSACTIONS, txs);
  writeLocalMap(PERFORMANCE_CACHE_KEYS.SUMMARIES, summaries);

  saveLocalAuditLog(
    buildPerformanceAuditPayload(
      {
        actor_id: input.actor_id,
        action: PerformanceAuditAction.POINTS_AWARDED,
        affected_user_id: input.user_id,
        reference_id: txId,
        old_value: {
          total_lifetime_points: prevSummary.total_lifetime_points,
          current_month_points: prevSummary.current_month_points,
        },
        new_value: {
          points_awarded: input.points_awarded,
          status: input.status,
          transaction_reference: input.transaction_reference,
        },
      },
      false
    )
  );

  return { transaction: txDoc, summary: nextSummary, duplicate: false };
};

export interface UpdateTrustScoreInput {
  actor_id: string;
  user_id: string;
  accuracy_score: number;
  source_quality_score: number;
  editorial_compliance_score: number;
  responsibility_score: number;
  grievance_resolution_score: number;
  correction_transparency_score: number;
  reason: string;
  evidence_reference?: string | null;
  is_manual_override?: boolean;
}

/**
 * Atomically updates `trust_score_records/{user_id}`, appends an immutable
 * `trust_score_history` row, and logs a diff in `performance_audit_logs`.
 */
export const updateTrustScoreAtomic = async (
  input: UpdateTrustScoreInput
): Promise<{ record: TrustScoreRecord; history: TrustScoreHistory }> => {
  if (!input.reason || input.reason.trim().length < 3) {
    throw new Error('Trust score change requires a reason (min 3 characters).');
  }

  const normalizedScores = {
    accuracy_score: clampScore(input.accuracy_score),
    source_quality_score: clampScore(input.source_quality_score),
    editorial_compliance_score: clampScore(input.editorial_compliance_score),
    responsibility_score: clampScore(input.responsibility_score),
    grievance_resolution_score: clampScore(input.grievance_resolution_score),
    correction_transparency_score: clampScore(input.correction_transparency_score),
  };
  const nextTotal = calculateCompositeTrustScore(normalizedScores);
  const historyId = generatePerfId('tsh');
  const nowIso = new Date().toISOString();
  const auditAction = input.is_manual_override
    ? PerformanceAuditAction.TRUST_OVERRIDDEN
    : PerformanceAuditAction.TRUST_CALCULATED;

  if (isFirebaseConfigured && db) {
    return runTransaction(db, async (trx) => {
      const recordRef = doc(db, FIRESTORE_COLLECTIONS.TRUST_SCORE_RECORDS, input.user_id);
      const prevSnap = await trx.get(recordRef);
      const previousScore = prevSnap.exists()
        ? (prevSnap.data() as TrustScoreRecord).total_trust_score
        : 50;

      const recordDoc: TrustScoreRecord = {
        id: input.user_id,
        user_id: input.user_id,
        ...normalizedScores,
        total_trust_score: nextTotal,
        calculated_at: serverTimestamp(),
        reviewed_by: input.actor_id,
      };

      const historyDoc: TrustScoreHistory = {
        id: historyId,
        user_id: input.user_id,
        previous_score: previousScore,
        new_score: nextTotal,
        reason: input.reason.trim(),
        evidence_reference: input.evidence_reference ?? null,
        reviewer_id: input.actor_id,
        created_at: serverTimestamp(),
      };

      const auditDoc = buildPerformanceAuditPayload(
        {
          actor_id: input.actor_id,
          action: auditAction,
          affected_user_id: input.user_id,
          reference_id: historyId,
          old_value: { total_trust_score: previousScore },
          new_value: { total_trust_score: nextTotal, ...normalizedScores },
        },
        true
      );

      trx.set(recordRef, recordDoc);
      trx.set(doc(db, FIRESTORE_COLLECTIONS.TRUST_SCORE_HISTORY, historyId), historyDoc);
      trx.set(doc(db, FIRESTORE_COLLECTIONS.PERFORMANCE_AUDIT_LOGS, auditDoc.id), auditDoc);

      return {
        record: { ...recordDoc, calculated_at: nowIso },
        history: { ...historyDoc, created_at: nowIso },
      };
    });
  }

  // Local fallback
  const records = readLocalMap<TrustScoreRecord>(PERFORMANCE_CACHE_KEYS.TRUST_RECORDS);
  const historyMap = readLocalMap<TrustScoreHistory>(PERFORMANCE_CACHE_KEYS.TRUST_HISTORY);
  const previousScore = records[input.user_id]?.total_trust_score ?? 50;

  const recordDoc: TrustScoreRecord = {
    id: input.user_id,
    user_id: input.user_id,
    ...normalizedScores,
    total_trust_score: nextTotal,
    calculated_at: nowIso,
    reviewed_by: input.actor_id,
  };

  const historyDoc: TrustScoreHistory = {
    id: historyId,
    user_id: input.user_id,
    previous_score: previousScore,
    new_score: nextTotal,
    reason: input.reason.trim(),
    evidence_reference: input.evidence_reference ?? null,
    reviewer_id: input.actor_id,
    created_at: nowIso,
  };

  records[input.user_id] = recordDoc;
  historyMap[historyId] = historyDoc;
  writeLocalMap(PERFORMANCE_CACHE_KEYS.TRUST_RECORDS, records);
  writeLocalMap(PERFORMANCE_CACHE_KEYS.TRUST_HISTORY, historyMap);

  saveLocalAuditLog(
    buildPerformanceAuditPayload(
      {
        actor_id: input.actor_id,
        action: auditAction,
        affected_user_id: input.user_id,
        reference_id: historyId,
        old_value: { total_trust_score: previousScore },
        new_value: { total_trust_score: nextTotal, ...normalizedScores },
      },
      false
    )
  );

  return { record: recordDoc, history: historyDoc };
};

/**
 * Safely reverses an approved transaction WITHOUT deleting historical records:
 * marks original as `reversed`, writes a compensating negative entry guarded by
 * a unique lock (`${transaction_reference}_reversal`), updates summary atomically,
 * and logs an immutable audit entry.
 */
export const reversePointTransactionAtomic = async (
  actorId: string,
  originalTxId: string,
  reason: string
): Promise<{ reversed: PerformancePointTransaction; compensating: PerformancePointTransaction }> => {
  const reversalTxId = generatePerfId('ptx_rev');
  const nowIso = new Date().toISOString();

  if (isFirebaseConfigured && db) {
    return runTransaction(db, async (trx) => {
      const origRef = doc(db, FIRESTORE_COLLECTIONS.PERFORMANCE_POINT_TRANSACTIONS, originalTxId);
      const origSnap = await trx.get(origRef);
      if (!origSnap.exists()) throw new Error(`Transaction ${originalTxId} not found.`);

      const orig = origSnap.data() as PerformancePointTransaction;
      if (orig.status === PointTransactionStatus.REVERSED) {
        throw new Error(`Transaction ${originalTxId} is already reversed.`);
      }

      const revRefKey = `${orig.transaction_reference}:reversal`;
      const lockKey = sanitizeTxLockKey(revRefKey);
      const lockRef = doc(db, FIRESTORE_COLLECTIONS.PERFORMANCE_TX_LOCKS, lockKey);
      const lockSnap = await trx.get(lockRef);
      if (lockSnap.exists()) {
        throw new Error(`Reversal lock already exists for ${originalTxId}.`);
      }

      const summaryRef = doc(db, FIRESTORE_COLLECTIONS.USER_PERFORMANCE_SUMMARIES, orig.user_id);
      const summarySnap = await trx.get(summaryRef);
      const prevSummary: UserPerformanceSummary = summarySnap.exists()
        ? (summarySnap.data() as UserPerformanceSummary)
        : {
            user_id: orig.user_id,
            total_lifetime_points: 0,
            current_month_points: 0,
            previous_month_points: 0,
            current_rank: null,
            last_calculated_at: nowIso,
          };

      const compensatingDoc: PerformancePointTransaction = {
        id: reversalTxId,
        user_id: orig.user_id,
        activity_id: orig.activity_id,
        activity_type: `${orig.activity_type}_reversal`,
        points_awarded: -orig.points_awarded,
        status: PointTransactionStatus.APPROVED,
        verification_status: VerificationStatus.VERIFIED,
        approved_by: actorId,
        transaction_reference: revRefKey,
        created_at: serverTimestamp(),
      };

      const lockDoc: PerformanceTxLock = {
        id: lockKey,
        transaction_id: reversalTxId,
        transaction_reference: revRefKey,
        user_id: orig.user_id,
        created_at: serverTimestamp(),
      };

      const nextSummary: UserPerformanceSummary = {
        ...prevSummary,
        total_lifetime_points:
          orig.status === PointTransactionStatus.APPROVED
            ? prevSummary.total_lifetime_points - orig.points_awarded
            : prevSummary.total_lifetime_points,
        current_month_points:
          orig.status === PointTransactionStatus.APPROVED
            ? prevSummary.current_month_points - orig.points_awarded
            : prevSummary.current_month_points,
        last_calculated_at: serverTimestamp(),
      };

      const auditDoc = buildPerformanceAuditPayload(
        {
          actor_id: actorId,
          action: PerformanceAuditAction.POINTS_REVERSED,
          affected_user_id: orig.user_id,
          reference_id: originalTxId,
          old_value: { status: orig.status, points_awarded: orig.points_awarded },
          new_value: {
            status: PointTransactionStatus.REVERSED,
            compensating_tx_id: reversalTxId,
            reason,
          },
        },
        true
      );

      trx.update(origRef, {
        status: PointTransactionStatus.REVERSED,
        verification_status: VerificationStatus.FLAGGED,
        approved_by: actorId,
      });
      trx.set(lockRef, lockDoc);
      trx.set(doc(db, FIRESTORE_COLLECTIONS.PERFORMANCE_POINT_TRANSACTIONS, reversalTxId), compensatingDoc);
      trx.set(summaryRef, nextSummary);
      trx.set(doc(db, FIRESTORE_COLLECTIONS.PERFORMANCE_AUDIT_LOGS, auditDoc.id), auditDoc);

      return {
        reversed: { ...orig, status: PointTransactionStatus.REVERSED, approved_by: actorId },
        compensating: { ...compensatingDoc, created_at: nowIso },
      };
    });
  }

  // Local fallback
  const txs = readLocalMap<PerformancePointTransaction>(PERFORMANCE_CACHE_KEYS.TRANSACTIONS);
  const locks = readLocalMap<PerformanceTxLock>(PERFORMANCE_CACHE_KEYS.TX_LOCKS);
  const summaries = readLocalMap<UserPerformanceSummary>(PERFORMANCE_CACHE_KEYS.SUMMARIES);

  const orig = txs[originalTxId];
  if (!orig) throw new Error(`Transaction ${originalTxId} not found.`);
  if (orig.status === PointTransactionStatus.REVERSED) {
    throw new Error(`Transaction ${originalTxId} is already reversed.`);
  }

  const revRefKey = `${orig.transaction_reference}:reversal`;
  const lockKey = sanitizeTxLockKey(revRefKey);
  if (locks[lockKey]) throw new Error(`Reversal lock already exists for ${originalTxId}.`);

  const updatedOrig: PerformancePointTransaction = {
    ...orig,
    status: PointTransactionStatus.REVERSED,
    verification_status: VerificationStatus.FLAGGED,
    approved_by: actorId,
  };
  const compensatingDoc: PerformancePointTransaction = {
    id: reversalTxId,
    user_id: orig.user_id,
    activity_id: orig.activity_id,
    activity_type: `${orig.activity_type}_reversal`,
    points_awarded: -orig.points_awarded,
    status: PointTransactionStatus.APPROVED,
    verification_status: VerificationStatus.VERIFIED,
    approved_by: actorId,
    transaction_reference: revRefKey,
    created_at: nowIso,
  };

  locks[lockKey] = {
    id: lockKey,
    transaction_id: reversalTxId,
    transaction_reference: revRefKey,
    user_id: orig.user_id,
    created_at: nowIso,
  };
  txs[originalTxId] = updatedOrig;
  txs[reversalTxId] = compensatingDoc;

  const prevSummary = summaries[orig.user_id] || {
    user_id: orig.user_id,
    total_lifetime_points: 0,
    current_month_points: 0,
    previous_month_points: 0,
    current_rank: null,
    last_calculated_at: nowIso,
  };
  if (orig.status === PointTransactionStatus.APPROVED) {
    summaries[orig.user_id] = {
      ...prevSummary,
      total_lifetime_points: prevSummary.total_lifetime_points - orig.points_awarded,
      current_month_points: prevSummary.current_month_points - orig.points_awarded,
      last_calculated_at: nowIso,
    };
  }

  writeLocalMap(PERFORMANCE_CACHE_KEYS.TX_LOCKS, locks);
  writeLocalMap(PERFORMANCE_CACHE_KEYS.TRANSACTIONS, txs);
  writeLocalMap(PERFORMANCE_CACHE_KEYS.SUMMARIES, summaries);

  saveLocalAuditLog(
    buildPerformanceAuditPayload(
      {
        actor_id: actorId,
        action: PerformanceAuditAction.POINTS_REVERSED,
        affected_user_id: orig.user_id,
        reference_id: originalTxId,
        old_value: { status: orig.status, points_awarded: orig.points_awarded },
        new_value: {
          status: PointTransactionStatus.REVERSED,
          compensating_tx_id: reversalTxId,
          reason,
        },
      },
      false
    )
  );

  return { reversed: updatedOrig, compensating: compensatingDoc };
};
