# MASTER DATABASE INTEGRATION PLAN — Unified Firebase Firestore & Storage Mapping

> **Phase:** Phase 1 — Planning Only (No schema, rules, indexes, or live DB records modified)  
> **Confirmed Database Engine:** **Cloud Firestore** + **Firebase Storage** (NOT Realtime Database), verified in `src/config/firebase.ts`, `firebase.json`, `firestore.rules` (907+ lines), `storage.rules` (227 lines), and `firestore.indexes.json` (22 composite indexes).

---

## 1. Current Three-Layer Persistence Map → Single Target Store

| Current Source | Current Storage | Status Today | Target Firestore Collection(s) | Migration Risk |
| :--- | :--- | :--- | :--- | :---: |
| `newsService.ts` | Firestore SDK + `localStorage` fallback | Dual-mode (placeholder config) | `news`, `categories`, `subcategories`, `comments`, `assignments`, `advertisements`, `settings`, `activity_logs` | Low (already modeled) |
| `userService.ts` | Firestore SDK + `localStorage` fallback | Dual-mode | `users`, `users/{uid}/public`, `users/{uid}/private` | **Medium** (UID preservation critical) |
| `server/authorizationEngine.ts` | `data/authz_ledger.json` | Dev JSON file | `user_roles`, `system_audit_logs` | Low (rules exist!) |
| `server/performance` (Points) | `data/performance_ledger.json` | Dev JSON file | `performance_point_rules`, `performance_point_transactions`, `user_performance_summaries`, `performance_disputes`, `performance_audit_logs`, `performance_tx_locks`, `performance_migrations` | Low (rules exist!) |
| `server/trust` (Trust Score) | `data/trust_ledger.json` | Dev JSON file | `trust_score_records`, `trust_score_history` | Low (rules exist!) |
| `server/leaderboards` | `data/leaderboard_ledger.json` | Dev JSON file | `leaderboard_periods`, `leaderboard_entries` | Low (rules exist!) |
| `server/rewards` | `data/rewards_ledger.json` | Dev JSON file | `reward_definitions`, `reward_allocations` | Low (rules exist!) |
| `server/marketplaceEngine.ts` | `data/marketplace_ledger.json` | Dev JSON file | `freelance_profiles`, `freelance_gigs`, `freelance_proposals`, `freelance_contracts`, `freelance_contracts/{id}/milestones`, `freelance_disputes` | Low (rules exist!) |
| `server/earningsLedgerEngine.ts` | `data/earnings_ledger.json` | Dev JSON file | `earning_ledgers`, `earnings_records`, `earnings_transactions`, `earnings_disputes`, `earnings_audit_logs`, `payment_records`, `payout_requests`, `tax_invoices`, `ledger_tx_locks` | **Medium** (integer paise & immutability) |
| `server/careersEngine.ts` | `data/careers_ledger.json` | Dev JSON file | `career_jobs`, `career_applications` | Low (rules exist!) |
| `server/ecosystemEngine.ts` | `data/ecosystem_ledger.json` | Dev JSON file | Reuse `business_profiles` (`+ services` subcollection), `business_inquiries`, `business_reviews`, `business_verification_requests`, `skill_courses` (`+ modules`), `skill_enrollments`, `skill_certificates` + **additive collections** below | Low |
| `vigyapanService.ts` | Browser `localStorage` | Client-only | `vigyapan_campaigns`, `vigyapan_rate_cards` | **Medium** (edit/replace lineage + media URLs) |
| `networkDirectoryService.ts` | Browser `localStorage` | Client-only | `directory_slots`, `vacancy_applications` (`+ reviews`) | Low (rules exist!) |
| `entrepreneurData.ts` | Browser `localStorage` + static seed | Client-only | User drafts/preferences stay client-side or under `users/{uid}/private/preferences` | Very Low |

---

## 2. Canonical Collection Catalog (No Duplication!)

