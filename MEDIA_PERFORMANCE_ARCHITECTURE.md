# Vartenora News — Media Performance, Trust Score & Leaderboard System
## Incremental Architecture & Safe Integration Blueprint

> **Mode:** Design & Architecture Only — **zero code, schema, config, or rule changes have been implemented.**  
> **Baseline Audit:** `/EXISTING_PROJECT_AUDIT.md`  
> **Brand Preservation:** Fixed Hindi-only slogan `"हर खबर, हर आवाज़, हर जगह"` (`translate="no"`), all 28 languages, all 36 Indian states/UTs (`getStateName()`), existing 6 RBAC roles, existing homepage & 5 dashboards remain completely intact.

---

## 1. Executive Summary & Core Design Principles

The **Media Performance, Trust Score & Leaderboard System** turns Vartenora News into a merit-based, transparent, hyperlocal journalism and media-entrepreneurship network—covering **National → State → District → Block (Taluka/Tehsil) → Village (Gram Panchayat)** tiers and tracking **Franchises, Reporters, Freelancers, and Advertising performance**—without replacing or restructuring the existing app.

### Core Preservation Guarantees
1. **Additive-Only Integration:** No existing Firestore collections (16), `localStorage` keys, routes, components, or user roles (6) are renamed, replaced, or deleted.
2. **Existing Auth & RBAC Reuse:** Authentication continues through `AuthContext` + `useUserProfile` + `ProtectedRoute` + `ROUTE_PERMISSIONS`.
   - **Important mapping:** Instead of adding breaking roles to `UserRole`, **Franchise** and **Freelancer** identities are modeled as additive participant attributes (`contributorType: 'reporter' | 'correspondent' | 'freelancer' | 'franchise'`) mapped to existing `UserProfile.uid` and `PartnerStudio.studioId`.
3. **Dual-Mode Service Pattern:** Every new service follows the existing `src/services/*.ts` convention (`isFirebaseConfigured ? Firestore : localStorage` cache fallback), so it works identically in preview mode and live Firebase mode.
4. **Tamper-Resistance & Fairness:** All point awards, deductions, trust adjustments, and monthly period closures are designed as **append-only ledger events** with idempotency keys (`sourceEntityId + eventType`) and audit entries logged via `activityLogService`.
5. **No Duplicate Engines:** Reuses existing `NewsDocument` counters, `AdvertisementDocument` impressions/clicks, `CivicIssue` resolutions, `WishAndAdItem` bookings, `Taluka`/`Village` hierarchy, `UI_DICTIONARY`, `getStateName()`, and Tailwind v4 design tokens (`src/index.css`).

---

## 2. All 15 Modules — Architecture & Responsibilities

Modules are organized into **4 cohesive layers** inside new isolated folders (leaving existing components untouched except for small additive hooks/links):

### Layer A: Core Engines (`src/services/performance/`)
| # | Module | Service File | Core Responsibility |
|---|---|---|---|
| **1** | **Performance Points Engine** | `pointsEngineService.ts` | Converts verified editorial, civic, freelance, franchise, and advertising events into immutable point-ledger records using active admin rules. Handles anti-spam caps (daily/monthly), reversal events (e.g., rejected/retracted story), and idempotency keys. |
| **2** | **Trust Score Engine** | `trustScoreService.ts` | Computes a weighted **0–100 Trust Score** per contributor/studio from factual accuracy, editor approval rate, correction/retraction penalty, verified civic resolution ratio, reader sentiment/reports, consistency, and account age. Assigns trust tiers (`Bronze`, `Silver`, `Gold`, `Verified Platinum`, `Under Review`) and supports manual editor override with mandatory reason. |
| **3** | **Monthly Leaderboard Engine** | `leaderboardEngineService.ts` | Aggregates ledger points + trust score + tie-breakers for a `YYYY-MM` period across geographic scopes and entity segments. Supports live preview standings (`open`), frozen snapshots (`closed`), and published winner archives (`finalized`). Applies **minimum trust gate** (configurable) so high-volume low-trust spam cannot win rankings. |
| **13** | **Monthly Rewards Management** | `rewardsService.ts` | Manages reward catalog/tiers (cash stipend, ad-credit voucher, verified press badge, featured spotlight, certificate, trophy), winner selection from finalized monthly snapshots, approval workflow (`pending_review` → `approved` → `disbursed` / `on_hold`), and payout reference tracking (no automated real-money transfers until a server-side payment layer exists). |
| **14** | **Admin Scoring Configuration** | `scoringConfigService.ts` | Versioned rule configuration (`active` + historical snapshots) controlling point weights, daily/monthly caps, trust score formula weights, minimum trust eligibility, rank tie-breakers, anti-fraud flags, and monthly reward budgets. Changes never retroactively overwrite closed months. |

