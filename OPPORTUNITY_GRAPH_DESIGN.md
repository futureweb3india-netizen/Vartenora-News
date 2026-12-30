# OPPORTUNITY GRAPH DESIGN — Intelligent Ethical Matching Engine

> **Phase:** Phase 1 — Planning Only (No code or DB modified)  
> **Purpose:** Define a single, privacy-safe, transparent connection model linking people, skills, businesses, farmers, freelancers, reporters, trainings, and village/ward opportunities using **verified platform data only**.

---

## 1. Core Design Philosophy

- **Real Demand Only:** Every node and edge comes from an actual, database-backed record (published work listing, verified business need, farmer service request, editorial beat assignment, skill course, or approved location). **Never fabricate demand, fake job counts, or promise guaranteed income/employment.**
- **Explainable Matching:** Every recommendation must carry human-readable reason tags (e.g., *"Matches skill: Video Editing"*, *"Active in Jaipur district"*, *"Hindi content capable"*, *"Recently completed verified assignment"*).
- **Trust ≠ Monopoly:** Trust Score is a *safety/reliability signal*, **never** the sole ranking factor. New verified workers and learners receive fair discovery exposure ("New Verified" boost bucket).
- **Zero Sensitive Inference:** Matching never infers caste, religion, gender, political opinion, health, or socioeconomic class.

---

## 2. Opportunity Graph Schema (Logical Nodes & Edges)

Implemented initially via **derived Firestore queries + cached server projections** (no expensive standalone graph DB required until scale exceeds millions of edges).

### 2.1 Graph Nodes (Reusing Existing Entities)

| Node Type | Canonical Source Collection / Engine | Publicly Discoverable? | Key Matching Attributes |
| :--- | :--- | :---: | :--- |
| **`Person`** | `users/{uid}/public` + opt-in `reputation_passports` | Only if `visibility = 'public'` | `skills[]`, `categories[]`, `languages[]`, `geoServiceAreas[]`, `availability`, `verifiedBadges[]` |
| **`Skill`** | Controlled taxonomy (shared by `skill_courses`, `freelance_gigs`, `passports`) | Yes | `skillId`, `labelHi`, `labelEn`, `category`, `relatedSkillIds[]` |
| **`WorkOpportunity`** | `freelance_gigs` (`marketplaceEngine.ts`) | Only `PUBLISHED`/`APPLICATIONS_OPEN` | `category`, `requiredSkills[]`, `geoRef` (or `remote`), `budgetRange`, `language`, `deadline` |
| **`EditorialAssignment`** | `assignments` (`assignmentService.ts`) | Staff-only (scoped by role/geo) | `beat`, `geoRef`, `mediaType`, `urgency`, `language` |
| **`Business`** | `business_profiles` (`ecosystemEngine.ts`) | Yes (public profile) | `category`, `products[]`, `services[]`, `needs[]`, `geoRef`, `verificationStatus` |
| **`FarmerProducer`** | `farmer_products` + `farmer_service_requests` | Products public; requests scoped | `cropCategory`, `geoRef`, `serviceNeeds[]` (`packaging`, `transport`, `marketing`, `photography`, `cold_storage`) |
| **`TrainingCourse`** | `skill_courses` (`ecosystemEngine.ts`) | Yes | `teachesSkills[]`, `language`, `level`, `format` (online/local), `certificateIssued` |
| **`GeoNode`** | `states` / `districts` / `talukas` / `cities` / `wards` / `villages` | Yes (aggregated stats `n >= 5`) | `geoLevel`, `lgdCode`, `parentId`, aggregated demand/supply counts |
| **`OpportunityCenter`** | `directory_slots` (`networkDirectoryService.ts`) | Yes | `geoRef`, `supportedServices[]`, `activePartnerUid` |

### 2.2 Graph Edges (Actionable Connections)

| Edge Type | From → To | Signal Source | Privacy / Consent Rule |
| :--- | :--- | :--- | :--- |
| `HAS_SKILL` | `Person` → `Skill` | Self-declared / `CERTIFIED` (via `skill_certificates`) / `VERIFIED_WORK` | Public only on opted-in Passport |
| `LOCATED_IN` / `SERVES` | `Person` / `Business` / `Farmer` → `GeoNode` | Explicit profile & service area selection | Exact street/phone withheld until inquiry/assignment |
| `REQUIRES_SKILL` | `WorkOpportunity` / `Business` / `FarmerRequest` → `Skill` | Posted listing or service request | Public non-PII demand signal |
| `TEACHES_SKILL` | `TrainingCourse` → `Skill` | Published curriculum | Public |
| `APPLIED_TO` / `COMPLETED` | `Person` → `WorkOpportunity` | `marketplaceEngine` verified lifecycle | Public count only; private contracts hidden |
| `COVERS_BEAT` | `Person (Reporter)` → `GeoNode` | Approved `user_roles` scope | Internal newsroom graph only |
| `PROMOTES_IN` | `Business` → `GeoNode` (via Vigyapan) | Live `vigyapan_campaigns` | Public ad metadata only; spend private |
| `FACILITATES` | `OpportunityCenter` → `GeoNode` | Active `village_opportunity_partner` / `ward_coordinator` | Public office info only |
| `DISMISSED` / `PREFERS` | `Person` → Node/Category | User explicit preference/feedback | Strictly private to user |

