# OPPORTUNITY DATA MODEL — Canonical Schemas, Indexes & Provenance

> **Phase:** Phase 2 — Planning Only (Zero Firestore collections, rules, indexes, or code modified)  
> **Database Engine:** Cloud Firestore (target production) + JSON repository adapter (dev preview)  
> **Core Rule:** Read-optimized derived projections — **never** duplicate primary source records or expose PII in aggregate tables.

---

## 1. Provenance Metadata Envelope (Shared Type)

Every document and API response produced by the Opportunity Intelligence System carries this mandatory header:

```ts
export type DataProvenanceTier = 'verified_actual' | 'estimated' | 'ai_prediction';

export interface ProvenanceEnvelope {
  dataType: DataProvenanceTier;
  sourceName: string;         // e.g. 'vartenora_verified_ledger'
  periodId: string;           // e.g. '2026-12' | '2026-W52' | 'rolling_30d'
  computedAt: string;         // ISO-8601 UTC timestamp
  sampleSize: number;         // Exact count of contributing verified records
  privacyThreshold: number;   // Default: 5 (10 for % growth deltas)
  suppressed: boolean;        // True if sampleSize < privacyThreshold
  formulaNote?: string;       // Present when dataType === 'estimated'
  modelNote?: string;         // Present when dataType === 'ai_prediction'
  disclaimer: string;         // Non-guarantee & accuracy statement
}
```

---

## 2. Canonical Geo Key Format (Deterministic Document IDs)

Matches existing `GeoScopeLevel` in `src/types/multiRole.ts` and `src/data/indiaGeography.ts`:

```ts
export type IntelGeoLevel = 'national' | 'state' | 'district' | 'block' | 'village_ward';

// Deterministic keys (lowercased ASCII slug, no slashes or spaces):
// national:     'IN'
// state:        'IN__rj'
// district:     'IN__rj__jaipur'
// block:        'IN__rj__jaipur__bagru'
// village_ward: 'IN__rj__jaipur__bagru__v_ramnagar' | 'IN__rj__jaipur__jaipur_mc__w_14'
```

**Normalization Helper Rules:**
- Every raw `stateId` / `districtName` / `blockName` is resolved via `indiaGeography.ts` + optional `lgdCode`.
- Unrecognized custom villages map under safe slug `custom_{sha1_8}` until verified by a `district_team` / `state_team` — preventing typos from scattering analytics across duplicate cells.

---

## 3. Additive Firestore Collections (Minimal & Non-Duplicate)

### 3.1 `opportunity_aggregates/{periodId}__{geoKey}__{categoryKey}`
*Single unified aggregate collection serving National, State, District, Block, and Village/Ward dashboards.*

```ts
export interface OpportunityAggregateDoc {
  id: string;                 // `${periodId}__${geoKey}__${categoryKey}`
  periodId: string;           // '2026-12' | 'rolling_30d'
  geoLevel: IntelGeoLevel;
  geoKey: string;
  parentGeoKey: string | null;
  countryId: 'IN';
  stateId: string | null;
  districtId: string | null;
  blockId: string | null;
  villageOrWardId: string | null;
  geoLabelHi: string;
  geoLabelEn: string;

  categoryKey: string;        // 'ALL' or 1 of 17 marketplace / business / agri / skill categories
  domain: 'all' | 'freelance' | 'business' | 'agriculture' | 'skills' | 'vigyapan';

  // Core Verified Counts (null when suppressed === true for public readers)
  sampleSize: number;
  suppressed: boolean;
  metrics: {
    openWorksCount: number;
    assignedWorksCount: number;
    completedWorksCount: number;
    activeBusinessesCount: number;
    verifiedBusinessesCount: number;
    businessesWithoutActiveAdCount: number;
    activeFarmerListingsCount: number;
    openAgriServiceRequestsCount: number;
    activePublicProvidersCount: number;
    certifiedProvidersCount: number;
    activeCoursesCount: number;
    issuedCertificatesCount: number;
    activeVigyapanCount: number;
    activeDirectoryPartnersCount: number;
    vacantDirectorySeatsCount: number;
    // Aggregated non-PII economic range (integer paise; NEVER individual contracts)
    medianWorkBudgetMinPaise: number | null;
    medianWorkBudgetMaxPaise: number | null;
  } | null;

  // Derived Analytical Indicators (dataType: 'estimated')
  estimates: {
    demandScore: number;         // Normalized verified demand index
    supplyScore: number;         // Normalized verified supply index
    demandSupplyRatio: number | null; // null if sampleSize < 5
    gapStatus: 'insufficient_data' | 'balanced' | 'underserved' | 'high_deficit';
  } | null;

  provenance: ProvenanceEnvelope;
  excludesTestData: true;
  updatedAt: string;
}
```

### 3.2 `opportunity_skill_signals/{periodId}__{geoKey}__{skillSlug}`
*Tracks granular regional skill demand vs. certified/self-declared supply.*

```ts
export interface OpportunitySkillSignalDoc {
  id: string;
  periodId: string;
  geoLevel: IntelGeoLevel;
  geoKey: string;
  stateId: string | null;
  districtId: string | null;
  skillSlug: string;          // e.g. 'video_editing', 'digital_marketing', 'agri_packaging'
  skillLabelHi: string;
  skillLabelEn: string;
  demandCount: number;        // From open works + agri requests + business needs
  verifiedSupplyCount: number;// From public passports + issued skill certificates
  matchingCourseIds: string[];// Real published course IDs teaching this skill
  sampleSize: number;
  suppressed: boolean;        // True if demandCount + verifiedSupplyCount < 5
  provenance: ProvenanceEnvelope;
}
```

