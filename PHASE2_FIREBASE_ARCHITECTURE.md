# PHASE 2 — FIREBASE ARCHITECTURE PLAN (Vartenora Integrated Network)

> **Status:** Planning Only — **NO code, Firebase config, rules, indexes, auth settings, or live records were modified.**  
> **Scope:** Preserve the existing Firebase project (`Cloud Firestore` + `Firebase Authentication` + `Firebase Storage`) and design a secure, modular, non-destructive architecture supporting the approved build order:
> **Phase 2 (Architecture/Security Planning) → Phase 3 (Legacy Data Assessment & Approved Migration) → Phase 4 (Freelance Marketplace) → Phase 5 (Verified Business Directory) → Phase 6 (Skills, Training & Certificates)** — extensible for Farmer Network, Village/Ward Opportunity Centers, and Reporter/Franchise expansions.

---

## 1. Existing Firebase Project Preservation & Runtime Topology

### Confirmed Foundation (Preserved Untouched)
- **Database Engine:** **Cloud Firestore** (`firebase/firestore`). No migration to Realtime Database.
- **Identity Provider:** **Firebase Authentication** — Email/Password active and unchanged.
- **Object Storage:** **Firebase Storage** (`firebase/storage`).
- **Application Server:** **Express (`server.ts`)** running alongside Vite in dev and serving production builds on Cloud Run / Node.js.
- **Project Binding:** Keep the **exact existing Firebase project** configured via environment variables (`VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_MESSAGING_SENDER_ID`, `VITE_FIREBASE_APP_ID`). Do **not** create a new project or overwrite existing credentials.

### High-Level Architecture Diagram

```text
┌─────────────────────────────────────────────────────────────────────────┐
│                    React + Vite SPA (Existing Client)                   │
│  News Portal │ Dashboards │ Vigyapan │ Directory │ Careers │ FutureHubs │
│  • Firebase Client SDK (Email/Password Auth, Scoped Firestore Reads)    │
│  • In-memory ID Token attachment (`Authorization: Bearer <idToken>`)    │
│  • ZERO secrets, ZERO service account keys, ZERO authoritative math     │
└───────────────────────────────┬─────────────────────────────────────────┘
                                │
             ┌──────────────────┴──────────────────┐
             ▼                                     ▼
┌────────────────────────────┐      ┌─────────────────────────────────────┐
│ Firebase Platform Services │      │ Express Backend API (`server.ts`)   │
│ • Firebase Auth            │      │ • Firebase Admin SDK (`verifyIdToken`)│
│   (Email/Pass; UID anchor) │      │ • Authoritative RBAC + Geo Checks   │
│ • Cloud Firestore          │◄────►│ • Server-only Writes for:           │
│   (Hardened 8-Pillar Rules)│ (ADC │   - Earnings, Wallets & Payments    │
│ • Firebase Storage         │  if  │   - Performance Points & Rollups    │
│   (Public Media + Private  │ IAM) │   - Trust Score & Penalties         │
│    KYC/Resume/Invoice Path)│      │   - Certificates & KYC Decisions    │
└────────────────────────────┘      │   - Custom Claims & Role Changes    │
                                    │ • Optional Email Gateway (Resend)   │
                                    └─────────────────────────────────────┘
```

---

## 2. Firebase Admin SDK & Credential Security Architecture

### Credential Strategy (Zero Static Keys)
1. **Production (Cloud Run / Google-managed hosting):**
   - Initialize `firebase-admin/app` once (singleton guard: `getApps().length ? getApp() : initializeApp({ projectId })`) using **Application Default Credentials (ADC)**.
   - **Never** generate, download, commit, or embed service account JSON private keys in source files, GitHub, frontend env vars (`VITE_*`), or client bundles.
2. **Local / CI Emulator Testing:**
   - Point Admin SDK strictly to local emulators via `FIRESTORE_EMULATOR_HOST`, `FIREBASE_AUTH_EMULATOR_HOST`, and `FIREBASE_STORAGE_EMULATOR_HOST`.
3. **Important IAM Ownership Verification Gate (Before Phase 2 Implementation):**
   - **Token verification (`verifyIdToken(token)`):** Requires **no IAM role** — works on any Firebase project with just `projectId`.
   - **Server-side Firestore writes, Auth user management (`setCustomUserClaims`, `getUser`), and token revocation (`verifyIdToken(token, true)`):** Require a **user-owned Google Cloud / Firebase project** where the runtime service account is granted **least-privilege IAM roles**:
     - `roles/datastore.user` (Firestore read/write) — never `Owner` or `Editor`
     - `roles/firebaseauth.admin` (only if Custom Claims / Auth user lookup is server-managed; `roles/firebaseauth.viewer` if read-only)
   - *Note:* If the target project is a Google-hosted Starter Tier project without IAM management, confirm whether to upgrade it or keep client-SDK + hardened Security Rules for non-financial operations. We must confirm project ownership before writing IAM-dependent Admin SDK code.
