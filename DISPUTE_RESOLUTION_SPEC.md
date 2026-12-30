# Module 15: Dispute Resolution & User Protection — Specification

**Date:** 2026-12-29 | **Status:** Planning Only (Not Implemented)

---

## 1. Objective

Provide **one transparent, fair, auditable dispute & grievance workflow** unifying news corrections, freelance disputes, earnings disputes, misleading business listings, fake reviews, account misuse, copyright complaints, and regional partner complaints.

## 2. Existing Assets to Reuse

- `src/components/admin/ReportedCorrectionsManager.tsx` & `src/components/article/CorrectionModal.tsx`
- `src/components/performance/trust/EditorialTrustReviewPanel.tsx`
- Existing dispute stores/endpoints: `performance_disputes`, `earnings_disputes` (`/api/earnings/records/:id/disputes`), `freelance_disputes` (`/api/marketplace/.../dispute`).

## 3. Unified Dispute Categories (10)

`non_payment` • `incomplete_work` • `poor_quality_delivery` • `incorrect_job_description` • `misleading_business_listing` • `fake_review` • `account_misuse` • `copyright_complaint` • `news_correction_request` • `regional_partner_complaint`

## 4. Standardized Lifecycle Workflow

```text
SUBMITTED -> EVIDENCE_UPLOADED -> UNDER_REVIEW -> RESPONSE_REQUESTED
   -> DECISION_ISSUED -> [APPEAL_SUBMITTED -> APPEAL_REVIEW] -> CLOSED
```

- Every state transition records `actorUid`, `actorRole`, `reason`, `timestamp`, and immutable audit log.
- Parties have a clear response window (e.g., 72 hours) before default review proceeds.
- Appeals go to a **different, senior reviewer** (never the original decision maker).

## 5. Database Design (Unified Wrapper, Preserving Existing Ledgers)

- **Additive collection:** `support_disputes/{ticketId}`: `category`, `relatedCollection`, `relatedEntityId`, `complainantUid`, `respondentUid?`, `summary`, `status`, `assignedReviewerUid`, `evidencePaths[]` (under `/private/disputes/{ticketId}/*`), `decisionNote`, `appealStatus`, `appealReviewerUid`, `createdAt`, `updatedAt`, `closedAt`.
- Existing monetary `earnings_disputes` and `performance_disputes` remain intact and link via `relatedCollection` + `relatedEntityId` — preserving four-way separation!

## 6. Privacy & Storage Rules

- Private dispute evidence stored strictly at `/private/disputes/{ticketId}/{fileName}`: readable **only** by ticket parties + authorized reviewers/admins; zero public URLs.
- Public news correction outcomes appear ONLY as transparent editorial correction notes on the affected article (never exposing complainant PII).
- Unresolved complaints NEVER automatically lower Trust Score or confiscate earnings.

## 7. Phase & Complexity

- **Phase:** Phase 2 (unified ticket console reusing existing Earnings/Marketplace/Corrections queues). **Complexity:** Medium.
