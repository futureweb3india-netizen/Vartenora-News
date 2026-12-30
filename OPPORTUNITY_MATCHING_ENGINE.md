# OPPORTUNITY MATCHING ENGINE — Ethical 6-Scenario Recommendation Design

> **Phase:** Phase 2 — Planning Only (No production code modified)  
> **Reuses Directly:** `server/opportunityGraphEngine.ts`, `src/services/opportunityApiClient.ts`, `src/components/ecosystem/OpportunityMatchesTab.tsx`  
> **Guarantee:** Every recommendation is traceable to real, active, verified platform data with plain-language explanations — **zero fake jobs, zero guaranteed employment, zero recruitment incentives**.

---

## 1. Current Baseline vs. Target v2 Engine

| Capability | Existing Today (`opportunityGraphEngine.ts` v1) | Target Phase 2 Engine (v2) |
| :--- | :--- | :--- |
| Work matching by skill & state/district | Implemented (score `0..100`, reason tags, save/dismiss) | Add block/ward precision, language match, budget compatibility, fair-exposure bucket for new verified workers |
| Skill-course recommendation | Implemented (un-enrolled published courses) | Prioritize courses directly closing the user's **regional verified skill gap** (`opportunity_skill_signals`) |
| Local business discovery | Implemented (verified businesses in region) | Add **digital marketing need detection** (businesses with zero active Vigyapan/media gigs) |
| Photographer / video editor deficit alerts | Not yet targeted | Dedicated regional deficit detector comparing media work/business demand vs. active verified media providers |
| Farmer service routing | Basic open request listing | Smart match for **packaging, transport, grading, photography, cold storage & online marketing** requests |
| Underserved location detection | State-level `gaps` (`sampleSize >= 5`) | District / Block / Village-Ward detection surfacing onboarding recommendations to regional teams |

---

## 2. All 6 Intelligent Recommendation Scenarios

### Scenario 1: Suitable Freelance Jobs (For Freelancers, Students, Youth, Women & Professionals)
- **Inputs:** User's own `skills[]`, `languages[]`, `availabilityStatus`, `GeoRef` (`state`/`district`/`block`), saved/dismissed feedback, active `PUBLISHED` / `APPLICATIONS_OPEN` marketplace works.
- **Hard Exclusions:** User's own posted jobs, suspended clients, closed/assigned works, mismatched mandatory on-site district (unless `remote` or `hybrid`).
- **Explainable Reasons Example:** *"कौशल मिलान: Video Editing · आपके ज़िले (जयपुर) में सक्रिय · हिंदी भाषा अनुकूल"*

### Scenario 2: Businesses Needing Digital Marketing (For Freelancers, Agencies & Vigyapan Desk)
- **Signal Rule (`dataType: 'estimated'`):** Active `business_profiles` where:
  - `activeVigyapanCount === 0` (no currently live ad in `vigyapan_campaigns`), AND
  - `linkedMarketingWorksCount === 0` in last 60 days, AND
  - `publicOptInForOutreach === true` *(strict consent rule — never spam businesses that opted out!)*.
- **Output:** Aggregated count for public Intelligence; opt-in opportunity cards for local marketers & photographers (phone/email hidden until formal inquiry!).

### Scenario 3: Areas Needing Photographers & Video Editors (For Talent & Training Planners)
- **Signal Rule:** For each `state`/`district`/`block` where `sampleSize >= 5`:
  - `mediaDemand = openWorks(photography, video_editing, drone_shoot) + verifiedBusinessesWithoutMedia + newsroomAssignmentsPending`
  - `mediaSupply = publicVerifiedProviders(photography, video_editing) + activeCertifiedLearners`
  - Trigger `media_deficit_alert` when `mediaDemand >= 3` AND `mediaDemand / max(1, mediaSupply) >= 1.5`.
- **Actionable Recommendation:** Suggest skill training camp, freelance onboarding drive, or remote-editor collaboration.

