# LEGACY DATA MIGRATION REPORT (PHASE 3 — READ-ONLY ASSESSMENT)

> **Status:** **READ-ONLY INSPECTION ONLY.** Zero records migrated, imported, modified, overwritten, or deleted.  
> **Live Production Data:** **Not accessible from this offline workspace** (`VITE_FIREBASE_PROJECT_ID` unset, no `.firebaserc`, no service credentials). Remote Firestore/Auth record counts must be exported read-only **after** you confirm your live project ID.

---

## 1. Data Source Inventory & Available Record Counts

### A. Server-Side JSON Ledgers (`./data/*.json`)
| Source File | Status on Disk | Record Count | Notes |
| :--- | :--- | :---: | :--- |
| `data/performance_ledger.json` | **Does not exist yet** | 0 persisted *(18 default rules in code)* | Created only on first server write |
| `data/trust_ledger.json` | **Does not exist yet** | 0 persisted | Created only on first server write |
| `data/leaderboard_ledger.json` | **Does not exist yet** | 0 persisted | Auto-initializes current monthly period |
| `data/rewards_ledger.json` | **Does not exist yet** | 0 persisted *(5 reward definitions in `migrations.ts`)* | Created only on first server write |
| `data/careers_ledger.json` | **Does not exist yet** | 0 persisted *(12 open jobs seeded in `careersEngine.ts`)* | Created only on first server write |

### B. Client-Side Seed Catalogs & `localStorage` Keys
| Source File | `localStorage` Key(s) | Seed Records Found in Code | ID Pattern |
| :--- | :--- | :---: | :--- |
| `src/data/mockNewsData.ts` | `vartenora_articles` *(written in `App.tsx`)* | **12 articles**, **4 breaking**, **7 unique author refs** (12 refs across articles), **2 photos**, **3 videos** | `art-1..12`, `brk-1..4`, `auth-1..6`/`auth-ed`, `photo-1..2`, `vid-1..3` |
| `src/data/indiaStates.ts` | *(static TS)* | **36 States & UTs** (with district lists) | State slug IDs |
| `src/data/entrepreneurData.ts` | *(static TS / hub state)* | **6 categories**, **4 civic issues**, **4 wishes/local ads**, **5 local jobs**, **2 case studies** (21 IDs total) | `issue-101..104`, `wish-201..204`, `job-301..305`, `case-1..2` |
| `src/services/userService.ts` | `vartenora_cached_user_profiles` | **6 `DEFAULT_STAFF_ACCOUNTS`** *(1 per role: `super_admin`, `admin`, `editor`, `correspondent`, `reporter`, `user`)* — **contains demo password field in source (REDACTED)** | *No hardcoded `uid` string* — UID generated dynamically or matched from Firebase Auth |
| `src/services/vigyapanService.ts` | `vartenora_vigyapan_campaigns_v1`, `vartenora_vigyapan_rate_card_v1` | **1 `DEFAULT_RATE_CARD`** + **9 seeded sample campaigns** (`make(1..9)`) | Runtime-generated; synthetic UIDs `staff-admin`, `staff-editor`, `staff-correspondent`, `staff-reporter` |
| `src/services/networkDirectoryService.ts` | `vartenora_network_directory_v1`, `vartenora_vacancy_applications_v1` | **20 directory slots** (`national`, `state`, `division`, `district`, `block`, `village`) + **2 seeded applications** | `dir-*`, `app-seed-01..02` |
| `src/services/careersEngine.ts` | *(served via `/api/careers/jobs`)* | **12 job openings** (`VN-ED-01..VN-TC-02`) | `job-*` |
| `src/services/performance/pointsEngine.ts` | *(defaults in server memory)* | **18 default point rules** | `rule_*` |
| `src/services/performance/migrations.ts` | *(dormant seed helper)* | **5 reward definitions** | `reward_*` |
| `src/services/newsService.ts` | `vartenora_cached_news_docs` | 0 seeds *(cache mirror)* | Dynamic |
| `src/services/categoryService.ts` | `vartenora_cached_categories`, `vartenora_cached_subcategories` | 0 seeds *(cache mirror)* | Dynamic |
| `src/services/commentService.ts` | `vartenora_cached_comments` | 0 seeds *(cache mirror)* | Dynamic |
| `src/services/notificationService.ts` | `vartenora_cached_notifications` | 0 seeds *(cache mirror)* | Dynamic |
| `src/services/assignmentService.ts` | `vartenora_cached_assignments` | 0 seeds *(cache mirror)* | Dynamic |
| `src/services/advertisementService.ts` | `vartenora_cached_advertisements` | 0 seeds *(cache mirror)* | Dynamic |
| `src/services/settingsService.ts` | `vartenora_cached_settings` | 0 seeds *(cache mirror)* | Dynamic |
| `src/services/activityLogService.ts` | `vartenora_cached_activity_logs` | 0 seeds *(cache mirror)* | Dynamic |
| `src/context/AuthContext.tsx` | `vartenora_auth_user`, `vartenora_registered_users`, `vartenora_force_logged_out` | Runtime browser session only | Local/Firebase UID |

