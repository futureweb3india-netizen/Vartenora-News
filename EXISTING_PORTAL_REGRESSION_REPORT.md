# Existing Portal Regression Report — Read-Only Audit

**Audit Date:** 2026-12-29  
**Scope:** Preservation and regression verification of the 9 core existing Vartenora News portal areas.

---

## Summary Table

| # | Existing Portal Area | Current State | Regression / Risk Severity | Notes |
| :- | :--- | :--- | :-: | :--- |
| 1 | News Publishing & Editing | Dual-mode Firestore SDK + `localStorage` fallback | **MEDIUM** | Core pages work in preview; live Firestore persistence unconfirmed due to missing env vars. |
| 2 | Reporter Registration & Management | Dual-mode + `localStorage` keys in portals | **HIGH** | Portal views write directly to browser `localStorage` (`vartenora_reporter_stories`, `vartenora_submitted_stories`, `vartenora_editorial_assignments`). |
| 3 | State, District, Block, Village & Ward Hierarchy | Complete 36 States/UTs, 141 Divisions, 786 Districts in static TS | **MEDIUM** | All-India dropdowns work locally with custom entry, but directory placements/vacancies are 100% `localStorage`. |
| 4 | Franchise & Regional Management | Performance widgets exist; regional DB enforcement not live | **HIGH** | Regional ABAC exists in Express engines and `DRAFT_firestore.rules`, not live Firestore. |
| 5 | News Videos, Images & Media Uploads | Bundled editorial JPEGs + mock galleries | **MEDIUM** | `PhotoGalleryPage.tsx` and `VideosPage.tsx` read `mockNewsData.ts`. Storage SDK has placeholder config. |
| 6 | Advertisement & Vigyapan Management | Upgraded 3-tier dynamic Vigyapan UI (`text`, `image_text`, `video_text`) | **HIGH** | `vigyapanService.ts` is **100% `localStorage`**; live `firestore.rules` permits unauthenticated ad counter tampering. |
| 7 | Existing Login & User Accounts | Preserved UI + fallback auth | **CRITICAL** | Hardcoded plaintext staff passwords (`admin123`, `editor123`, `reporter123`, `user123`) in client bundle; plaintext registered passwords in `localStorage`. |
| 8 | Existing Firebase Collections & Records | 29 collection keys preserved additively | **HIGH** | Zero collections deleted or renamed in `src/services/firestoreCollections.ts` (16 core + 13 performance). Actual cloud DB state unverified. |
| 9 | Existing Admin & Editorial Dashboards | Render and compile cleanly | **MEDIUM** | Multiple portal views bypass service layer with direct `localStorage` read/writes. |

---

## Detailed Area Findings

### 1. News Publishing & Editing
- **Files:** `src/services/newsService.ts`, `src/components/views/ArticleDetailPage.tsx`, `CategoryPage.tsx`, `StatePage.tsx`, `SearchPage.tsx`, `ReporterPortalPage.tsx`, `EditorialPortalPage.tsx`.
- **Preservation:** No existing views or publishing workflows were deleted. `StatePage.tsx` also references `mockNewsData.ts` for fallback/display content.
- **Risk:** Live `firestore.rules` (lines 194–213) allow unauthenticated public updates to `views`, `likes`, `commentsCount`, and `updatedAt` on published articles.

### 2. Reporter Registration & Management
- **Direct `localStorage` hits inside `src/components/views/`:**
  - `SuperAdminConsole.tsx` — 9 occurrences
  - `UserPortalPage.tsx` — 8 occurrences
  - `EditorialPortalPage.tsx` — 4 occurrences
  - `ReporterPortalPage.tsx` — 4 occurrences
  - `CorrespondentPortalPage.tsx` — 2 occurrences
- **Impact:** Data submitted inside one browser does not sync to editors/admins on another device when Firebase is absent.

### 3. State, District, Block, Village & Ward Hierarchy
- Verified directly from `src/data/indiaGeography.ts`:
  - **36** States & Union Territories
  - **141** Divisions
  - **786** Districts
