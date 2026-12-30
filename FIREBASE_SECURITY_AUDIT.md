# FIREBASE SECURITY AUDIT — Vartenora News & Media Network

> **Phase 1: Read-Only Technical Audit**  
> Analysis of `firestore.rules` (775 lines), `storage.rules` (340 lines), `server.ts` auth guards, and client security posture. **No secret values are included.**

---

## 1. Overall Security Posture Summary

| Layer | Strengths (Confirmed) | Weaknesses / Risks (Confirmed) |
| :--- | :--- | :--- |
| **Firestore Rules (`firestore.rules`)** | Strict RBAC helpers; `isActiveUser()` enforces `status == 'active'`; prevents role self-elevation; protects immutable audit logs (`update, delete: if false`); validates field schemas on Performance v1 collections; `performance_tx_locks` blocks duplicate point transactions; archived leaderboard periods locked. | Missing rules for all new live modules (`vigyapan`, `network_directory`, `careers`, `entrepreneur`); unauthenticated counter manipulation on `news`/`comments`/`advertisements`; guest comment spam vector; overly permissive `performance_audit_logs` create; extra doc read per rule evaluation (no Custom Claims); dual `/activity_logs` + `/activityLogs` alias. |
| **Storage Rules (`storage.rules`)** | Default deny on unmatched paths (`/{allPaths=**}`); MIME regex restricts images to `jpeg/jpg/png/webp`; 5 MB profile / 10 MB standard caps; `uploaderUid` metadata attribution prevents spoofing. | **Every existing folder (`profiles`, `news`, `gallery`, `thumbnails`, `other`) has `allow read: if true`** — no private path exists for KYC docs, resumes, invoices, or contracts; cannot accept PDFs/videos required for Skills/Careers/Freelance expansion. |
| **Express Backend (`server.ts`)** | `requireAuth` + `requireRoles` middleware; `x-internal-secret` uses `crypto.timingSafeEqual`; careers endpoint validates URLs (`http/https` only) and sanitizes string lengths; atomic temp-file rename writes for JSON ledgers. | **Critical:** No `firebase-admin` `verifyIdToken` verification for real production users; `/api/performance/session` trusts client-supplied `{ uid, role }` in non-prod; `data/*.json` storage lacks transactional concurrency safety at scale. |
| **Client & Repo Hygiene** | `ErrorBoundary` prevents raw crash screens; `safeUrl` validation on careers links; no `dangerouslySetInnerHTML` used in newly added modules. | Demo staff credentials embedded in client bundle (`src/services/userService.ts`, redacted); `.gitignore` does not explicitly exclude `.env`, `.env.*`, or `data/`; `localStorage` holds mutable state for Vigyapan approvals, Network Directory appointments, and audit logs. |

---

## 2. Detailed `firestore.rules` Findings

### High / Medium Findings
1. **Unprotected Public Counter Writes (Medium–High):**
   - `/news/{articleId}` (line 205–213): Allows any unauthenticated visitor to update `views`, `likes`, `commentsCount`, `updatedAt` with **no numeric delta check** (`+1` only) or type validation — an attacker can reset counts to `0` or inject arbitrary numbers/strings.
   - `/comments/{commentId}` (line 314–315): Same issue on `likes` and `reportsCount` (missing `isAuthenticated()` and `+1` check).
   - `/advertisements/{adId}` (line 417–424): Same issue on `impressions` and `clicks`.
   - *Fix direction (Phase 2+):* Route engagement/impression counters through server-side API/Cloud Functions or enforce `request.resource.data.views == resource.data.views + 1`.
2. **Guest Comment Creation Vector (Medium):**
   - `/comments/{commentId}` (line 300–307): Permits unauthenticated creates where `userId == null`. Without App Check or rate limiting, this is vulnerable to automated spam writes and Firestore write-quota exhaustion.
3. **Permissive `performance_audit_logs` Create (Medium):**
   - `/performance_audit_logs/{logId}` (line 757–762): Allows **any active `user` (reader)** to append arbitrary immutable audit entries (only validates `actor_id == request.auth.uid`). Should restrict creation to `isAdmin()` or server-side Admin SDK.
