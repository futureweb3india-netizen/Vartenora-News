# PHASE 2 — RBAC, REGIONAL ACCESS & SECURITY RULES PLAN

> **Status:** Planning Only — **NO security rules, storage rules, or backend files were modified.**  
> **Standard:** Follows the **Eight Pillars of Hardened Firestore Rules** and least-privilege server-side verification.

---

## 1. Unified Role + Capability + Regional Access Model

### Existing 6 Primary Roles (Preserved Unchanged)
`super_admin` (100) → `admin` (80) → `editor` (60) → `correspondent` (40) → `reporter` (30) → `user` (10)

**Why preserve these 6 strings:** Zero breakage to existing `ProtectedRoute`, `AuthContext`, `rbac.ts`, dashboards, or `users/{uid}` records.

### Additive Domain Capabilities (`memberTracks[]` + Record Ownership)
Instead of inventing dozens of incompatible `role` values, domain participation is layered orthogonally:
- **`memberTracks`:** Opt-in flags (`media`, `freelance`, `business`, `skills`, `farmer`, `opportunity_center`). Self-enrollment creates a profile in the corresponding hub, **never** elevating newsroom/admin privileges.
- **Resource Ownership:** `clientUid`, `freelancerUid`, `ownerUid`, `learnerUid`, `instructorUid`.
- **Regional Scope (ABAC):**
  - Hierarchy: `country` → `state` → `division` → `district` → `taluka` → `city` → `ward` → `village`.
  - Authority rule: A staff reviewer can only endorse/approve local submissions (`vacancy_applications`, `vigyapan_campaigns`, `civic_issues`) inside their assigned geographic scope (`user.assignedStateId == resource.stateId`, etc.), OR if `isAdmin()` / `isSuperAdmin()`.
  - Upper-level escalation: A `block/taluka` application routes to `district` authority; `district` routes to `state/editor`; final appointment/role assignment routes to `admin` / `super_admin` (server-side verified).

---

## 2. Permissions Matrix (Summary)

| Resource / Action | Public / Guest | `user` (Active) | `reporter` / `correspondent` | `editor` | `admin` | `super_admin` | Server / Admin SDK |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Read published `news` / `categories` / `locations`** | Yes | Yes | Yes | Yes | Yes | Yes | Yes |
| **Increment `news.views` / `likes` / `ads.clicks`** | **No** *(rate-limited API)* | **No** *(API or strict +1 rule)* | API | API | API | API | **Yes** |
| **Edit own `users/{uid}` safe fields** | No | Safe allowlist | Safe allowlist | Safe allowlist | Safe allowlist | Yes | Yes |
| **Change `role`, `status`, `assigned*`, `pressIdCode`** | No | **NO** | **NO** | **NO** | **Admin API only** *(non-super)* | **Admin API only** | **Yes** |
| **Read `/users/{uid}/private/{kyc\|contact\|payout}`** | No | Own only | Own only | Own only | Yes *(scoped/audited)* | Yes *(audited)* | **Yes** |
| **Review KYC / Approve Press ID** | No | **NO** | **NO** | **NO** | Verified Admin | Verified Super Admin | **Yes** |
| **Read `performance_point_*` / `trust_score_*`** | Leaderboard public view only | Own only | Own only | Team/assigned | Yes | Yes | **Yes** |
| **Write `performance_point_*` / `trust_score_*`** | No | **NO** | **NO** | **NO** | **NO (client)** | **NO (client)** | **Yes (ONLY)** |
| **Write `earning_wallets` / `earning_ledgers` / `payment_records` / `tax_invoices`** | No | **NO** | **NO** | **NO** | **NO (client)** | **NO (client)** | **Yes (ONLY)** |
| **Create `payout_requests`** | No | Via API *(verified KYC)* | Via API | Via API | Review via API | Approve via API | **Yes (ONLY)** |
| **Read/Approve `vacancy_applications`** | Vacant slots read only | Own app | Endorse in scope | Endorse in scope | Approve in scope | Full | Yes |
| **Create/Manage `vigyapan_campaigns`** | Live approved only | Draft/submit own | Submit/endorse in scope | Endorse | Approve | Full | **Payment/Live: Server** |
| **Post `freelance_gigs` / Submit `proposals`** | Open gigs read | Own gigs/proposals | Own | Own | Moderate | Full | Escrow/Release: **Server** |
| **Create/Edit `business_profiles`** | Active read | Own draft/profile | Own | Own | Verify/Moderate | Full | Rating/Badge: **Server** |
| **Read/Enroll `skill_courses`** | Published catalog | Own enrollment | Own | Own | Publish/Manage | Full | Cert Issue: **Server** |
| **Create `performance_audit_logs` / `system_audit_logs`** | No | **NO** *(fixes Phase 1 flaw)* | **NO** | **NO** | **NO (client)** | **NO (client)** | **Yes (ONLY)** |
| **Edit/Delete any `*_audit_logs` / `earning_ledgers`** | **NO** | **NO** | **NO** | **NO** | **NO** | **NO** | **NO (immutable)** |

