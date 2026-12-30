# REGIONAL ANALYTICS DESIGN — 5-Level Privacy-Safe Aggregation & Trends

> **Phase:** Phase 2 — Planning Only (No production code or Firebase changes)  
> **Hierarchy:** `National (IN)` → `State / UT (36)` → `District (786)` → `Block / Taluka` → `Village / Ward` *(optional `Division` roll-up supported via `indiaGeography.ts`)*  
> **Core Rule:** Zero personal data exposure, zero fake numbers, strict statistical suppression on small cells.

---

## 1. Access & Privacy Matrix by Geographic Level

| Geo Level | Public (Guest) | Logged-in Member | Ward / Block Coordinator | District Team | State Team | National Admin |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **National (`IN`)** | Read (`n >= 5`) | Read (`n >= 5`) | Read (`n >= 5`) | Read (`n >= 5`) | Read (`n >= 5`) | Full Read + Recompute + CSV |
| **State (`IN__rj`)** | Read (`n >= 5`) | Read (`n >= 5`) | Read (`n >= 5`) | Read (`n >= 5`) | Full assigned state (`n >= 5` public; suppressed counts internal) | Full Read + Compare |
| **District (`IN__rj__jaipur`)** | Totals only (`n >= 5`) | Totals + Gaps (`n >= 5`) | Own district (`n >= 5`) | Full assigned district | All districts in state | Full Read + Export |
| **Block / Taluka** | **Denied** (show district roll-up) | Own block aggregate **only if `n >= 5`** | Own assigned block | All blocks in assigned district | All blocks in assigned state | Full Read |
| **Village / Ward** | **Denied** (prevents re-identification) | Own service-center summary **only if `n >= 5`** | Own assigned village/ward **only** | Within assigned district | Within assigned state | Full Read |

> **Why Block & Village/Ward Are Restricted for Guests:** At village/ward granularity, small counts (`1–4` businesses or farmers) can easily identify specific individuals. Public users see safe roll-ups at District/State/National levels, while verified regional partners see actionable local summaries strictly inside their assigned `GeoAssignmentScope`.

---

## 2. Privacy Thresholds & Suppression Rules (Zero Re-Identification)

| Rule | Threshold | System Behavior When Below Threshold |
| :--- | :---: | :--- |
| **Public Count Disclosure** | **`sampleSize >= 5`** | `suppressed: true`, `metrics: null`, UI displays `"न्यूनतम 5+ रिकॉर्ड आवश्यक (गोपनीयता सुरक्षा)"` |
| **Complementary Suppression** | Prevent `Total - Shown = Hidden` | If exactly 1 child district inside a state is suppressed, mask the 2nd smallest child OR display `"< 5 (Suppressed)"` bucket so exact single count cannot be back-calculated |
| **Trend % Change (`deltaPercent`)** | **`previousPeriodValue >= 10`** | Show `deltaAbsolute` only (when `n >= 5`), set `deltaPercent: null` so jumping from `1 → 3` never displays a misleading `"+200% growth!"` |
| **Median Work Budget Range** | **`completedOrOpenWithBudget >= 5`** | Return `null` when fewer than 5 priced listings exist in a cell |
| **Individual Earnings / Payouts** | **Never Included** | Individual contract payouts, commissions, or wallet balances **never** enter regional analytics |

---

## 3. Core Analytical Indicators & Honest Formulas

### 3.1 Verified Actual Metrics (`dataType: 'verified_actual'`)
- **Active Demand (`openWorksCount` + `openAgriServiceRequestsCount`):** Count of currently open, non-draft, non-test opportunities.
- **Completed Work (`completedWorksCount`):** Count of works in `COMPLETED` or `PAID` state within `periodId`.
- **Verified Business Activity Rate:** `verifiedBusinessesCount / activeBusinessesCount` (shown only when `activeBusinessesCount >= 5`).
- **Certificate Velocity:** `issuedCertificatesCount` in `periodId` mapped to skill slugs.
- **Local Partner Coverage:** `activeDirectoryPartnersCount / (activeDirectoryPartnersCount + vacantDirectorySeatsCount)`.

### 3.2 Estimated Gap Indicators (`dataType: 'estimated'`)
- **Demand/Supply Ratio:** `openDemand / max(1, activeVerifiedProviders)` *(computed ONLY when `openDemand + activeVerifiedProviders >= 5`)*.
- **Gap Classification:**
  - `insufficient_data`: `sampleSize < 5`
  - `high_deficit`: `openDemand >= 3 && ratio >= 2.0`
  - `underserved`: `openDemand >= 2 && ratio >= 1.5`
  - `balanced`: `ratio < 1.5`
- **Digital Promotion Need Indicator:** Active verified businesses with `activeVigyapanCount === 0` AND zero marketing works in the past 60 days *(explicitly labeled as an estimate of potential digital-service demand, NOT confirmed buyer intent)*.

### 3.3 Opportunity Growth Reports (Period-over-Period)
- Supported periods: `rolling_30d`, monthly (`YYYY-MM`, e.g., `2026-12`), quarterly (`2026-Q4`).
- Each report compares **Current Period vs. Previous Period** side by side with:
  - Exact `sampleSize` for both periods.
  - Clear arrow & absolute delta (`+4`), with percentage shown **only** when baseline `>= 10`.
  - Provenance header (`sourceName`, `periodId`, `computedAt`, `dataType`).
  - CSV export honoring the same RBAC & suppression rules (zero suppressed cells leaked in CSV!).

---

## 4. Aggregation Pipeline & Scaling Strategy

1. **Incremental Event Counters (Future Phase 5):** Domain events (`marketplace.work.completed`, `ecosystem.business.verified`, `ecosystem.certificate.issued`) mark affected `(geoKey, periodId)` buckets as `dirty`.
2. **Idempotent Scheduled Recompute:** Nightly job (and manual `POST /api/intelligence/recompute` for `national_admin`) recomputes only dirty `geoKey` buckets + rolls up upward:
   `village_ward → block → district → state → national`.
3. **Zero Double-Counting:** Each source entity maps to exactly **one** primary `geoKey` (or `'remote'` bucket for nationwide remote gigs) during aggregation so State/National sums always match constituent children.
4. **Remote vs. Local Split:** Nationwide remote freelance jobs appear in `geoLevel: 'national'` under `mode: 'remote'` so they never inflate a random state's local district counts.

---

## 5. Graceful Empty & Early-Stage Handling

Early in a portal's rollout, many blocks and villages will have `0–4` records. Instead of faking data:
- Show clear empty-state guidance: *"इस क्षेत्र में अभी सत्यापित डेटा कम है — पहले स्थानीय व्यापार, कार्य या किसान अनुरोध जोड़कर पारिस्थितिकी तंत्र सक्रिय करें।"*
- Automatically display the **parent District or State** benchmark next to the sparse location so regional teams still have useful context.
- Surface actionable onboarding buttons (*"व्यापार पंजीकृत करें"*, *"कौशल कोर्स शुरू करें"*, *"अवसर केंद्र रिक्ति देखें"*).
