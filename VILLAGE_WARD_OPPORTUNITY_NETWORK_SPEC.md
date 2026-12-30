# Module 6: Village & Ward Digital Opportunity Centers — Specification

**Date:** 2026-12-29 | **Status:** Planning Only (Not Implemented)

---

## 1. Objective

Operationalize India's grassroots network (**National → State → Division → District → Block/Taluka → Village/Ward**) so verified local partners assist businesses, farmers, students, women, homemakers, retired citizens, and freelancers — **strictly preserving the existing reporter and franchise hierarchy as separate roles**.

## 2. Existing Assets to Reuse

- `src/data/indiaGeography.ts` (**36 States/UTs, 141 Divisions, 786 Districts**) & `src/data/indiaStates.ts`
- `src/components/directory/NetworkDirectoryPanel.tsx` & `src/services/networkDirectoryService.ts` (currently `localStorage` — migrate to `directory_slots` & `vacancy_applications`!)
- `src/components/views/EntrepreneurHubPage.tsx` (currently `localStorage` — migrate civic issues & local opportunities to `civic_issues` & `opportunity_centers`!)
- `src/types/multiRole.ts` (already separates `village_opportunity_partner`, `ward_coordinator`, `block_coordinator`, `district_team`, `state_team`, `franchise_owner`, `reporter`, `editor`, `national_admin`).

## 3. Clear Role Separation (Zero Merging)

| Role | Responsibility | Cannot Do |
| :--- | :--- | :--- |
| Village / Ward Opportunity Partner | Assisted onboarding (farmers, businesses, freelancers), training coordination, local service desk, community issue intake | Approve news, approve own KYC/fees, self-award points, recruit downlines for commissions |
| Block / District / State Coordinator | Verify regional onboarding requests, monitor service SLAs, aggregate regional reports, handle first-level disputes | Access outside-region data, modify financial ledgers |
| Reporter / Correspondent / Editor | Independent journalism, ground coverage, editorial verification | Forced to sell ads or act as paid recruiter |
| Franchise Owner | Licensed regional commercial operations under transparent agreement | Override editorial independence or modify earnings ledger |

## 4. Database Design (Reuses Drafted Collections + 1 Additive)

- **Reuse:** `directory_slots`, `vacancy_applications` (w/ `reviews` subcollection), `civic_issues`, `user_roles`.
- **Additive:** `opportunity_centers/{centerId}`: `name`, `centerType: 'village' | 'ward' | 'block'`, `stateId`, `divisionId`, `districtId`, `talukaId`, `villageOrWardName`, `coordinatorUid`, `servicesOffered[]`, `operatingHours`, `verificationStatus`, `status`, `createdAt`, `updatedAt`.
- **Permissions:** Public reads active center directory (non-PII); regional coordinators read/update assigned geography only; placements & role grants **server/Admin SDK only**.

## 5. API Specification (`/api/opportunity-centers/*`)

- `GET /api/opportunity-centers` — Search by state/division/district/block/village/ward.
- `GET /api/directory/slots` & `POST /api/directory/applications` — Migrates `networkDirectoryService.ts` off `localStorage`.
- `POST /api/opportunity-centers/:id/assist-onboarding` — Submits assisted draft for farmer/business/freelancer (**requires subject's consent + phone/OTP or human verification**).
- `GET /api/opportunity-centers/:id/reports` — Scoped operational metrics (completed verified onboardings, resolved requests, training sessions held).

## 6. Anti-MLM & Partner Safeguards

- **Explicit disclosure:** Exact eligibility criteria, duties, and any applicable registration/service fee disclosed before onboarding.
- **ZERO guaranteed income** and **ZERO downline/recruitment-only commissions**.
- Incentives (if enabled later) tie strictly to verified delivered services and actually collected revenue — logged inside `earnings_records` / `performance_point_transactions`.
- Fair written notice, complaint channel, and appeal workflow before deactivation.

## 7. Phase & Complexity

- **Phase:** Phase 1 (migrate `NetworkDirectoryPanel` off `localStorage`) + Phase 3 (full assisted onboarding & center dashboards). **Complexity:** Medium.
