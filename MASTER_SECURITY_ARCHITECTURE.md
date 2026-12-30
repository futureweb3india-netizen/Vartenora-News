# MASTER SECURITY ARCHITECTURE — Zero-Trust, RBAC/ABAC & AI Safeguards

> **Phase:** Phase 1 — Planning Only (No rules, configs, auth logic, or code modified)  
> **Baseline Verified (2026-12-30):** `test:rules-static` **6/6 PASS** (validates balanced braces, default deny, no client hardcoded staff passwords, no SVG uploads, blocks escrow wallets), `test:auth` **4/4 PASS**, `test:multirole` **8/8 PASS**, `test:earnings` **8/8 PASS**.

---

## 1. Threat Model & Key Assets Protected

| Asset / Risk | Primary Threat | Required Control |
| :--- | :--- | :--- |
| **User Accounts & Roles** | Privilege escalation, self-approval of admin/editor roles, suspended user bypass | Separated `/user_roles/{uid}_{roleKey}`, server-only approvals, `claimVersion` checks, zero plaintext passwords in client bundle |
| **Regional Boundaries** | District/state staff modifying another region's news, ads, or directory seats | Downward-only `GeoAssignmentScope` containment check on both Express API and Firestore rules |
| **Financial & Earnings Records** | Amount tampering, double payout, self-settlement, leaked bank/card credentials | Integer paise arithmetic, append-only ledgers, `Idempotency-Key`, self-approval/self-settlement ban, credential-regex blocker |
| **Vigyapan / Classifieds Media** | Unauthorized ad replacement/closure, XSS URLs (`javascript:`), malicious SVG upload, cross-user overwrite | `canManageVigyapan` owner/admin check, `sanitizeMediaUrl`, PNG/JPEG/WebP-only upload limit (<= 2MB), owner-scoped Storage rule |
| **Private PII / KYC / Contracts** | Exposure in public search, Reputation Passport, or Opportunity Intelligence | Strict `/users/{uid}/private` & `/private/*` Storage split, public `visibility` opt-in, `sampleSize >= 5` aggregation suppression |
| **AI Newsroom / Fraud Abuse** | Fabricated news quotes, autonomous publishing, silent wrongful account bans, prompt injection | Server-side Gemini proxy, `requiresHumanApproval: true` hard lock, source/unverified flagging, human-in-the-loop fraud review |
| **Economic Integrity** | Recruitment/MLM commission schemes or guaranteed-income claims | Policy + code invariant: payouts derive strictly from verified work, services, produce, or ad sales |

---

## 2. Defense-in-Depth Layers

1. **Browser Layer (UI Only — Never Trusted Alone):**
   - Route guards & role-scoped panels (`ROLE_PANEL_CONFIGS`, `ProtectedRoute`, `canManageVigyapan`).
   - Safe React JSX rendering (no raw HTML injection); `sanitizeMediaUrl` for every external image/video/CTA link.
   - Zero `window.alert`/`window.open` abuse; zero secrets or `ADMIN` keys in `VITE_*` variables.
2. **Express API Layer (Primary Server Enforcement):**
   - `server/firebaseAuthMiddleware.ts` → validates Bearer token (preview HMAC in dev; live Firebase `verifyIdToken` after Phase 2 cutover).
   - `server/authorizationEngine.ts` → checks `accountStatus === 'active'`, required `PermissionKey`, and exact `GeoAssignmentScope`.
   - Rate limiting, strict input validation, finite numeric clamping (no `NaN`/negative rates/durations).
   - Server-side secrets ONLY (`PERFORMANCE_INTERNAL_SECRET`, `RESEND_API_KEY`, `GEMINI_API_KEY`).
3. **Database Layer (`firestore.rules` — 907+ lines, Default Deny):**
   - Explicit allowlists for every core & additive collection; trailing `match /{document=**} { allow read, write: if false; }`.
   - Pre-production **hardening checklist** to verify in Firebase Emulator once Java is available:
     - Block client writes to `performance_audit_logs`, `system_audit_logs`, `earnings_audit_logs`, `earning_ledgers`, `payment_records`.
     - Verify guest/public users cannot tamper with `news.viewsCount` or `advertisements` counters directly.
     - Add rules for newly planned additive collections (`farmer_products`, `farmer_service_requests`, `reputation_passports`, `ecosystem_disputes`, `opportunity_aggregates`, `ai_newsroom_revisions`, `fraud_risk_signals`, `domain_event_outbox`).