### C. Live Remote Firebase Sources (Uninspected — Pending Project Confirmation)
| Remote Source | Count | Status |
| :--- | :---: | :--- |
| Firebase Auth Users | **UNKNOWN** | Requires read-only export after confirming live Project ID |
| Cloud Firestore (28 declared collections) | **UNKNOWN** | Requires read-only snapshot/count script after confirming IAM/access |
| Firebase Storage Objects | **UNKNOWN** | Requires bucket listing after confirming live Project ID |

---

## 2. User UID Mapping Analysis

- **Critical Finding:** None of the legacy seed catalogs (`mockNewsData.ts`, `networkDirectoryService.ts`, `vigyapanService.ts`, `entrepreneurData.ts`, `userService.ts`) carry **real Firebase Auth UIDs**.
  - `mockNewsData.ts` references synthetic author IDs (`auth-1`..`auth-6`, `auth-ed`) and `vigyapanService.ts` references synthetic staff UIDs (`staff-admin`, `staff-editor`, `staff-correspondent`, `staff-reporter`) — **do NOT create fake `/users/auth-1` or `/users/staff-*` Auth accounts.** Map them to a dedicated author metadata snapshot or an explicitly labeled legacy editorial account UID during import.
  - `DEFAULT_STAFF_ACCOUNTS` in `src/services/userService.ts` **must NOT be imported into production Firebase Auth or `/users`** with demo passwords! Existing real production accounts must keep their original Firebase Auth UIDs unchanged.
- **UID Anchor Strategy for Migration:**
  1. Export existing Firebase Auth users (`uid`, `email`, `emailVerified`, `disabled`, `providerData`) to a local encrypted/offline staging file (NEVER commit to Git).
  2. Match legacy records strictly by **verified lowercase email** only when uniquely matched to an existing Firebase Auth `uid`.
  3. Unmatched/synthetic emails are logged to `migration_unmatched_authors.json` for manual review — **never auto-assigned to another user's UID**.

---

## 3. Duplicate, Conflicting & Policy-Flagged Records

| Issue | Source | Details | Required Resolution |
| :--- | :--- | :--- | :--- |
| **Shared author IDs across articles** | `mockNewsData.ts` | `auth-1`, `auth-2`, `auth-3` repeat across the 12 articles (expected author foreign keys — NOT duplicate articles; all 12 `art-1..12` are unique). | Deduplicate authors into **7** unique author profile refs during import. |
| **Dual Audit Log Collection Paths** | `firestore.rules` | Both `/activity_logs` and `/activityLogs` exist in rules. | Export counts from BOTH in live Firestore; consolidate reads to canonical `/activity_logs` without deleting `/activityLogs` until approved. |
| **Schema Drift: `NewsArticle` vs `NewsDocument`** | `App.tsx`/`mockNewsData.ts` vs `newsService.ts` | `summary` vs `shortDescription`; `content: string[]` vs `content: string`; `imageUrl` vs `featuredImage`; `viewsCount`/`likesCount` vs `views`/`likes`; `category` vs `categoryId`. | Transform through `newsAdapter.ts` in dry-run; keep legacy fields untouched in any live docs already present. |
| **Legacy `advertisements` vs `vigyapan_campaigns`** | `advertisementService.ts` vs `vigyapanService.ts` | Incompatible schemas — Vigyapan adds GST, daily rate cards, approval chain, and role-based ad-sales commission %. | **Keep strictly separate:** leave `/advertisements` untouched; import Vigyapan strictly into `/vigyapan_campaigns` & `/vigyapan_rate_cards`. |
| **Policy Check: Team-Development Point Rules** | `pointsEngine.ts` | Rules `rule_mentorship_successful`, `rule_active_trained_member_developed`, `rule_team_development_target_completed` exist as **non-cash Performance Points**. | **Keep strictly non-monetary.** Confirm ZERO cash/commission payout mappings exist for team-development rules (adhere to no-recruitment-commission policy). |
| **Missing `assignedDivisionId`/`BlockId`/`VillageId`** | `userService.ts` (`UserProfile`) | Current Firestore profile stops at `assignedTalukaId`; `networkDirectoryService.ts` uses `division`, `block`, `village`. | Add optional nullable fields only; never rename `assignedTalukaId`. |
| **Role-Based Vigyapan Commission Defaults** | `vigyapanService.ts` | Default `commissionPctByRole`: `reporter: 20%`, `correspondent: 25%`, `editor: 10%` — these apply **strictly to verified paid ad sales**, NOT recruitment. | Explicitly store `sourceType: 'ad_campaign_sale'` and require captured `paymentRecordId` before any earning credit. |
| **Synthetic Seed Contact Data** | `userService.ts`, `vigyapanService.ts`, `networkDirectoryService.ts` | Contains demo email addresses & demo phone numbers (counts: 12/9/12 emails; 6/13/12 phones — **values redacted**). | **Do NOT migrate synthetic emails/phones into production PII collections.** Mark demo records `isSeedData: true` or exclude them during production migration. |