### 3.3 `opportunity_growth_series/{geoKey}__{metricKey}__{periodId}`
*Immutable time-series points powering trend charts and growth reports.*

```ts
export interface OpportunityGrowthPointDoc {
  id: string;
  geoLevel: IntelGeoLevel;
  geoKey: string;
  metricKey:
    | 'completed_works'
    | 'open_works'
    | 'verified_businesses'
    | 'farmer_listings'
    | 'agri_service_requests'
    | 'issued_certificates'
    | 'active_providers';
  periodId: string;           // '2026-11', '2026-12'
  actualValue: number;        // Verified count
  previousPeriodValue: number | null;
  deltaAbsolute: number | null;
  deltaPercent: number | null; // Strictly null when previousPeriodValue < 10 (prevents wild % noise)
  sampleSize: number;
  suppressed: boolean;        // True when sampleSize < 5
  provenance: ProvenanceEnvelope;
}
```

### 3.4 `opportunity_ai_summaries/{periodId}__{geoKey}` *(Optional Phase 6)*
*Stores cached server-generated Gemini summaries derived **strictly** from verified aggregate JSON.*

```ts
export interface OpportunityAiSummaryDoc {
  id: string;
  periodId: string;
  geoKey: string;
  sourceAggregateHash: string; // SHA-256 of verified inputs (invalidates cache if data changes)
  language: 'hi' | 'en';
  summaryText: string;
  keyHighlights: string[];     // Must cite input figures verbatim; post-validated against hallucination
  dataType: 'ai_prediction';
  modelName: string;
  generatedAt: string;
  disclaimer: string;
}
```

### 3.5 `opportunity_preferences/{uid}` *(Already implemented in `data/opportunity_prefs.json`)*
- Stores private per-user `savedIds[]`, `dismissedIds[]`, `preferredSkills[]`, `preferredLanguages[]`, `preferredStateId`, `preferredDistrictId`, `updatedAt`.
- **Owner-only read/write** — never exposed in public analytics or admin exports.

---

## 4. Explicit Source-to-Metric Mapping & Exclusions

| Source Collection | Included Records | Excluded Records (Hard Filter) | PII Fields Stripped Before Aggregation |
| :--- | :--- | :--- | :--- |
| `freelance_gigs` / `marketplace.works` | `PUBLISHED`, `APPLICATIONS_OPEN`, `COMPLETED`, `PAID` | `DRAFT`, `DISPUTED` (for completion stats), `isTestData === true` | `clientUid`, `assignedFreelancerUid`, `description`, `history` |
| `business_profiles` | `status === 'active'` | `draft`, `hidden`, suspended owner accounts | `ownerUid`, `phone`, `email`, exact street address |
| `farmer_products` | `status === 'active'` | Inactive/removed listings | `farmerUid`, personal phone/contact |
| `farmer_service_requests` | `status === 'open'` or `'matched'` | Cancelled/spam | `farmerUid`, private notes |
| `reputation_passports` | `visibility === 'public'` ONLY | `'private'`, `'network'`, suspended users | `uid`, `handle`, `bio`, `displayName` |
| `skill_courses` / `skill_certificates` | `status === 'published'` / valid issued certs | Draft courses, revoked certs | `holderUid`, `holderDisplayName` |
| `vigyapan_campaigns` | `isVigyapanLive(c)` | `pending_review`, `rejected`, `paused`, `closed`, `expired` | `advertiserPhone`, `advertiserEmail`, exact revenue/commission spend |
| `directory_slots` | Active/open official slots | Rejected applications | Personal applicant info |

> **4-Way Isolation Guarantee:** `opportunity_aggregates` **never** reads, aggregates, or exposes individual `earning_ledgers`, `payment_records`, `payout_requests`, `trust_score_records`, or `performance_point_transactions`.

---

## 5. Planned Firestore Composite Indexes (Additive Only — Not Applied Yet)

1. `opportunity_aggregates`: `(periodId ASC, geoLevel ASC, parentGeoKey ASC, categoryKey ASC)`
2. `opportunity_aggregates`: `(stateId ASC, periodId DESC, domain ASC)`
3. `opportunity_aggregates`: `(geoLevel ASC, suppressed ASC, sampleSize DESC)`
4. `opportunity_skill_signals`: `(periodId ASC, geoKey ASC, demandCount DESC)`
5. `opportunity_growth_series`: `(geoKey ASC, metricKey ASC, periodId DESC)`

---

## 6. Firestore Security Rule Design (Draft — Not Deployed)

- `opportunity_aggregates` (public `national`/`state`/`district` where `suppressed == false && sampleSize >= 5`): `allow read: if true; allow write: if false;`
- `opportunity_aggregates` (`block`/`village_ward` OR `suppressed == true`): served strictly through authenticated Express API with `GeoAssignmentScope` verification (`allow read: if false;` on raw Firestore client queries for suppressed cells).
- `opportunity_preferences/{uid}`: `allow read, write: if request.auth.uid == uid;`
- `opportunity_ai_summaries`: public read only when underlying aggregate is non-suppressed; `allow write: if false;`.