### Layer B: Geographic Leaderboards (`src/components/performance/leaderboards/`)
All 5 geographic leaderboards share one reusable `<LeaderboardTableCard />`, `<GeoScopeFilterBar />`, `<RankBadge />`, and `<TrustScoreMeter />` component, parameterized by `geoScope`:

| # | Module | Scope Key | Existing Location Source |
|---|---|---|---|
| **4** | **National Leaderboard** | `national` | `countryId` (default `'india'`) |
| **5** | **State Leaderboard** | `state` | `stateId` + localized label via `getStateName()` (all 28 states + 8 UTs) |
| **6** | **District Leaderboard** | `district` | `stateId` + `districtId` (`District` collection / `PartnerStudio.district`) |
| **7** | **Block Leaderboard** | `block` | `stateId` + `districtId` + `talukaId` (`Taluka.type: 'taluka' | 'tehsil' | 'block' | 'mandal'`) |
| **8** | **Village Leaderboard** | `village` | `stateId` + `districtId` + `talukaId` + `villageId` / `gramPanchayat` |

### Layer C: Role / Segment Leaderboards (`src/components/performance/leaderboards/`)
| # | Module | Segment Key | Primary Eligibility & Existing Data Sources |
|---|---|---|---|
| **9** | **Franchise Performance Leaderboard** | `franchise` | Active `PartnerStudio` entries (`territoryLevel`: district/block/panchayat). Scores published stories, verified civic issues, local wish/ad bookings, territory target completion (`storyTarget`, `adTarget`, `wishTarget`), and studio trust score. |
| **10** | **Reporter Performance Leaderboard** | `reporter` | Users with `role: 'reporter'` or `'correspondent'`. Scores approved/published `NewsDocument` count, breaking alerts, assignment SLA completion (`NewsAssignment`), fact-check pass rate, editorial quality ratings, and engagement. |
| **11** | **Freelancer Performance Leaderboard** | `freelancer` | Independent contributors (`contributorType: 'freelancer'` or `user` submitting accepted community/civic reports). Scores accepted submissions, verified `CivicIssue` resolutions, multimedia attachments, and trust reliability. |
| **12** | **Advertising Performance Leaderboard** | `advertising` | Tracks both **partner/franchise ad sales** and **campaign effectiveness**. Reuses `AdvertisementDocument` (`impressions`, `clicks`, CTR) and `WishAndAdItem` (`packageAmount`, `partnerCommissionAmount`, verified bookings, renewal rate). |

### Layer D: Analytics & Admin Views (`src/components/views/` & `src/components/performance/`)
| # | Module | Component | Purpose |
|---|---|---|---|
| **15** | **Performance Analytics Dashboard** | `PerformanceAnalyticsDashboard.tsx` (embedded inside `PerformanceHubPage.tsx` and linked from existing role dashboards) | KPI cards (total points issued, average trust score, active contributors, top-performing state/district/block/village, ad CTR & revenue contribution), month-over-month trend charts, trust distribution bands, anti-fraud anomaly flags, contributor personal scorecard, and CSV export. |

---

## 3. Data Flow Diagram

