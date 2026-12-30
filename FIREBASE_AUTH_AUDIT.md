# FIREBASE AUTHENTICATION AUDIT — Vartenora News & Media Network

> **Phase 1: Read-Only Technical Audit**  
> No credentials, passwords, tokens, or secret values are printed in this report.

---

## 1. Configured Authentication Providers

| Provider | Status in Codebase | Classification |
| :--- | :--- | :--- |
| **Email / Password** (`signInWithEmailAndPassword`, `createUserWithEmailAndPassword`) | Imported and wired in `src/context/AuthContext.tsx` | **Confirmed implementation** |
| **Password Reset** (`sendPasswordResetEmail`) | Wired in `src/context/AuthContext.tsx` | **Confirmed implementation** |
| **Email Verification** (`sendEmailVerification`, `reload`, `EmailVerificationBanner.tsx`) | Wired in `src/context/AuthContext.tsx` | **Confirmed implementation** |
| **Google OAuth Sign-In** (`GoogleAuthProvider`, `signInWithPopup`) | Zero references found | **Missing implementation** |
| **Phone / OTP Auth** (`PhoneAuthProvider`, `RecaptchaVerifier`) | Zero references found | **Missing implementation** |
| **Anonymous Auth** (`signInAnonymously`) | Zero references found | **Missing implementation** |
| **Other OAuth (Apple/Meta/LinkedIn)** | Zero references found | **Missing implementation** |
| **MFA / 2FA (TOTP / SMS)** | Zero references found | **Missing implementation** |
| **Firebase Auth Custom Claims** | Zero references (`getIdTokenResult` returns empty mock object for local users) | **Missing implementation** |

### Unknown Configuration
- Firebase Console state (whether Email/Password provider is enabled, Authorized Domains including `*.run.app` preview URLs, email template customization, password policies, and spam/rate-limit rules) cannot be verified offline.

---

## 2. Login, Registration, Logout & Fallback Flows

### Confirmed implementation (`src/context/AuthContext.tsx`, 618 lines)
- **Timeout-Guarded Firebase Calls:** Auth calls wrap Firebase promises with `withTimeout(..., 3500ms)` (`2000ms`–`3000ms` for verification/reset emails) so blocked or slow network environments cannot freeze the login UI on `"Signing in..."`.
- **Hybrid Local Session Fallback:**
  - Persists local user session under `localStorage` key `vartenora_auth_user`.
  - Maintains a local registry under `vartenora_registered_users`.
  - Tracks explicit sign-out using `vartenora_force_logged_out` (`'1'`) so `onAuthStateChanged` or cached profiles do not auto-sign users back in after logout.
  - Emits window event `vartenora_logout` consumed by `src/App.tsx` to return users safely from protected views to `home`.
- **Quick Role Launch (`quickLoginRole`):** Supports 1-click preview switching across all 6 roles (`super_admin`, `admin`, `editor`, `correspondent`, `reporter`, `user`) for testing inside the AI Studio preview.
- **Email Normalization & Profile Bootstrapping:** Creates/reads profile in `users/{uid}` via `src/services/userService.ts`, seeding missing fields with `role: 'user'` for public self-registration.

### Confirmed implementation (`src/components/auth/AuthModal.tsx` & `ProtectedRoute.tsx`)
- `AuthModal` supports Login, Register, Password Reset, and Role Quick-Launch cards.
- `App.tsx` guards `handleCloseAuth` with `authJustSucceededRef` so successful sign-in routes cleanly to `getDashboardRouteForRole(role)` instead of redirecting back to `home`.
- `ProtectedRoute` enforces `allowedRoles` and account `status` (`active`, `inactive`, `suspended`) using `src/utils/rbac.ts`.

---

## 3. User Profile Structure & Role Management

### Confirmed Role Hierarchy (`src/types/user.ts` & `src/utils/rbac.ts`)
| Role Key | Hierarchy Level | Designated Dashboard Route | Hindi Title |
| :--- | :---: | :--- | :--- |
| `super_admin` | 100 | `super-admin` | सुपर व्यवस्थापक |
| `admin` | 80 | `admin` | व्यवस्थापक / एडमिन |
| `editor` | 60 | `editorial-dashboard` | मुख्य संपादक / एडिटर |
| `correspondent` | 40 | `correspondent-dashboard` | विशेष संवाददाता |
| `reporter` | 30 | `reporter-dashboard` | संवाददाता / रिपोर्टर |
| `user` | 10 | `user-dashboard` | पाठक / नागरिक |

- **Account Statuses:** `active`, `inactive`, `suspended`.
- **Geographic & Beat Assignment Fields on `UserProfile`:**
  - `assignedCountryId`, `assignedStateId`, `assignedDistrictId`, `assignedTalukaId`
  - `assignedCategories?: string[]`
  - *Note:* **No** `assignedDivisionId`, `assignedBlockId`, `assignedVillageId`, `franchiseId`, `businessId`, `skillBadges`, `freelancerTier`, `kycStatus`, or `pressIdCode` exist on the Firestore `UserProfile` interface yet.
- **Role Check Source of Truth:**
  - Firestore Rules verify role/status via cross-document reads (`get(/databases/$(database)/documents/users/$(request.auth.uid)).data`).
  - **Missing:** No Firebase Auth Custom Claims (`request.auth.token.role`), meaning every protected Firestore/Storage rule evaluation incurs an extra Firestore document read (quota/cost multiplier).

---

## 4. Critical Auth & Backend Token Findings

| Finding | Severity | Details |
| :--- | :---: | :--- |
| **Unverified `/api/performance/session` preview token issuer** | **Critical** | `server.ts` issues signed HMAC bearer tokens for **any `{ uid, role }`** posted by a client when `NODE_ENV !== 'production'` (or if `ALLOW_PREVIEW_AUTH=true`), without verifying a Firebase ID token. |
| **No production Firebase Admin token verification** | **Critical** | `server.ts` has no `firebase-admin` SDK and does **not** verify real Firebase Auth ID tokens (`verifyIdToken`). In production (`IS_PROD && ALLOW_PREVIEW_AUTH !== 'true'`), authenticated `/api/*` endpoints (rewards, trust, leaderboards, careers admin) cannot accept real Firebase Auth users. |
| **Hardcoded demo staff accounts in client bundle** | **High** | `DEFAULT_STAFF_ACCOUNTS` in `src/services/userService.ts` defines 6 seeded role accounts with demo passwords *(values intentionally redacted)* directly inside client-shipped source code. Must be gated out of production builds. |
| **Self-registration role/status safety** | **Good (in rules)** | `firestore.rules` enforces `role == 'user'` and `status in ['active', 'inactive']` on self-create, and prevents self-modification of `role`, `status`, `uid`, and `assigned*` fields. |
| **Admin client-side role edits** | **Inferred risk** | `adminUpdateUserRoleAndStatus` runs directly from browser client SDK (protected by Firestore rules when live, but only updates `localStorage` on timeout). Needs server-verified Cloud Function / Admin SDK endpoint for production audits and Custom Claim syncing. |
