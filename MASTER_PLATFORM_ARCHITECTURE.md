# MASTER PLATFORM ARCHITECTURE — Vartenora Integrated Ecosystem

> **Phase:** Phase 1 — Master Architecture & Platform Integration (Planning Only)  
> **Date:** 2026-12-30  
> **Mode:** Strict Read-Only on Source Code, Firebase Config, Security Rules, Indexes & Live Data  
> **Core Principle:** Additive evolution of the existing **Vartenora News** portal (`vartenora-news`) — zero rewrite, zero duplicate apps, zero regression to existing users, news, reporter hierarchy, franchise structure, Vigyapan, or dashboards.

---

## 1. Executive Summary & Current Verified Reality

Vartenora News is already far beyond a simple news portal. A direct inspection of the live codebase (2026-12-30) shows:

- **Frontend:** React 18 + TypeScript + Vite 5 + Tailwind CSS v4 SPA (`src/App.tsx`, 21 view pages under `src/components/views/`, 17 component directories, 20 services, 19 type modules, PWA service worker `public/sw.js` at `vartenora-shell-v5`).
- **Backend:** Express 5 (`server.ts`) hosting **124 routes** across 10 `/api/*` domains plus `/sitemap.xml` and `/news-sitemap.xml`, backed by 5 domain engines under `server/` (`authorizationEngine.ts`, `marketplaceEngine.ts`, `earningsLedgerEngine.ts`, `ecosystemEngine.ts`, `firebaseAuthMiddleware.ts`).
- **Automated Verification (Current Baseline):** `tsc --noEmit` PASS, production Vite build PASS, **`npm run test:all` = 12 suites, 77/77 tests PASS (0 fail)**. `npm run test:emulators` exists in `package.json` but is **blocked in this container** (no Java runtime installed).
- **Critical Gap (Why Integration Planning Matters):** The codebase operates across **three disconnected persistence layers**:
  1. **Firebase SDK (Configured with placeholder defaults in `src/config/firebase.ts`):** `firestore.rules` (907+ lines) and `storage.rules` (227 lines) are already authored, with 22 composite indexes in `firestore.indexes.json`, but **no `.env` / `.firebaserc` / live Firebase credentials** are connected in this workspace.
  2. **Express Local JSON Ledgers (`data/*.json`):** 9 server-side JSON files (`performance_ledger.json`, `trust_ledger.json`, `leaderboard_ledger.json`, `rewards_ledger.json`, `careers_ledger.json`, `authz_ledger.json`, `marketplace_ledger.json`, `earnings_ledger.json`, `ecosystem_ledger.json`). Currently `data/` does not exist until written at runtime — ephemeral on container restarts.
  3. **Browser `localStorage`:** `vigyapanService.ts`, `networkDirectoryService.ts`, `entrepreneurData.ts`, and dual-mode fallbacks for news, comments, notifications, settings, and activity logs.

---

## 2. Existing Project Assessment & 8-Prompt Audit Delta (vs. 2026-12-29 Audit)

Previous audits (`PROJECT_IMPLEMENTATION_STATUS.md`, `FEATURE_COMPLETION_MATRIX.md`, `PHASE2_APPROVAL_CHECKLIST.md`) were captured before major recent implementations. The table below reconciles what **was** documented against **what actually exists in code today**:

| Historical Prompt / Area | Status Today (Verified 2026-12-30) | Existing Implementation (Reuse Directly) | Remaining Gap to Production |
| :--- | :--- | :--- | :--- |
| **1. Firebase Schema Design** | **Partial (Rules & Indexes Authored)** | `src/services/firestoreCollections.ts` (29 keys), `firestore.rules` (60+ `match` blocks), `storage.rules` (16 `match` blocks), `firestore.indexes.json` (22 indexes), `firebase-blueprint.json` | Live project ownership/credentials (`VITE_FIREBASE_*`), emulator run (Java), migrating server JSON engines to Firestore |
| **2. Multi-Role Firebase Auth (17 Roles)** | **Working (Dev/JSON)** | `src/types/multiRole.ts`, `server/authorizationEngine.ts`, `server/firebaseAuthMiddleware.ts`, 8 `/api/auth/*` routes, `AccountRightsPanel.tsx`, `test:auth` (4/4), `test:multirole` (8/8), **zero hardcoded staff passwords in `src/`** (verified by grep & `test:rules-static`) | Live Firebase ID token verification & Custom Claims sync (`ENABLE_CUSTOM_CLAIMS` / IAM Admin SDK) |
| **3. Freelance Work Marketplace** | **Working (Dev/JSON)** | `server/marketplaceEngine.ts`, 19 `/api/marketplace/*` routes, `FreelanceMarketplacePage.tsx`, `WorkDetailModal.tsx`, `marketplaceApiClient.ts`, `test:marketplace` (5/5) | Firestore transactional persistence & Firebase Storage binary deliverable uploads |
| **4. Error Recovery & Continuity** | **Resolved** | All 8 `src/data/*.ts` files intact; `tsc --noEmit` PASS; build PASS | Keep automated regression checks on every phase |
| **5. All-India Hierarchy & Directory** | **Partial (`localStorage` only)** | `src/data/indiaGeography.ts`, `src/data/indiaStates.ts`, `networkDirectoryService.ts`, `NetworkDirectoryPanel.tsx` | Server API + Firestore `directory_slots` & `vacancy_applications`; official LGD Village/Ward codes |
| **6. Points, Trust, Leaderboards, Rewards & Earnings** | **Working (Dev/JSON)** | 60 routes across `/api/performance` (12), `/api/trust` (12), `/api/leaderboards` (8), `/api/rewards` (15), `/api/earnings` (13); `EarningsLedgerPanel.tsx` + `earningsApiClient.ts` **now exist**; 37/37 unit tests PASS | Firestore persistence, scheduled monthly snapshot job (Cloud Scheduler/Functions), live invoice storage |
| **7. Preview Restoration & Hardening** | **Working (Dev)** | Express server runs cleanly; `/api/health`, `/`, `/api/ecosystem/*` return HTTP 200; PWA SW `vartenora-shell-v5` | Production WAF/rate-limiting, code-splitting to shrink main JS bundle |
| **8. Vigyapan / Dynamic 3-Tier Classifieds** | **Working (`localStorage`, Full Lifecycle)** | `vigyapan.ts`, `vigyapanService.ts`, `VigyapanEditModal.tsx`, `VigyapanPanel.tsx`, `AdSlot.tsx`, `ClassifiedsPage.tsx`, `UserPortalPage.tsx` (`ads` tab), `test:vigyapan` (8/8) with pricing clamping & effective-status accounting | Server API + Firestore `vigyapan_campaigns` & `vigyapan_rate_cards`; Storage media uploads; payment gateway reconciliation |
| **9. Ecosystem Expansion (New since 2026-12-29)** | **Working (Dev/JSON)** | `server/ecosystemEngine.ts`, 24 `/api/ecosystem/*` routes, `ecosystemApiClient.ts`, `EcosystemHubPage.tsx` (7 tabs: Search, Businesses, Farmers, Skills, Intelligence, Passport, Disputes), `test:ecosystem` (8/8) | Firestore persistence, real Gemini-powered Newsroom AI (currently rule-based draft assistant), LGD geo enrichment, live mandi feed integration |

### Existing Portal Assets That MUST Be Preserved Unchanged
- Public News Portal (`App.tsx`, `ArticleDetailPage`, `CategoryPage`, `StatePage`, `PhotoGalleryPage`, `VideosPage`, `FinancialMarketsPage`, `SearchPage`, `LegalPolicyPage`).
- Existing 6 role portals (`UserPortalPage`, `ReporterPortalPage`, `CorrespondentPortalPage`, `EditorialPortalPage`, `AdminDashboard`, `SuperAdminConsole`) and `ROLE_PANEL_CONFIGS` / `RBAC_PERMISSION_MATRIX`.
- Vigyapan edit / replace-in-slot / pause / close / renew lifecycle across `AdSlot`, `ClassifiedsPage`, `UserPortalPage`, and `VigyapanPanel`.
- Careers / Future With Us (`FutureWithUsPage`, `CareersAdminPanel`, 7 `/api/careers/*` routes).
- Separation of **Performance Points**, **Trust Score**, **Actual Earnings**, and **Payment Records** (never merged into a single wallet/score).