```text
+-----------------------------------------------------------------------------+
|                        EXISTING PORTAL EVENT SOURCES                        |
|  [News Lifecycle]   [Editorial Desk]   [Civic Issues]   [Ads & Wishes]      |
|  newsService /      CorrectionModal /  EntrepreneurHub  advertisementService|
|  EditorialPortal    FactCheck / Assign  (verified/res.)  / WishAndAdItem    |
+----------+------------------+----------------+------------------+-----------+
           |                  |                |                  |
           v                  v                v                  v
+-----------------------------------------------------------------------------+
|                 ADAPTER / EVENT EMITTER (performanceEvents.ts)              |
|  Normalizes payload + idempotencyKey + actorUid + geoIds + contributorType  |
+-------------------------------------+---------------------------------------+
                                      |
          +---------------------------+---------------------------+
          v                                                       v
+-----------------------------------+   +-------------------------------------+
|   1. Performance Points Engine    |   |        2. Trust Score Engine        |
|   - Loads active scoring_configs  |   |  - Accuracy, approval, corrections  |
|   - Checks daily/monthly caps     |   |  - Verified civic impact & reports  |
|   - Writes append-only ledger     |   |  - Updates user/studio trust (0-100)|
+-----------------+-----------------+   +------------------+------------------+
                  |                                        |
                  +-------------------+--------------------+
                                      v
+-----------------------------------------------------------------------------+
|                   3. Monthly Leaderboard Engine (YYYY-MM)                   |
|   Applies minTrustScore eligibility + weighted ranking + tie-breakers       |
|   Writes pre-aggregated monthly snapshots per (period, geoScope, segment)   |
+-------+-------------------------+-------------------------+-----------------+
        |                         |                         |
        v                         v                         v
+-------------------+   +--------------------+   +----------------------------+
| Geo Leaderboards  |   | Segment Boards     |   | 13. Monthly Rewards Mgmt   |
| 4. National       |   | 9. Franchise       |   | - Freeze snapshot          |
| 5. State (36)     |   | 10. Reporter       |   | - Auto-draft winner list   |
| 6. District       |   | 11. Freelancer     |   | - Editor/Admin approval    |
| 7. Block/Taluka   |   | 12. Advertising    |   | - Disbursement & receipts  |
| 8. Village/GP     |   |                    |   |   (audit-logged)           |
+---------+---------+   +---------+----------+   +--------------+-------------+
          |                       |                             |
          +-----------------------+-----------------------------+
                                  v
+-----------------------------------------------------------------------------+
|         15. Performance Analytics Dashboard  &  Role Dashboards             |
|   - Public Hub (masked PII, published snapshots only)                       |
|   - Personal Scorecard inside Reporter/Correspondent/User/Partner views     |
|   - 14. Admin Scoring Configuration & Audit Panel inside AdminDashboard     |
+-----------------------------------------------------------------------------+
                                  |
                                  v
                    [Existing activityLogService]
                    Immutable /activity_logs audit
```

### Trust Score Formula (Configurable in Module 14)
```text
Base Trust Score = 50 (new verified account)  [Range clamped: 0 - 100]

Weighted Components (sum of weights = 100%):
  + 30%  Editorial Approval Rate       (approved / (approved + rejected))
  + 20%  Fact-Check & Accuracy Rate    (verified clean stories vs flagged)
  + 15%  Civic Impact / Resolution     (verified/resolved civic reports)
  + 15%  Consistency & SLA Discipline  (on-time assignments & steady cadence)
  + 10%  Audience Quality Signal       (valid reads/likes minus spam flags)
  + 10%  Verified Profile / KYC Tenure (email verified, Press ID, tenure)

Penalties (applied directly, logged as trust_events):
  - Confirmed correction error         (-3 to -8 pts per incident)
  - Fact-check "Fake/Misleading" flag  (-15 to -25 pts)
  - Duplicate / plagiarized submission (-10 pts)
  - Validated policy / abuse report    (-20 pts)
  - Suspended account                  (score frozen; excluded from rankings)
```

### Trust Score Tiers
| Score Band | Tier | Badge Color Token | Leaderboard Eligibility |
|---|---|---|---|
| `90–100` | Verified Platinum | `emerald` | Full + Featured Spotlight + Bonus Multiplier (`1.15x`) |
| `75–89` | Gold Trusted | `amber` | Full + Rewards Eligible (`1.05x`) |
| `60–74` | Silver Verified | `sky` | Full Leaderboard Eligible (`1.00x`) |
| `40–59` | Bronze Starter | `slate` | Geo Boards Eligible (Rewards gated at `>= 60` default) |
| `0–39` | Under Review | `rose` | Excluded from public rewards until reviewed |

