# World-Class Platform Master Architecture — Vartenora Integrated Ecosystem

**Document Type:** Planning & Architecture Specification (No implementation in this turn)  
**Date:** 2026-12-29  
**Base Application:** Vartenora News (React 18 + Vite + TypeScript + Express 5 + Firebase Auth / Cloud Firestore / Storage)

---

## 1. Architectural Ground Truth (Verified Existing Stack)

- **Frontend:** React 18 SPA, Vite 5, TypeScript, Tailwind CSS v4, `lucide-react`.
- **Backend:** Express 5 (`server.ts`, **98 REST routes** across `/api/marketplace`, `/api/rewards`, `/api/earnings`, `/api/trust`, `/api/performance`, `/api/leaderboards`, `/api/auth`, `/api/careers`, `/api/analytics`, `/api/health`) plus `/sitemap.xml` and `/news-sitemap.xml`.
- **Database Platform:** **Cloud Firestore** (`firebase/firestore` client SDK + `firebase-admin`), **NOT** Realtime Database. Do NOT replace Firestore or create a second auth system.
- **Authentication:** Single Firebase Auth UID identity per user (`src/config/firebase.ts` currently unconfigured with placeholders; local preview uses salted SHA-256 fallback without hardcoded staff passwords).
- **Existing Collection Registry:** **29 collection keys** preserved in `src/services/firestoreCollections.ts` (16 core newsroom + 13 performance/trust/rewards).
- **Multi-Role Taxonomy:** **17 roles** already defined in `src/types/multiRole.ts` (`public_user`, `freelancer`, `reporter`, `citizen_contributor`, `wfh_contributor`, `farmer_producer`, `business_owner`, `village_opportunity_partner`, `ward_coordinator`, `block_coordinator`, `district_team`, `state_team`, `franchise_owner`, `editor`, `trainer`, `finance_operator`, `national_admin`).
- **Geography Spine:** `src/data/indiaGeography.ts` (**36 States/UTs, 141 Divisions, 786 Districts**) with custom block/village/ward extensions.
- **Current Persistence Gap:** Backend domain engines currently write to ephemeral local JSON flat-files (`data/*.json`); `vigyapanService.ts`, `networkDirectoryService.ts`, and `EntrepreneurHubPage.tsx` write to client `localStorage`. Migrating these onto live Firestore is **Phase 0 prerequisite** before building new modules.
- **Verified Automated Baseline:** `npm run test:all` (**61 / 61 PASS**), `tsc --noEmit` PASS; **11 emulator tests** blocked locally by missing Java (`NO_JAVA`).

---

## 2. Target Integrated Architecture (Additive, Zero Duplication)

```text
[Mobile-First React PWA (Hindi/English + 11 Indian Languages)]
        │
        ├── Public Content Layer (CDN/SSR-friendly, JSON-LD, XML sitemaps)
        │     News • Public Classifieds • Public Business/Farmer Listings • Courses Catalog
        │
        ├── Authenticated Role Dashboards (Single Firebase Auth UID -> Multi-Role RBAC)
        │     Reader • Freelancer • Reporter • Editor • Business • Farmer • Trainer
        │     Village/Ward Partner • District/State Team • Franchise • Finance • National Admin
        │
        ▼
[Express 5 API Gateway + Server-Side Engines (/api/*)]
        │  Auth Middleware (Firebase ID Token + Custom Claims sync)
        │  Input Validation • Idempotency • Rate Limits • Regional ABAC • Audit Logging
        │
        ├── Existing Engines (Reused)
        │     authorizationEngine • marketplaceEngine • earningsLedgerEngine
        │     pointsEngine • trustScoreEngine • leaderboardEngine • rewardsEngine • careersEngine
        │
        ├── New Additive Engines (Planned — Not Yet Built)
        │     intelligenceEngine • aiNewsroomProxy (Gemini API) • passportService
        │     businessEngine • farmerMarketEngine • opportunityCenterEngine
        │     fraudSignalsEngine • unifiedSearchService • notificationHub • disputeDeskEngine
        │
        ▼
[Single Cloud Firestore + Firebase Storage + Admin SDK Transactions]
  Core (16) + Performance (13) + Additive Collections (Existing Rules Already Drafted/Reconciled)
```

