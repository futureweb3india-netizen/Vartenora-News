/**
 * Additive Schema Migration & Safe Rollback Runner
 * Migration ID: 20261222_001_media_performance_schema
 *
 * SAFETY GUARANTEES:
 *  - Additive only: never touches, renames, resets, or deletes existing 16 collections.
 *  - Idempotent: re-running skips already-applied migration IDs.
 *  - Reversible via soft-rollback: deactivates seeded rules/rewards (`active: false`)
 *    without deleting production transactions, audit logs, or historical snapshots.
 */

import { doc, getDoc, serverTimestamp, writeBatch } from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../../config/firebase';
import { FIRESTORE_COLLECTIONS } from '../firestoreCollections';
import {
  ActivityCategory,
  GeographicalLevel,
  LeaderboardPeriod,
  LeaderboardPeriodStatus,
  LeaderboardPeriodType,
  LeaderboardRoleCategory,
  PerformanceAuditAction,
  PerformanceMigrationRecord,
  PerformancePointRule,
  RewardDefinition,
  RewardType,
} from '../../types/performance';
import {
  buildPerformanceAuditPayload,
  saveLocalAuditLog,
} from './performanceAuditService';
import { PERFORMANCE_CACHE_KEYS } from './performanceDb';
import { createDefaultAuthoritativeRules } from './pointsEngine';

export const MIGRATION_V1_ID = '20261222_001_media_performance_schema';
export const MIGRATION_V1_VERSION = '1.0.0';

const PERFORMANCE_COLLECTION_LIST = [
  FIRESTORE_COLLECTIONS.PERFORMANCE_POINT_RULES,
  FIRESTORE_COLLECTIONS.PERFORMANCE_POINT_TRANSACTIONS,
  FIRESTORE_COLLECTIONS.PERFORMANCE_TX_LOCKS,
  FIRESTORE_COLLECTIONS.USER_PERFORMANCE_SUMMARIES,
  FIRESTORE_COLLECTIONS.TRUST_SCORE_RECORDS,
  FIRESTORE_COLLECTIONS.TRUST_SCORE_HISTORY,
  FIRESTORE_COLLECTIONS.LEADERBOARD_PERIODS,
  FIRESTORE_COLLECTIONS.LEADERBOARD_ENTRIES,
  FIRESTORE_COLLECTIONS.REWARD_DEFINITIONS,
  FIRESTORE_COLLECTIONS.REWARD_ALLOCATIONS,
  FIRESTORE_COLLECTIONS.PERFORMANCE_DISPUTES,
  FIRESTORE_COLLECTIONS.PERFORMANCE_AUDIT_LOGS,
  FIRESTORE_COLLECTIONS.PERFORMANCE_MIGRATIONS,
];

export const buildDefaultPointRules = (
  createdBy: string,
  timestampValue: any
): PerformancePointRule[] =>
  createDefaultAuthoritativeRules(createdBy).map((rule) => ({
    ...rule,
    effective_from: timestampValue,
    created_at: timestampValue,
    migration_version: MIGRATION_V1_VERSION,
  }));