---

## 3. Unified 14-Module Target Architecture

All 14 modules run inside **one single React SPA + one Express API gateway + one Firebase project** — reusing existing engines instead of introducing duplicate modules.

```mermaid
flowchart TB
  subgraph Client["Unified React 18 SPA (Vite + Tailwind v4 + PWA)"]
    Pub["Public Portal & Smart Search\n(News, State/Category, Markets, Classifieds)"]
    Eco["EcosystemHubPage\n(Business, Farmers, Skills, Intelligence, Passport, Disputes)"]
    Work["FreelanceMarketplacePage\n& EntrepreneurHubPage"]
    Portals["6 Role-Scoped Portals\n(User, Reporter, Bureau, Editorial, Admin, SuperAdmin)"]
  end

  subgraph Gateway["Express 5 API Gateway (server.ts — 124 Existing Routes + Planned Additive Adapters)"]
    AuthMW["firebaseAuthMiddleware\n(verifyIdToken + account status + claimVersion)"]
    AuthZ["authorizationEngine\n(17 Roles + 5-Level Geo Scope)"]
    Engines["Domain Engines\n(marketplace, earnings, ecosystem, performance, trust, leaderboard, rewards, careers)"]
    AI["Planned: AI Newsroom & Fraud Risk Adapter\n(Server-side Gemini via @google/genai, human-approved)"]
    Search["Unified Search & Opportunity Graph Service"]
    Notify["Notification & Digest Fan-out Service"]
  end

  subgraph Data["Single Firebase Project (Target Production Persistence)"]
    FAuth["Firebase Auth\n(Single UID per User)"]
    FS["Cloud Firestore\n(News, Users/Roles, Regional, Marketplace, Ecosystem, Ledgers, Vigyapan, Audit)"]
    ST["Cloud Storage\n(Public Media + Private KYC/Contracts/Invoices/Certs)"]
  end

  Client -->|HTTPS + Bearer ID Token| AuthMW --> AuthZ --> Engines
  AuthZ --> AI
  AuthZ --> Search
  Engines --> Notify
  Engines --> FS
  AuthMW --> FAuth
  Engines --> ST
```

### Module-by-Module Reuse Map (Zero Duplication)