### Tie-Breaker Order (Configurable)
1. Total Monthly Performance Points (`totalPoints DESC`)
2. Trust Score (`trustScore DESC`)
3. Verified / Fact-Checked Count (`verifiedStoriesCount DESC`)
4. Lower Correction/Rejection Penalty (`penaltyPoints ASC`)
5. Earlier achievement timestamp (`lastScoredAt ASC`)

---

## 4. Database Changes Required (Additive Only)

All 16 existing Firestore collections in `src/services/firestoreCollections.ts` remain **completely unchanged**. Append **7 new collection constants**:

| # | Constant | Firestore Path | Purpose & Key Fields |
|---|---|---|---|
| 1 | `PERFORMANCE_EVENTS` | `/performance_events/{eventId}` | **Append-only points ledger.** `id`, `idempotencyKey` (unique), `subjectUid`, `studioId?`, `subjectType` (`reporter` \| `correspondent` \| `freelancer` \| `franchise` \| `advertiser`), `eventType`, `sourceCollection`, `sourceEntityId`, `pointsDelta`, `multiplier`, `finalPoints`, `periodKey` (`YYYY-MM`), `countryId`, `stateId`, `districtId`, `talukaId`, `villageId`, `configVersion`, `status` (`applied` \| `reversed`), `createdByUid`, `createdAt`. |
| 2 | `TRUST_SCORES` | `/trust_scores/{subjectId}` | **Canonical current Trust Score per user/studio.** `subjectId`, `subjectType`, `score` (`0–100`), `tier`, `components` (6 weighted scores), `totalApproved`, `totalRejected`, `totalCorrections`, `totalFakeFlags`, `totalVerifiedIssues`, `manualOverrideBy?`, `manualOverrideReason?`, `isFrozen`, `updatedAt`. |
| 3 | `TRUST_EVENTS` | `/trust_events/{eventId}` | **Immutable trust history & audit log.** `subjectId`, `delta`, `previousScore`, `newScore`, `reasonCode`, `description`, `sourceEntityId?`, `actorUid`, `createdAt`. |
| 4 | `LEADERBOARD_SNAPSHOTS` | `/leaderboard_snapshots/{snapshotId}` | **Pre-aggregated leaderboard document** for low-read rendering. Key format: `{periodKey}_{geoScope}_{geoId}_{segment}`. Contains `status` (`open` \| `closed` \| `finalized`), `periodKey`, `geoScope`, `geoId`, `segment`, `totalParticipants`, `entries[]` (top N public-safe ranked items — no email/phone!), `generatedAt`, `closedByUid?`, `closedAt?`. |
| 5 | `MONTHLY_REWARDS` | `/monthly_rewards/{rewardId}` | **Monthly reward & recognition records.** `periodKey`, `snapshotId`, `rank`, `recipientUid`, `recipientName`, `recipientRole`, `studioId?`, `geoScope`, `geoId`, `segment`, `rewardType` (`cash_stipend` \| `ad_credit` \| `badge` \| `certificate` \| `spotlight`), `rewardTitle`, `amountInr?`, `status` (`draft` \| `pending_approval` \| `approved` \| `disbursed` \| `on_hold` \| `rejected`), `approvedByUid?`, `payoutRef?`, `notes?`, `createdAt`, `updatedAt`. |
| 6 | `SCORING_CONFIGS` | `/scoring_configs/{versionId}` | **Versioned Admin Scoring Configuration.** `version`, `isActive`, `pointRules` (map of `eventType -> { points, dailyCap, monthlyCap, enabled }`), `trustWeights`, `trustPenalties`, `eligibilityRules` (`minTrustForBoard`, `minTrustForReward`, `minItemsForRank`), `tierMultipliers`, `rewardBudgetMonthlyInr`, `rewardSlabs[]`, `effectiveFrom`, `updatedByUid`, `createdAt`. |
| 7 | `PERFORMANCE_PROFILES` | `/performance_profiles/{uid}` | **Additive contributor metadata** (avoids mutating core `users/{uid}` schema). `uid`, `contributorType` (`reporter` \| `correspondent` \| `freelancer` \| `franchise`), `studioId?`, `primaryStateId`, `primaryDistrictId`, `primaryTalukaId?`, `primaryVillageId?`, `displayHandle`, `currentMonthPoints`, `lifetimePoints`, `currentMonthAdRevenue`, `streakDays`, `badges[]`, `optInPublicBoard`, `updatedAt`. |

