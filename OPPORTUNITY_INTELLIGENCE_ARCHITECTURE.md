# OPPORTUNITY INTELLIGENCE ARCHITECTURE — Phase 2 Plan

> **Phase:** Phase 2 — National Opportunity Intelligence System (Planning Only)  
> **Date:** 2026-12-30  
> **Strict Constraint:** Zero production code, Firebase configuration, rules, indexes, or live database records modified in this phase.  
> **Goal:** Evolve the existing working intelligence baseline (`server/ecosystemEngine.ts` + `server/opportunityGraphEngine.ts` + `OpportunityMatchesTab.tsx`) into a complete, 5-level, privacy-safe, provenance-verified National Opportunity Intelligence System across India.

---

## 1. Existing Architecture Review (Reuse — Do Not Duplicate)

A direct inspection of the live codebase confirms the following components already exist and MUST be reused:

| Existing Asset | Current Capability (Verified) | Phase 2 Expansion Target |
| :--- | :--- | :--- |
| `server/ecosystemEngine.ts` (`computeOpportunityIntelligence`) | Runtime `national` & `state` overview counts (`activeBusinesses`, `verifiedBusinesses`, `activeFarmerListings`, `openMarketplaceGigs`, `completedMarketplaceGigs`, `publishedCourses`, `issuedSkillCertificates`), `regionalBreakdown` (`sampleSize >= 5`), 2 rule-based `opportunityGaps` | Extend to **5 geo levels** (`national → state → district → block → village_ward`), period-over-period trends, 3-tier provenance envelope, and persisted `opportunity_aggregates` snapshots |
| `server/opportunityGraphEngine.ts` + `/api/opportunities/*` | Deterministic match scoring (`0..100`) for Work, Courses, Businesses, and Agri Service Requests; bilingual explainable reasons; per-user `save`/`dismiss` prefs; public `/api/opportunities/gaps` (`sampleSize >= 5`) | Add 6-scenario recommendation triggers (digital marketing needs, photography/video deficits, underserved locations, farmer service routing, skill-course recommendations) |
| `src/components/views/EcosystemHubPage.tsx` (`intelligence` tab) | Renders 8 national KPI cards + `dataSource` / `computedAt` / `privacyThreshold` bar + gap cards | Upgrade into interactive drill-down dashboards (`National → State → District → Block → Village/Ward`) with explicit 3-tier provenance badges |
| `src/components/ecosystem/OpportunityMatchesTab.tsx` (`matches` tab) | State selector, personalized matches with `Save`/`Dismiss`, privacy-suppressed gap table | Reuse card patterns + add district/block filters and category focus tabs (`Freelance`, `Business`, `Agri`, `Skills`) |
| `src/data/indiaGeography.ts` & `src/data/indiaStates.ts` | 36 States/UTs, 141 divisions, 786 districts | Canonical taxonomy source; lazily add `talukas`/`cities`/`wards`/`villages` on demand (never bloat JS bundle) |
| `src/services/performance/leaderboardEngine.ts` | Period-based snapshot architecture (`periodId`) | Reuse identical monthly/weekly snapshot pattern for opportunity growth reports |

> **Important Note on Existing Data Source Reality:** Today, `ecosystemEngine`, `marketplaceEngine`, and `opportunityGraphEngine` read from **local JSON ledgers (`data/*.json`)**. Phase 2 architecture uses a `StateRepository` / `IntelligenceSourceAdapter` so the exact same analytics logic runs on Dev JSON today and **Cloud Firestore** once live credentials and migration are approved.

---

## 2. End-to-End System Architecture

