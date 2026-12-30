# FIREBASE DATABASE SCHEMA AUDIT — Vartenora News & Media Network

> **Phase 1: Read-Only Technical Audit**  
> **Database Engine Verdict:** **Cloud Firestore** (`firebase/firestore`). There is **NO** Firebase Realtime Database in this codebase.

---

## 1. Confirmed Active Storage Split (Critical Finding)

Today, application data is distributed across **three disconnected persistence layers**:

1. **Cloud Firestore (Configured & Modeled, Largely Dormant in UI)**
   - 28 collections declared in `src/services/firestoreCollections.ts` and guarded by `firestore.rules`.
   - Service modules exist (`newsService`, `categoryService`, `locationService`, `commentService`, `assignmentService`, `advertisementService`, `notificationService`, `settingsService`, `activityLogService`, `performanceDb`), **but `grep` confirms NONE of those 9 newsroom services are imported by any UI component in `src/components/`**.
   - Only `AuthContext` + `userService` attempt live Firestore reads/writes at runtime (with a `2500ms` timeout falling back to `localStorage`).
2. **Express Server JSON File Ledgers (`server.ts` → `./data/*.json`)**
   - `data/performance_ledger.json` — Scoring rules, transactions, locks, summaries, disputes, audit logs
   - `data/trust_ledger.json` — Trust score records, history, grievances, appeals
   - `data/leaderboard_ledger.json` — Profiles, monthly periods, snapshots
   - `data/rewards_ledger.json` — Programmes, allocations, budgets, notifications, appeals
   - `data/careers_ledger.json` — Future With Us job openings & submitted applications
   - *Note:* The `data/` folder does not exist on disk yet until first server write.
3. **Browser `localStorage` (Primary Runtime State for Most Current UI Features)**
   - Articles (`vartenora_articles`), auth & cached profiles (`vartenora_auth_user`, `vartenora_registered_users`, `vartenora_cached_user_profiles`, `vartenora_force_logged_out`), submitted stories (`vartenora_submitted_stories`, `vartenora_reporter_stories`), fact verdicts (`vartenora_superadmin_fact_verdicts`), emergency broadcast (`vartenora_emergency_broadcast`), super admin audit (`vartenora_superadmin_audit`), Vigyapan/Classifieds (`vartenora_vigyapan_campaigns_v1`, `vartenora_vigyapan_rate_card_v1`), Network Directory & Vacancy Applications (`vartenora_network_directory_v1`, `vartenora_vacancy_applications_v1`), Entrepreneur Hub (civic issues, local jobs, wishes/ads via `src/data/entrepreneurData.ts`), reader bookmarks/prefs/topics/tips, selected language (`vartenora_selected_lang`), Press ID uploaded photos, and cached service mirrors (`vartenora_cached_*`).

---

## 2. Firestore Collections Declared in Code & Rules (28 Total)

### A. Core Portal & Newsroom Collections (16)

