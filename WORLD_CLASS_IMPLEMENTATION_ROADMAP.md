# World-Class Implementation Roadmap & Approval Checklist

**Date:** 2026-12-29 | **Status:** Planning Only — **Awaiting Explicit User Approval Before Implementation**

---

## 1. Strategic Sequencing Overview

| Phase | Goal | Modules Included | Estimated Complexity |
| :--- | :--- | :--- | :---: |
| **Phase 0: Cloud Foundation & Safety Gate** *(MUST be first)* | Move off placeholder Firebase & ephemeral `data/*.json` files; verify security rules live in emulator | Firebase project ownership/env vars, Firestore repos for existing 8 engines + `vigyapan` + `directory_slots` + `civic_issues`, Java emulator CI pass (11/11), `PERFORMANCE_SESSION_SECRET` | **High** |
| **Phase 1: Core Pilot Polish & Performance** | Make existing portal + marketplace + earnings genuinely fast, accessible, SEO-ready, and pilot-worthy | Mobile bundle splitting & WebP compression (21 MB → ~2 MB), safe PWA manifest/SW, WCAG 2.1 AA fixes, `noindex` on private routes, real `ads.txt`, unified in-app notifications, deterministic scam/duplicate rules | **Medium** |
| **Phase 2: Highest-Value Ecosystem Expansion (Initial Pilot)** | Activate core revenue & employment loop for 1–2 pilot states / 2–3 districts | **Module 3** (Verified Reputation Passport), **Module 4** (Local Business Digital Growth Engine + real Vigyapan checkout prep), **Module 9** (Stage 1 Unified Search), **Module 15** (Unified Dispute Console), **Module 2** (AI Newsroom Assistant MVP: headlines/proofread/similarity/Hi↔En drafts) | **High** |
| **Phase 3: Rural, Agriculture & Intelligence Expansion** | Connect villages, farmers, and regional intelligence once Phase 2 pilot validates workflows | **Module 5** (Farmer Digital Market), **Module 6** (Full Village/Ward Opportunity Centers), **Module 1** (National Opportunity Intelligence), **Module 7** (AI Fraud Signals), **Skills/Training Courses & Certificates** | **High** |
| **Phase 4: National Scale & Full Multilingual Rollout** | Scale across all 11 Indian languages and high traffic | **Module 8** (Waves 2–3: mr, gu, bn, pa, ta, te, kn, ml, or), **Module 9** (Stage 2 Typesense/Meilisearch if needed), **Module 11** (Licensed Payment Provider integration post-legal approval), SSR/Prerender if SEO traffic requires | **High** |

---

## 2. Existing Modules to Reuse (Zero Rebuilds)

- Auth & 17-role engine: `src/context/AuthContext.tsx`, `server/authorizationEngine.ts`, `server/firebaseAuthMiddleware.ts`
- Newsroom & editorial portals: `ReporterPortalPage`, `CorrespondentPortalPage`, `EditorialPortalPage`, `AdminDashboard`, `SuperAdminConsole`, `ArticleDetailPage`
- Freelance Marketplace: `server/marketplaceEngine.ts` (19 routes, 17 categories, 12 states) + `FreelanceMarketplacePage`
- Four-way separated engines: `earningsLedgerEngine` (+ new `EarningsLedgerPanel`), `pointsEngine`, `trustScoreEngine`, `leaderboardEngine`, `rewardsEngine`
- Vigyapan 3-tier classifieds: `src/types/vigyapan.ts`, `VigyapanAdCard`, `ClassifiedsPage`, `VigyapanPanel`
- Geography & Language registries: `src/data/indiaGeography.ts` (36 States/UTs, 141 Divisions, 786 Districts), `src/data/languages.ts` (28 languages)
- Reconciled security rules: `firestore.rules`, `storage.rules` (`test:rules-static` 6/6 PASS)

---

## 3. Database Changes Summary (Additive Only)

- **No destructive changes** to any existing 29 collection keys.
- **Phase 0:** Activate real Cloud Firestore persistence for already-drafted collections (`user_roles`, `freelance_*`, `earnings_*`, `vigyapan_*`, `directory_slots`, `vacancy_applications`, `civic_issues`, `performance_*`).
- **Phase 2:** Add `news_revisions`, `news_translations`, `ai_newsroom_jobs`, `business_products`, `business_offers`, `search_index_docs`, `notification_preferences`, `support_disputes`, `users/{uid}/public/passport`.
- **Phase 3:** Add `farmer_profiles`, `farm_products`, `agri_service_requests`, `market_price_snapshots`, `opportunity_centers`, `opportunity_aggregates`, `fraud_risk_flags`, `consent_logs`.

---

## 4. Security Risks & Mitigations