### Additive Local Cache Keys (`localStorage` Fallback)
Mirror the existing `vartenora_cached_*` pattern:
- `vartenora_cached_performance_events`
- `vartenora_cached_trust_scores`
- `vartenora_cached_trust_events`
- `vartenora_cached_leaderboard_snapshots`
- `vartenora_cached_monthly_rewards`
- `vartenora_cached_scoring_configs`
- `vartenora_cached_performance_profiles`

### Additive `firestore.rules` Rules Needed
- Append match blocks for all 7 new collections (never remove existing 16+ collection rules or `activity_logs` immutability).
- `performance_events`, `trust_events`: **append-only** (no `update`/`delete` from client; admin reversal creates a compensating negative event).
- `leaderboard_snapshots`: public `read` only when `status == 'finalized'` (or authenticated `open` read); write restricted to `admin`/`super_admin` (or trusted backend).
- `scoring_configs`: `read` for active authenticated staff/public rules summary; `create`/`update` strictly `admin` / `super_admin` (`super_admin` exclusive for deleting drafts or modifying reward budgets).
- `monthly_rewards`: recipient can read **own** rewards only; `editor` can read/nominate within desk scope; `admin` / `super_admin` approve & mark disbursed.
- `performance_profiles`: owner may toggle `optInPublicBoard` / display metadata only; cannot self-edit `currentMonthPoints`, `lifetimePoints`, `badges`, or `trustScore`.

### Additive Indexes Required (`firestore.indexes.json` — optional new file)
- `performance_events`: `(periodKey ASC, stateId ASC, subjectType ASC, createdAt DESC)` and `(subjectUid ASC, periodKey DESC)`
- `leaderboard_snapshots`: `(periodKey ASC, geoScope ASC, geoId ASC, segment ASC)`
- `monthly_rewards`: `(periodKey DESC, status ASC)` and `(recipientUid ASC, createdAt DESC)`
- `trust_events`: `(subjectId ASC, createdAt DESC)`

---

## 5. API / Service Layer Changes Required

Since the current app is a Firebase SPA without Express routes, **Phase A** adds client-side service modules following the existing `src/services/` architecture. **Phase B (recommended before live cash rewards/production)** adds server-side Cloud Functions or `server.ts` `/api/*` endpoints so scoring & reward payouts cannot be tampered with by clients.

### Phase A: New Client Services (`src/services/performance/` + re-export from `src/services/index.ts`)
| Service File | Proposed Functions |
|---|---|
| `src/types/performance.ts` | Shared TypeScript types for all 7 collections, `GeoScope`, `LeaderboardSegment`, `PerformanceEventType`, `TrustTier`, `RewardStatus`. |
| `scoringConfigService.ts` | `getActiveScoringConfig()`, `listScoringConfigVersions()`, `saveScoringConfigDraft()`, `publishScoringConfigVersion()`, `DEFAULT_SCORING_CONFIG`. |
| `pointsEngineService.ts` | `awardPerformanceEvent(input)`, `reversePerformanceEvent(eventId, reason)`, `getEventsForSubject(uid, periodKey)`, `getMonthlyPointSummary(uid, periodKey)`. |
| `trustScoreService.ts` | `getTrustScore(subjectId)`, `recalculateTrustScore(subjectId)`, `recordTrustEvent(input)`, `applyManualTrustOverride(subjectId, score, reason)`, `getTrustHistory(subjectId)`. |
| `leaderboardEngineService.ts` | `computeLiveLeaderboard(query)`, `getLeaderboardSnapshot(params)`, `freezeMonthlyPeriod(periodKey)`, `finalizeMonthlyLeaderboard(periodKey)`, `getTopMovers(periodKey, scope)`. |
| `rewardsService.ts` | `generateMonthlyRewardDrafts(periodKey)`, `getMonthlyRewards(filter)`, `getMyRewards(uid)`, `updateRewardStatus(id, status, notes, payoutRef?)`. |
| `performanceEvents.ts` | Lightweight event adapter functions invoked **only** at existing success hooks: `onArticleStatusChanged`, `onCorrectionResolved`, `onCivicIssueStatusChanged`, `onWishAdBooked`, `onAdPerformanceMilestone`, `onAssignmentCompleted`. |