| Collection Path | Key / Doc ID | Primary Fields | Relationships | Service / Blueprint Status |
| :--- | :--- | :--- | :--- | :--- |
| `/users/{userId}` | Auth `uid` | `uid`, `name`, `email`, `photoURL`, `phone`, `role`, `status`, `emailVerified`, `assignedCountryId`, `assignedStateId`, `assignedDistrictId`, `assignedTalukaId`, `assignedCategories`, `bio`, `designation`, `lastLoginAt`, `createdAt`, `updatedAt` | Referenced by `authorId`, `assignedToUserId`, `userId`, `actor_id` across all modules | **Confirmed** (`userService.ts`, active with fallback) |
| `/news/{articleId}` | Generated ID | `title`, `slug`, `shortDescription`, `content`, `categoryId`, `subcategoryId`, `countryId`..`villageId`, `authorId`, `authorName`, `authorRole`, `featuredImage`, `gallery`, `videoUrl`, `tags`, `status`, `isBreaking`, `isFeatured`, `isTrending`, `views`, `likes`, `commentsCount`, `createdAt`, `updatedAt`, `publishedAt`, `scheduledAt`, `seo*`, `approvedBy`, `approvedAt`, `rejectionReason` | Links to `users`, `categories`, `subcategories`, `countries`..`villages` | **Confirmed schema** (`newsService.ts`); **UI disconnected** (UI uses `NewsArticle` in `localStorage`) |
| `/categories/{categoryId}` | Generated ID | Category metadata | Parent of `subcategories`, referenced by `news` | **Confirmed service**; UI unused |
| `/subcategories/{subcategoryId}` | Generated ID | Subcategory metadata, parent category ref | Child of `categories` | **Confirmed service**; UI unused |
| `/countries/{countryId}` | Generated ID | Country hierarchy root | Top of location tree | **Confirmed service**; UI uses static `indiaStates.ts` |
| `/states/{stateId}` | Generated ID | State metadata | Child of `countries` | **Confirmed service**; UI uses static `indiaStates.ts` |
| `/districts/{districtId}` | Generated ID | District metadata | Child of `states` | **Confirmed service**; UI unused |
| `/talukas/{talukaId}` | Generated ID | Taluka/Block metadata | Child of `districts` | **Confirmed service**; UI unused |
| `/cities/{cityId}` | Generated ID | City metadata | Child of `districts`/`talukas` | **Confirmed service**; UI unused |
| `/villages/{villageId}` | Generated ID | Village metadata | Child of `talukas` | **Confirmed service**; UI unused |
| `/comments/{commentId}` | Generated ID | `userId` (nullable), `content`, `status`, `likes`, `reportsCount`, `updatedAt` | Links to `news` & `users` | **Confirmed service**; UI unused |
| `/notifications/{notificationId}` | `notif_*` | `title`, `message`, `type`, `target`, `targetUserId`, `targetRole`, `linkUrl`, `articleId`, `isRead`, `createdAt`, `expiresAt` | Targets `users` or role bucket or `'all'` | **Confirmed service**; UI unused |
| `/assignments/{assignmentId}` | Generated ID | `assignedToUserId`, `assignedByUserId`, `status`, `submittedArticleId`, `notes`, `updatedAt` | Links `editor` → `reporter`/`correspondent` → `news` | **Confirmed service**; UI unused |
| `/advertisements/{adId}` | Generated ID | `title`, `placement`, `type`, `status`, `impressions`, `clicks`, `updatedAt` | Legacy display ad model (distinct from Vigyapan!) | **Confirmed service**; UI uses `vigyapanService` (`localStorage`) |
| `/settings/{settingDoc}` | Section ID | General, SEO, social, contact, monetization settings | Standalone singleton docs | **Confirmed service**; UI unused |
| `/activity_logs/{logId}` (+ `/activityLogs/{logId}` alias) | Generated ID | `userId`, `userRole`, action metadata | Immutable staff audit trail | **Confirmed service**; UI uses local audit array in `SuperAdminConsole` |

### B. Performance, Trust Score, Leaderboard & Rewards Collections (13 in blueprint / rules)

| Collection Path | Blueprint Entity | Purpose | Active Runtime Store |
| :--- | :--- | :--- | :--- |
| `/performance_point_rules/{ruleId}` | `PerformancePointRule` | Configurable scoring rules & daily/monthly caps | Express JSON (`data/performance_ledger.json`) |
| `/performance_point_transactions/{txId}` | `PerformancePointTransaction` | Append-only points ledger | Express JSON (`data/performance_ledger.json`) |
| `/performance_tx_locks/{lockKey}` | *(inline object)* | Idempotency lock against duplicate `transaction_reference` | Express JSON |
| `/user_performance_summaries/{userId}` | `UserPerformanceSummary` | 1:1 rollup per `users/{uid}` | Express JSON |
| `/trust_score_records/{userId}` | `TrustScoreRecord` | 0–100 weighted 6-pillar Trust Score per user | Express JSON (`data/trust_ledger.json`) |
| `/trust_score_history/{historyId}` | `TrustScoreHistory` | Immutable trust score transition log | Express JSON (`data/trust_ledger.json`) |
| `/leaderboard_periods/{periodId}` | `LeaderboardPeriod` | Monthly/quarterly/annual ranking windows | Express JSON (`data/leaderboard_ledger.json`) |
| `/leaderboard_entries/{entryId}` | `LeaderboardEntry` | Period snapshot rows (geo + role bucket) | Express JSON (`data/leaderboard_ledger.json`) |
| `/reward_definitions/{rewardId}` | `RewardDefinition` | Reward catalog definitions | Express JSON (`data/rewards_ledger.json`) |
| `/reward_allocations/{allocationId}` | `RewardAllocation` | Approved/awarded winner allocations | Express JSON (`data/rewards_ledger.json`) |
| `/performance_disputes/{disputeId}` | `PerformanceDispute` | Point dispute appeals | Express JSON (`data/performance_ledger.json`) |
| `/performance_audit_logs/{logId}` | `PerformanceAuditLog` | Immutable performance/trust/reward audit trail | Express JSON |
| `/performance_migrations/{migrationId}` | *(inline object)* | Migration version tracking | `migrations.ts` (dormant) |