---

## 3. Real-World Cross-Module Matching Scenarios

1. **Freelancer ↔ Work Opportunity:** District with open video-editing listings (`REQUIRES_SKILL: video_editing` + `LOCATED_IN: jaipur`) matches verified freelancers serving `jaipur` or `remote` who hold `video_editing` skill and Hindi language match.
2. **Farmer ↔ Agricultural Service Provider:** Farmer posts a `farmer_service_request` for *packaging + transport + digital marketing* in Block X → graph matches local `business_profiles` offering packaging/transport and `freelancer` specialists offering product photography/marketing.
3. **Local Business ↔ Growth Services & Vigyapan:** Newly verified shop in `district_id` with zero active ads or digital photos → suggests local verified photographers, digital marketers, AND optional Vigyapan classified slot (clearly labeled as optional paid service).
4. **Skill Gap → Training Course:** When `demandCount(district, skill) > verifiedSupplyCount(district, skill)` (with `sampleSize >= 5`), Opportunity Intelligence highlights a *Verified Skill Gap* and recommends matching `skill_courses` to learners in that region.
5. **Reporter / Editorial ↔ Assignments:** Beat editors see available active reporters inside the target `district`/`block` with matching language and non-overloaded queue — never exposing private financial data.
6. **Village/Ward Partner ↔ Underserved Local Demand:** Clusters of citizen/farmer requests in a ward/block surface to the assigned `village_opportunity_partner` or `ward_coordinator` as actionable facilitation tasks.

---

## 4. Transparent Recommendation Scoring Model (v1 — Deterministic Before ML)

```
matchScore =
    0.35 × skillOverlapScore        // Exact + related skill taxonomy overlap (certified weighted slightly higher)
  + 0.25 × geoFitScore              // Exact block/ward (1.0), district (0.85), state (0.6), remote/national (0.5)
  + 0.15 × languageAndPrefScore     // Shared working language + user's opted-in categories
  + 0.10 × availabilityRecencyScore // Currently available + active in last 30 days
  + 0.10 × reliabilityFairnessScore // Bounded trust band (never dominating) + fair-exposure slot for new verified users
  + 0.05 × verifiedActivityBonus    // Completed verified assignments in same category
```

**Hard Filters Applied BEFORE Scoring:**
- Account must be `active` (never suspended).
- Role/verification eligibility required for regulated actions (e.g., news beat assignment requires active `reporter`).
- Privacy consent respected (private passports never appear in business/client matching).
- Expired, paused, closed, or rejected listings/Vigyapan never recommended.

---

## 5. Data Provenance, Minimum Thresholds & Anti-Fabrication Controls

Every Opportunity Graph / Intelligence response returns an explicit metadata envelope:

```json
{
  "dataType": "actual_verified",
  "generatedAt": "2026-12-30T00:00:00.000Z",
  "source": "vartenora_firestore_verified_aggregates",
  "sampleSize": 18,
  "suppressed": false,
  "disclaimer": "Based solely on verified platform activity. Not a guarantee of employment or income."
}
```

- **Aggregation Floor:** Any geographic slice with `sampleSize < 5` returns `suppressed: true` with zero personal breakdowns (already implemented in `server/ecosystemEngine.ts` and verified by `test:ecosystem` test #4).
- **Labeling Distinction:** UI must visually badge: `वास्तविक डेटा` (Actual Verified), `अनुमानित विश्लेषण` (Statistical Estimate), and `AI सुझाव` (AI Recommendation).

---

## 6. Phased Evolution

- **Stage 1 (Exists Today in Dev):** `ecosystemEngine.ts` computes aggregated intelligence with `sampleSize >= 5` suppression + unified search across seeded/submitted JSON entities.
- **Stage 2 (Phase 5 — Deterministic Matcher):** Add `server/opportunityGraphEngine.ts` reading live Firestore projections with explainable reason tags and user preference/dismissal controls.
- **Stage 3 (Phase 8 — Smart AI Ranking Assist):** Optional server-side Gemini summarization of district opportunity reports (strictly summarizing verified aggregated counts, zero invented numbers).
