# Module 16: Data Protection, Backup & Disaster Recovery — Specification

**Date:** 2026-12-29 | **Status:** Planning Only (Not Implemented)

---

## 1. Objective

Establish disciplined data governance, privacy engineering aligned with India's **Digital Personal Data Protection (DPDP) framework** (subject to independent legal review — **do NOT claim legal compliance without formal verification**), secure backups, and tested disaster recovery.

## 2. Data Classification Matrix

| Tier | Examples | Storage & Access | Caching |
| :--- | :--- | :--- | :--- |
| **T0 — Public** | Published news, public Vigyapan, active business/course catalogs, aggregated stats (`sampleSize >= 5`) | Firestore public reads, CDN-friendly | Safe for CDN & SW cache |
| **T1 — Internal / Network** | Draft news, open job proposals (client/applicant only), regional reports | Firestore RBAC + ABAC | Never public cache |
| **T2 — Personal / PII** | Email, phone, DOB, resume, address, private messages | `users/{uid}/private/*`, `/private/resumes/*` | Strictly Network-Only |
| **T3 — Highly Sensitive / Audit** | KYC documents, payout profiles, contracts, earnings ledgers, audit logs, dispute evidence | Owner/Admin/Finance server-only; append-only logs; **zero raw bank passwords/UPI PINs/cards** | Never cached; encrypted at rest |

## 3. Privacy & User Rights Workflows (DPDP Readiness Assessment)

- **Notice & Consent:** Plain-language Hindi/English consent records (`consent_logs/{id}`: purpose, version, timestamp, granted/withdrawn) before collecting non-essential data or marketing opt-ins.
- **Right to Access / Export:** Authenticated user self-service data export (`GET /api/privacy/my-data-export` → JSON summary of profile, roles, posts, applications, ledger).
- **Right to Correction:** Inline profile & dispute-backed correction workflows.
- **Right to Erasure vs. Lawful Retention:** Account deletion anonymizes public profile & revokes Auth/sessions while retaining legally mandated tax/financial/audit ledger records under restricted archive status for statutory retention windows (confirm exact durations with Indian legal counsel!).
- **Children's Data & Grievance Officer:** Require legal review on age-gating rules and publish Grievance Officer contact details in `LegalPolicyPage.tsx`.

## 4. Backup & Disaster Recovery Plan

- **Primary Database:** Enable Cloud Firestore **automated daily exports** to a separate locked GCS backup bucket + **Point-in-Time Recovery (PITR, 7-day window)** once project billing & ownership are confirmed.
- **Cloud Storage:** Enable bucket object versioning & lifecycle retention for `/private/invoices`, `/private/certificates`, and `/private/contracts`.
- **Targets (Initial Production):** RPO <= 24 hours (<= 1 hour with PITR); RTO <= 4 hours.
- **Restore Drills:** Quarterly restore test into an isolated staging Firebase project (`demo-restore-*`), verifying record counts, rule checks, and login.
- **Secrets Management:** Store `PERFORMANCE_SESSION_SECRET`, `RESEND_API_KEY`, `GEMINI_API_KEY`, and Admin SDK credentials strictly in cloud Secret Manager — never in git or `.env` files committed to source control.

## 5. Incident Response Basics

1. Detect (structured error logs + auth/ABAC alert spikes) → 2. Contain (revoke compromised claims/sessions, rotate keys, enable read-only mode if needed) → 3. Investigate (immutable audit logs) → 4. Notify affected users/authorities per legal guidance → 5. Post-mortem & test fix.

## 6. Legal Review Note

This document is an **engineering readiness plan**, NOT legal certification. Formal review by qualified Indian privacy/fintech counsel is required before claiming DPDP compliance, enabling real payments, or launching paid partner programs.
