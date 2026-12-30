# Module 1: National Opportunity Intelligence System — Specification

**Date:** 2026-12-29 | **Status:** Planning Only (Not Implemented)

---

## 1. Objective

Aggregate verified economic, employment, freelance, business, farmer, and skill-demand signals across India's 6-level geography (**National → 36 States/UTs → 141 Divisions → 786 Districts → Blocks/Talukas → Villages/Wards**) using `src/data/indiaGeography.ts`.

## 2. Existing Assets to Reuse

- `src/data/indiaGeography.ts` & `src/data/indiaStates.ts` (hierarchy taxonomy)
- `src/components/performance/dashboards/AdminPerformanceAnalyticsSection.tsx` (dashboard shell pattern)
- `server/marketplaceEngine.ts` (verified gig demand/completion counts)
- `src/services/performance/leaderboardEngine.ts` (period snapshot pattern)

## 3. Core Features

1. Multi-level drill-down dashboards: National → State → Division → District → Block → Village/Ward.
2. Freelance demand vs. active verified provider supply heatmap (by 17 existing categories).
3. Local business digital-service demand (marketing, photography, video, listings).
4. Farmer/agricultural service demand (packaging, transport, equipment, market promotion).
5. Skill-gap detection linking underserved categories to `skill_courses`.
6. Regional performance comparisons and verified growth trends (period-over-period).

## 4. Database Design (Additive Firestore)

- **Collection:** `opportunity_aggregates/{period_geoKey_category}`
  - Required fields: `periodId`, `geoLevel`, `geoId`, `stateId`, `category`, `activeGigsCount`, `completedGigsCount`, `verifiedBusinessesCount`, `activeProvidersCount`, `farmerListingsCount`, `demandSupplyRatio`, `isEstimate` (`false` for actuals), `dataSource`, `sampleSize`, `computedAt`.
  - **Privacy threshold:** Suppress or bucket any cell where `sampleSize < 5` to prevent re-identification.
  - **Permissions:** Public read **only** for `geoLevel in ['national', 'state', 'district']` with `sampleSize >= 5`; regional team reads assigned geography; write = **server/Admin SDK only** (`allow write: if false`).
  - **Indexes:** `(geoLevel ASC, parentGeoId ASC, periodId DESC)`, `(stateId ASC, category ASC, periodId DESC)`.

## 5. API Specification (Express)

- `GET /api/intelligence/overview?period=2026-12` — National summary (actual counts + timestamps).
- `GET /api/intelligence/geo/:level/:geoId?period=...&category=...` — Drill-down with RBAC check for granular block/ward data.
- `GET /api/intelligence/gaps?stateId=...&districtId=...` — Highlighted underserved skill/service categories (`sampleSize >= 5`).
- `GET /api/intelligence/recommendations` (authed) — Personalized suggestions for freelancers, businesses, farmers, or trainers strictly based on actual aggregate rows + user's own skills/location.
- `POST /api/intelligence/recompute` (national_admin / scheduler) — Idempotent batch recomputation.

## 6. AI Safeguards & Accuracy Rules

- Clearly label every card: **Actual Verified Data** vs **Trend Estimate** vs **AI Recommendation**.
- Show `dataSource` and `computedAt` timestamp on every metric.
- Zero PII exposed in public analytics; never infer sensitive personal attributes.
- Never fabricate demand numbers when a district has zero records — render an honest "Insufficient Data (<5 verified records)" state.

## 7. Implementation Phase & Complexity

- **Phase:** Phase 3 (after Firestore migration of Marketplace, Business & Farmer listings).
- **Complexity:** Medium-High.
- **Dependencies:** Live Firestore, scheduled aggregation job, populated seed/pilot data.
