# Vartenora News — Trust Score Engine Methodology

## 1. Core Principle: Separate from Performance Points
The **Trust Score Engine** measures verified editorial credibility and accountability independently from the **Performance Points Engine**.

- High publishing volume, revenue, training completions, or total Performance Points **do not** automatically raise a user's Trust Score.
- All Trust Score calculations, validations, grievance gates, appeals, and restorations execute strictly on the authoritative backend (`/server.ts` → `src/services/performance/trustScoreEngine.ts`).

---

## 2. 100-Point Weighted Model

| # | Pillar | Field Key | Weight | What It Measures |
|---|--------|-----------|--------|------------------|
| 1 | Factual Accuracy | `accuracy_score` | **35%** | Verified factual precision, accurate names/figures/dates, zero fabricated claims |
| 2 | Source & Evidence Quality | `source_quality_score` | **20%** | Primary source corroboration, documented records, transparent attribution |
| 3 | Editorial & Ethical Compliance | `editorial_compliance_score` | **20%** | Ethics compliance, defamation safety, privacy, non-sensational reporting |
| 4 | Timeliness & Professional Responsibility | `responsibility_score` | **10%** | Dependable filing discipline, assignment ownership, professional conduct |
| 5 | Verified Grievance Resolution & Accountability | `grievance_resolution_score` | **10%** | Accountable response and resolution on verified complaints |
| 6 | Corrections & Transparency | `correction_transparency_score` | **5%** | Prompt, honest disclosure and verified corrections when errors occur |
| **Total** | | | **100%** | `round2(Σ pillar_i × weight_i)` clamped to `[0, 100]` |

---

## 3. Trust Score Levels & New-User Rule

| Score Range | Level Code | Display Label |
|-------------|------------|---------------|
| Fewer than 3 verified reviews | `provisional` | **Provisional / Not Enough History** |
| 90–100 | `excellent_trust` | **Excellent Trust** |
| 80–89.99 | `very_good` | **Very Good** |
| 70–79.99 | `good` | **Good** |
| 60–69.99 | `needs_improvement` | **Needs Improvement** |
| Below 60 | `review_required` | **Review Required** |

- **No Fake Perfect Score:** New reporters never display `100/100`. Until at least `3` documented, verified editorial evaluations exist, the engine returns `current_trust_score: null`, `is_provisional: true`, and `"Provisional / Not Enough History"`.

---

## 4. Mandatory Safeguards & Due-Process Rules

1. **Documented & verified evidence only:** Every score adjustment requires `evidence_verified: true`, a non-empty `evidence_reference`, and a transparent explanation (minimum 10 characters).
2. **Zero penalty for raw complaints:** Filing a complaint logs the grievance with `score_delta_applied: 0`.
3. **Formal investigation before adverse action:** Complaints cannot reduce a Trust Score until `investigation_started_at` is set and `investigation_completed: true` with verified evidence.
4. **Reporter opportunity to respond:** Adverse grievance resolution is blocked unless the reporter submitted a response (`reporter_responded_at`) or the response window expired (`72 hours` default).
5. **Immutable evidence & reviewer record:** Every change appends to `trust_score_history` and `performance_audit_logs` with `evidence_reference`, `reviewer_id`, `previous_score`, `new_score`, and `reason`.
6. **Transparent explanation:** Explanations are shown to the affected reporter inside their Score & Review History.
7. **Appeals workflow:** Reporters can appeal adverse assessments with supporting evidence.
8. **Score restoration on overturn:** Approving an appeal appends a restoring `APPEAL_RESTORATION` entry (preserving the original record immutably), reverts the exact pillar deltas, and marks the grievance `overturned_restored`.
9. **Franchise protection:** `franchise` and `franchise_owner` roles (as well as reporters/correspondents/users) are strictly blocked from modifying or reducing any reporter's Trust Score. Editors cannot evaluate their own Trust Score.
10. **Confidentiality & access control:** Internal `confidential_note` fields are stored server-side only and stripped from reporter/unauthorized responses. Public badges (`/api/trust/badge/:userId`) only return the non-confidential level label and never expose scores, complaints, or disciplinary information.

---

## 5. Backend API Endpoints

- `GET /api/trust/weights` — Public read of weights, pillars, level bands, and provisional threshold.
- `GET /api/trust/badge/:userId` — Public non-confidential status badge only.
- `GET /api/trust/dashboard/:userId` — Authenticated reporter (own record, redacted) or authorized reviewer (`editor`, `admin`, `super_admin`).
- `GET /api/trust/overview` — Authorized editorial reviewers only.
- `POST /api/trust/evaluations` — Authorized editorial reviewers only; requires verified evidence and explanation.
- `POST /api/trust/corrections` — Authorized editorial reviewers only; logs proactive disclosures vs. post-review corrections.
- `POST /api/trust/grievances` — Logs a complaint with zero score penalty.
- `POST /api/trust/grievances/:caseId/start-investigation` — Authorized reviewers only; opens a 72-hour reporter response window.
- `POST /api/trust/grievances/:caseId/respond` — Subject reporter (or admin) submits factual response & counter-evidence.
- `POST /api/trust/grievances/:caseId/resolve` — Authorized reviewers only; enforces due-process gates for adverse findings.
- `POST /api/trust/appeals` — Subject reporter (or admin) appeals an assessment.
- `POST /api/trust/appeals/:appealId/review` — Authorized reviewer overturns & restores score or rejects with rationale.

---

## 6. Verification
Run automated unit tests with:
```bash
npm run test:trust
```