4. **Storage Layer (`storage.rules` — 227 lines, Default Deny):**
   - Block SVG/HTML uploads to prevent stored XSS.
   - Enforce campaign/business ownership check on `/media/classifieds/{campaignId}/{fileName}` and `/media/business/{bizId}/{fileName}` so one active user cannot overwrite another user's ad poster.
   - Restrict `/private/kyc/**`, `/private/resumes/**`, `/private/contracts/**`, `/private/invoices/**`, and `/private/certificates/**` to owner + explicitly authorized role only.

---

## 3. Specific Auth & Secret Hygiene Verification

- **Hardcoded Passwords:** Verified **0 occurrences** of legacy demo passwords (`admin123`, `editor123`, `reporter123`, `user123`) in `src/` (confirmed by both manual grep and `test:rules-static` test #6).
- **Preview Auth Tokens:** Held in JS memory only (never `localStorage`/`sessionStorage`). Production deployment MUST enforce live Firebase ID tokens and set `PERFORMANCE_INTERNAL_SECRET` via secure server env vars.
- **No Unencrypted Sensitive Storage:** `.env`, `.env.*`, and `data/` remain gitignored; raw payment credentials rejected before write.

---

## 4. Audit Logging & Non-Repudiation

Every privileged or financial action writes an append-only record containing `{ actorUid, actorRoles, action, targetId, scopeSummary, reason, timestamp }`:
- Role requests/approvals/revocations/suspensions → `system_audit_logs` (`authz`).
- Points rules & manual adjustments → `performance_audit_logs`.
- Earnings approvals, settlements, refunds, disputes & cross-user reads → `earnings_audit_logs`.
- Vigyapan edits, status transitions, slot replacements & rate card changes → `updatedByUid`/`updatedByName`/`updatedByRole` + `replacedFromId`/`replacedById` lineage (add server-side append-only `vigyapan_audit_logs` during Phase 4 API migration).
- AI Newsroom suggestions & human approvals → `ai_newsroom_revisions`.

---

## 5. AI Fraud Prevention & Trust Guardrails (Human-in-the-Loop)

Planned Phase 7 evaluator scores **behavioral risk signals**, never protected personal traits:
- **Duplicate / Spam Listings:** Near-identical Vigyapan, business, or freelance descriptions posted rapidly from same account/region.
- **Self-Dealing & Collusion:** Self-reviews, repeated circular client↔freelancer micro-contracts, self-verification attempts.
- **Credential Leaks:** Credit card, CVV, OTP, UPI PIN, or password strings detected in messages/listings (auto-blocked).
- **Click/Inquiry Velocity Spikes:** Sudden abnormal ad click bursts flagged before billing/commission payout.
- **Editorial Verification Flags:** Unattributed statistics, urgent claims without source citations, duplicate news headlines.

**Mandatory Safeguard:** Fraud signals set `reviewStatus: 'pending_human_review'` and can temporarily hold payouts/publication — they **never** permanently ban a user without human admin review and appeal rights.

---

## 6. Privacy & Regulatory Readiness (India DPDP Alignment)

- **Purpose Limitation & Consent:** Users explicitly opt in to public Reputation Passports, leaderboard visibility, and email notifications.
- **Data Minimization:** Public certificate checks (`/api/ecosystem/certificates/verify/:code`) expose only holder display name, course title, issuer, and issued date.
- **Right to Correction & Erasure:** Self-editable profile allowlist; soft-deletion + PII anonymization workflow preserving legally required immutable tax/financial audit entries.
- **Security Verification Gate:** Firebase Emulator security suite (`npm run test:emulators`) **must run in CI or a Java-enabled environment** before deploying any rules or enabling production writes.