export const buildDefaultRewardDefinitions = (): RewardDefinition[] => [
  {
    id: 'reward_national_champion',
    reward_name: 'National Media Champion',
    reward_type: RewardType.CASH_STIPEND,
    reward_description: 'Top national verified contributor honor with monthly stipend and homepage spotlight.',
    eligibility_rules: {
      min_rank: 1,
      max_rank: 1,
      min_trust_score: 75,
      min_points: 500,
      role_categories: [LeaderboardRoleCategory.ALL],
      geographical_levels: [GeographicalLevel.NATIONAL],
      amount_inr: 15000,
    },
    active: true,
    migration_version: MIGRATION_V1_VERSION,
  },
  {
    id: 'reward_state_top_performer',
    reward_name: 'State Excellence Award',
    reward_type: RewardType.HOMEPAGE_SPOTLIGHT,
    reward_description: 'Featured state contributor spotlight and verified excellence certificate.',
    eligibility_rules: {
      min_rank: 1,
      max_rank: 3,
      min_trust_score: 70,
      min_points: 250,
      role_categories: [
        LeaderboardRoleCategory.REPORTER,
        LeaderboardRoleCategory.CORRESPONDENT,
        LeaderboardRoleCategory.FREELANCER,
        LeaderboardRoleCategory.FRANCHISE,
      ],
      geographical_levels: [GeographicalLevel.STATE],
      amount_inr: 5000,
    },
    active: true,
    migration_version: MIGRATION_V1_VERSION,
  },
  {
    id: 'reward_franchise_ad_credit',
    reward_name: 'Franchise Ad Credit Bonus',
    reward_type: RewardType.AD_CREDIT,
    reward_description: 'Promotional local ad credit granted to top-performing partner studios.',
    eligibility_rules: {
      min_rank: 1,
      max_rank: 5,
      min_trust_score: 65,
      min_points: 200,
      role_categories: [LeaderboardRoleCategory.FRANCHISE, LeaderboardRoleCategory.ADVERTISING],
      geographical_levels: [GeographicalLevel.STATE, GeographicalLevel.DISTRICT],
      amount_inr: 3000,
    },
    active: true,
    migration_version: MIGRATION_V1_VERSION,
  },
  {
    id: 'reward_trusted_badge',
    reward_name: 'Verified Trusted Voice Badge',
    reward_type: RewardType.VERIFIED_BADGE,
    reward_description: 'Digital badge awarded to contributors sustaining high trust scores.',
    eligibility_rules: {
      min_rank: 1,
      max_rank: 50,
      min_trust_score: 85,
      min_points: 100,
      role_categories: [LeaderboardRoleCategory.ALL],
      geographical_levels: [
        GeographicalLevel.NATIONAL,
        GeographicalLevel.STATE,
        GeographicalLevel.DISTRICT,
        GeographicalLevel.BLOCK,
        GeographicalLevel.VILLAGE,
      ],
    },
    active: true,
    migration_version: MIGRATION_V1_VERSION,
  },
  {
    id: 'reward_grassroots_certificate',
    reward_name: 'Gram Panchayat Impact Certificate',
    reward_type: RewardType.CERTIFICATE,
    reward_description: 'Official recognition certificate for verified village & block civic journalism.',
    eligibility_rules: {
      min_rank: 1,
      max_rank: 10,
      min_trust_score: 60,
      min_points: 75,
      role_categories: [LeaderboardRoleCategory.FREELANCER, LeaderboardRoleCategory.REPORTER],
      geographical_levels: [GeographicalLevel.BLOCK, GeographicalLevel.VILLAGE],
    },
    active: true,
    migration_version: MIGRATION_V1_VERSION,
  },
];

const getCurrentMonthPeriod = (): LeaderboardPeriod => {
  const now = new Date();
  const year = now.getUTCFullYear();
  const month = String(now.getUTCMonth() + 1).padStart(2, '0');
  const start = new Date(Date.UTC(year, now.getUTCMonth(), 1, 0, 0, 0));
  const end = new Date(Date.UTC(year, now.getUTCMonth() + 1, 0, 23, 59, 59));

  return {
    id: `monthly_${year}_${month}`,
    period_type: LeaderboardPeriodType.MONTHLY,
    start_date: start.toISOString(),
    end_date: end.toISOString(),
    status: LeaderboardPeriodStatus.OPEN,
    published_at: null,
    migration_version: MIGRATION_V1_VERSION,
  };
};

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

/**
 * Runs additive schema migration `20261222_001_media_performance_schema`.
 * Safe to call repeatedly: skips if already applied.
 */
