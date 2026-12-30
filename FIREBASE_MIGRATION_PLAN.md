# FIREBASE MIGRATION PLAN (Additive, Zero-Downtime, Dry-Run First)

> **Status:** Planning Only — **NO migrations, imports, writes, deletes, or deployments have been executed.**  
> **Rule:** Every live migration batch requires explicit written user approval, completed backup, and `100%` Emulator Suite pass.

---

## 1. Non-Destructive Rollout Phases

| Stage | Scope | Writes to Prod DB? | Exit / Approval Gate |
| :--- | :--- | :---: | :--- |
| **Stage 0 — Confirm Project & Backup** | Verify project ID, ownership (User-Owned vs. Starter Tier), `(default)` vs. named DB ID; run read-only exports of Auth + Firestore | **NO** *(read-only)* | `LEGACY_DATA_MIGRATION_REPORT.md` updated with real remote counts |
| **Stage 1 — Emulator Validation** | Load `DRAFT_firestore.rules`, `DRAFT_storage.rules`, `DRAFT_firestore.indexes.json` in local Firebase Emulator Suite (Java host/CI) | **NO** | `100%` pass on `npm run test:emulators` |
| **Stage 2 — Additive Indexes & Rules Promotion** | Deploy additive composite indexes first (zero app downtime), then promote verified rules (keeping all 29 existing collection rules active) | Metadata only *(no record edits)* | Zero `FAILED_PRECONDITION` errors + smoke tests pass |
| **Stage 3 — Phase 3 Legacy Data Import** | Run `--mode=dry-run` first; review diff/conflict report; import ONLY approved canonical records (`merge: false` / create-only) | **Only after explicit approval** | Row-count parity + zero duplicate collisions |
| **Stage 4 — Progressive Feature Rollout** | Launch behind env flags: **Phase 4 Freelance → Phase 5 Business → Phase 6 Skills → Farmer / Opportunity Partners** | New additive collections only | E2E + security + ledger-isolation audit per phase |

---

## 2. Backward-Compatibility Strategy (Zero Breakage)

1. **Preserve Existing `users/{uid}` Shape:** Add optional fields (`memberTracks`, `assignedBlockId`, `assignedVillageId`, `assignedWardId`, `schemaVersion: 2`) only when written — existing client reads never break.
2. **Non-Breaking `NewsArticle ↔ NewsDocument` Adapter:** Keep existing `/news` docs untouched; translate UI field aliases (`summary ↔ shortDescription`, `content[] ↔ content`, `imageUrl ↔ featuredImage`, `viewsCount ↔ views`) inside `newsAdapter.ts`.
3. **Preserve Legacy `/assignments` & `/advertisements`:** Do not overwrite or delete. New network contracts go into `/work_assignments`; new Vigyapan goes into `/vigyapan_campaigns`.
4. **Preserve `/performance_*`, `/trust_*`, `/leaderboard_*`, `/reward_*`:** Zero field renames or collection changes. Only enforce server-only writes.
5. **Single Environment Rollback Switch:** Server reads `DATA_BACKEND_MODE` (`legacy | dual_read | firestore`). Instant rollback flips back to prior read source without touching Firestore records.

---

## 3. Data Hygiene & Exclusion Rules During Phase 3 Import

- **NEVER import** `DEFAULT_STAFF_ACCOUNTS` demo passwords or synthetic `auth-1..6` / `staff-*` UIDs into production Firebase Auth or `/users`.
- **NEVER migrate** base64 image data URLs into Firestore documents — upload Press ID portraits to Firebase Storage `/media/profiles/{uid}/` and save `portraitStoragePath`.
- **NEVER auto-merge** legacy records to a real user unless lowercase verified email matches **uniquely** to one existing Firebase Auth `uid`. Log ambiguous/unmatched records for manual review.
- **Strictly Exclude** synthetic sample records (`app-seed-*`, demo civic issues, demo Vigyapan campaigns) from production unless explicitly requested for staging.

---

## 4. Dry-Run Validation & Idempotency Protocol

Every migration script must enforce:
1. **Default `--mode=dry-run`** — refuses `--mode=apply` without `--confirm-backup=<YYYYMMDD-HHMMSS>`.
2. **Schema Validation Gate** — checks required fields, types, string lengths, integer paise, enum allowlists, and `isValidId()` regex before writing.
3. **Batch Tagging** — stamps every newly created doc with:
   ```json
   {
     "schemaVersion": 2,
     "migrationBatchId": "phase3_20270105_001",
     "migratedFrom": "mockNewsData"
   }
   ```
4. **Manifest Logging** — writes summary stats (`read`, `wouldCreate`, `skippedExisting`, `invalid`, `errors`) into `/performance_migrations/{migrationBatchId}` (and local `migration-output/`, git-ignored).
5. **Duplicate Prevention** — deterministic document IDs + create-if-absent (`tx.create()`). Never overwrites existing live documents!

---

## 5. Backup & Instant Rollback Procedure

- **Pre-Migration Backup (Required):**
  1. `gcloud firestore export gs://<private-backup-bucket>/pre-migration-<timestamp>` *(requires user-owned project billing/IAM)*
  2. `firebase auth:export ./backups/auth_<timestamp>.json --format=json` *(offline, encrypted, never committed)*
  3. Snapshot any server `data/*.json` files to `./backups/json_<timestamp>/`
- **Surgical Rollback (Zero Collateral Damage):**
  - Query documents where `migrationBatchId == "<batchId>"` and delete **only** those newly inserted docs (leaving 100% of pre-existing production records untouched), OR restore the full pre-migration export via `gcloud firestore import`.
  - Flip `DATA_BACKEND_MODE=legacy` for immediate read restoration during incident triage.
