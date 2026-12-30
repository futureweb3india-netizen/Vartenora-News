# Vartenora News — Media Performance, Trust Score & Leaderboard System
## Additive Database Migration Report (`20261222_001_media_performance_schema`)

> **Database Engine:** Existing **Firebase Firestore** (NoSQL) + existing Firebase Auth UID relationships (`/users/{uid}`).  
> **Migration Strategy:** **100% Additive** — zero existing collections renamed, modified, reset, or deleted. All 16 legacy collections, `localStorage` keys, 6 RBAC roles, dashboards, and UI screens remain untouched.

---

## 1. Existing Database Reuse & Relationship Mapping

No SQL/ORM database exists in the project; the existing persistence layer uses **Firebase Firestore** with dual-mode `localStorage` cache fallbacks (`src/config/firebase.ts`, `src/services/*.ts`, `firestore.rules`, `firebase.json`). This migration extends that exact architecture:

- **Primary user FK (`user_id`, `created_by`, `approved_by`, `reviewed_by`, `reviewer_id`, `actor_id`, `affected_user_id`):** References existing `/users/{uid}`.
- **Logical activity FK (`activity_id`):** References existing `/news/{articleId}`, `/assignments/{assignmentId}`, `/advertisements/{adId}`, or upcoming civic/entrepreneur entities.
- **Geographical FK (`geographical_id`):** References existing `/countries/{id}`, `/states/{id}`, `/districts/{id}`, `/talukas/{id}` (blocks/tehsils), and `/villages/{id}`.
- **Audit reuse note:** Existing `/activity_logs/{logId}` was **not** replaced or duplicated—it received additive `ActivityActionType` entries (`src/types/activityLog.ts`). Dedicated `/performance_audit_logs/{logId}` was added specifically for immutable financial/score diff tracking (`old_value`, `new_value`, `affected_user_id`, `reference_id`).

---

## 2. Added Data Structures (11 Required Collections + 2 Safeguard Collections)

Registered in `src/services/firestoreCollections.ts`, typed in `src/types/performance.ts`, and documented in `firebase-blueprint.json`:

| # | Collection Name | Key / Cardinality | Core Fields Implemented |
|---|---|---|---|
| 1 | `performance_point_rules` | `ruleId` (PK) | `id`, `activity_type`, `activity_category`, `points`, `maximum_daily_limit`, `maximum_monthly_limit`, `approval_required`, `active`, `effective_from`, `created_by`, `created_at` |
| 2 | `performance_point_transactions` | `txId` (PK), unique `transaction_reference` lock | `id`, `user_id`, `activity_id`, `activity_type`, `points_awarded`, `status`, `verification_status`, `approved_by`, `transaction_reference`, `created_at` |
| 3 | `user_performance_summaries` | `user_id` (PK == `/users/{uid}`, 1:1) | `user_id`, `total_lifetime_points`, `current_month_points`, `previous_month_points`, `current_rank`, `last_calculated_at` |
| 4 | `trust_score_records` | `user_id` (PK == `/users/{uid}`, 1:1) | `id`, `user_id`, `accuracy_score`, `source_quality_score`, `editorial_compliance_score`, `responsibility_score`, `grievance_resolution_score`, `correction_transparency_score`, `total_trust_score`, `calculated_at`, `reviewed_by` |
| 5 | `trust_score_history` | `historyId` (PK, immutable) | `id`, `user_id`, `previous_score`, `new_score`, `reason`, `evidence_reference`, `reviewer_id`, `created_at` |
| 6 | `leaderboard_periods` | `periodId` (PK, e.g. `monthly_2026_12`) | `id`, `period_type`, `start_date`, `end_date`, `status`, `published_at` |
| 7 | `leaderboard_entries` | Deterministic composite ID | `id`, `leaderboard_period_id`, `user_id`, `role_category`, `geographical_level`, `geographical_id`, `total_points`, `trust_score`, `rank`, `eligible`, `calculated_at` |
| 8 | `reward_definitions` | `rewardId` (PK) | `id`, `reward_name`, `reward_type`, `reward_description`, `eligibility_rules`, `active` |
| 9 | `reward_allocations` | `allocationId` (PK) | `id`, `user_id`, `reward_id`, `leaderboard_period_id`, `status`, `approved_by`, `awarded_at` |
| 10 | `performance_disputes` | `disputeId` (PK) | `id`, `user_id`, `transaction_id`, `dispute_reason`, `evidence`, `status`, `resolution`, `reviewed_by`, `created_at` |
| 11 | `performance_audit_logs` | `logId` (PK, immutable) | `id`, `actor_id`, `action`, `affected_user_id`, `reference_id`, `old_value`, `new_value`, `timestamp` |
| +1 | `performance_tx_locks` | `txl_{normalized_ref}` (PK) | Unique idempotency lock sentinel preventing duplicate point transactions inside Firestore `runTransaction`. |
| +2 | `performance_migrations` | `20261222_001_media_performance_schema` | Tracks applied migration version, seeded document IDs, status, actor, and rollback metadata. |

---

## 3. Database Rules & Safeguards Enforced