| # | Target Module | Reuse Existing Module(s) | New Additive Layer Required |
| :- | :--- | :--- | :--- |
| 1 | **News and Media Network** | `newsService.ts`, `ArticleDetailPage`, `CategoryPage`, `StatePage`, `PhotoGalleryPage`, `VideosPage`, `assignmentService.ts`, `commentService.ts`, `advertisementService.ts`, `vigyapanService.ts` | Firestore adapter for `vigyapan_campaigns` & `vigyapan_rate_cards`; `NewsArticle ↔ NewsDocument` field adapter; editorial revision history |
| 2 | **Freelance Marketplace** | `server/marketplaceEngine.ts`, `marketplaceApiClient.ts`, `FreelanceMarketplacePage.tsx`, `WorkDetailModal.tsx` | Swap JSON persistence to Firestore repository; wire deliverable uploads to Firebase Storage (`/private/contracts/{contractId}/...`) |
| 3 | **National Opportunity Intelligence** | `ecosystemEngine.ts` (`/api/ecosystem/intelligence`), `EcosystemHubPage` (`intelligence` tab), `SuperAdminConsole` analytics | Live aggregation from Firestore collections (suppressing cells with `sampleSize < 5`), date/source provenance badges, regional drill-down (State → District → Block → Village/Ward) |
| 4 | **AI Newsroom** | `ecosystemEngine.ts` (`POST /api/ecosystem/newsroom-assist`), `EditorialPortalPage`, `ReporterPortalPage`, `CorrespondentPortalPage` | Server-side Gemini proxy (`@google/genai`) with **mandatory human editorial approval**, Hindi/English/multilingual translation, transcription metadata, duplicate detection, source-flagging |
| 5 | **Verified Reputation Passport** | `ecosystemEngine.ts` (`GET/PUT /api/ecosystem/passport/*`), `EcosystemHubPage` (`passport` tab), `trustScoreRecords`, `skillCertificates` | Downloadable PDF/print passport view, privacy visibility matrix, verified work history projection (zero KYC/private contact/earnings leak) |
| 6 | **Business Growth Engine** | `ecosystemEngine.ts` (`/api/ecosystem/businesses*`), `EcosystemHubPage` (`businesses` tab), `vigyapanService.ts` | Dedicated business micro-site route, product/service image upload to `/media/business/{bizId}/`, direct ad promotion bridge into Vigyapan |
| 7 | **Farmer Digital Market** | `ecosystemEngine.ts` (`/api/ecosystem/farmers/*`), `EcosystemHubPage` (`farmers` tab) | Verified FPO/SHG tagging, agri-service matching (packaging, transport, digital marketing), external mandi price source metadata + timestamps |
| 8 | **Village/Ward Opportunity Network** | `EntrepreneurHubPage.tsx`, `NetworkDirectoryPanel.tsx`, `networkDirectoryService.ts`, `indiaGeography.ts` | Move `directory_slots` & `vacancy_applications` off `localStorage` into Express API + Firestore; add service-request desk flow for `village_opportunity_partner` & `ward_coordinator` |
| 9 | **AI Fraud Prevention and Trust** | `trustScoreEngine` (`/api/trust/*`), `earningsLedgerEngine` guards, `authorizationEngine` audit trail, `ecosystemEngine` disputes | Server-side risk-signal evaluator (duplicate listings, self-review, payment-credential regex, velocity spikes, unverified claims) feeding human review queue — never auto-banning silently |
| 10 | **Multilingual Platform** | `LanguageContext.tsx`, `src/data/languages.ts`, `src/data/translations.ts`, `src/data/authTranslations.ts` | Standardize i18n key namespaces for Marketplace, Ecosystem, Earnings, and Vigyapan; add user `preferredLanguage` sync across API/notifications |
| 11 | **Smart Search** | `SearchPage.tsx`, `GET /api/ecosystem/search`, `EcosystemHubPage` (`search` tab) | Unified cross-module search index (News + Classifieds + Jobs + Businesses + Farmers + Courses + Public Passports + Locations) with geo/language/category facets and privacy filtering |
| 12 | **Notification Center** | `notificationService.ts`, `/api/rewards/notifications/*`, `careersEngine` Resend integration | Single unified `/notifications` feed + inbox UI drawer spanning Editorial, Marketplace, Vigyapan, Earnings, Roles, Disputes, and Certificates; opt-in email/push digest |
| 13 | **Analytics and Finance** | `server/earningsLedgerEngine.ts`, `EarningsLedgerPanel.tsx`, `SuperAdminConsole.tsx`, `vigyapanService.ts` summary, `/api/analytics/*` | Single repository-backed financial reconciliation view unifying Marketplace settlements, Vigyapan invoices/commissions, and GST/TDS summaries — strictly separated from Points & Trust |
| 14 | **National Administration** | `SuperAdminConsole.tsx`, `AdminDashboard.tsx`, `rolePermissions.ts`, `server/authorizationEngine.ts`, `CareersAdminPanel.tsx` | Unified multi-role approval queue, regional scope inspector, cross-module dispute escalation desk, immutable security audit log viewer, feature-flag toggles |

---

## 4. Architectural Principles & Non-Negotiable Invariants

