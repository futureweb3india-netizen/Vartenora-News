# REGIONAL ARCHITECTURE PLAN — 5/6-Level India Geo-Hierarchy

> **Phase:** Phase 1 — Planning Only (No code or DB modified)  
> **Reuses Directly:** `src/data/indiaGeography.ts` (36 States/UTs, 141 divisions, 786 districts), `src/data/indiaStates.ts`, `src/services/locationService.ts`, `src/services/networkDirectoryService.ts`, `src/components/directory/NetworkDirectoryPanel.tsx`, `src/types/multiRole.ts` (`GeoScopeLevel`, `GeoAssignmentScope`)

---

## 1. Hierarchy Structure (Preserved & Standardized)

Existing portal collections and `firestore.rules` already recognize India's administrative layers. We standardize them into one canonical hierarchy path with optional **Division** and **Urban City/Town** support:

```
Country (IN — National)
  └── State / UT (36 — LGD state_code)
        ├── [Optional Grouping] Division (141 — existing `divisions` collection & `indiaGeography.ts`)
        └── District (786 — LGD district_code)
              ├── Block / Taluka / Tehsil (`talukas` collection)
              │     └── Village / Gram Panchayat (`villages` collection)
              └── City / Municipality (`cities` collection)
                    └── Ward (`wards` collection)
```

> **Rule Mapping Note:** In `GeoScopeLevel` (`src/types/multiRole.ts`), the 5 authorization levels are `national` → `state` → `district` → `block` → `village_ward`. Both rural (`villageId`) and urban (`wardId`) leaf units share the `village_ward` authorization tier cleanly so we never fork duplicate permission logic.

---

## 2. Canonical Geo Reference Schema (Reusable Across All 14 Modules)

Every geo-tagged document across News, Vigyapan, Freelance, Business, Farmer, Directory, and Intelligence attaches the same lightweight embedded reference object (avoiding expensive joins):

```ts
interface GeoRef {
  countryId: string;         // Default: 'IN'
  stateId: string | null;    // e.g. 'RJ' or slug matching indiaStates.ts
  districtId: string | null; // e.g. 'jaipur'
  blockId: string | null;    // Taluka / Tehsil / Block ID or custom normalized slug
  villageId: string | null;  // Gram Panchayat / Village ID (rural)
  wardId: string | null;     // Municipal Ward ID (urban)
  geoLevel: 'national' | 'state' | 'district' | 'block' | 'village_ward';
  lgdCode?: string | null;   // Optional Government of India Local Government Directory code
  labelHi?: string;          // Cached display label
  labelEn?: string;
}
```

**Backward Compatibility:** Legacy fields already present in `news`, `vigyapan_campaigns`, and `users` (`stateId`, `districtName`, `blockName`) continue to work via additive normalization helpers; existing documents never break.

---

## 3. How Every Platform Module Uses the Regional Hierarchy