```mermaid
flowchart TB
  subgraph Sources["Authoritative Verified Data Sources (Read-Only Projection)"]
    MKT["Freelance Marketplace\n(open, assigned, completed works)"]
    BIZ["Local Businesses\n(verified status, products, inquiries)"]
    FRM["Farmer Digital Market\n(produce listings, service requests)"]
    SKL["Skills Academy\n(courses, enrollments, certs)"]
    PAS["Opt-In Passports\n(public skills & availability ONLY)"]
    VIG["Vigyapan & Ads\n(active non-expired ad demand counts)"]
    DIR["Directory Slots\n(active village/ward partners & vacancies)"]
  end

  subgraph Pipeline["Intelligence Computation Pipeline (Server-Side Only)"]
    NORM["Geo & Category Normalizer\n(GeoRef + 17 Canonical Categories)"]
    AGG["Batch Aggregator\n(Daily + Monthly Period Snapshots)"]
    GATE["Privacy & Accuracy Gate\n(n >= 5 public, n >= 10 trend deltas, zero PII)"]
    PROV["Provenance Classifier\n(verified_actual | estimated | ai_prediction)"]
    REC["Ethical Recommendation Engine\n(6 Matching Scenarios + Reason Tags)"]
    AI["Optional AI Summarizer (Phase 6)\n(Server-side Gemini summarizing ONLY verified aggregates)"]
  end

  subgraph Store["Read-Optimized Storage"]
    SNAP["opportunity_aggregates\n(Immutable period snapshots)"]
    HIST["opportunity_growth_series\n(MoM / QoQ deltas)"]
    PREF["opportunity_preferences\n(User save/dismiss/skill prefs)"]
  end

  subgraph Views["Interactive Permission-Scoped Dashboards"]
    PUB["Public National & State Views\n(n >= 5, zero PII)"]
    REG["Regional Partner / Team Views\n(District / Block / Village-Ward inside GeoAssignmentScope)"]
    ADM["National Admin Intelligence Console\n(Full India + suppressed diagnostic counts + recompute trigger)"]
  end

  Sources --> NORM --> AGG --> GATE --> PROV
  PROV --> SNAP
  PROV --> HIST
  SNAP --> REC
  PREF --> REC
  SNAP --> AI
  SNAP --> PUB
  SNAP --> REG
  SNAP --> ADM
  REC --> PUB
  REC --> REG
```

---

## 3. Core Feature Coverage Matrix (All 13 Required Features)

| # | Required Feature | Primary Data Inputs | Calculation / Metric | Output Tier |
| :- | :--- | :--- | :--- | :--- |
| 1 | **National opportunity dashboard** | All active verified modules | Total active demand, verified supply, completed work, active businesses, farmers, issued certs | `verified_actual` |
| 2 | **State-wise & district-wise intelligence** | `GeoRef.stateId`, `districtId` | State/district breakdowns, demand/supply ratio, suppressed cells flagged `< 5` | `verified_actual` |
| 3 | **Block, village & ward dashboards** | `GeoRef.blockId`, `villageId`, `wardId` | Hyperlocal service needs, active partners, open seats; stricter access scope | `verified_actual` |
| 4 | **Freelance demand analysis** | `marketplace.works` (by category, mode, status) | Open demand, application density, median budget band *(non-PII)*, fill time | `verified_actual` |
| 5 | **Local business service demand** | `businesses`, `business_inquiries`, `vigyapan_campaigns` | Businesses without active promotion/ads/media signals → service need indicator | `verified_actual` + `estimated` |
| 6 | **Farmer & agricultural service demand** | `farmer_products`, `agriServiceRequests` | Open requests by type (`packaging`, `transport`, `grading`, `marketing`, `cold_storage`, `photography`) | `verified_actual` |
| 7 | **Skill demand analysis** | `works.skillsRequired` vs `passports.skills` + `certificates` | Gap = `max(0, demandSkills - supplySkills)` per region (suppressed if `n < 5`) | `verified_actual` / `estimated` |
| 8 | **Regional employment trends** | Period snapshots (`2026-11`, `2026-12`, ...) | Period-over-period % change in completed works & active listings (**only when prior `n >= 10`**) | `verified_actual` |
| 9 | **Local service availability** | Verified `businesses`, public `passports`, `directory_slots` | Count of active providers per category per region | `verified_actual` |
| 10 | **Regional opportunity gap analysis** | Demand minus Supply normalized per region | Underserved flag when `demand >= 3` and `demand / max(1, supply) >= 1.5` (with `n >= 5`) | `estimated` |
| 11 | **Verified business activity analytics** | `businesses` (`verified`), `products`, `inquiries`, `reviews` | Verification rate, inquiry volume, average review band *(never exposing owner phone/KYC)* | `verified_actual` |
| 12 | **Completed work statistics** | `marketplace.works` (`COMPLETED`, `PAID`) | Completed count by category/region, completion rate, repeat-client indicator *(aggregated)* | `verified_actual` |
| 13 | **Opportunity growth reports** | `opportunity_growth_series` | Downloadable CSV + executive summary comparing 2+ periods with exact sample sizes | `verified_actual` + optional `ai_prediction` |

