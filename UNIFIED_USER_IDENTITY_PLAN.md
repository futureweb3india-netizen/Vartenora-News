# UNIFIED USER IDENTITY PLAN — Single Account, Multi-Role Architecture

> **Phase:** Phase 1 — Planning Only (No code, auth config, or DB modified)  
> **Reuses Directly:** `src/types/user.ts`, `src/types/multiRole.ts`, `server/authorizationEngine.ts`, `server/firebaseAuthMiddleware.ts`, `src/context/AuthContext.tsx`, `src/components/dashboard/AccountRightsPanel.tsx`

---

## 1. Core Identity Principle

**One person = One Firebase Auth UID = One Identity Anchor = Multiple Scoped Roles.**

- Existing Firebase Auth UIDs (`users/{uid}`) are **permanently preserved** without recreation or email-key migration.
- A single user can simultaneously hold **any valid combination** of ecosystem roles (e.g., `reporter` + `freelancer`, `farmer_producer` + `business_owner`, `public_user` + `freelancer` + `student` via course enrollments, `village_opportunity_partner` + `business_owner`).
- **Zero duplicate accounts** and **zero separate login portals** for Freelance, Business, Farmer, Skills, or Vigyapan.

---

## 2. Three-Way Data Separation (Profile vs. Identity vs. Authorization)

Already modeled in `src/types/multiRole.ts` and `firestore.rules`:

| Record / Path | Purpose | Who Can Write | Never Stored Here |
| :--- | :--- | :--- | :--- |
| **`user_identities/{uid}`** (logical anchor, mirrors Firebase Auth) | `email`, `emailVerified`, `accountStatus` (`active`/`inactive`/`suspended`), `claimVersion`, `legacyPrimaryRole` | Server Admin / Auth flow only | Passwords, bios, bank details |
| **`/users/{uid}` + `/users/{uid}/public/{doc}`** | Display name, photo, bio, designation, `preferredLanguage`, public handle | Self (strict positive allowlist: `SELF_EDITABLE_PROFILE_FIELDS`) | Roles, permissions, KYC, payout status, trust overrides |
| **`/users/{uid}/private/{doc}`** | Phone, private email, KYC metadata, emergency contact, bank ref mask | Self (contact fields) / Admin (KYC verification flags) | Raw card/CVV/UPI PIN/passwords |
| **`/user_roles/{uid}_{roleKey}`** | Deterministic multi-role assignment record: `roleKey`, `status`, `scope`, `approvedByUid`, `revokedAt` | Authorized approver via `/api/auth/roles/*` (never client self-approval) | Profile bio, earnings balances |

> **Why Deterministic ID `{uid}_{roleKey}`?** Guarantees idempotency: a user can never hold duplicate active or pending rows for the same role.

---

## 3. Backward Compatibility Bridge: 6 Legacy Roles ↔ 17 Multi-Roles

Existing portals (`ProtectedRoute`, `rbac.ts`, `ROLE_PANEL_CONFIGS`, `SuperAdminConsole`) read `UserRole` (`user | reporter | correspondent | editor | admin | super_admin`). They remain **100% functional** via deterministic mapping already coded in `src/types/multiRole.ts`:

| Legacy `UserRole` | Initial `MultiRoleKey` | Mapped Multi-Roles That Project Upward (`legacyRoleMapping`) | Portal Access Preserved |
| :--- | :--- | :--- | :--- |
| `user` | `public_user` | `public_user`, `citizen_contributor`, `wfh_contributor`, `freelancer`, `farmer_producer`, `business_owner`, `village_opportunity_partner` | `UserPortalPage` + `FreelanceMarketplacePage` + `EcosystemHubPage` |
| `reporter` | `reporter` | `reporter`, `ward_coordinator` | `ReporterPortalPage` |
| `correspondent` | `reporter` (+ geo scope) | `trainer`, `block_coordinator`, `franchise_owner`, `district_team` | `CorrespondentPortalPage` |
| `editor` | `editor` | `editor`, `state_team` | `EditorialPortalPage` |
| `admin` | `national_admin` (legacy bridge) / `finance_operator` | `finance_operator` | `AdminDashboard` |
| `super_admin` | `national_admin` | `national_admin` | `SuperAdminConsole` |

> **Important Distinction (Fix During Migration):** In `mapLegacyRoleToMultiRole`, legacy `'admin'` currently maps to `'national_admin'`. During live migration (Phase 3), existing `'admin'` accounts should retain explicit `admin` rights without accidentally gaining `super_admin`-only rule-override powers unless explicitly approved by the owner. Track `legacyPrimaryRole` separately from `user_roles` to preserve exact existing panel separation.

---

## 4. Real-World Multi-Role Combination Examples