4. **Missing Role/Schema Coverage for Live & Planned Modules (High for migration):**
   - Because Firestore rules default-deny unmatched paths, **none** of the following can persist to Firestore until rules are added:
     - `vigyapan_campaigns`, `vigyapan_rate_cards`, `commission_payouts`
     - `network_directory_slots`, `vacancy_applications`
     - `career_jobs`, `career_applications`
     - `entrepreneur_issues`, `entrepreneur_jobs`, `entrepreneur_wishes`
     - Future Skills, Business Directory, Freelance Marketplace, Escrow/Wallet, KYC collections.
5. **Cross-Document Read Amplification (Cost / Scale):**
   - Helpers `userDocExists()` + `getUserData()` read `/users/$(uid)` during nearly every rule check. Under high national traffic, adding Firebase Auth Custom Claims (`role`, `status`) reduces billable Firestore rule reads significantly.
6. **Subtle Schema / Rule Edge Case:**
   - `/users/{userId}` line 147–151 protects `assignedCountryId`..`assignedCategories` only when present in `request.resource.data`, meaning deleting those fields (`!('assignedStateId' in request.resource.data)`) could bypass equality if not also guarding `affectedKeys().hasOnly(...)` (allowlist pattern).
   - `/activity_logs` and `/activityLogs` duplicate paths increase surface area and risk inconsistent querying.
7. **Default Deny Check:**
   - Good: No wildcard `allow read, write: if true` rule exists anywhere in `firestore.rules`.

---

## 3. Detailed `storage.rules` Findings

- **Good:** Unmatched paths are denied (`allow read, write: if false`). Image MIME regex and size limits are properly enforced.
- **Gap 1 (Privacy):** All 5 matched prefixes (`profiles`, `news`, `gallery`, `thumbnails`, `other`) grant `allow read: if true`. **Do NOT store KYC documents, Aadhaar/PAN scans, private resumes, signed contracts, or GST invoices under existing paths.**
- **Gap 2 (File Types):** Only `image/(jpeg|jpg|png|webp)` is allowed. PDFs (`application/pdf`) for resumes/certificates/invoices and short video clips require dedicated, tightly capped path rules.
- **Gap 3 (Path Drift):** `match /media/profiles/{fileName}` allows any active user to create arbitrary filenames in the flat root if `uploaderUid` matches, whereas `match /media/profiles/{userId}/{allPaths=**}` properly scopes by UID. Standardize on UID-scoped paths.

---

## 4. `server.ts` & API Security Findings

1. **Critical Production Auth Gap:**
   - `requireAuth` checks `x-internal-secret` OR an HMAC preview token signed by `SERVER_SESSION_SECRET`.
   - `POST /api/performance/session` issues tokens solely from `{ uid, role }` request body without checking Firebase Auth. While disabled when `IS_PROD && ALLOW_PREVIEW_AUTH !== 'true'`, there is **no alternative Firebase ID token verification path** for production users.
2. **Ephemeral Secret Fallback:**
   - If `PERFORMANCE_SESSION_SECRET` is unset, `server.ts` generates a random secret at boot (`crypto.randomBytes(32)`), invalidating tokens on every restart.
3. **Resend Email Key Handling (Good):**
   - `RESEND_API_KEY` is strictly server-side (`process.env`), never prefixed with `VITE_`, and safely absent from client code.
4. **Public Apply Endpoint Validation (Good):**
   - `POST /api/careers/apply` validates name length, email regex, phone digits, state/district presence, string truncation, and `http://`/`https://` URL protocol.
   - *Enhancement needed before public launch:* Add IP/rate limiting and CAPTCHA/App Check on `POST /api/careers/apply` to prevent automated spam.
5. **Client Error Leakage Check:**
   - Some `server.ts` handlers return generic error codes; verify stack traces are never serialized in responses.

---

## 5. Unknown Configuration
- Whether Firebase App Check (reCAPTCHA Enterprise) is enabled in the Firebase Console.
- Whether deployed remote rules match the local `firestore.rules` and `storage.rules` files verbatim.
- Production reverse-proxy headers, CORS policies, and rate limiting at the hosting/CDN layer.