| Risk | Mitigation |
| :--- | :--- |
| Deploying rules without running emulator tests | Require JDK 21 in CI and 11/11 pass on `npm run test:emulators` before live deploy |
| Ephemeral data loss if backend runs on `data/*.json` | Complete Phase 0 Firestore repository migration prior to pilot user onboarding |
| AI hallucination / auto-publish harm | Enforce human `editor` approval gate + server-only `GEMINI_API_KEY` + quota logs |
| Legal/regulatory exposure (escrow/MLM/DPDP) | Keep `earning_wallets` disabled; prohibit recruitment commissions; complete legal review before live payment gateway |
| Private data leakage via PWA cache or search index | Strict Network-Only SW rules; exclude all PII/T2/T3 fields from `search_index_docs` |

---

## 5. Testing & Operational Requirements

- **Automated Testing:** Keep `npm run test:all` (61/61 PASS) green on every change; add Express HTTP integration tests (98 routes), Playwright E2E smoke suite (auth, news, Vigyapan, marketplace, earnings, business), and `npm run test:emulators` (11 tests).
- **Observability & Backups:** Structured cloud logging, uptime alerts, Secret Manager, Firestore daily GCS exports + PITR (7-day), quarterly restore drills.

---

## 6. Third-Party Services & Estimated Cost Categories *(Enable Only After Approval)*

| Service | Purpose | Cost Category |
| :--- | :--- | :--- |
| **Firebase (Auth, Firestore, Storage)** | Core database, identity, media | Pay-as-you-go (Free tier covers early pilot; grows with reads/writes/storage) |
| **Cloud Run + Scheduler/Tasks** | Express API & background rollups | Low pilot cost; scales with traffic |
| **Gemini API** *(Server-side proxy)* | AI Newsroom, recommendations, fraud summaries | Usage-based per token (cap with daily per-user quotas) |
| **Resend** (`RESEND_API_KEY`) | Transactional email (careers, notifications) | Free tier for low volume; paid monthly tiers at scale |
| **Licensed Payment Gateway** (Razorpay / Cashfree) | Verified ad bookings & approved marketplace settlements | Transaction fee % (requires KYC & legal review) |
| **Typesense / Meilisearch** *(Phase 4 optional)* | Dedicated geo/typo-tolerant search | Low self-hosted or managed monthly tier — **delay until Firestore search limits hit** |

---

## 7. Pilot Scope vs. Explicitly Delayed Features

- **RECOMMENDED INITIAL PILOT (2–3 Districts, Hindi + English):**
  Existing News Portal + Hardened Auth + Freelance Marketplace + Earnings Ledger (tracking only) + 3-Tier Vigyapan (Firestore-backed) + Business Directory MVP + Verified Passport MVP + Unified Search Stage 1 + AI Newsroom Text Assist (headlines/proofread/Hi↔En draft).
- **DELAY UNTIL AFTER PILOT VALIDATES DEMAND:**
  Escrow/stored-value wallets (pending legal approval), automated payout transfers, full 11-language translation rollout, dedicated Typesense/Meilisearch cluster, video adaptive HLS transcoding pipeline, AI audio/video bulk transcription, predictive ML fraud scoring.

---

## 8. Production Release Criteria

- [ ] Official Firebase project ownership, billing, IAM, and Secret Manager confirmed.
- [ ] Zero ephemeral `data/*.json` writes on backend; live Firestore transactions active.
- [ ] **11/11** Firebase Emulator security tests + **61+/61+** unit/static tests + E2E smoke tests passing.
- [ ] Backup/PITR enabled and 1 restore drill verified.
- [ ] Legal review cleared for DPDP privacy policy, Grievance Officer, fee disclosures, and no-escrow terms.
- [ ] Bundle & image optimization complete (`< 300 KB` gzipped entry JS, WebP assets) + Lighthouse Accessibility >= 90.
- [ ] Real `ads.txt` publisher ID and `noindex` tags on private routes verified.

---

## 9. Approval Checklist — What Should Be Implemented First?

Please confirm which items you approve to begin next:

- [ ] **Approve Phase 0A:** Link/configure real Firebase project credentials & Secret Manager (`PERFORMANCE_SESSION_SECRET`, optional `RESEND_API_KEY`) and enable Firestore PITR/backups.
- [ ] **Approve Phase 0B:** Migrate existing JSON flat-file engines (`marketplace`, `earnings`, `performance`, `trust`, `leaderboards`, `rewards`, `auth`, `careers`) + `vigyapanService` + `networkDirectoryService` + `EntrepreneurHubPage` onto live Cloud Firestore.
- [ ] **Approve Phase 0C:** Run the 11 Firebase Emulator security tests in a Java-enabled environment before deploying `firestore.rules` & `storage.rules`.
- [ ] **Approve Phase 1B:** Optimize bundle splitting + WebP image compression + safe PWA manifest + `noindex` private routes + WCAG polish.
- [ ] **Approve Phase 2 Pilot:** Build **Business Growth Engine MVP**, **Verified Reputation Passport MVP**, **Stage 1 Unified Search**, **Unified Dispute Console**, and **AI Newsroom Assistant MVP** (confirm Gemini API server-side activation if desired).
