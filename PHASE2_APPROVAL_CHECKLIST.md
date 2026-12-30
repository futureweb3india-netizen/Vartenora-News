# PHASE 2 — APPROVAL CHECKLIST & NEXT-PHASE HANDOFF

> **Status:** Phase 2 Planning Complete — **Zero code, rules, indexes, configs, or live Firebase data modified.**

---

## 1. Deliverables Produced in Phase 2 (Planning Only)

1. `PHASE2_FIREBASE_ARCHITECTURE.md` — Existing project preservation, ADC Admin SDK model, Email/Password UID stability, 4-way ledger isolation, non-recruitment invariants, modular extension map.
2. `PHASE2_SCHEMA_AND_INDEXES_PLAN.md` — Strictly additive Firestore collections (unified live modules + Phase 4 Freelance + Phase 5 Business + Phase 6 Skills + Farmer/Opportunity Center hooks), PII split subcollections, Storage taxonomy, `NewsArticle ↔ NewsDocument` non-breaking bridge, and composite indexes.
3. `PHASE2_RBAC_AND_SECURITY_PLAN.md` — 6 existing roles preserved + additive domain tracks, regional ABAC hierarchy, complete permissions matrix, Phase 1 finding remediations, Eight-Pillar rule design, and Express API trust boundaries.
4. `PHASE2_EMULATOR_TEST_PLAN.md` — Mandatory Firebase Emulator Suite setup, synthetic personas, exhaustive positive/negative test matrix (Auth, Rules, Storage, Regional, Financial, PII, Indexes), and deployment gate criteria.
5. `PHASE2_APPROVAL_CHECKLIST.md` — This summary, exact future file list, and approvals needed before moving forward.

---

## 2. Exact Files That Would Be Created/Updated ONLY After Your Approval

### Stage A — Phase 2 Foundation & Emulator Setup *(No live Firebase deployment yet)*
- **Create:** `.firebaserc`, `tests/firebase/*` *(emulator test suite)*, `src/services/adapters/newsAdapter.ts`, `server/firebaseAdmin.ts` *(ADC + `verifyIdToken` singleton)*
- **Update:** `.gitignore` *(add `.env`, `.env.*`, `data/`)*, `firebase.json` *(add `emulators` block)*, `package.json` *(add `firebase-admin`, `@firebase/rules-unit-testing`, `@firebase/eslint-plugin-security-rules`)*, `DRAFT_firestore.rules` *(tested in emulator before touching `firestore.rules`)*, `firestore.indexes.json` *(additive only)*, `storage.rules` *(additive private paths)*, `firebase-blueprint.json`, `server.ts` *(replace preview-only token auth with `verifyIdToken`)*, `src/services/userService.ts` *(dev-only gate on demo staff accounts)*, `src/services/firestoreCollections.ts`, `src/types/user.ts`

### Stage B — Phase 3 Legacy Data Assessment & Migration *(Read-only audit FIRST, migration ONLY after your separate approval)*
Inspect and generate **`LEGACY_DATA_MIGRATION_REPORT.md`** covering:
- Existing live Firebase Auth user count & UIDs *(read-only export metadata)*
- Existing live Firestore collection doc counts & field drift
- Existing server JSON ledgers (`data/*.json` if present)
- Existing browser `localStorage` schemas & seed catalogs (`vartenora_articles`, `vigyapan`, `network_directory`, `entrepreneurData`, `DEFAULT_STAFF_ACCOUNTS`)
- Duplicates, conflicting IDs, missing/invalid fields, exact field mappings, dry-run validation script, idempotency keys, backup command, and instant rollback procedure.

### Stage C — Approved Feature Build Phases *(Each behind Emulator + Build gates)*
- **Phase 4:** Freelance Marketplace *(using separated `earning_ledgers` + `payment_records`)*
- **Phase 5:** Verified Business Directory & Local Business Network
- **Phase 6:** Skills, Training & Certificates *(verifiable immutable certificates)*

---

## 3. Decisions Needed Before Any Implementation Begins

Please confirm these 3 items to unlock the next step:
1. **Firebase Project Ownership (Required for Admin SDK IAM):** Is your existing Firebase project a **user-owned Google Cloud/Firebase project** (where you manage billing/IAM and can grant least-privilege `roles/datastore.user` to the runtime service account), or a **Google-hosted Starter Tier project**? *(Note: `verifyIdToken` works on both; server-side Firestore/Auth writes require user-owned IAM.)*
2. **Approve Phase 2 Implementation + Emulator Verification (Local Only):** May I proceed to add the hardened local files (`DRAFT_firestore.rules`, additive `firestore.indexes.json`, `storage.rules` draft, `.gitignore`, `firebase.json` emulators block, `server.ts` `verifyIdToken` middleware, and Emulator test suite) **without deploying anything live**?
3. **Phase 3 Kickoff Timing:** Do you want **Phase 3 Legacy Data Migration Report** generated immediately alongside local Emulator setup (still strictly read-only on production data)?