### Phase B: Recommended Server-Authoritative API (Before Real Cash Payouts)
When adding a `server.ts` or Firebase Cloud Functions layer later:
- `POST /api/performance/events` — Server-verified point/trust ingestion triggered by editorial/ad webhooks.
- `POST /api/performance/leaderboards/close` — Atomic monthly snapshot freeze & reward draft generation.
- `POST /api/performance/rewards/:id/approve` & `POST /api/performance/rewards/:id/disburse` — Admin-only payout workflow with RBAC token verification.
- `GET /api/performance/leaderboards` — Cached, rate-limited public leaderboard endpoint (strips private PII).

### Minimal Extension to Existing `src/types/activityLog.ts`
Append additive `ActivityActionType` entries (no existing types modified):
- `'points_awarded'`, `'points_reversed'`, `'trust_score_updated'`, `'trust_manual_override'`, `'leaderboard_closed'`, `'leaderboard_finalized'`, `'reward_approved'`, `'reward_disbursed'`, `'scoring_config_published'`.

---

## 6. UI Changes Required (Minimal Footprint on Existing Views)

### New Standalone Pages & Components (Zero Redesign of Existing UI)
```text
src/components/performance/
├── shared/
│   ├── GeoScopeFilterBar.tsx         # National/State(36)/District/Block/Village + Month selector
│   ├── LeaderboardTableCard.tsx      # Reusable ranked list with rank delta, points & trust bar
│   ├── TrustScoreMeter.tsx           # 0-100 gauge, tier badge, factor breakdown tooltip
│   ├── RewardTierCard.tsx            # Reward slab / winner card
│   └── PerformanceEmptyState.tsx
├── leaderboards/
│   ├── GeoLeaderboardsView.tsx       # Hosts modules 4–8 (National/State/District/Block/Village)
│   └── SegmentLeaderboardsView.tsx   # Hosts modules 9–12 (Franchise/Reporter/Freelancer/Ads)
├── analytics/
│   ├── PerformanceAnalyticsPanel.tsx # Module 15 (KPIs, trend bars, trust bands, CSV export)
│   └── MyPerformanceScorecard.tsx    # Compact widget embedded into role dashboards
├── rewards/
│   ├── RewardsManagementPanel.tsx    # Module 13 (freeze, drafts, approve, mark disbursed)
│   └── MyRewardsList.tsx             # Personal rewards history
└── admin/
    └── ScoringConfigPanel.tsx        # Module 14 (point rules, caps, trust weights, reward slabs)

src/components/views/
└── PerformanceHubPage.tsx            # Unified routed page with tab navigation
```

### Minimal Additive Hooks into Existing Files
1. **`src/utils/rbac.ts`:** Append route permissions (`performance`, `leaderboards`, `leaderboard-geo`, `leaderboard-franchise`, `leaderboard-reporters`, `leaderboard-freelancers`, `leaderboard-ads`, `performance-analytics`, `performance-rewards`, `admin-scoring-config`).
2. **`src/App.tsx`:** Add conditional route block rendering `<PerformanceHubPage />` wrapped in `<ProtectedRoute>` for staff/admin sub-routes and public read for finalized leaderboards.
3. **`src/components/layout/Header.tsx` & `Footer.tsx`:** Add 1 clean navigation link (`लीडरबोर्ड` / `Leaderboards`) pointing to `performance`.
4. **`src/components/views/AdminDashboard.tsx`:** Add 2 additive tabs (`performance-analytics`, `scoring-config`, or single grouped `performance` tab with sub-tabs: Analytics / Scoring Config / Rewards).
5. **Existing Dashboards (`EditorialPortalPage`, `CorrespondentPortalPage`, `ReporterPortalPage`, `UserPortalPage`, `EntrepreneurHubPage`):** Add a single compact `<MyPerformanceScorecard />` summary card linking to full leaderboards—no layout redesign.