export const runPerformanceSchemaMigration = async (
  actorUid: string
): Promise<{ skipped: boolean; migration: PerformanceMigrationRecord }> => {
  const nowIso = new Date().toISOString();

  if (isFirebaseConfigured && db) {
    const migRef = doc(db, FIRESTORE_COLLECTIONS.PERFORMANCE_MIGRATIONS, MIGRATION_V1_ID);
    const existing = await getDoc(migRef);
    if (existing.exists() && (existing.data() as PerformanceMigrationRecord).status === 'applied') {
      return { skipped: true, migration: existing.data() as PerformanceMigrationRecord };
    }

    const batch = writeBatch(db);
    const rules = buildDefaultPointRules(actorUid, serverTimestamp());
    const rewards = buildDefaultRewardDefinitions();
    const initialPeriod = getCurrentMonthPeriod();
    const seededRefs: { collection: string; id: string }[] = [];

    for (const rule of rules) {
      const ref = doc(db, FIRESTORE_COLLECTIONS.PERFORMANCE_POINT_RULES, rule.id);
      batch.set(ref, rule, { merge: true });
      seededRefs.push({ collection: FIRESTORE_COLLECTIONS.PERFORMANCE_POINT_RULES, id: rule.id });
    }

    for (const reward of rewards) {
      const ref = doc(db, FIRESTORE_COLLECTIONS.REWARD_DEFINITIONS, reward.id);
      batch.set(ref, reward, { merge: true });
      seededRefs.push({ collection: FIRESTORE_COLLECTIONS.REWARD_DEFINITIONS, id: reward.id });
    }

    batch.set(
      doc(db, FIRESTORE_COLLECTIONS.LEADERBOARD_PERIODS, initialPeriod.id),
      initialPeriod,
      { merge: true }
    );
    seededRefs.push({ collection: FIRESTORE_COLLECTIONS.LEADERBOARD_PERIODS, id: initialPeriod.id });

    const migrationRecord: PerformanceMigrationRecord = {
      id: MIGRATION_V1_ID,
      version: MIGRATION_V1_VERSION,
      description: 'Additive Media Performance, Trust Score & Leaderboard System schema (11 collections + lock & migration ledger).',
      status: 'applied',
      collections_created: PERFORMANCE_COLLECTION_LIST,
      seeded_doc_refs: seededRefs,
      applied_by: actorUid,
      applied_at: serverTimestamp(),
      rolled_back_at: null,
      rolled_back_by: null,
    };

    const auditDoc = buildPerformanceAuditPayload(
      {
        actor_id: actorUid,
        action: PerformanceAuditAction.MIGRATION_APPLIED,
        affected_user_id: null,
        reference_id: MIGRATION_V1_ID,
        old_value: null,
        new_value: { version: MIGRATION_V1_VERSION, seeded_count: seededRefs.length },
      },
      true
    );

    batch.set(migRef, migrationRecord);
    batch.set(doc(db, FIRESTORE_COLLECTIONS.PERFORMANCE_AUDIT_LOGS, auditDoc.id), auditDoc);
    await batch.commit();

    return { skipped: false, migration: { ...migrationRecord, applied_at: nowIso } };
  }

  // Local fallback mode
  const migrations = readLocalMap<PerformanceMigrationRecord>(PERFORMANCE_CACHE_KEYS.MIGRATIONS);
  if (migrations[MIGRATION_V1_ID]?.status === 'applied') {
    return { skipped: true, migration: migrations[MIGRATION_V1_ID] };
  }

  const rules = readLocalMap<PerformancePointRule>(PERFORMANCE_CACHE_KEYS.RULES);
  const rewards = readLocalMap<RewardDefinition>(PERFORMANCE_CACHE_KEYS.REWARD_DEFS);
  const periods = readLocalMap<LeaderboardPeriod>(PERFORMANCE_CACHE_KEYS.PERIODS);
  const seededRefs: { collection: string; id: string }[] = [];

  for (const rule of buildDefaultPointRules(actorUid, nowIso)) {
    if (!rules[rule.id]) rules[rule.id] = rule;
    seededRefs.push({ collection: FIRESTORE_COLLECTIONS.PERFORMANCE_POINT_RULES, id: rule.id });
  }
  for (const reward of buildDefaultRewardDefinitions()) {
    if (!rewards[reward.id]) rewards[reward.id] = reward;
    seededRefs.push({ collection: FIRESTORE_COLLECTIONS.REWARD_DEFINITIONS, id: reward.id });
  }
  const period = getCurrentMonthPeriod();
  if (!periods[period.id]) periods[period.id] = period;
  seededRefs.push({ collection: FIRESTORE_COLLECTIONS.LEADERBOARD_PERIODS, id: period.id });

  const migrationRecord: PerformanceMigrationRecord = {
    id: MIGRATION_V1_ID,
    version: MIGRATION_V1_VERSION,
    description: 'Additive Media Performance, Trust Score & Leaderboard System schema (11 collections + lock & migration ledger).',
    status: 'applied',
    collections_created: PERFORMANCE_COLLECTION_LIST,
    seeded_doc_refs: seededRefs,
    applied_by: actorUid,
    applied_at: nowIso,
    rolled_back_at: null,
    rolled_back_by: null,
  };

  migrations[MIGRATION_V1_ID] = migrationRecord;
  writeLocalMap(PERFORMANCE_CACHE_KEYS.RULES, rules);
  writeLocalMap(PERFORMANCE_CACHE_KEYS.REWARD_DEFS, rewards);
  writeLocalMap(PERFORMANCE_CACHE_KEYS.PERIODS, periods);
  writeLocalMap(PERFORMANCE_CACHE_KEYS.MIGRATIONS, migrations);

  saveLocalAuditLog(
    buildPerformanceAuditPayload(
      {
        actor_id: actorUid,
        action: PerformanceAuditAction.MIGRATION_APPLIED,
        affected_user_id: null,
        reference_id: MIGRATION_V1_ID,
        old_value: null,
        new_value: { version: MIGRATION_V1_VERSION, seeded_count: seededRefs.length },
      },
      false
    )
  );

  return { skipped: false, migration: migrationRecord };
};

