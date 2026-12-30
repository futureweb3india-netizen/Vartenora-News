# Module 3: Verified Work and Reputation Passport — Specification

**Date:** 2026-12-29 | **Status:** Planning Only (Not Implemented)

---

## 1. Objective

Provide **one unified, privacy-controlled professional identity** tied to each user's single Firebase Auth UID across all 17 platform roles — showcasing verified work history, skills, portfolio, feedback, and certificates without exposing confidential PII, KYC, contracts, or financial records.

## 2. Existing Assets to Reuse

- `users/{uid}` & `users/{uid}/public` & `users/{uid}/private` (PII isolation already in `firestore.rules`)
- `user_roles` (multi-role registry from `server/authorizationEngine.ts`)
- `freelance_profiles` & `freelance_contracts` (completed assignments)
- `trust_score_records` (provisional/evidence-based indicators)
- `reward_allocations` & `skill_certificates` (verified credentials)
- `src/components/dashboard/AccountRightsPanel.tsx`

## 3. Public vs. Private Data Split

| Layer | Visible Fields | Visibility |
| :--- | :--- | :--- |
| Public Passport (`/p/:handle`) | Display name, approved role badges, bio, skills, work categories, portfolio samples (approved), completed assignment counts, verified client reviews, public certificates (code + title + issuer), languages, service area (State/District), availability, opt-in trust tier badge | Public ONLY if user opts in (`visibility: 'public' | 'network' | 'private'`) |
| Private / Never Public | Legal ID/KYC docs, phone, personal email, home address, payout details, private contracts, internal dispute evidence, disciplinary logs, exact earnings ledger amounts | Owner & authorized Admins only |

## 4. Database Design (Reuses Existing Collections)

Extend `users/{uid}/public/passport` (additive fields only):
- `handle` (unique slug), `visibility`, `headline`, `skills[]`, `workCategories[]`, `languages[]`, `serviceAreas[]`, `availabilityStatus`, `showTrustBadge` (boolean), `showCompletedCount` (boolean), `portfolioItems[]` (bounded <= 20), `updatedAt`.
- Public certificate verification uses **minimal-field API** (`GET /api/passport/verify-cert/:code` → `{ valid, title, issuedAt, holderDisplayName }`) — zero raw PII leak, keeping `skill_certificates` `allow read: if false` in Firestore.

## 5. API Specification

- `GET /api/passport/:handle` — Privacy-filtered public passport.
- `PATCH /api/passport/me` — Owner edits allowed profile/visibility fields only (never badges/counts/trust).
- `GET /api/passport/me/export` — Downloadable clean PDF/JSON resume & verified work-history summary.
- `GET /api/passport/verify-cert/:certCode` — Public minimal verification check.

## 6. Separation & Fairness Rules

- **Strictly separate:** Performance Points, Trust Score, Earnings Ledger, and Payment Records.
- **Not sole selection basis:** Marketplace search/shortlisting displays skills, portfolio, location, language, and availability alongside optional trust badges — never hides new/provisional users.
- **Provisional status:** New accounts clearly display `"Provisional / Building History"` rather than a punitive low score.
- **Appeals & corrections:** Disputed items show neutral `"Under Review"` only to involved parties/admins, never public shaming.

## 7. Phase & Complexity

- **Phase:** Phase 2 (after Firestore migration of `users`, `user_roles`, and `freelance_*`).
- **Complexity:** Medium.
