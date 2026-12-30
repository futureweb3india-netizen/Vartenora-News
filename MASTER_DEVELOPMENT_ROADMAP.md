# MASTER DEVELOPMENT ROADMAP — Safe Phased Execution & Approval Checklist

> **Phase:** Phase 1 — Master Architecture & Planning (Complete — **Zero source code, rules, indexes, configs, or DB records modified**)  
> **Guiding Rule:** Every subsequent phase unlocks behind explicit approval, preserves 100% of existing working features, and passes `npm run lint`, `npm run build`, and `npm run test:all` (plus Firebase Emulator tests once Java/CI is ready).

---

## 1. Current Baseline Snapshot (Verified 2026-12-30)

- **TypeScript (`tsc --noEmit`):** PASS (0 errors)
- **Production Vite Build (`npm run build`):** PASS
- **Automated Tests (`npm run test:all`):** **12 suites, 77 / 77 PASS (0 fail)**
  - `test:points` 9/9 · `test:trust` 7/7 · `test:leaderboards` 8/8 · `test:rewards` 5/5 · `test:auth` 4/4 · `test:multirole` 8/8 · `test:marketplace` 5/5 · `test:earnings` 8/8 · `test:ecosystem` 8/8 · `test:vigyapan` 8/8 · `test:rbac` 1/1 · `test:rules-static` 6/6
- **Live Express Server (124 routes):** HTTP 200 on `/`, `/api/health`, `/api/ecosystem/search`, `/api/ecosystem/intelligence`, `/api/ecosystem/courses`
- **Known Environment Limit:** `npm run test:emulators` cannot execute in this container because **Java is not installed**.

---

## 2. Dependency-Ordered Future Implementation Phases

```mermaid
flowchart LR
  P1["Phase 1 (DONE)\nMaster Architecture\n& 9 Plan Docs"] --> P2["Phase 2\nFirebase Foundation,\nRepo Layer & Emulators"]
  P2 --> P3["Phase 3\nRead-Only Data Audit\n& Safe Migration"]
  P3 --> P4["Phase 4\nVigyapan, Directory\n& Notifications APIs"]
  P4 --> P5["Phase 5\nEcosystem Cutover &\nOpportunity Graph v1"]
  P5 --> P6["Phase 6\nAI Newsroom (Gemini)\n& Multilingual Polish"]
  P6 --> P7["Phase 7\nAI Fraud Signals &\nUnified Admin Desk"]
  P7 --> P8["Phase 8\nPerformance, SEO,\nE2E & Production Launch"]
```

| Phase | Scope (Reusing Existing Code) | Key Dependencies | Verification Gate | Rollback Strategy |
| :--- | :--- | :--- | :--- | :--- |
| **Phase 2: Firebase Foundation & Repo Layer** | Confirm Firebase project ownership & IAM; add `VITE_FIREBASE_*` env setup; add `StateRepository` abstraction (`Json` ↔ `Firestore`); wire live `verifyIdToken` in `firebaseAuthMiddleware.ts`; harden `firestore.rules` (add 8 additive collection rules) & `storage.rules` (owner check on classifieds/business media); run `test:emulators` in Java/CI env | Owner confirms Firebase project ownership + env vars + Java/CI for emulator | `test:all` + `test:emulators` green; zero live deploy yet | Keep `DB_BACKEND=json` default flag |
| **Phase 3: Legacy Data Audit & Safe Migration** | Generate refreshed read-only `LEGACY_DATA_MIGRATION_REPORT.md`; export backups; dry-run idempotent backfill (`users` → `user_roles`, preserving exact `admin` vs `super_admin` authority & UIDs); seed `countries`/`states`/`divisions`/`districts` reference collections | Phase 2 passed + **explicit owner approval for migration** | Dry-run counts & paise totals match 100% | Instant restore from pre-migration backup snapshot; JSON fallback intact |
| **Phase 4: Vigyapan, Directory & Unified Notifications** | Replace `localStorage` in `vigyapanService.ts` and `networkDirectoryService.ts` with `/api/vigyapan/*` & `/api/directory/*` backed by Firestore + Storage media uploads; link approved Vigyapan commissions to `earningsLedgerEngine` via idempotency keys; deploy unified `/api/notifications/*` inbox drawer | Phase 3 live Firestore ready | Vigyapan lifecycle + directory + notification tests green; cross-device persistence verified | Feature flags fall back per module cleanly |
| **Phase 5: Ecosystem Firestore Cutover & Opportunity Graph v1** | Move `marketplaceEngine`, `earningsLedgerEngine`, `performance`, `trust`, `leaderboards`, `rewards`, `careers`, and `ecosystemEngine` onto `FirestoreRepository`; add `server/opportunityGraphEngine.ts` with explainable reason tags, user preference feedback, and `sampleSize >= 5` suppression; add Farmer media upload path & downloadable Passport view | Phase 4 complete | All 77+ unit tests + Firestore integration tests pass | Per-engine `DB_BACKEND` toggle |
| **Phase 6: AI Newsroom (Gemini) & Multilingual Expansion** | Upgrade `POST /api/ecosystem/newsroom-assist` to server-side Gemini (`@google/genai`) with headlines, summary, Hindi-English/regional translation, grammar fix, duplicate detection, unverified-claim flags, and transcription support (`ai_newsroom_revisions`); enforce `requiresHumanApproval: true`; expand i18n namespaces | `GEMINI_API_KEY` configured server-side; Phase 5 stable | Editorial human-approval gate tests; zero client API key leak | Automatic graceful fallback to rule-based assist if API unavailable |
| **Phase 7: AI Fraud Signals & Unified National Admin Desk** | Add server-side behavioral fraud risk evaluator (`fraud_risk_signals`) feeding human triage queue; add Multi-Role Approval Queue tab + regional scope inspector + unified dispute desk + immutable audit viewer inside `SuperAdminConsole` / `AdminDashboard`; preserve exact 6-panel authority separation | Phase 6 complete | Negative authorization & self-dealing tests pass | Evaluator runs in `observe_only` mode before enabling payout holds |
| **Phase 8: Bundle Optimization, SEO, E2E & Production Launch** | Route-level code splitting (`React.lazy`) to shrink initial JS bundle; Playwright E2E covering all 6 portals + public/ecosystem flows; rate-limiting & WAF hardening; sitemap expansion for verified businesses & courses; staged production deploy + monitoring | All prior phases green + **explicit production deploy approval** | Full E2E + load test + emulator security gate + backup verified | Blue/green rollback on Cloud Run + Firestore point-in-time recovery |