| Module | Regional Granularity Used | Read Scope | Write / Moderation Scope | Special Safeguard |
| :--- | :--- | :--- | :--- | :--- |
| **1. News & Media** | National → Village/Ward | Public read for published articles | Reporter drafts inside assigned district/block; Editor/State team approves within state | Breaking news & national stories require Editor/National Admin |
| **2. Freelance Marketplace** | Remote (`national`) OR Local (`district`/`block`/`village_ward`) | Public browse of open listings | Anyone can post; local on-site tasks filter by district/block/ward | No regional admin rights needed to apply or deliver |
| **3. Opportunity Intelligence** | Aggregated at National, State, District, Block, Village/Ward | Public view for aggregated cells with **`sampleSize >= 5`** | System-computed only (read-only) | Cells below threshold return suppressed/insufficient-data state (prevents re-identification) |
| **4. AI Newsroom** | Inherits article `GeoRef` | Reporter/Editor within article scope | Draft assistance only; human publishes | Multilingual dialect/language hint derived from State |
| **5. Reputation Passport** | Service areas (`stateId[]`, `districtId[]`, optional `blockId`) | Public only if user opts in | Owner edits own service area preferences | Never exposes street address, home GPS, or village landmark unless explicitly opted in |
| **6. Business Growth Engine** | Business location (`district`/`block`/`village_ward`) + service radius (`national`/`state`/`district`) | Public directory browse | Owner edits own business; `state_team` / `national_admin` verifies | Zero self-verification regardless of regional role |
| **7. Farmer Digital Market** | Farm/FPO origin (`village_ward` → `district`) + delivery zone | Public browse of listings | Owner edits own produce; agri-service requests match nearest block/district providers | Mandi prices explicitly carry market district + source date |
| **8. Village/Ward Opportunity Network** | Anchored at `village_ward` & `block` | Public slot availability summary | `ward_coordinator` / `block_coordinator` endorse; `district_team` / `state_team` approve | One user cannot approve their own directory slot or vacancy application |
| **9. Vigyapan / Classifieds** | `geoScope`: `national` / `state` / `district` (optional `blockName`) | Live active ads matching user's viewed region + national | Owner manages own ad; `district_team` / `state_team` / `national_admin` approve in scope | Expired/paused/closed ads immediately excluded from regional slots |
| **10. Careers / Network Directory** | National → Village/Ward vacancy slots | Public open seats | `district_team` / `state_team` / `national_admin` manage seats in scope | Replaces `localStorage`-only `networkDirectoryService.ts` in Phase 4 |
| **11. Skills & Training** | Mostly `national` (online), optional `district`/`block` workshops | Public course catalog | Approved `trainer` teaches; `editor` / `national_admin` publishes | Offline camp attendance respects organizer's assigned region |
| **12. AI Fraud & Trust** | Uses region only as velocity/duplicate signal | Authorized reviewers inside scope | Escalated to Trust reviewers (`state_team` / `national_admin`) | Never infers protected demographics from region |
| **13. Notifications** | Targeted broadcast (`national`, `stateId`, `districtId`, `blockId`) | Recipient only | Scoped broadcasters only | Prevents district coordinator from spamming national users |
| **14. National Administration** | Full tree overview | Scoped strictly by `GeoAssignmentScope` | `district_team` → district only; `state_team` → state only; `national_admin` → all India | Cross-state & cross-district mutations explicitly rejected (tested in `test:multirole` #6) |

---

## 4. Principle of Least Regional Privilege

1. **No Unnecessary Regional Admin Rights:** `public_user`, `freelancer`, `wfh_contributor`, `business_owner`, `farmer_producer`, and `trainer` receive **zero** regional moderation, suspension, or audit permissions — their `GeoRef` is used purely for discovery, matching, and analytics.
2. **Downward Containment Only:** A regional authority (`district_team`, `state_team`, `block_coordinator`) may only act on entities where:
   - `actor.scope.countryId === target.countryId`
   - If `actor.geoLevel === 'state'`: `actor.scope.stateId === target.stateId`
   - If `actor.geoLevel === 'district'`: `stateId` AND `districtId` match
   - If `actor.geoLevel === 'block'`: `stateId`, `districtId`, AND `blockId` match
   - If `actor.geoLevel === 'village_ward'`: `stateId`, `districtId`, `blockId`, AND (`villageId` or `wardId`) match
3. **No Upward/Lateral Escalation:** A `district_team` cannot approve another district's application, suspend a `state_team` member, or modify national rate cards.
4. **Franchise Boundary:** `franchise_owner` has endorsement & commercial submission rights inside their assigned district — **never** editorial publishing rights, user-suspension rights, or MLM downline earnings.

---

## 5. Master Geographic Data Strategy (Reuse + LGD Enrichment)

- **Keep Existing Baseline:** Continue using `src/data/indiaGeography.ts` (36 States/UTs, 141 divisions, 786 districts) and `src/data/indiaStates.ts` for instant client dropdowns and offline resilience.
- **Seed Firestore Reference Collections (Phase 3/4):** Populate `countries`, `states`, `divisions`, `districts` as versioned public read-only docs with admin-only writes (already allowed in `firestore.rules` lines 390–397).
- **On-Demand Lower Tiers (`talukas`, `cities`, `wards`, `villages`):** Load lazily by `districtId` (never bundle 600,000+ villages into the JS bundle!). Support verified custom block/village entries with `verificationStatus: 'pending' | 'verified'` so rural users are never blocked while avoiding typo fragmentation.
- **Optional LGD Alignment:** Store `lgdCode` fields when importing official Government of India Local Government Directory datasets in later phases.

---

## 6. Regional Rollout Readiness

- **Phase 1–3:** Maintain 100% compatibility with current `indiaGeography.ts` + `stateId`/`districtName` strings.
- **Phase 4:** Introduce server-backed `/api/directory/*` endpoints using `GeoRef` normalization and Firestore regional indexes.
- **Phase 5+:** Enable district-level Opportunity Intelligence drill-down and lazy LGD block/village/ward autocomplete.
