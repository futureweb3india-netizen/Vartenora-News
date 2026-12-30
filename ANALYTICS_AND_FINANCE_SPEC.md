# Module 11: Analytics, Finance & Organizational Intelligence — Specification

**Date:** 2026-12-29 | **Status:** Planning Only (Not Implemented)

---

## 1. Objective

Provide role-scoped operational intelligence for National & Regional administrators while enforcing **strict four-way financial separation** and server-only authoritative ledger writes.

## 2. Existing Assets to Reuse

- `src/components/performance/EarningsLedgerPanel.tsx` & `src/services/earningsApiClient.ts` (already built!)
- `server/earningsLedgerEngine.ts` (13 `/api/earnings/*` routes, integer-paise math, append-only ledger, forbidden credential rejection)
- `src/components/performance/dashboards/AdminPerformanceAnalyticsSection.tsx`
- `src/services/performance/leaderboardEngine.ts`, `pointsEngine.ts`, `trustScoreEngine.ts`

## 3. Role-Scoped Dashboards

| Role | Metrics Visible | Strictly Hidden |
| :--- | :--- | :--- |
| National Admin (`national_admin` / `super_admin`) | Active/verified users, active businesses/farmers/freelancers, completed work, published news, regional activity, collected revenue & platform fees, pending disputes, quality & security alerts | Raw bank passwords/UPI PINs/cards (never stored anywhere!) |
| Finance Operator (`finance_operator`) | `earnings_records`, `earnings_transactions`, `earnings_disputes`, `payment_records`, reconciliation reports, GST/invoice exports, audit logs | Editorial drafts, non-financial KYC beyond verification flag |
| State / District Team | Assigned region performance, business/farmer/partner activity, completed work, training sessions, open regional complaints | Other states/districts, national revenue totals |
| Individual User / Payee | Own read-only earnings history, own points, own trust status, own disputes | All other users' records |

## 4. Strict Four-Way Financial Separation (Non-Negotiable)

1. **Performance Points** (`performance_point_transactions`) — non-monetary recognition; NEVER auto-converts to cash.
2. **Trust Score** (`trust_score_records`) — evidence-based reliability indicator; NEVER altered solely by earnings or raw complaints.
3. **Earned Monetary Ledger** (`earnings_records`, `earnings_transactions`) — append-only integer-paise payable tracking; server-write only.
4. **Actual Payment & Settlement Records** (`payment_records`, `payout_requests`, `tax_invoices`) — updated ONLY upon verified payment-provider webhook confirmation or dual-authorized `finance_operator` reconciliation with unique UTR reference.

## 5. Legal & Regulatory Guardrail

- **NO escrow service** and **NO stored-value wallet** (`earning_wallets` remains `allow read, write: if false;`) until explicit legal review, RBI/compliance check, and licensed payment-provider approval (e.g., Razorpay Route / Cashfree / Stripe).
- All revenue figures distinguish **Billed / Invoiced**, **Verified Collected**, **Refunded**, and **Pending Dispute**.

## 6. Phase & Complexity

- **Phase:** Phase 1 (migrate `earningsLedgerEngine` from JSON to Firestore transactions) + Phase 3 (regional rollups & reconciliation exports). **Complexity:** High (audit/compliance rigor).