---

## 3. Existing Composite Indexes (`firestore.indexes.json`)

- **Confirmed:** 22 composite indexes exist — **ALL 22 cover only Section B (Performance / Trust / Leaderboard / Rewards)**.
- **Missing:** **Zero** composite indexes exist in `firestore.indexes.json` for core collections:
  - `news` (e.g., `status + publishedAt`, `status + categoryId + publishedAt`, `status + stateId + districtId + publishedAt`, `authorId + createdAt`)
  - `users` (e.g., `role + status`, `assignedStateId + assignedDistrictId + role`)
  - `comments` (e.g., `articleId + status + createdAt`)
  - `notifications` (e.g., `targetUserId + isRead + createdAt`, `targetRole + createdAt`) — *note `notificationService.ts` queries `where('targetUserId', 'in', ...) + where('isRead', '==', false) + orderBy('createdAt', 'desc')`, which WILL fail in live Firestore without a composite index!*
  - `assignments` (e.g., `assignedToUserId + status`)
  - `advertisements` (e.g., `status + placement`)
  - `activity_logs` (e.g., `userId + createdAt`)

---

## 4. Schema Mismatches & Missing Collections

### Confirmed Mismatches
1. **`NewsArticle` (UI) vs `NewsDocument` (Firestore):** UI uses `category`, `categoryLabelHi`, `summary`, `content: string[]`, `imageUrl`, `viewsCount`, `likesCount`, `location: { state, stateId, district?, taluka? }`. Firestore schema & rules expect `categoryId`, `shortDescription`, `content: string`, `featuredImage`, `views`, `likes`, `stateId`, `districtId`, etc.
2. **Legacy `advertisements` vs Live `VigyapanCampaign`:** Firestore has only basic banner ad docs (`title`, `placement`, `type`, `status`, `impressions`, `clicks`), with **no** pricing, GST, endorsement hierarchy, classified category, or freelancer commission payout ledger fields.
3. **Dual Audit Log Paths:** `firestore.rules` permits both `/activity_logs` and `/activityLogs` — potential drift hazard.
4. **No Firestore Collections Defined for Live Recent Modules:**
   - `vigyapan_campaigns` & `vigyapan_rate_cards` (currently `localStorage`)
   - `network_directory` & `vacancy_applications` (currently `localStorage`)
   - `career_jobs` & `career_applications` (currently `data/careers_ledger.json`)
   - `entrepreneur_issues`, `entrepreneur_local_jobs`, `entrepreneur_wishes` (currently `localStorage`)
   - `press_id_cards` / `press_id_photos` (currently client-generated + `localStorage` data URL)

### Missing Collections for Target National Media, Skills, Business & Freelance Network
- Skills, Courses, Training Modules, Enrollments & Skill Certificates
- Business Directory, Vendor Listings, Services & Verified Badges
- Freelance Marketplace Gigs, Proposals, Contracts, Deliverables & Escrow/Payout Ledgers
- User Verification / KYC Records (strictly private, admin-only review)
- Franchise Agreements, Commission Splits, Territory Locks & GST Invoices
- Unified Messaging / Threads / Announcements

---

## 5. Unknown Configuration
- Actual contents, document counts, and legacy fields inside the live remote Firestore database cannot be read from this read-only local audit.