---

## 3. Hardening Fixes for Phase 1 Audit Findings

| # | Existing Finding (Phase 1) | Planned Phase 2 Rules / Backend Fix |
| :---: | :--- | :--- |
| **1** | Public unauthenticated counter tampering (`news.views/likes`, `comments.likes`, `ads.impressions/clicks`) | Move counters behind rate-limited Express endpoint (or enforce strict `affectedKeys().hasOnly(['views']) && incoming.views == existing.views + 1` with `isAuthenticated()`). |
| **2** | Guest comments (`userId == null`) spam vector | Require `isAuthenticated()` (or App Check + Express rate limit) on comment creation. |
| **3** | Any active `user` can create `performance_audit_logs` | Change rule to `allow create: if false;` (Admin SDK writes only; read allowed only to Admin / affected user). |
| **4** | `/users/{uid}` update check guards protected keys only when present | Use strict positive allowlist: `request.resource.data.diff(resource.data).affectedKeys().hasOnly(['name', 'photoURL', 'phone', 'bio', 'updatedAt', 'lastLoginAt'])`. |
| **5** | Storage: all 5 paths publicly readable; flat `profiles/{fileName}` drift | Add strictly denied-to-public `/private/**` prefixes; standardize all user uploads under `{userId}/**`; add MIME + size + PDF/video caps. |
| **6** | `server.ts` preview HMAC session minting without Firebase ID token | Require `adminAuth.verifyIdToken(bearerToken)` on all protected routes; hard-disable preview session route when `NODE_ENV === 'production'`. |
| **7** | Demo staff credentials bundled in client `userService.ts` | Gate `DEFAULT_STAFF_ACCOUNTS` strictly to local dev/emulator (`import.meta.env.DEV && isEmulator`) and remove plaintext passwords from production bundle. |
| **8** | `.gitignore` missing `.env`, `.env.*`, `data/` | Add `.env`, `.env.*` (keep `!.env.example`), `data/`, `firebase-debug.log`, `*.local`. |
| **9** | Missing composite indexes for core collections | Add all core + Phase 3–6 indexes in `firestore.indexes.json` (preserving all 22 existing). |
| **10** | Dual `/activity_logs` + `/activityLogs` alias | Write strictly to `/activity_logs`; deprecate `/activityLogs` after Phase 3 verification. |

---

## 4. Eight Pillars Compliance Blueprint for New `firestore.rules`

When Phase 2 implementation begins, rules will be drafted in `DRAFT_firestore.rules`, validated with `@firebase/eslint-plugin-security-rules`, and tested in the **Firebase Emulator Suite** before promotion:

1. **Master Gate (Relational Sync):** Subcollections (e.g., `freelance_contracts/{id}/milestones/{mId}`, `vacancy_applications/{id}/reviews/{rId}`, `message_threads/{id}/messages/{mId}`) call `get()` on the parent document to confirm active membership/ownership. Revoked membership immediately denies subcollection access.
2. **Validation Blueprints (`isValid[Entity]`):** Every new collection defines a standalone `isValid[Entity](data)` helper enforcing `hasAll` + `hasOnly` on `create`, strict field types, string `.size()` caps, numeric ranges (e.g., integer `amountPaise > 0`), enum allowlists, and `ownerUid == request.auth.uid`. Never call `resource` inside shared create/update helpers.
3. **Path Variable Hardening (`isValidId`):** All single-doc targets (`get`, `create`, `update`, `delete`) verify `id.matches('^[a-zA-Z0-9_\\-]{3,128}$')`. Never apply `isValidId` on `list`.
4. **Tiered Identity Logic:** Separate Tier 1 (Admin/Owner) vs Tier 2 (Assigned/Endorser/Client) update blocks using explicit `affectedKeys().hasOnly([...])`.
5. **Total Array Guarding:** Bound every array (`<= 10`..`<= 25` max; never store unbounded member/participant arrays — use subcollections), and validate `size() > 0 => arr[0] is string`.
6. **PII Isolation:** Public profiles split from `users/{uid}/private/{contact|kyc|payout_profile}`. Public `allow read` strictly prohibited on any document containing email, phone, address, resume, KYC metadata, or bank/UPI info.
7. **Atomicity Guarantee (`existsAfter`/`getAfter`):** Paired client mutations (e.g., creating a review + updating lock doc, or creating an inquiry + notification) require atomic batch checks where applicable; financial/balance pairs execute inside server-side `runTransaction()`.
8. **Secure List Queries:** Never write `allow list: if isAuthenticated();` on private collections. Rules enforce `resource.data.userId == request.auth.uid || resource.data.clientUid == request.auth.uid || resource.data.freelancerUid == request.auth.uid || isAdmin()`, so queries that omit ownership filters are rejected by Firestore itself.

---

## 5. Key Server-Only Express Endpoints (Planned Trust Boundaries)

All routes under `/api/*` verify `Authorization: Bearer <Firebase ID Token>` (except explicitly public read/submit endpoints guarded by strict validation + rate limits):

| Route Group | Auth & Verification | Rate Limit / Abuse Control |
| :--- | :--- | :--- |
| `POST /api/auth/verify-session` | `verifyIdToken` → returns canonical role/status/tracks | Standard API limiter |
| `POST /api/admin/users/:uid/role` | `super_admin` *(or `admin` for lower roles)*; blocks self-demotion & writes immutable audit log | Strict admin limiter |
| `POST /api/admin/kyc/:uid/review` | `admin` / `super_admin`; never logs raw ID numbers | Strict admin limiter |
| `POST /api/careers/apply` | Public form; schema validation, URL `http/https` check, honeypot/App Check | Strict IP limiter (e.g. 5/15m) |
| `POST /api/performance/*` | Verified ID token + role check + `x-internal-secret` (timingSafeEqual) for internal events | Standard + idempotency key |
| `POST /api/freelance/contracts/:id/fund` | Client owner; creates `payment_records` + webhook signature verification | Idempotency key required |
| `POST /api/freelance/milestones/:id/release` | Client owner or Admin dispute resolution; atomic `runTransaction()` to `earning_ledgers` | Idempotency key required |
| `POST /api/payouts/request` | Verified KYC + `availableBalancePaise` check inside transaction | Daily cap + idempotency key |
| `POST /api/webhooks/payment` | **Gateway HMAC signature verification ONLY** (never trusts client status!) | Replay window + idempotency |
| `POST /api/skills/certificates/issue` | Server validates `enrollment.progressPercent == 100 && passedQuiz`; writes immutable cert + PDF | Idempotency key required |
| `GET /api/certificates/verify/:code` | Public read; returns ONLY `{ valid, learnerName, courseTitle, issuedAt, status }` | Public read limiter |
