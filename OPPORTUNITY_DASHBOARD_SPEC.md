# OPPORTUNITY DASHBOARD SPEC — Interactive UI/UX Architecture

> **Phase:** Phase 2 — Planning Only (No UI code modified in this phase)  
> **Reuses Existing Design System:** Vartenora's editorial neutral palette (`white` / `slate-50` / `slate-900` / muted `amber` accents), `font-mono tabular-nums` for all numeric tables, single-elevation hairline cards (`border-slate-200`), zero decorative pulsing dots, zero static pill clutter, Hindi + English bilingual support.

---

## 1. Unified Placement Inside Existing Platform (No Duplicate Apps)

| Existing Surface | Planned Enhancement (Additive) | Target Audience |
| :--- | :--- | :--- |
| **`EcosystemHubPage` → `अवसर इंटेलिजेंस` tab** | Upgrade from 8 flat KPI cards into interactive **National → State → District** drill-down dashboard with Period selector, Domain filter, Provenance labels, and Growth Chart | Public readers, freelancers, businesses, farmers, learners |
| **`EcosystemHubPage` → `अवसर मैच` tab** *(already live!)* | Expand with focus tabs (`फ्रीलांस काम`, `डिजिटल मार्केटिंग`, `फ़ोटो/वीडियो कमी`, `किसान सेवा`, `कौशल कोर्स`), explicit skill preference editor, and District filter | Logged-in members |
| **Regional Portals (`ReporterPortalPage` / `CorrespondentPortalPage`)** | Add compact scoped **"मेरे क्षेत्र के अवसर"** section showing assigned District/Block/Village-Ward summary (read-only, strictly scoped) | Reporters, Ward/Block Coordinators, District/State Teams |
| **`SuperAdminConsole` → `राष्ट्रीय एनालिटिक्स` / new `इंटेलिजेंस` view** | Add full **India Comparison Table**, suppressed-cell audit count, **Recompute Aggregates** button, **Growth CSV Export**, and optional **AI Summary** box (Phase 6) | `national_admin` / `super_admin` |

---

## 2. Dashboard Layout Wireframe (Desktop 1440px Baseline)

```
┌────────────────────────────────────────────────────────────────────────┐
│ Breadcrumb: भारत (National)  /  राजस्थान  /  जयपुर  /  बगरू            │
│ Filters: [अवधि: दिसंबर 2026 ▾] [डोमेन: सभी ▾] [CSV निर्यात] [ताज़ा करें]│
│ Provenance Line: वास्तविक सत्यापित डेटा · स्रोत: Vartenora Ledger ·    │
│                  अपडेट: 30 दिस. 2026 · गोपनीयता सीमा: न्यूनतम 5+ रिकॉर्ड│
├────────────────────────────────────────────────────────────────────────┤
│ 4-Column Hairline KPI Row (tabular-nums, NO pill clutter)              │
│ [खुले कार्य]    [पूर्ण कार्य]   [सत्यापित व्यापार]   [किसान उत्पाद/सेवा]│
│   18            42 (+6*)        27                  19                 │
│ *प्रतिशत परिवर्तन केवल पिछले 10+ बेसलाइन पर दिखाया जाता है            │
├────────────────────────────────────┬───────────────────────────────────┤
│ Primary Area (2/3 width)           │ Side Panel (1/3 width)            │
│ Regional Drill-Down Table          │ Highlighted Opportunity Gaps      │
│ Region | Demand | Supply | Status  │ (clearly labeled "अनुमानित        │
│ Sortable, clickable rows to drill  │ विश्लेषण" — Estimate)             │
│ down to State → District → Block   │ • Video Editing deficit in Jaipur │
│ Suppressed rows show "—" + n<5     │ • Packaging need in Bagru Block   │
│                                    │ • Recommended published courses   │
├────────────────────────────────────┴───────────────────────────────────┤
│ Growth Trend Section (Period-over-Period Comparison)                   │
│ Simple responsive bar/line comparison (Verified Actuals Only)          │
│ Toggle: [पूर्ण कार्य] [सत्यापित व्यापार] [कौशल सर्टिफिकेट] [किसान मांग]│
├────────────────────────────────────────────────────────────────────────┤
│ Optional AI Insight Panel (Phase 6 — Visually Separated & Labeled)     │
│ Label: "AI अनुमानित सारांश (सत्यापित आंकड़ों पर आधारित)"              │
│ Non-guarantee disclaimer + source snapshot hash/date                   │
└────────────────────────────────────────────────────────────────────────┘
```

---

## 3. Five Level-Specific Views & Controls

1. **National Overview Dashboard (`geoLevel: 'national'`):**
   - Headline KPIs across all modules + remote vs. local split.
   - Top states sortable table (click any state row to drill down).
   - National skill demand ranking (top 10 verified requested skills vs. certified supply).
2. **State Intelligence Dashboard (`geoLevel: 'state'`):**
   - State vs. National average context bar (only when both cells `n >= 5`).
   - District breakdown table with underserved indicators & vacant Opportunity Center seats.
   - Direct CTA: *"इस राज्य के उपलब्ध काम / कोर्स देखें"*.
3. **District Intelligence Dashboard (`geoLevel: 'district'`):**
   - Category demand breakdown (Freelance 17 categories, Local Business, Farmer Services, Media/Video).
   - Highlighted Photography / Video Editor deficit alert (if `mediaDemand >= 3` and `ratio >= 1.5`).
   - Regional Team only: button to drill into Blocks / Cities.
4. **Block / Taluka Dashboard (`geoLevel: 'block'` — Scoped Auth Required):**
   - Active vs. vacant Village Opportunity Centers.
   - Farmer service request clusters (`packaging`, `transport`, `grading`, `marketing`).
   - Local onboarding checklist for `block_coordinator` / `district_team`.
5. **Village / Ward Dashboard (`geoLevel: 'village_ward'` — Strictly Scoped Auth Required):**
   - Compact mobile-first facilitation view for `village_opportunity_partner` & `ward_coordinator`.
   - Zero raw citizen PII or personal revenue figures.
   - Shows `n < 5` honest note with parent Block/District summary fallback when sparse.

---

## 4. Explicit 3-Tier Visual Labeling Rules (Anti-Confusion Standard)

Every card/section displays **one plain inline text label** (no garish candy pills!):
- **`वास्तविक सत्यापित डेटा` (Actual Verified):** Crisp slate/emerald text caption + exact `n=` sample count + date.
- **`अनुमानित विश्लेषण` (Estimated):** Quiet amber text caption + concise formula tooltip/note (e.g., *"मांग ÷ सक्रिय प्रदाता"*).
- **`AI अनुमानित सुझाव` (AI Prediction — Phase 6):** Clearly separated muted surface block + model/date caption + *"निर्णय से पहले वास्तविक डेटा जांचें — रोज़गार या आय की गारंटी नहीं"*.

---

## 5. Interactive States & Accessibility Checklist

- **Empty / Sparse State:** Never render fake zero-line charts or placeholder numbers; show clear Hindi/English guidance and parent-region link.
- **Loading State:** Lightweight subtle skeleton rows keeping layout height stable (no spinner flash).
- **Error State:** Human-readable retry banner with fallback to last successful snapshot timestamp.
- **Keyboard & WCAG AA:** All clickable table rows use semantic buttons, `>= 4.5:1` contrast, visible `focus-visible` outlines, responsive horizontal table scroll on mobile (`360px–768px`), and `>= 40px` touch targets.
- **Localization:** Every label, table header, gap message, and disclaimer respects `LanguageContext` (`hi` / `en` and future regional languages).