---

## 4. Proposed Field Mappings (Read-Only Spec)

| Legacy Source | Target Collection (Additive) | Key Transformation |
| :--- | :--- | :--- |
| `mockNewsData.ts` (`articles`) | `/news/{artId}` *(only if approved & absent)* | Map `summary → shortDescription`, `content.join('\n\n') → content`, `imageUrl → featuredImage`, `viewsCount → views`, `likesCount → likes`, `category → categoryId` |
| `indiaStates.ts` (36) | `/states/{stateId}` + `/districts/{distId}` | Deterministic slug IDs; idempotent upsert (`merge: false` skip if exists) |
| `networkDirectoryService.ts` (20 slots) | `/directory_slots/{slotId}` | Preserve `dir-*` IDs; map `level → geoLevel` |
| `networkDirectoryService.ts` (2 apps) | `/vacancy_applications/{appId}` | **Exclude in prod** (synthetic sample apps) unless explicitly flagged for staging/demo |
| `vigyapanService.ts` (`DEFAULT_RATE_CARD`) | `/vigyapan_rate_cards/default_v1` | Convert rupees → integer **paise** (`dailyRate * 100`), preserve `gstPct` |
| `careersEngine.ts` (12 jobs) | `/career_jobs/{jobId}` | Preserve `job-*` IDs and `VN-*` codes |
| `entrepreneurData.ts` (4 civic issues) | `/civic_issues/{issueId}` | **Exclude synthetic samples in prod**; load in staging/emulator only |
| `pointsEngine.ts` (18 rules) | `/performance_point_rules/{ruleId}` | Preserve `rule_*` IDs; mark `isMonetary: false` |
| `migrations.ts` (5 rewards) | `/reward_definitions/{rewardId}` | Preserve `reward_*` IDs |

---

## 5. Data Privacy & Security Risks

1. **CRITICAL — Hardcoded Demo Passwords in `src/services/userService.ts`:** Must be removed/gated out of production builds (`import.meta.env.DEV`) before public launch.
2. **HIGH — Base64 Press ID Portraits in `localStorage`:** Do **not** migrate base64 image strings into Firestore documents (risks hitting 1 MB doc limit and bloating read quotas). Upload portraits to `/media/profiles/{uid}/` in Firebase Storage and store `portraitStoragePath` only.
3. **HIGH — Plaintext PII Separation:** Any real user emails, phones, addresses, resumes, or KYC docs discovered during live export must route strictly to `/users/{uid}/private/*` or `/private/*` Storage paths (never public collections).
4. **MEDIUM — Untrusted Client-Side Approvals:** `localStorage` approvals (`vigyapan`, `network_directory`) lack server-verified signatures — re-verify status before promoting any record as `approved` or `live`.
5. **MEDIUM — `.gitignore` Exposure Prevention:** Updated locally to ignore `.env`, `.env.*` (except `.env.example`), `data/`, and migration backup exports (`backups/`, `migration-output/`).

---

## 6. Backup, Dry-Run Validation & Rollback Strategy

### Pre-Migration Backup (Mandatory Before Any Live Write)
1. **Firestore Managed Export:** `gcloud firestore export gs://<backup-bucket>/pre-phase3-<YYYYMMDD-HHMMSS>` (requires user-owned project billing/IAM).
2. **Firebase Auth Metadata Export:** `firebase auth:export ./backups/auth_export_<date>.json --format=json` *(stored offline, excluded from Git, encrypted at rest, deleted after verification window).*
3. **Local Files Snapshot:** Copy `data/*.json` (if present at migration time) into `./backups/local_json_<date>/`.

### Dry-Run Validation Workflow (No Writes)
1. Script executes in `--mode=dry-run` (default; refuses `--mode=apply` unless `--confirm-backup=<timestamp>` is supplied).
2. Validates every transformed document against `firebase-blueprint.json` schemas, integer paise checks, allowed enum lists, `isValidId()` regex, and UID existence.
3. Outputs:
   - `migration_report_summary.json` (total read, would-create, would-skip-existing, invalid, duplicate)
   - `migration_errors.jsonl` (field-level failures with zero PII logged)
   - `migration_unmatched_uids.json` (for manual resolution)
4. **Duplicate Prevention:** Deterministic document IDs + `create()` / existence check (`skip` on conflict — **never** overwrite existing live docs!). Every write batch records a migration manifest in `/performance_migrations/{migrationId}`.

### Rollback Strategy
- **Instant Read Rollback:** Keep server env toggle `DATA_BACKEND_MODE=legacy` during rollout so the app can revert reads to prior layer immediately without touching data.
- **Data Rollback:** Each migrated doc carries `migrationBatchId: "phase3_<timestamp>"`. Rollback deletes **only** newly created docs matching that exact `migrationBatchId` — leaving 100% of pre-existing records untouched (or restore from managed `gcloud firestore import`).
- **Verification Gate:** Post-dry-run & post-staging-emulator run must show `0` schema errors, `0` duplicate collisions, and exact row-count parity before requesting your approval to run live migration.