> **Localization & Design Compliance:** All new copy uses `useLanguage()` / `UI_DICTIONARY` keys, state dropdowns reuse `getStateName()` (all 36 states/UTs), styling reuses existing Tailwind tokens (`bg-white`, `border-slate-200`, `red-600`, `amber-500`, `emerald-600`, `rounded-xl/2xl`), and the fixed Hindi slogan `"हर खबर, हर आवाज़, हर जगह"` is untouched.

---

## 7. Permission Requirements (RBAC Matrix Mapped to Existing 6 Roles)

No new `UserRole` enum values are required. Permissions map directly onto existing `ROLE_HIERARCHY` (`super_admin: 100`, `admin: 80`, `editor: 60`, `correspondent: 40`, `reporter: 30`, `user: 10`):

| Action / Module | Public | `user` (Reader / Freelancer) | `reporter` | `correspondent` | `editor` | `admin` | `super_admin` |
|---|:---:|:---:|:---:|:---:|:---:|:---:|:---:|
| View finalized public leaderboards (4–12) | Yes (PII masked) | Yes | Yes | Yes | Yes | Yes | Yes |
| View live (`open`) internal leaderboards | No | Own rank | Own + Geo | Own + Geo | All | All | All |
| View own Trust Score breakdown & ledger | No | Own | Own | Own | Own + Desk | All | All |
| View other contributors' raw Trust / Audit events | No | No | No | No | Assigned Desk | All | All |
| Manual Trust Score override / Penalty | No | No | No | No | Flag/Recommend | Yes (w/ reason) | Yes (w/ reason) |
| Reverse erroneous points event | No | No | No | No | Recommend | Yes | Yes |
| Performance Analytics Dashboard (15) | No | Personal only | Personal only | Personal + Beat | Editorial Desk | Full Portal | Full Portal |
| Freeze & Finalize Monthly Leaderboard (3) | No | No | No | No | Review | Yes | Yes |
| Monthly Rewards Approval (13) | No | View Own | View Own | View Own | Nominate | Approve | Approve + Override |
| Mark Reward Disbursed / Payout Ref (13) | No | No | No | No | No | Yes (within budget) | Yes (all) |
| Admin Scoring Config & Weights (14) | No | Read Summary | Read Summary | Read Summary | Read Summary | Edit Draft / Publish Rules | Full + Budget Lock |

---

## 8. Integration Plan (Safe Phased Rollout)

| Phase | Scope | Prerequisite / Gate | Zero-Regression Verification |
|---|---|---|---|
| **Phase 1 — Foundation** | `src/types/performance.ts`, append 7 keys to `firestoreCollections.ts`, add `scoringConfigService`, `pointsEngineService`, `trustScoreService`, `performanceEvents.ts`, extend `activityLog.ts` & `firestore.rules` (additive only). | Architecture approved. | `tsc --noEmit`, existing dashboards & auth untouched. |
| **Phase 2 — Leaderboard Engine & Public Views** | `leaderboardEngineService.ts`, shared UI components, Modules **4–8** (Geo) & Modules **9–12** (Segment), `PerformanceHubPage.tsx`, route entries in `rbac.ts`/`App.tsx`, 1 nav link in `Header`/`Footer`. | Phase 1 verified. | Public leaderboards render cleanly in desktop/mobile, Hindi/English + state localization (`getStateName()`). |
| **Phase 3 — Event Wiring (Minimal Hooks)** | Emit events from `EditorialPortalPage` (unifying approval with live feed if approved), `ReportedCorrectionsManager`, `EntrepreneurHubPage` (civic issue/wish/ad), and `AdSlot`/ad metrics. Add `<MyPerformanceScorecard />` to role dashboards. | Phase 2 verified. | Idempotency test: double-approving or re-clicking never double-awards points. |
| **Phase 4 — Rewards, Config & Analytics** | Modules **13** (`RewardsManagementPanel`), **14** (`ScoringConfigPanel`), **15** (`PerformanceAnalyticsPanel`), embedded as additive tab/sub-tabs in `AdminDashboard.tsx`. | Phase 3 verified. | Verify `admin` vs `super_admin` vs `editor` vs `reporter` vs `user` guards via `ProtectedRoute`. |
| **Phase 5 — Server-Side Hardening (Production Gate)** | Deploy real Firebase credentials, enable live Firestore Rules, migrate client-side point emission & monthly close/payout endpoints to Cloud Functions or `server.ts`. | Live Firebase project ready. | Security rules emulator tests + disable local demo staff password fallback in prod. |