| User Persona | Active `user_roles` Held on ONE UID | Unified Experience | Isolation Safeguard |
| :--- | :--- | :--- | :--- |
| **Reporter + Freelancer** | `public_user`, `reporter` (district: Jaipur), `freelancer` (national) | Submits news in Jaipur via `ReporterPortalPage`; bids on video-editing work nationwide via `FreelanceMarketplacePage`; earns Vigyapan commissions | Cannot self-approve own news or own freelance work; Points (newsroom) ≠ Earnings (marketplace/ads) |
| **Farmer + Business Owner** | `public_user`, `farmer_producer` (village: Bagru), `business_owner` (district: Jaipur) | Lists farm produce in Farmer Market + runs dairy processing storefront in Business Directory + posts local Vigyapan | Cannot self-verify either profile or self-review own products |
| **Student + Freelancer** | `public_user`, `freelancer`, `wfh_contributor` *(no new admin role needed)* | Enrolls in Skill Academy courses, earns verified `VRT-SKL-*` certificate, surfaces badge on Reputation Passport, applies for gigs | Student status is derived from `skill_enrollments`, avoiding unnecessary role bloat |
| **Village Partner + Service Provider** | `public_user`, `village_opportunity_partner` (village/ward), `business_owner` | Assists citizens with local requests, lists own digital printing/transport service, earns transparent fee-based service income | Regional endorsement rights apply only inside assigned village/ward; zero MLM/downline bonus |

---

## 5. Self-Request vs. Approval Matrix

| Tier | Roles | Self-Requestable? | Auto-Approved? | Who Can Approve / Revoke |
| :--- | :--- | :---: | :---: | :--- |
| **Base** | `public_user` | No | **Yes (on signup)** | System (cannot be removed while active) |
| **Participation** | `citizen_contributor`, `wfh_contributor`, `freelancer`, `farmer_producer`, `business_owner`, `village_opportunity_partner`, `reporter`, `trainer`, `ward_coordinator`, `block_coordinator`, `franchise_owner` | Yes (`status: 'pending'`) | **No** | `district_team` (within district), `state_team` (within state), or `national_admin` |
| **Privileged / Governance** | `district_team`, `editor`, `state_team`, `finance_operator`, `national_admin` | **No** | **No** | **`national_admin` ONLY** (with immutable audit log entry) |

---

## 6. Compact Custom Claims Budget & Token Refresh

Firebase enforces a **1,000-byte limit** on Auth Custom Claims. Our design in `src/types/multiRole.ts` (`CompactCustomClaims`) keeps claims far below 900 bytes even if **all 17 roles** are assigned (verified by `test:multirole` test #8):

```json
{
  "r": ["pu", "fl", "rp"],
  "s": "a",
  "v": 4
}
```
- `r`: 2-character `shortClaimCode` array (max 17 entries).
- `s`: `'a'` (active) | `'i'` (inactive) | `'s'` (suspended).
- `v`: monotonic `claimVersion` incremented on every approve/revoke/suspend.
- **Revocation Strategy:** Server endpoints compare token `claimVersion` (or authoritative `/user_roles` lookup) so suspended/revoked users lose elevated access immediately — never waiting for the 1-hour ID token TTL.
- **Geo Scope Exclusion from Claims:** Full `GeoAssignmentScope` IDs live in `/user_roles/{uid}_{roleKey}`, **never** stuffed into JWT claims, preventing token bloat.

---

## 7. Account Lifecycle & Suspension Propagation

1. **New Signup:** Firebase Auth creates UID → creates `user_identities/{uid}` + `/users/{uid}` + `user_roles/{uid}_public_user` (`active`).
2. **Legacy Sync (Non-Destructive):** Existing `users/{uid}` documents are read during Phase 3 migration; missing `user_roles` records are backfilled idempotently without modifying existing UID, password, articles, or history.
3. **Suspension (`POST /api/auth/users/:uid/status`):** Sets `accountStatus = 'suspended'`, increments `claimVersion`, blocks profile edits, role requests, work applications, news publishing, and payouts across all 14 modules immediately. Self-suspension is blocked.
4. **Role Switcher UX (Planned UI Enhancement):** Header profile menu shows active capabilities with a clean "Active Context" switcher (no logout/login required), while keeping one unified notification inbox and earnings summary.
5. **Account Deletion / DPDP Compliance:** Soft-deactivates login and anonymizes PII from public profiles while retaining legally mandated immutable financial/audit records under hashed/pseudonymized references.

---

## 8. Identity Gaps to Close in Future Phases

- Connect `server/firebaseAuthMiddleware.ts` to live Firebase Admin `verifyIdToken` (currently runs preview HMAC fallback when credentials are absent).
- Enable Custom Claims sync behind `ENABLE_CUSTOM_CLAIMS=true` only after user confirms IAM permissions on Firebase project.
- Build unified Admin Multi-Role Approval Queue tab inside `SuperAdminConsole.tsx` / `AdminDashboard.tsx` wired to `/api/auth/roles/approve` and `/api/auth/roles/revoke`.
- Expose an authenticated Role Request form inside `UserPortalPage.tsx` (reusing `AccountRightsPanel.tsx` and `/api/auth/roles/request`).
