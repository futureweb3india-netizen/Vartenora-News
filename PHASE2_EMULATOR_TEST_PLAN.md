# PHASE 2 — MANDATORY FIREBASE EMULATOR SUITE TEST PLAN

> **Status:** Planning Only — **NO emulator config installed, NO tests executed, NO live rules/indexes touched.**  
> **Gate Rule:** **100% pass rate** in the Firebase Emulator Suite is mandatory **before** any live deployment of rules, indexes, server endpoints, or migrations.

---

## 1. Emulator Suite Topology (Planned for Pre-Deployment)

Services to run locally in `firebase.json` under `"emulators"`:
- **Authentication Emulator** (port `9099`) — tests Email/Password flows, disabled/suspended users, Custom Claims, and ID token verification.
- **Cloud Firestore Emulator** (port `8080`) — loads local `firestore.rules` + `firestore.indexes.json` and tests every collection, subcollection, rule, and composite query.
- **Firebase Storage Emulator** (port `9199`) — loads local `storage.rules` and tests public media vs private KYC/resume/contract/invoice isolation, MIME types, and file size caps.
- **Emulator UI** (port `4000`) — local inspection only (never exposed publicly).
- **Test Runner:** `@firebase/rules-unit-testing` + Vitest (or Node test runner) executing isolated suites under `tests/firebase/` against seeded emulator state cleared between tests (`clearFirestore()`).

### Seeded Test Personas (Synthetic Only — Zero Real Data)
| Persona | Role | Status | Geo Scope | Track / Context |
| :--- | :--- | :--- | :--- | :--- |
| `guest` | *(unauthenticated)* | — | — | Anonymous visitor |
| `reader_a` | `user` | `active` | MP / Bhopal | Standard reader + freelancer A |
| `reader_b` | `user` | `active` | UP / Lucknow | Client B / unrelated user |
| `suspended_u` | `reporter` | `suspended` | MP / Bhopal | Suspended account test |
| `reporter_mp` | `reporter` | `active` | MP / Bhopal / Berasia | Regional field reporter |
| `corr_mp` | `correspondent` | `active` | MP / Bhopal | District/state correspondent |
| `editor_mp` | `editor` | `active` | MP | State editorial reviewer |
| `admin_1` | `admin` | `active` | National | Operational admin |
| `super_admin_1` | `super_admin` | `active` | National | Supreme admin |

---

## 2. Exhaustive Test Matrix

### A. Authentication & Identity Tests
- [ ] `reader_a` signs in with Email/Password; UID remains identical across profile reads, password reset, and repeated logins.
- [ ] `suspended_u` with a valid Firebase Auth token is **denied** all staff/write operations in Firestore and Storage (`status == 'active'` check).
- [ ] Self-registration allows `role: 'user'` only; attempting `role: 'admin'`, `role: 'super_admin'`, or `status: 'active'` override on privileged fields is **denied**.
- [ ] Express `requireAuth` accepts valid emulator ID token, **rejects** missing token (`401`), malformed token (`401`), expired token (`401`), and legacy spoofed `{ uid, role }` preview payloads (`401`/`403`).

### B. Core Newsroom Preservation & Regression Tests
- [ ] Guest can read published `news`, `categories`, `locations`, and approved `vigyapan_campaigns`.
- [ ] Guest **cannot** read `draft`/`pending`/`rejected` news or internal `activity_logs`.
- [ ] Guest **cannot** reset or arbitrarily modify `news.views`, `news.likes`, `comments.likes`, or `advertisements.clicks`.
- [ ] Guest **cannot** spam-create unauthenticated comments when disabled.
- [ ] `reporter_mp` can create/edit own draft article, **cannot** publish directly, **cannot** edit `reader_b`'s or `editor_mp`'s article.
- [ ] `editor_mp` can approve/reject news and assign beats within policy; **cannot** change user roles or access private payout profiles.