### Files Created / Updated
- **Created:** `src/types/performance.ts` — strict TypeScript interfaces, enums, and shared validation bounds.
- **Created:** `firebase-blueprint.json` — schema IR matching the 11 collections + safeguard collections.
- **Created:** `firestore.indexes.json` — **22 composite indexes** covering rules, transactions, summaries, trust scores/history, periods, geo+role leaderboards, rewards, disputes, and audit logs.
- **Updated:** `firebase.json` — registered `"indexes": "firestore.indexes.json"` under `firestore`.
- **Updated:** `src/services/firestoreCollections.ts` — appended 13 new collection constants (16 legacy collections untouched).
- **Updated:** `src/types/activityLog.ts` — appended performance audit actions and `'performance'` entity type.
- **Updated:** `firestore.rules` — appended Section 11 security rules (lines 1–478 completely untouched).
- **Created:** `src/services/performance/performanceAuditService.ts` — immutable audit log helper.
- **Created:** `src/services/performance/performanceDb.ts` — atomic `runTransaction` helpers (`recordPointTransactionAtomic`, `updateTrustScoreAtomic`, `reversePointTransactionAtomic`) with dual-mode `localStorage` fallback.
- **Created:** `src/services/performance/migrations.ts` — idempotent migration runner (`runPerformanceSchemaMigration`) and non-destructive soft rollback (`rollbackPerformanceSchemaMigration`).
- **Created:** `src/services/performance/index.ts` and re-exported from `src/services/index.ts`.

### Key Safety Invariants
1. **Duplicate Prevention:** `recordPointTransactionAtomic` reads and creates `performance_tx_locks/{lockKey}` inside `runTransaction`, guaranteeing the same `transaction_reference` can never credit points twice.
2. **Atomic Score Updates:** Transactions, summary rollups (`user_performance_summaries`), trust score changes (`trust_score_records` + `trust_score_history`), and audit entries (`performance_audit_logs`) commit together atomically.
3. **Immutable Audit & History:** `performance_audit_logs`, `trust_score_history`, and `performance_tx_locks` enforce `allow update, delete: if false;` in `firestore.rules`. `performance_point_transactions` forbids altering `user_id`, `activity_id`, `points_awarded`, or `transaction_reference`, and forbids deletions (`allow delete: if false`).
4. **No Direct Score Manipulation:** Users can **read** their own summaries, trust scores, transactions, rewards, and disputes, and can **open/withdraw** their own disputes, but **cannot** create/modify their own points, summaries, trust scores, or reward allocations.
5. **Historical Snapshot Preservation:** `leaderboard_entries` only allows writes while the parent `leaderboard_periods/{id}` document has `status == 'open'`. Closed, published, and archived snapshots cannot be altered or deleted.
6. **Soft Rollback (Zero Data Loss):** `rollbackPerformanceSchemaMigration()` deactivates (`active: false`) seeded rules and reward definitions and marks the migration record `rolled_back`—it **never deletes** production transactions, trust history, leaderboard snapshots, or audit logs.

---

## 4. Seeded Defaults (Idempotent Migration v1.0.0)

Running `runPerformanceSchemaMigration(actorUid)` safely seeds:
- **10 baseline `performance_point_rules`:** `story_published` (+50), `breaking_alert_verified` (+40), `assignment_completed_ontime` (+35), `civic_issue_verified` (+30), `civic_issue_resolved` (+75), `freelance_report_accepted` (+45), `franchise_monthly_target_met` (+200), `verified_ad_booking` (+60), `fact_check_verified` (+55), `confirmed_factual_error` (-50 penalty).
- **5 baseline `reward_definitions`:** National Media Champion, State Excellence Award, Franchise Ad Credit Bonus, Verified Trusted Voice Badge, Gram Panchayat Impact Certificate.
- **1 open `leaderboard_periods` document:** Current UTC month (`monthly_YYYY_MM`, `status: 'open'`).

---

## 5. Deployment & Rollback Procedures

### Deploying Rules & Indexes to Live Firebase
*(Requires configured Firebase CLI project; NOT executed automatically since no live project credentials are attached in `.env`.)*
```bash
firebase deploy --only firestore:rules,firestore:indexes
```

### Running the Additive Migration (Authenticated `super_admin` / `admin`)
```ts
import { runPerformanceSchemaMigration } from './src/services/performance';

const result = await runPerformanceSchemaMigration(currentUser.uid);
// result.skipped === true if migration 20261222_001_media_performance_schema was already applied
```

### Safe Rollback Procedure
```ts
import { rollbackPerformanceSchemaMigration } from './src/services/performance';

await rollbackPerformanceSchemaMigration(currentUser.uid, '20261222_001_media_performance_schema');
```
- Deactivates seeded rules & reward definitions (`active: false`).
- Records `rolled_back_at`, `rolled_back_by`, and immutable `migration_rolled_back` audit log.
- Preserves 100% of existing production records and historical leaderboard snapshots.

---

## 6. Important Note on Rules Review & Live Environment
- Because live Firebase credentials are not configured in `.env`, the app currently runs in `localStorage` fallback mode; live Firestore deployment (`firebase deploy`) and Firebase Emulator tests should be executed once your Firebase project is connected.
- Before sharing broadly with real users or cash stipends, review and test `firestore.rules` in the Firebase Rules Emulator (especially `isAdmin()` writes vs. future server-side Cloud Functions / `server.ts` endpoints).
- Note: Firestore client rules cannot prevent two different admins from calling `runTransaction` with inconsistent math—moving score calculation & reward payout triggers to a server-side layer remains recommended before real monetary disbursements.