1. **Zero MLM / Zero Guaranteed Income:** Every commission/earning ties strictly to verified work, products, services, or ad sales — never recruitment, referrals, or downline creation.
2. **4-Way Metric Isolation:** Performance Points, Trust Score, Actual Earnings (`earning_ledgers`), and Payment Records (`payment_records`) live in separate collections, APIs, and UI cards.
3. **Single Source of Truth for Auth:** Firebase Auth UID is the immutable anchor. Zero duplicate user tables, zero client-side role elevation, zero plaintext passwords.
4. **Human-in-the-Loop AI:** AI Newsroom and AI Fraud Prevention assist humans; they **never** autonomously publish news, verify KYC, suspend accounts, or settle payouts.
5. **Regional Least Privilege:** Users hold only the narrowest `GeoAssignmentScope` required for their role. Reading public content requires no regional admin scope.
6. **Repository Pattern for Zero-Downtime Cutover:** Every Express engine adopts a `StateRepository` interface (`JsonFileRepository` today → `FirestoreRepository` after Phase 2/3 approval) so business logic and all 77 unit tests remain untouched during database migration.
7. **Privacy & Aggregation Thresholds:** Public intelligence cells suppress counts below `sampleSize >= 5`. Private KYC, contracts, resumes, invoices, and disciplinary records are strictly excluded from public search, passports, and analytics.

---

## 5. Planned Technology Stack Alignment

| Layer | Existing Stack (Keep) | Planned Production Addition |
| :--- | :--- | :--- |
| Frontend | React 18, TypeScript, Vite 5, Tailwind CSS v4, Lucide Icons, PWA SW | Route-level code splitting (`React.lazy`) to reduce initial bundle size |
| API Server | Node.js + Express 5 (`tsx server.ts`) | Repository abstraction + structured request logging + rate limiting middleware |
| Authentication | Firebase Auth SDK + `firebaseAuthMiddleware.ts` | Live `verifyIdToken` + Custom Claims sync via least-privilege Admin SDK |
| Database | Cloud Firestore (rules/indexes ready) + JSON dev fallback | Full Firestore persistence + atomic transactions for ledgers/locks |
| Storage | Firebase Storage (rules ready) | Signed/scoped uploads for deliverables, business media, KYC, invoices |
| AI Services | Rule-based `newsroom-assist` | Server-side Gemini API (`@google/genai`) with `MAJOR_CAPABILITY_SERVER_SIDE_GEMINI_API` |
| Email / Alerts | Optional Resend (`RESEND_API_KEY`) | Unified notification fan-out (in-app + optional email) |
| Testing | Node native `tsx --test` (12 suites, 77 tests) | Firebase Emulator Suite (requires Java in CI/local env) + Playwright E2E |

---

## 6. Cross-Document Index (Phase 1 Deliverables)

- `UNIFIED_USER_IDENTITY_PLAN.md` — Single UID, 17-role + 6-legacy role bridge, multi-role workflows, privacy split.
- `REGIONAL_ARCHITECTURE_PLAN.md` — 5/6-level India hierarchy, role-to-geo scoping, LGD alignment.
- `OPPORTUNITY_GRAPH_DESIGN.md` — Nodes, edges, ethical recommendation scoring, anti-bias & anti-fabrication rules.
- `CROSS_MODULE_INTEGRATION_PLAN.md` — Concrete event/data flows connecting News, Freelance, Business, Farmer, Village, Vigyapan, and Finance.
- `MASTER_DATABASE_INTEGRATION_PLAN.md` — Mapping all 9 JSON ledgers + `localStorage` stores → existing & additive Firestore collections + Storage paths.
- `MASTER_API_ARCHITECTURE.md` — Inventory of all 124 existing endpoints + planned additive endpoints, auth tiers, pagination, idempotency.
- `MASTER_SECURITY_ARCHITECTURE.md` — Threat model, RBAC/ABAC enforcement, Firestore/Storage rule review, AI safety, compliance.
- `MASTER_DEVELOPMENT_ROADMAP.md` — Phased dependency order, rollback gates, success metrics, and **Phase 1 Approval Checklist**.