### C. Privilege Escalation & Financial Separation Tests (Critical)
- [ ] `reader_a` **cannot** update own `role`, `status`, `assignedStateId`, `assignedDistrictId`, `pressIdCode`, or `kycTier`.
- [ ] `reader_a` **cannot** create, update, or delete ANY document in:
  - `earning_wallets`, `earning_ledgers`, `payment_records`, `payout_requests` (status fields), `tax_invoices`, `ledger_tx_locks`
  - `performance_point_transactions`, `user_performance_summaries`, `performance_point_rules`, `performance_audit_logs`
  - `trust_score_records`, `trust_score_history`
  - `skill_certificates`, `system_audit_logs`
- [ ] `admin_1` client SDK write **cannot** directly mutate `earning_ledgers`, `payment_records`, `tax_invoices`, or delete ANY `*_audit_logs` entry (server/Admin SDK only!).
- [ ] Server-side ledger test **rejects** any `earning_ledgers` entry with invalid/recruitment-style `sourceType` (e.g., `'referral_bonus'`, `'downline_commission'`).
- [ ] Duplicate `idempotencyKey` transaction test executes **exactly once** (second attempt fails cleanly with no double credit).
- [ ] `admin_1` **cannot** self-promote to `super_admin` or delete `super_admin_1`.

### D. Regional Access Control (ABAC) Tests
- [ ] `reporter_mp` (assigned MP/Bhopal) can read/endorse local applications within `Bhopal` scope **only**.
- [ ] `reporter_mp` **cannot** endorse or approve applications in `Lucknow` (`UP`) or above their authority tier.
- [ ] Block/Taluka `vacancy_applications` enforce sequential endorsement chain (`block → district → state → admin`) and reject skipped approval levels.
- [ ] `editor_mp` cannot override national system settings (`settings/security`) reserved for `super_admin`.

### E. PII Isolation & Unauthorized List Query Tests
- [ ] `reader_b` **cannot** read `/users/reader_a/private/contact`, `/users/reader_a/private/kyc`, or `/users/reader_a/private/payout_profile`.
- [ ] `editor_mp` **cannot** read `/users/reader_a/private/kyc` or `/payout_profile`.
- [ ] Unfiltered `list` queries on `vacancy_applications`, `career_applications`, `freelance_proposals`, `freelance_contracts`, `business_inquiries`, `earning_ledgers`, and `payout_requests` are **rejected** for `reader_a`.
- [ ] `reader_a` **can** list only their own docs when including exact `where('userId', '==', 'reader_a')` (or `clientUid`/`freelancerUid`).

### F. Storage Rules Tests
- [ ] Guest can read `/media/news/...`, `/media/profiles/...`, `/media/business/...` (public media).
- [ ] Guest and `reader_b` **cannot** read `/private/kyc/reader_a/...`, `/private/resumes/reader_a/...`, `/private/invoices/reader_a/...`, or `/private/certificates/reader_a/...`.
- [ ] `reader_a` **cannot** overwrite or delete someone else's `/media/profiles/reader_b/...`.
- [ ] Executable/HTML/SVG upload (`text/html`, `image/svg+xml`, `application/javascript`) is **rejected** across all paths.
- [ ] Oversized files (`> 5 MB` profile/KYC/resume, `> 10 MB` news image) are **rejected**.
- [ ] Contract deliverable under `/private/contracts/{contractId}/...` is readable by `clientUid`, `freelancerUid`, and `admin_1`, and **denied** to `reader_b` / `guest`.

### G. Composite Index & Query Parity Tests
- [ ] Execute every planned `news`, `users`, `comments`, `notifications`, `assignments`, `vigyapan_campaigns`, `directory_slots`, `freelance_gigs`, `business_profiles`, and `skill_courses` query in emulator with `firestore.indexes.json` loaded — confirm zero `FAILED_PRECONDITION` errors.

---

## 3. Mandatory Deployment Gate Criteria

No rule, index, or backend change moves to production unless:
1. `@firebase/eslint-plugin-security-rules` returns **0 errors**.
2. All Emulator Suite tests above pass (**100%**).
3. `npm run build` + `npm run lint` pass (**0 errors**).
4. Manual diff review confirms zero destructive changes to existing collections/rules.
5. Explicit written user approval is received for production deployment.