---

## 9. Testing Requirements

### 9.1 Unit & Engine Tests
- **Points Engine:** Correct calculation with multipliers, daily/monthly caps enforced, idempotency prevents duplicate awards for same `(sourceEntityId, eventType)`, reversals create compensating negative entries without deleting history.
- **Trust Score Engine:** Score stays clamped `[0, 100]`, weights normalize to 100%, penalties drop tier immediately, suspended accounts freeze and drop from rewards eligibility, manual override requires non-empty reason.
- **Leaderboard Engine:** Correct sorting across all 5 geo scopes (`national`, `state`, `district`, `block`, `village`) and all 4 segments (`franchise`, `reporter`, `freelancer`, `advertising`), deterministic tie-breaking, minimum trust gate filters spam accounts, closed snapshots remain immutable when scoring config changes.
- **Rewards Service:** Draft generation selects exact top eligible ranks per slab, excludes ineligible/suspended users, prevents duplicate reward creation for same `(periodKey, segment, rank)`.

### 9.2 RBAC & Security Tests
- Public/unauthenticated users only see `finalized` public leaderboards with zero PII (`email`, `phone`, `uid` hidden).
- `user`/`reporter`/`correspondent` receive `403 Access Denied` on Admin Scoring Config (`admin-scoring-config`), Rewards Approval, and Portal Analytics routes.
- Firestore rules block client tampering of `performance_events`, `trust_scores`, `leaderboard_snapshots`, and `scoring_configs`.
- Suspended/inactive accounts are blocked by `ProtectedRoute` and excluded from monthly payouts.

### 9.3 Integration, Localization & Regression Tests
- All 6 existing roles log in cleanly and return to their original dashboards with working `Home` buttons.
- Fixed Hindi slogan `"हर खबर, हर आवाज़, हर जगह"` remains unchanged across language switches (`translate="no"`).
- State leaderboard filters display and translate all **36 Indian states & UTs** via `getStateName()`.
- Switching between `open` (preview) and `finalized` monthly periods works cleanly in both Firebase-configured and `localStorage` fallback modes.
- Final checks pass cleanly: `npm run lint` (`tsc --noEmit`) and `npm run build` (`vite build`).

---

## 10. Open Decisions Requiring Your Approval Before Phase 1

Please confirm before implementation begins:
1. **Default Point Weights & Monthly Reward Slabs:** Should Phase 1 ship with sensible editable defaults (editable anytime by Admin in Module 14), or do you have exact point values and INR prize slabs to pre-seed?
2. **Franchise & Freelancer Visibility:** Confirm keeping existing 6 `UserRole` values untouched and identifying Franchise/Freelancer via additive `performance_profiles.contributorType` + `PartnerStudio`.
3. **Phase Scope:** Should we start with **Phase 1 + Phase 2** (Foundations + all 9 Leaderboards + Hub UI), or implement Phases 1–4 sequentially in approval checkpoints?
4. **Live Firebase vs Local Preview Mode:** Confirm whether Phase 1–4 should target the existing dual-mode (`Firebase` + `localStorage` fallback) pattern first, reserving `server.ts`/Cloud Functions cash payout endpoints for Phase 5.
5. **Publishing Flow Sync:** Should Phase 3 also unify `EditorialPortalPage` approved stories directly into the live `App.tsx` homepage feed (noted as a gap in `EXISTING_PROJECT_AUDIT.md`)?

---

*Architecture document created without modifying any application code. Awaiting your approval to proceed to Phase 1.*