4. **Named Database Guard:**
   - When calling `getFirestore(app, databaseId)` on server or client, explicitly handle the configured database ID if non-default (omit only when using `(default)`).
5. **Auth Middleware Transition Plan for `server.ts`:**
   - **Remove unverified preview token minting in production.** Strictly require `Authorization: Bearer <Firebase ID Token>` verified via `adminAuth.verifyIdToken(token)` on all protected `/api/*` endpoints.
   - Keep an explicit **dev-emulator-only** fallback strictly disabled when `NODE_ENV === 'production'` or when `FIREBASE_AUTH_EMULATOR_HOST` is unset.
   - Because Admin SDK **bypasses Firestore Security Rules**, every Express route using Admin SDK **must** enforce:
     1. Valid verified ID token (`uid`, `email`, `email_verified`)
     2. Active account status (`users/{uid}.status === 'active'`)
     3. Role + domain capability + regional territory check
     4. Strict schema validation, numeric bounds, and idempotency lock check
     5. Immutable audit log entry on state-changing privileged mutations

---

## 3. Authentication Architecture (Preserving Email/Password & UID Stability)

### Current Decision: Email/Password Only (Unchanged)
- Keep existing `signInWithEmailAndPassword`, `createUserWithEmailAndPassword`, `sendPasswordResetEmail`, and `sendEmailVerification` flows untouched.
- **Do NOT enable** Google OAuth, Phone OTP, or Anonymous Auth at this stage.
- Keep `vartenora_force_logged_out` explicit sign-out protection and `AuthModal` routing behavior intact.

### Future-Proof Multi-Provider Design (Zero UID Change Later)
To safely add Google OAuth or Phone OTP later **without** breaking existing accounts or losing data:
1. **Immutable UID Anchor:** Every collection references Firebase Auth `uid` (`users/{uid}`), **never** email or phone as a primary key.
2. **Prepared Optional Fields on `users/{uid}` (Additive):**
   - `primaryAuthMethod?: 'password' | 'google' | 'phone'` (defaults to `'password'`)
   - `linkedProviders?: string[]` (bounded array `<= 5`, e.g. `['password']`)
   - `verifiedPhone?: string | null` (stored in private PII subcollection when Phone OTP is enabled later)
3. **Account-Linking Policy (When Approved Later):**
   - Enable Firebase's *"One account per email address"* setting at rollout time.
   - For Google OAuth linking to an existing Email/Password account, prompt the user to re-authenticate with Email/Password and call `linkWithPopup(currentUser, googleProvider)` — this **preserves the exact original `uid`**.
   - For Phone OTP linking, require signed-in session + `linkWithPhoneNumber(...)` — again **preserving the exact original `uid`**.
4. **Custom Claims Strategy (Future Optimization, Zero Breaking Change):**
   - Mirror only compact, non-PII authorization flags into Auth Custom Claims (max ~1000 bytes):
     ```json
     {
       "role": "reporter",
       "status": "active",
       "ver": 1
     }
     ```
   - Never put arrays of regions, PII, balances, or large metadata into claims.
   - Continue checking `/users/{uid}` as fallback during transition so existing tokens keep working seamlessly.
5. **Production Hygiene for Existing Demo Accounts:**
   - Move `DEFAULT_STAFF_ACCOUNTS` quick-login seeding strictly behind a dev/emulator-only flag (`import.meta.env.DEV` + emulator host) so zero demo credentials ship in production builds.

---

## 4. Mandatory 4-Way Ledger Separation & Ethical Compliance Invariants

To prevent accounting errors, privilege bugs, and regulatory/compliance risk, **four separate domains are strictly isolated** at the collection, API, and UI levels:

| Ledger Domain | Collections | What It Represents | Who Can Write | Can Convert To Money? |
| :--- | :--- | :--- | :--- | :---: |
| **1. Performance Points** | `performance_point_rules`, `performance_point_transactions`, `performance_tx_locks`, `user_performance_summaries` | Non-monetary recognition for verified editorial, civic, freelance, business, and learning contributions | **Server/Admin SDK only** | **NO** *(Strictly non-cash merit metric)* |
| **2. Trust Score** | `trust_score_records`, `trust_score_history` | 0–100 weighted credibility & compliance index (accuracy, sources, transparency, grievance resolution) | **Server/Admin SDK only** | **NO** *(Quality & eligibility signal only)* |
| **3. User Earnings / Balances** | `earning_ledgers`, `earning_wallets` | Earned monetary credit strictly from **verified delivered work, approved advertising sales, or legitimate service contracts** | **Server/Admin SDK only** *(inside Firestore transaction + idempotency lock)* | **Yes** *(via payout request & verified settlement)* |
| **4. Payment & Settlement Records** | `payment_records`, `payout_requests`, `tax_invoices` | Real money in/out (escrow deposits, gateway callbacks, bank/UPI payout UTRs, GST/TDS receipts) | **Server/Admin SDK only** *(idempotent webhook/admin settlement)* | *Authoritative financial source of truth* |

### Non-Negotiable Ethical & Regulatory Rules
- **ZERO recruitment-based / MLM / downline commissions:** Every `earning_ledgers` entry **must** include `source_type` constrained strictly to verified value-creating enums (`freelance_milestone`, `ad_campaign_sale`, `editorial_assignment_fee`, `course_instructor_share`, `verified_service_fee`, `adjustment_reversal`) and a non-empty `source_reference_id` pointing to an approved contract, campaign, or invoice. Referral trees, signup bonuses, or multi-level payouts are **architecturally prohibited** by schema enum and server validation.
- **ZERO guaranteed-income claims:** Course, marketplace, and onboarding schemas store explicit `disclaimer_ack_at` timestamps and exclude any `guaranteed_income` fields.
- **Double-entry / Append-Only Financial Integrity:** Never overwrite or delete ledger entries. Corrections use linked reversal entries (`reverses_entry_id`) with mandatory `reason` and `audit_log_id`.
- **Single-Transaction Idempotency:** Every balance credit/debit uses a deterministic lock doc (`tx_locks/{idempotencyKey}`) inside `runTransaction()` to prevent double-payouts or duplicate webhook execution.

---

## 5. Modular Extension Strategy (Plug-In Domains)

Each future network pillar attaches to the shared core (`users/{uid}`, `locations`, `notifications`, `kyc_submissions`, `audit_logs`, `earning_ledgers`, `trust_score_records`, `performance_point_transactions`) via clean module boundaries — **never modifying unrelated newsroom collections**:

- **Phase 4 — Freelance Marketplace:** Shared escrow/payment records, milestone approvals, dispute workflow, deliverable files in private Storage.
- **Phase 5 — Verified Business Directory & Local Business Network:** Verified listings bound to India geo hierarchy (`state → district → taluka/block → city/ward/village`), owner profile, inquiry threads, review moderation.
- **Phase 6 — Skills, Training & Certificates:** Modular course catalog, progress tracking, quizzes/assessments, server-signed verifiable public certificate IDs (`verifyCertificate`).
- **Reserved Future Extension Slots (Zero Breaking Refactor Later):**
  - **Farmer Network:** Reuse `business_profiles` (type: `'farmer_producer' | 'fpo'`) + `agri_listings` / `market_bulletins` bound to village/mandi geo IDs.
  - **Village / Ward Opportunity Centers:** Reuse `directory_slots` (type: `'opportunity_center'`) + center operator role assignment + local service intake queue.
  - **Reporter & Franchise Network Growth:** Extend existing `users` + `assignments` + `news` + `vigyapan_campaigns` using the same geo IDs and Press ID verification registry.

---

## 6. Quota, Cost & Reliability Guardrails

- **Bounded Reads:** Every client list query requires `.limit(N)` (default 20–50) + cursor pagination (`startAfter`). Avoid unbounded collection fetches and per-item `onSnapshot` listeners.
- **No Base64 Blobs in Firestore:** Press ID portraits, banners, resumes, and KYC scans belong exclusively in **Firebase Storage** (referencing `storagePath`), keeping Firestore documents well under 100 KB (limit 1 MB).
- **Environment-Safe Rollout Flag:** Use `DATA_BACKEND_MODE` (`legacy` | `dual_read` | `firestore`) on the server so Phase 3 migration can roll back cleanly in seconds without data loss.
- **Observability:** Emit structured audit events (`system_audit_logs`) for every role change, KYC review, payout approval, certificate issuance, and migration batch — never logging raw secrets, passwords, PAN/Aadhaar numbers, or bank account numbers.
