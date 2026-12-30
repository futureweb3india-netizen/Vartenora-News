# Module 7: AI Fraud Prevention & Platform Integrity System — Specification

**Date:** 2026-12-29 | **Status:** Planning Only (Not Implemented)

---

## 1. Objective

Detect suspicious activity across jobs, news, businesses, reviews, certificates, points, earnings, and regional permissions — generating **evidence-backed risk flags for mandatory human review** rather than automated punishment.

## 2. Existing Assets to Reuse

- `src/services/performance/pointsEngine.ts` (idempotency keys & anti-gaming rules)
- `src/services/performance/trustScoreEngine.ts` (evidence-based scoring; complaint alone never drops score)
- `server/earningsLedgerEngine.ts` (append-only audit logs, forbidden credential guard, duplicate UTR lock)
- `server/authorizationEngine.ts` (regional ABAC + immutable audit trail)

## 3. Detection Signals & Risk Rules (12 Categories)

| Category | Deterministic / AI Signal | Initial Action |
| :--- | :--- | :--- |
| Fake / scam job posts | Requests upfront fees/UPI PIN/OTPs, unrealistic guaranteed-income keywords, duplicate descriptions | Hold in review queue (`pending_review`) |
| Duplicate job posts | Normalized text hash + same client + same district within 7 days | Flag duplicate, suggest merge |
| Suspicious business profiles | Duplicate phone/GST/address across unrelated owners, stock image reuse | Mark verification pending |
| Fake reviews | Self-review, burst velocity (>5 reviews/hour/account), identical phrasing | Quarantine review pending human check |
| Duplicate news submissions | Similarity score > threshold vs published `news` | Alert editor in `EditorialPortalPage` |
| Suspicious certificate claims | Unmatched issuer code or tampered metadata | Mark `"Unverified"` until checked |
| Abnormal points activity | Spike > 3× peer baseline or rapid self-dealing loops | Freeze *new* bonus award pending audit |
| Suspicious payment patterns | Repeated refunds, split invoices, duplicate UTR attempts | Escalate to `finance_operator` |
| Spam applications | >20 identical cover letters/hour | Rate limit + CAPTCHA / cooldown |
| Repeated fraudulent submissions | >=3 upheld flags within 30 days | Human escalation review |
| Suspicious account activity | Impossible geo-hop, credential stuffing bursts | Rate limit + session re-verification |
| Misuse of regional permissions | Out-of-region read/export attempts | Immediate ABAC block + audit alert |

## 4. Database Design (Additive Firestore)

- `fraud_risk_flags/{flagId}`: `entityType`, `entityId`, `subjectUid`, `riskCategory`, `severity: 'low' | 'medium' | 'high'`, `confidenceScore`, `evidenceSummary`, `signalOrigin: 'rule' | 'ai_model' | 'user_report'`, `status: 'open' | 'reviewing' | 'dismissed' | 'upheld' | 'appealed'`, `assignedReviewerUid`, `resolutionNote`, `createdAt`, `resolvedAt`.
- **Permissions:** Strictly `allow read: if isAdmin(); allow write: if false;` — zero public exposure, zero client writes. Never leaks private evidence to accused competitor/reporter.

## 5. Mandatory Safety & Fairness Guarantees

1. **AI flag ≠ proof of guilt.** Every adverse decision requires a trained human reviewer.
2. **NO auto-confiscation of earnings** and **NO permanent account suspension** solely on AI predictions.
3. **Anti-retaliation:** False or malicious complaints are tracked; single unreviewed complaint never penalizes Trust Score.
4. **Right to appeal:** Every upheld flag supports an appeal path with documented evidence and immutable audit history.

## 6. Phase & Complexity

- **Phase:** Phase 1 (deterministic rules for duplicate jobs, scam keywords, rate limits) + Phase 3 (AI similarity/anomaly flags). **Complexity:** Medium-High.