### Scenario 4: Farmers Needing Packaging, Transport, or Marketing Services
- **Inputs:** Active `farmer_service_requests` grouped by `serviceType` (`packaging`, `transport`, `grading`, `cold_storage`, `product_photography`, `online_marketing`).
- **Matching:** Pairs request `GeoRef` with nearest verified `business_profiles` offering that exact service AND local `freelancer` providers + assigned `village_opportunity_partner`.
- **Safeguard:** Mandi/market pricing notes stay strictly informational with explicit disclaimer (`isInformationalOnly: true`).

### Scenario 5: Training Courses Based on Regional Skill Demand
- **Inputs:** `opportunity_skill_signals` for user's `stateId`/`districtId` (falls back to national when `suppressed === true`), intersected with published `skill_courses`.
- **Ranking:** Prioritizes courses that teach a skill where regional `demandCount > verifiedSupplyCount`, matching user's `preferredLanguage` and current skill level (`beginner` → `intermediate` → `advanced`).
- **Honest Framing:** Displays *"High observed demand on Vartenora (n=X verified listings)"* — **never** *"Guaranteed job after course."*

### Scenario 6: Underserved Locations Requiring Local Service Providers (For Regional Teams & Admin)
- **Inputs:** `opportunity_aggregates` across `district`, `block`, and `village_ward` + `directory_slots` vacancies.
- **Trigger:** Regions with verified citizen/farmer/business activity (`sampleSize >= 5`) but `0` active `village_opportunity_partner` / `ward_coordinator` OR `demandSupplyRatio >= 2.0`.
- **Privacy Rule:** Exposed strictly as regional category summaries — **zero** individual addresses or citizen identities.

---

## 3. Transparent Deterministic Scoring Formula (v2)

```
totalScore = round(100 * (
    0.32 * skillOverlapScore         // Exact (1.0), related taxonomy (0.6), none (0.2)
  + 0.23 * geoProximityScore         // Same block/ward (1.0), district (0.85), state (0.65), remote (0.6)
  + 0.14 * languageFitScore          // Exact language match (1.0), bilingual Hindi/Eng (0.75), other (0.4)
  + 0.11 * preferenceSignalScore     // Boost saved categories, zero-score dismissed items
  + 0.10 * availabilityRecencyScore  // Available + active within 30d (1.0), busy (0.3)
  + 0.06 * fairReliabilityBand       // Bounded trust tier + 'New Verified' exposure floor (0.55)
  + 0.04 * verifiedActivityBonus     // Relevant completed works / certificates (capped)
))
```

### Anti-Bias & Fairness Guardrails
1. **No Monopoly by Seniority:** Even a 0-completion newly verified worker receives a `0.55` reliability floor so newcomers can compete fairly.
2. **Diversity Slot:** Top 10 recommendation lists reserve up to 2 slots for *recently verified* or *local underserved-region* opportunities.
3. **Zero Sensitive Attributes:** Caste, religion, gender, political affiliation, marital status, or inferred income are **strictly excluded** from scoring inputs.
4. **Trust Is Not Sole Filter:** Trust Score contributes at most `6%` bounded weight inside the discovery ranking.
5. **User Control:** Every user can `Save`, `Unsave`, `Dismiss`, or `Restore` any recommendation, and update their own `preferredSkills` / `preferredStateId` without admin approval.

---

## 4. API & Caching Architecture (Extending Existing Routes)

- Keep existing working endpoints:
  - `GET /api/opportunities/recommendations` (`requireAuth`)
  - `POST /api/opportunities/feedback` (`requireAuth`)
  - `GET /api/opportunities/gaps` (public, `sampleSize >= 5`)
- Planned Phase 2 additions (after approval):
  - `GET /api/opportunities/recommendations?focus=work|marketing|media|farmer|courses|underserved`
  - `PUT /api/opportunities/preferences` (save explicit `preferredSkills`, `preferredStateId`, `preferredDistrictId`, `languages`)
  - `GET /api/opportunities/deficits/media` (regional photography & video editor deficit summary, `sampleSize >= 5`)
- **Cache Strategy:** Per-region gap tables cached 15 minutes in server memory (invalidated on `recompute`); personalized recommendations computed fresh or cached 60 seconds keyed by `(uid, prefsUpdatedAt)`.
