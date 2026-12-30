# OPPORTUNITY TEST PLAN — Accuracy, Privacy, RBAC & E2E Verification

> **Phase:** Phase 2 — Planning Only (No tests executed or code modified in this phase)  
> **Existing Baseline Tests to Keep Green:** `npm run test:all` (14 suites, **82/82 PASS** as of 2026-12-30, including `test:ecosystem` 8/8 and `test:opportunities` 3/3).

---

## 1. Test Pyramid & Coverage Goals

| Test Layer | Tooling | Target Scope | Blocking Gate? |
| :--- | :--- | :--- | :---: |
| **Unit Tests** | Node native `tsx --test` | Geo normalization, aggregation math, 3-tier provenance, suppression rules, 6 matching scenarios, fairness floor | **Yes** |
| **API Integration Tests** | Express supertest / `fetch` against test app | Query validation, cursor limits, RBAC 401/403 enforcement, CSV export suppression, recompute idempotency | **Yes** |
| **Security & Rules Tests** | `test:rules-static` + Firebase Emulator (`test:emulators` in Java/CI) | Public blocked from suppressed/block/village aggregates; owner-only `opportunity_preferences`; client writes denied on aggregates | **Yes (before live deploy)** |
| **UI / E2E Tests** | Playwright (Phase 8) | Drill-down breadcrumbs, empty/suppressed states, Hindi/English toggle, Save/Dismiss persistence, mobile responsive layout | **Yes (before launch)** |

---

## 2. Detailed Verification Test Matrix

### A. Data Accuracy & Anti-Fabrication Tests
1. **Zero-Data Honesty:** Empty database returns `sampleSize: 0`, `gapStatus: 'insufficient_data'`, `metrics: null` (or explicit `0` only in non-suppressed national overview) — never fabricates dummy counts.
2. **Test-Data Exclusion:** Records with `isTestData: true`, `status: 'DRAFT'`, `status: 'hidden'`, or suspended owner accounts are excluded from every aggregate count.
3. **Vigyapan Freshness Parity:** Only ads satisfying `isVigyapanLive(c)` are counted in `activeVigyapanCount`; expired, paused, closed, and rejected ads are excluded.
4. **No Double-Counting Across Levels:** Sum of district `openWorksCount` (local) + `remote` national bucket equals exact `national.openWorksCount`.
5. **Growth Delta Guard:** Jumping from `previousPeriodValue = 2` to `actualValue = 6` returns `deltaAbsolute: +4` and **`deltaPercent: null`** (because baseline `< 10`). When baseline `= 20` and current `= 25`, returns `deltaPercent: 25`.
6. **3-Tier Provenance Labeling:** Every endpoint payload includes valid `dataType` (`'verified_actual' | 'estimated' | 'ai_prediction'`), `sourceName`, `periodId`, `computedAt`, `sampleSize`, and `disclaimer`.
7. **Deterministic Recompute Idempotency:** Running `recompute(periodId)` twice produces identical document IDs, counts, ratios, and hashes (zero drift or duplication).

### B. Privacy & Re-Identification Protection Tests
8. **Public Suppression Floor (`n < 5`):** Any cell with `sampleSize = 1..4` returns `suppressed: true`, `metrics: null`, `estimates: null` for public/non-admin callers.
9. **Complementary Suppression:** When a state has 1 suppressed district (`n=2`) and 1 public district (`n=8`), public response masks against reverse-subtraction leaks.
10. **Zero PII Leakage Audit:** Deep recursive key scan across public `/api/intelligence/*`, `/api/opportunities/gaps`, and exported CSV confirms **zero** occurrences of `email`, `phone`, `uid`, `clientUid`, `ownerUid`, `farmerUid`, `aadhaar`, `pan`, `upi`, `bank`, `netPayablePaise`, or `trustScore`.
11. **Private Passport Exclusion:** Users with `visibility: 'private'` or `'network'` never contribute to public `activePublicProvidersCount`, skill supply counts, or external matching.
12. **4-Way Ledger Isolation:** Static & runtime tests verify `opportunity_aggregates` code never imports or queries `earning_ledgers`, `payment_records`, `performance_point_transactions`, or `trust_score_records`.

### C. Recommendation & Fairness Tests (All 6 Scenarios)
13. **Scenario 1 (Freelance Work):** Matches exact skill + district higher than unrelated remote listing; excludes user's own posted work.
14. **Scenario 2 (Digital Marketing Need):** Only flags businesses with `activeVigyapanCount === 0` AND `publicOptInForOutreach === true`.
15. **Scenario 3 (Media Deficit):** Triggers `media_deficit_alert` when `mediaDemand >= 3` and `ratio >= 1.5` (with `n >= 5`); suppresses below `n < 5`.
16. **Scenario 4 (Farmer Services):** Matches `packaging`/`transport` requests strictly to same-region matching providers.
17. **Scenario 5 (Skill Courses):** Prioritizes published courses addressing highest regional demand-minus-supply skill gap, excluding already-enrolled courses.
18. **Scenario 6 (Underserved Locations):** Flags district/block with `sampleSize >= 5` and zero active partner seat.
19. **Newcomer Fairness Floor:** Newly verified freelancer with 0 completions still receives `fairReliabilityBand >= 0.55` and appears inside top results when skills/location match.
20. **User Control Loop:** `save → unsave → dismiss → restore` persists cleanly per user and never leaks across accounts.

### D. Authorization & Regional Containment Tests
21. **Guest Boundary:** Unauthenticated `GET /api/intelligence/geo/block/:id` and `/village_ward/:id` return `401` / `403`.
22. **Cross-District Denial:** `district_team` assigned to Jaipur receives `403 GEO_SCOPE_DENIED` requesting Bhopal block/village dashboard.
23. **Cross-State Denial:** `state_team` assigned to Rajasthan receives `403` requesting Madhya Pradesh internal suppressed counts.
24. **Admin Recompute Gate:** Non-admin calling `POST /api/intelligence/recompute` receives `403 FORBIDDEN`.
25. **Preference Isolation:** User A cannot read or overwrite `opportunity_preferences/userB`.

### E. AI Summary Safety Tests (Phase 6)
26. **Grounded Input Check:** AI summary generator rejects/flags output if it mentions numeric figures not present in the source verified aggregate JSON.
27. **Cache Invalidation:** Changing source counts changes `sourceAggregateHash` and invalidates stale summary automatically.
28. **Graceful Degradation:** When `GEMINI_API_KEY` is missing or times out, dashboard continues rendering 100% of `verified_actual` and `estimated` widgets cleanly without crashing.

---

## 3. Manual QA Acceptance Checklist (Before Any Phase 2 Live Rollout)

- [ ] Desktop (`1440px`) and Mobile (`390px`) drill-down navigation (`National → State → District → Block`) works without horizontal page overflow.
- [ ] Switching language (`हिन्दी ↔ English`) updates all headers, provenance labels, table columns, and disclaimers accurately.
- [ ] Sparse/zero-data regions show honest guidance (zero fake placeholder metrics).
- [ ] CSV export opens cleanly in Excel/Sheets with UTF-8 Hindi headers and zero suppressed/PII fields.
- [ ] `npm run lint`, `npm run build`, `npm run test:all`, and (in Java/CI env) `npm run test:emulators` all exit `0`.