/**
 * Non-destructive soft rollback:
 *  - NEVER deletes transactions, summaries, trust scores, snapshots, or audit logs.
 *  - Deactivates (`active: false`) seeded rules & reward definitions created by the migration.
 *  - Marks migration record `rolled_back` and appends an immutable audit trail entry.
 */
export const rollbackPerformanceSchemaMigration = async (
  actorUid: string,
  migrationId: string = MIGRATION_V1_ID
): Promise<PerformanceMigrationRecord> => {
  const nowIso = new Date().toISOString();

  if (isFirebaseConfigured && db) {
    const migRef = doc(db, FIRESTORE_COLLECTIONS.PERFORMANCE_MIGRATIONS, migrationId);
    const snap = await getDoc(migRef);
    if (!snap.exists()) {
      throw new Error(`Migration ${migrationId} not found.`);
    }
    const migration = snap.data() as PerformanceMigrationRecord;
    const batch = writeBatch(db);

    for (const refInfo of migration.seeded_doc_refs || []) {
      if (
        refInfo.collection === FIRESTORE_COLLECTIONS.PERFORMANCE_POINT_RULES ||
        refInfo.collection === FIRESTORE_COLLECTIONS.REWARD_DEFINITIONS
      ) {
        batch.update(doc(db, refInfo.collection, refInfo.id), { active: false });
      }
    }

    batch.update(migRef, {
      status: 'rolled_back',
      rolled_back_at: serverTimestamp(),
      rolled_back_by: actorUid,
    });

    const auditDoc = buildPerformanceAuditPayload(
      {
        actor_id: actorUid,
        action: PerformanceAuditAction.MIGRATION_ROLLED_BACK,
        affected_user_id: null,
        reference_id: migrationId,
        old_value: { status: migration.status },
        new_value: { status: 'rolled_back', mode: 'soft_deactivate_seeded_only' },
      },
      true
    );
    batch.set(doc(db, FIRESTORE_COLLECTIONS.PERFORMANCE_AUDIT_LOGS, auditDoc.id), auditDoc);
    await batch.commit();

    return {
      ...migration,
      status: 'rolled_back',
      rolled_back_at: nowIso,
      rolled_back_by: actorUid,
    };
  }

  // Local fallback soft rollback
  const migrations = readLocalMap<PerformanceMigrationRecord>(PERFORMANCE_CACHE_KEYS.MIGRATIONS);
  const migration = migrations[migrationId];
  if (!migration) throw new Error(`Migration ${migrationId} not found.`);

  const rules = readLocalMap<PerformancePointRule>(PERFORMANCE_CACHE_KEYS.RULES);
  const rewards = readLocalMap<RewardDefinition>(PERFORMANCE_CACHE_KEYS.REWARD_DEFS);

  for (const refInfo of migration.seeded_doc_refs || []) {
    if (refInfo.collection === FIRESTORE_COLLECTIONS.PERFORMANCE_POINT_RULES && rules[refInfo.id]) {
      rules[refInfo.id] = { ...rules[refInfo.id], active: false };
    }
    if (refInfo.collection === FIRESTORE_COLLECTIONS.REWARD_DEFINITIONS && rewards[refInfo.id]) {
      rewards[refInfo.id] = { ...rewards[refInfo.id], active: false };
    }
  }

  const updated: PerformanceMigrationRecord = {
    ...migration,
    status: 'rolled_back',
    rolled_back_at: nowIso,
    rolled_back_by: actorUid,
  };
  migrations[migrationId] = updated;

  writeLocalMap(PERFORMANCE_CACHE_KEYS.RULES, rules);
  writeLocalMap(PERFORMANCE_CACHE_KEYS.REWARD_DEFS, rewards);
  writeLocalMap(PERFORMANCE_CACHE_KEYS.MIGRATIONS, migrations);

  saveLocalAuditLog(
    buildPerformanceAuditPayload(
      {
        actor_id: actorUid,
        action: PerformanceAuditAction.MIGRATION_ROLLED_BACK,
        affected_user_id: null,
        reference_id: migrationId,
        old_value: { status: migration.status },
        new_value: { status: 'rolled_back', mode: 'soft_deactivate_seeded_only' },
      },
      false
    )
  );

  return updated;
};