---

## 4. Three-Tier Data Provenance Standard (Mandatory on Every Response & Card)

Every API payload and dashboard widget MUST explicitly declare one of three provenance labels — **never blended silently**:

1. **`verified_actual` (`वास्तविक सत्यापित डेटा`):** Direct counts summed from real, non-deleted, non-test database records. Shows exact `source`, `periodId`, `computedAt`, and `sampleSize`.
2. **`estimated` (`अनुमानित विश्लेषण`):** Deterministic analytical ratios or gap classifications derived from `verified_actual` counts (e.g., *underserved area score*, *digital promotion need flag*). Clearly states the formula and underlying sample count.
3. **`ai_prediction` (`AI अनुमानित सुझाव`):** Optional future natural-language summaries or directional forecasts generated by server-side Gemini **exclusively from `verified_actual` aggregates**. Requires a visible disclaimer (`"AI-generated analytical estimate based on limited platform history — not a guaranteed forecast."`) and **never invents numeric counts where source data is zero**.

### Anti-Fabrication Rules
- If a district has `0` records → return `sampleSize: 0`, `status: 'no_data'`, and show `"अभी पर्याप्त डेटा उपलब्ध नहीं"` (never mock zeros as trends or fill dummy numbers).
- If `1 <= sampleSize < 5` → return `suppressed: true`, `metrics: null`, and show `"गोपनीयता सुरक्षा हेतु डेटा छिपाया गया (न्यूनतम 5+ रिकॉर्ड आवश्यक)"`.
- Exclude `isTestData === true` records from production intelligence aggregates.
- Exclude `suspended` users, `private` passports, `rejected`/`closed`/`expired` Vigyapan, and `DRAFT` work listings.

---

## 5. Security & Permission Boundaries Summary

- **Public Users (Unauthenticated):** `national` and `state` aggregates (`sampleSize >= 5`), plus district-level **totals only** when `sampleSize >= 5`. Zero personal names, phones, emails, UIDs, or earnings.
- **Authenticated Users (`public_user`, `freelancer`, `business_owner`, `farmer_producer`):** Everything public + own personalized `/api/opportunities/recommendations` derived from their own skills/region.
- **Regional Teams (`ward_coordinator`, `block_coordinator`, `district_team`, `state_team`):** Drill-down access to `block` / `village_ward` dashboards strictly **inside their assigned `GeoAssignmentScope`** (downward containment enforced on server).
- **National Admin (`national_admin` / `super_admin`):** Full India drill-down, visibility into suppressed-cell counts (aggregate metadata only, still zero unauthorized KYC leak), CSV growth export, and idempotent `POST /api/intelligence/recompute` trigger.

---

## 6. Phased Delivery Dependency

1. **Prerequisite:** Phase 1 foundation + live Firestore repository (or local JSON dry-run pilot first).
2. **Stage 2A (Data Model & Normalizer):** Additive `GeoRef` + `opportunity_aggregates` schema + batch recompute engine.
3. **Stage 2B (Matching & Gap Rules):** Expand `server/opportunityGraphEngine.ts` to cover all 6 recommendation scenarios.
4. **Stage 2C (Interactive Dashboards):** Upgrade `EcosystemHubPage` (`intelligence` + `matches`) and add regional drill-down panel to `SuperAdminConsole` / regional portals.
5. **Stage 2D (Growth Reports & Optional AI Summary):** Period snapshots, CSV export, and optional Gemini narrative layer behind server-side proxy.
6. **Stage 2E (Verification Gate):** Execute full test plan (`OPPORTUNITY_TEST_PLAN.md`) including privacy suppression and cross-region RBAC tests.