---

## 3. Non-Negotiable Safety & Preservation Rules Across All Phases

1. **Never delete or break** existing `users` UIDs, news articles, reporter/bureau/editorial hierarchy, franchise structure, Vigyapan slot replacement/close/edit flows, or any of the 6 role portals.
2. **Never merge** Performance Points, Trust Score, Actual Earnings (`earning_ledgers`), or Payment Records (`payment_records`).
3. **Never introduce** MLM/downline/recruitment-only commissions or guaranteed income promises.
4. **Never deploy rules/indexes/migrations/production builds** without explicit written approval from the project owner.
5. **Never run Phase 4+ against real users** until `test:emulators` has passed in a Java-enabled environment.

---

## 4. Phase 1 Deliverables Index

1. `MASTER_PLATFORM_ARCHITECTURE.md`
2. `UNIFIED_USER_IDENTITY_PLAN.md`
3. `REGIONAL_ARCHITECTURE_PLAN.md`
4. `OPPORTUNITY_GRAPH_DESIGN.md`
5. `CROSS_MODULE_INTEGRATION_PLAN.md`
6. `MASTER_DATABASE_INTEGRATION_PLAN.md`
7. `MASTER_API_ARCHITECTURE.md`
8. `MASTER_SECURITY_ARCHITECTURE.md`
9. `MASTER_DEVELOPMENT_ROADMAP.md` *(this document)*

---

## 5. Phase 1 Approval Checklist (Action Required Before Phase 2 Begins)

Please review and confirm each item before I modify any source code, rules, configs, or database records:

- [ ] **1. Architecture Approval:** Do you approve the unified 14-module architecture (reusing all existing engines, 124 Express routes, 6 role portals, and Vigyapan lifecycle with zero rewrite)?
- [ ] **2. Identity & Role Bridge Confirmation:** Do you confirm preserving exact 6-panel authority separation (`admin` vs `super_admin`) while adding the 17-role multi-role layer on single Firebase Auth UIDs?
- [ ] **3. Regional Hierarchy Confirmation:** Do you approve the standardized `IN → State → District → Block/Taluka → Village/Ward` model with `sampleSize >= 5` suppression on public analytics?
- [ ] **4. Database & Storage Confirmation:** Do you confirm keeping **Cloud Firestore + Firebase Storage** as the single target database and adding only the 8 non-duplicate collections (`farmer_products`, `farmer_service_requests`, `reputation_passports`, `ecosystem_disputes`, `opportunity_aggregates`, `ai_newsroom_revisions`, `fraud_risk_signals`, `domain_event_outbox`)?
- [ ] **5. Firebase Project Ownership & Credentials:** Is your live Firebase project owner-managed (where you can provide/configure `VITE_FIREBASE_*`, IAM Admin SDK access, and run backups)?
- [ ] **6. AI Newsroom Key & Policy:** Do you approve keeping AI Newsroom strictly **human-approved** (`requiresHumanApproval: true`) via server-side Gemini API proxy in Phase 6?
- [ ] **7. Phase 2 Kickoff Permission:** May I proceed to **Phase 2 (Local Repository Layer, Rules Hardening & Emulator Prep — NO live deployment or data migration yet)**?