### A. Existing Collections Already Covered in `firestore.rules` (Reuse As-Is)
1. **Core Portal (16):** `users` (`public`, `private`), `news`, `categories`, `subcategories`, `countries`, `states`, `divisions`, `districts`, `talukas`, `cities`, `wards`, `villages`, `comments`, `notifications`, `assignments`, `advertisements`, `settings`, `activity_logs` *(deprecate legacy alias `activityLogs` during read-only migration audit)*.
2. **AuthZ & Governance (2):** `user_roles`, `system_audit_logs`.
3. **Performance / Trust / Leaderboards / Rewards (13):** `performance_point_rules`, `performance_point_transactions`, `performance_tx_locks`, `user_performance_summaries`, `trust_score_records`, `trust_score_history`, `leaderboard_periods`, `leaderboard_entries`, `reward_definitions`, `reward_allocations`, `performance_disputes`, `performance_audit_logs`, `performance_migrations`.
4. **Earnings & Payment Ledgers (10):** `earning_wallets` *(legacy read-only/deprecated — never mix with escrow!)*, `earnings_records`, `earnings_transactions`, `earnings_disputes`, `earnings_audit_logs`, `earning_ledgers`, `payment_records`, `payout_requests`, `tax_invoices`, `ledger_tx_locks`.
5. **Directory, Vigyapan & Careers (7):** `directory_slots`, `vacancy_applications` (`reviews`), `vigyapan_rate_cards`, `vigyapan_campaigns`, `career_jobs`, `career_applications`, `civic_issues`, `press_id_records`, `portal_broadcasts`.
6. **Freelance Marketplace (5):** `freelance_profiles`, `freelance_gigs`, `freelance_proposals`, `freelance_contracts` (`milestones`), `freelance_disputes`.
7. **Business & Skills (7):** `business_profiles` (`services`), `business_inquiries`, `business_reviews`, `business_verification_requests`, `skill_courses` (`modules`), `skill_enrollments`, `skill_certificates`.
8. **Messaging (1):** `message_threads` (`members`, `messages`).

### B. Minimal Additive Collections Needed (Only Where NO Existing Rule Exists Yet)

| New Collection | Purpose | Owner / Write Authority | Key Fields |
| :--- | :--- | :--- | :--- |
| `farmer_products` | Farmer/FPO/SHG produce listings | Owner (`farmer_producer`) creates/edits; `state_team`/`national_admin` verifies | `ownerUid`, `title`, `cropCategory`, `priceDisplay`, `unit`, `geoRef`, `verificationStatus`, `status` |
| `farmer_service_requests` | Packaging, transport, grading, marketing needs | Owner creates; matched providers respond via linked work/inquiry | `farmerUid`, `serviceType`, `geoRef`, `status`, `linkedWorkId?` |
| `reputation_passports` | Opt-in public/shareable professional identity projection | Owner edits preferences; system projects verified badges/completions | `uid`, `handle` (unique), `visibility` (`public`/`unlisted`/`private`), `skills[]`, `verifiedCertCodes[]`, `completedCount` *(zero PII/earnings!)* |
| `ecosystem_disputes` | Unified cross-module dispute & appeal records (reuses single workflow for Business/Farmer/Vigyapan/Skills) | Authenticated party creates; authorized admin decides; complainant appeals once | `domain`, `targetId`, `complainantUid`, `respondentUid`, `status`, `decision`, `appeal` |
| `opportunity_aggregates` | Precomputed public regional statistics (`sampleSize >= 5` enforced) | Server batch job only (read-only to clients) | `geoLevel`, `geoKey`, `period`, `metrics`, `sampleSize`, `suppressed`, `dataType`, `source`, `generatedAt` |
| `ai_newsroom_revisions` | Editorial revision history + AI suggestion provenance + fact flags | Reporter/Editor via server API only | `articleId`, `actorUid`, `aiUsed`, `suggestionType`, `humanApprovedByUid`, `diffSummary`, `createdAt` |
| `fraud_risk_signals` | Internal risk alerts for human moderation review | Server risk engine only (admin read-only) | `entityType`, `entityId`, `signalType`, `severity`, `evidenceSummary`, `reviewStatus` |
| `domain_event_outbox` | Idempotent retry queue for notifications/search/aggregates | Server only (admin read-only) | `idempotencyKey`, `eventType`, `payload`, `status`, `attempts`, `nextRetryAt` |