- `src/data/indiaStates.ts` spans **805 lines**.
- `src/services/networkDirectoryService.ts` imports `INDIA_GEOGRAPHY_DATA`, **but** reads/writes entries and vacancy applications exclusively to `localStorage` (`vartenora_network_directory_v1`, `vartenora_vacancy_applications_v1`). Zero `fetch()` or Firestore calls exist in `networkDirectoryService.ts`.
- Block/taluka and Gram Panchayat/ward records rely on seeded entries and manual custom entry rather than an authoritative backend LGD collection.

### 4. Franchise & Regional Management
- UI sections such as `FranchiseOwnerSection` exist under `src/components/performance/`.
- Regional scoping (State/District/Block/Ward ABAC) is designed in `server/authorizationEngine.ts` and `DRAFT_firestore.rules`, **but** has not been deployed or emulator-tested against live Firestore.

### 5. News Videos, Images & Media Uploads
- `PhotoGalleryPage.tsx`, `VideosPage.tsx`, and `FinancialMarketsPage.tsx` import `mockNewsData.ts`.
- All 6 generated Vigyapan 16:9 images are bundled cleanly in `dist/assets/` (668 KB–923 KB each).
- Real cloud media upload via `storageService.ts` relies on placeholder Firebase credentials (`src/config/firebase.ts`).

### 6. Advertisement & 3-Tier Vigyapan Management
- Dynamic 3-tier Vigyapan (`text`, `image_text`, `video_text`) with rate card and category filters works visually in preview (`ClassifiedsPage.tsx`, `VigyapanAdCard.tsx`, `ClassifiedsSpotlightSection.tsx`, `VigyapanPanel.tsx`).
- Persistence caveat: `vigyapanService.ts` is 100% `localStorage` (`vartenora_vigyapan_campaigns_v1`, `vartenora_vigyapan_rate_card_v1`). No Express backend API or live Firestore collection exists for Vigyapan yet.
- Existing `advertisementService.ts` is dual-mode Firestore + `localStorage`. Live `firestore.rules` (lines 417–424) expose ad `impressions`/`clicks` to unauthenticated writes.

### 7. Existing Login & User Accounts
- Login, registration, and session context (`src/context/AuthContext.tsx`) were preserved without deleting legacy flows.
- **CRITICAL REGRESSION / SECURITY DEBT:** `src/services/userService.ts` lines 55–103 expose plaintext staff passwords (`admin123`, `editor123`, `reporter123`, `user123`) in the client bundle, and `AuthContext.tsx` lines 226–227 / 316–327 validate and persist plaintext passwords in `localStorage`.

### 8. Existing Firebase Collections & Records (29 Keys Preserved)
Verified in `src/services/firestoreCollections.ts` (zero deletions/renames):
- **Core (16):** `users`, `news`, `categories`, `subcategories`, `countries`, `states`, `districts`, `talukas`, `cities`, `villages`, `comments`, `notifications`, `assignments`, `advertisements`, `settings`, `activity_logs`.
- **Additive Performance (13):** `performance_point_rules`, `performance_point_transactions`, `user_performance_summaries`, `trust_score_records`, `trust_score_history`, `leaderboard_periods`, `leaderboard_entries`, `reward_definitions`, `reward_allocations`, `performance_disputes`, `performance_audit_logs`, `performance_migrations`, `performance_tx_locks`.

### 9. Existing Admin & Editorial Dashboards
- `AdminDashboard.tsx`, `SuperAdminConsole.tsx`, `EditorialPortalPage.tsx`, `ReporterPortalPage.tsx`, `CorrespondentPortalPage.tsx`, and `UserPortalPage.tsx` all build cleanly and remain accessible.
- **Regression watch:** Mixed data sources (some panels call `/api/*`, some call dual-mode Firestore services, some read/write `localStorage` directly) create risk of state inconsistency once live Firebase is attached.