---

## 3. Existing vs. Proposed Collection Mapping (Additive Only)

| Domain | Reuse Existing / Drafted Collection | New Additive Collection(s) (If Approved) |
| :--- | :--- | :--- |
| Identity & Multi-Role | `users`, `users/{uid}/public`, `users/{uid}/private`, `user_roles` | None (reuse existing) |
| Newsroom & Media | `news`, `categories`, `subcategories`, `comments`, `assignments`, `advertisements`, `activity_logs` | `news_translations`, `news_revisions`, `ai_newsroom_jobs` |
| Geography & Directory | `countries`, `states`, `districts`, `talukas`, `cities`, `villages`, `directory_slots`, `vacancy_applications` | `divisions`, `wards`, `opportunity_centers` |
| Freelance Marketplace | `freelance_gigs`, `freelance_proposals`, `freelance_contracts`, `freelance_disputes`, `freelance_profiles` | None (migrate existing JSON engine here) |
| Four-Way Separated Ledgers | `performance_*`, `trust_score_*`, `leaderboard_*`, `reward_*`, `earnings_records`, `earnings_transactions`, `earnings_disputes`, `earnings_audit_logs` | None (`earning_wallets` stays disabled!) |
| Business Growth Engine | `business_profiles`, `business_profiles/{id}/services`, `business_inquiries`, `business_reviews`, `business_verification_requests`, `vigyapan_campaigns`, `vigyapan_rate_cards` | `business_products`, `business_offers` |
| Farmer Digital Market | Reuse `business_profiles` (`businessType: 'farmer_producer' | 'fpo'`) | `farmer_profiles`, `farm_products`, `market_price_snapshots`, `agri_service_requests` |
| Skills & Training | `skill_courses`, `skill_courses/{id}/modules`, `skill_enrollments`, `skill_certificates` | None (rules already exist in `firestore.rules`) |
| Intelligence & AI Risk | Read aggregates from above collections | `opportunity_aggregates`, `fraud_risk_flags` |
| Search, Notify & Disputes | `notifications`, `performance_disputes`, `earnings_disputes`, `freelance_disputes` | `search_index_docs`, `notification_preferences`, `support_disputes` |

---

## 4. Non-Negotiable Platform Principles

1. **No Guaranteed Income / No Recruitment Commissions:** All partner/user incentives derive solely from verified services, legitimate completed work, or collected revenue. Zero downline/MLM structures.
2. **Four-Way Financial Separation:** Performance Points ≠ Trust Score ≠ Earnings Ledger ≠ External Payment Settlements. No escrow or stored-value wallet without legal & payment-provider approval.
3. **Human-in-the-Loop AI:** AI assists newsroom, recommendations, and fraud flags — AI never auto-publishes news, never auto-suspends accounts, and never confiscates earnings.
4. **Regional ABAC & Least Privilege:** State/District/Block/Ward coordinators strictly access assigned geography only.
5. **Preserve Legacy Functionality:** Zero destructive changes to existing portal pages, user UIDs, news archives, reporter hierarchy, or franchise records.

---

## 5. High-Level Technical Stack Decisions

- **No Premature Microservices:** Keep modular TypeScript engines inside Express 5 (`server/`) + Vite React SPA until Cloud Run horizontal load justifies splitting workers.
- **Background Jobs:** Use Cloud Tasks / Cloud Scheduler + idempotent Express worker endpoints (or approved Cloud Functions) for monthly leaderboard snapshots, opportunity aggregation, sitemap regeneration, and notification fan-out.
- **AI Gateway:** Route all AI calls strictly server-side via `/api/ai/*` (never expose API keys to client); requires explicit approval and env secret setup before activation.