> **Why Keep `farmer_*` & `reputation_passports` Separate from `business_profiles`?** Prevents schema bloat, keeps Farmer disclaimers & produce units clean, and ensures private user data can **never** accidentally leak into public Passport queries.

---

## 3. Existing Firebase Storage Taxonomy (Verified in `storage.rules`)

All 15 path rules are already drafted in `storage.rules`:
- **Public Media (`/media/*`):**
  - `/media/profiles/{fileName}` & `/media/profiles/{userId}/**`
  - `/media/news/**`, `/media/gallery/**`, `/media/thumbnails/**`, `/media/other/**`
  - `/media/classifieds/{campaignId}/{fileName}` *(audit ownership check before production deploy — ensure only campaign owner or Admin can overwrite)*
  - `/media/business/{bizId}/{fileName}`
  - `/media/courses/public/{courseId}/{fileName}`
- **Protected / Private Files (`/private/*`):**
  - `/media/courses/protected/{courseId}/{fileName}` (enrolled learners/trainers only)
  - `/private/kyc/{userId}/{fileName}` (owner upload + admin read only)
  - `/private/resumes/{userId}/{fileName}` (owner + hiring admin)
  - `/private/contracts/{contractId}/{fileName}` (contract parties + admin)
  - `/private/invoices/{userId}/{fileName}` (owner + finance/admin)
  - `/private/certificates/{userId}/{fileName}` (owner + admin; public checks code via API)
- **Additive Needed Later:** `/media/farmers/{productId}/{fileName}` (images only, PNG/JPEG/WebP, size limit, no SVG).

---

## 4. Index Strategy (22 Existing + Planned Additive Indexes)

`firestore.indexes.json` currently contains **22 composite indexes** (`fieldOverrides: 0`). Planned additive composite indexes (to add ONLY after Phase 2 approval and Emulator verification):
- `vigyapan_campaigns`: `(status, placement, endDate)` and `(submittedByUid, updatedAt DESC)` and `(geoScope, stateId, districtName, status)`.
- `directory_slots`: `(stateId, districtId, status)` and `(geoLevel, vacancyStatus)`.
- `farmer_products`: `(status, cropCategory, updatedAt DESC)` and `(geoRef.stateId, geoRef.districtId, status)`.
- `farmer_service_requests`: `(status, serviceType, geoRef.districtId, createdAt DESC)`.
- `reputation_passports`: `(visibility, updatedAt DESC)` + unique handle lookup.
- `opportunity_aggregates`: `(geoLevel, geoKey, period DESC)`.
- `notifications`: `(recipientUid, read, createdAt DESC)`.
- `fraud_risk_signals`: `(reviewStatus, severity, createdAt DESC)`.

---

## 5. Repository Cutover & Zero-Data-Loss Migration Pattern

```ts
// Conceptual interface (Phase 2/3 — NOT implemented in Phase 1)
interface StateRepository<T> {
  load(): Promise<T>;
  save(state: T): Promise<void>;
  runTransaction<R>(fn: (tx: TxContext) => Promise<R>): Promise<R>;
}
```
1. **Step 1 (Read-Only Inventory):** Run dry-run audit script against actual Firebase project once credentials/ownership are confirmed; generate updated `LEGACY_DATA_MIGRATION_REPORT.md`.
2. **Step 2 (Export & Backup):** Export existing Firestore collections (`gcloud firestore export`) and snapshot any local `data/*.json` files before any write.
3. **Step 3 (Dual-Write / Shadow Verify):** Populate Firestore collections idempotently using deterministic document IDs (`uid_roleKey`, `workId`, `txLockKey`), verifying counts & financial paise sums match 100%.
4. **Step 4 (Cutover Feature Flag):** Flip `DB_BACKEND=firestore` per module (`authz` → `news/vigyapan/directory` → `marketplace` → `earnings` → `performance/trust/leaderboards/rewards` → `ecosystem`), keeping JSON read fallback as instant rollback until soak period completes.
