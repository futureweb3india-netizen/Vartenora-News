# EXISTING FEATURES INVENTORY — Vartenora News & Media Network

> **Phase 1: Read-Only Technical Audit**  
> Complete inventory of all modules currently implemented in the repository, mapped to their actual runtime data store and readiness for the National Media, Skills, Business & Freelance Employment Network.

---

## 1. Public News Portal & Audience Views

| Module / View | Primary File(s) | Route Key | Actual Persistence Layer | Status |
| :--- | :--- | :--- | :--- | :--- |
| **Homepage & News Sections** (Hero, State, District, Multimedia, Latest, Spotlight, Classifieds Spotlight, Entrepreneur Spotlight) | `src/App.tsx`, `src/components/home/*` | `home` | `localStorage` (`vartenora_articles`) seeded from `MOCK_ARTICLES` | **Confirmed (UI live, not Firestore)** |
| **Article Detail** (Audio reader, reactions, comments UI, correction modal, fact-check box, social share, reading prefs) | `src/components/views/ArticleDetailPage.tsx`, `src/components/article/*` | `article` | Client state / `localStorage` | **Confirmed (comments not live Firestore)** |
| **Category / State / Markets / Videos / Photos** | `CategoryPage.tsx`, `StatePage.tsx`, `FinancialMarketsPage.tsx`, `VideosPage.tsx`, `PhotoGalleryPage.tsx` | `category`, `state`, `markets`, `videos`, `photos` | Static mock data + `indiaStates.ts` (36 States/UTs) | **Confirmed** |
| **Location-Aware News Search** | `src/components/views/SearchPage.tsx` | `search` | In-memory filter over `articles` (State, District/City, Region/Taluka/Block/Village text, Category, Keyword) | **Confirmed** |
| **E-Paper Modal & News Tip Modal** | `EPaperModal.tsx`, `NewsTipModal.tsx` | Modal | Client state / `localStorage` | **Confirmed** |
| **Multilingual UI & Google Translate Bridge** | `LanguageContext.tsx`, `LanguageModal.tsx`, `FloatingLanguageWidget.tsx` | Global | `localStorage` (`vartenora_selected_lang`) + external Google Translate script | **Confirmed** |
| **Legal & Grievance Pages** | `LegalPolicyPage.tsx`, `CookieConsentBanner.tsx` | `legal` | Static content + cookie consent banner | **Confirmed** |

---

## 2. Role Dashboards & Editorial Workflows (6 Tiers)

| Dashboard / Role | Primary File(s) | Route Keys | Actual Persistence Layer | Status |
| :--- | :--- | :--- | :--- | :--- |
| **Reader Portal (`user`)** | `UserPortalPage.tsx` | `user-dashboard`, `user-profile`, `user-settings` | `localStorage` (`bookmarks`, `prefs`, `topics`, `citizen_tips`) + `/api/rewards/my` | **Confirmed** |
| **Field Reporter Desk (`reporter`)** | `ReporterPortalPage.tsx` | `reporter-dashboard`, `reporter-submit`, `reporter-news`, `reporter-id` | `localStorage` (`vartenora_reporter_stories`, `vartenora_submitted_stories`) + Vigyapan + Performance API | **Confirmed** |
| **Correspondent Bureau (`correspondent`)** | `CorrespondentPortalPage.tsx` | `correspondent-dashboard`, `assigned-news`, `submit-news`, `my-news` | `localStorage` + Vigyapan + Performance API | **Confirmed** |
| **Editorial Desk (`editor`)** | `EditorialPortalPage.tsx` | `editorial-dashboard`, `pending-news`, `review-news` | `localStorage` + Vigyapan + Trust Score API | **Confirmed** |
| **Admin Newsroom Console (`admin`)** | `AdminDashboard.tsx` | `admin`, `admin-users`, `admin-categories`, `admin-locations`, `admin-news`, `admin-media`, `admin-ads`, `admin-scoring-rules`, `admin-trust-score`, `admin-settings` | `localStorage` + `userService` + Vigyapan + `/api/performance/*` + `/api/trust/*` + `/api/careers/admin/*` | **Confirmed** |
| **Super Admin Command Center (`super_admin`)** | `SuperAdminConsole.tsx` | `super-admin` | `localStorage` (stories, verdicts, emergency broadcast, audit logs, directory, vigyapan) + `userService` + `/api/careers/admin/*` + `/api/analytics/*` | **Confirmed** |
| **Dynamic 6-Role Press ID Card** | `src/components/dashboard/PressIdCard.tsx` | Inside all 6 dashboards | Generated static role portraits + live device photo stored in `localStorage` (base64 data URL) | **Confirmed (not Firebase Storage)** |

---

## 3. Revenue, Advertising & Classifieds

| Module | Primary File(s) | Persistence Layer | Capabilities |
| :--- | :--- | :--- | :--- |
| **Vigyapan & Commission Engine** | `src/services/vigyapanService.ts`, `src/types/vigyapan.ts`, `src/components/ads/VigyapanPanel.tsx` | `localStorage` (`vartenora_vigyapan_campaigns_v1`, `vartenora_vigyapan_rate_card_v1`) | Category/placement pricing, GST calc, hierarchical endorsement/approval, auto-publish on approval, freelancer commission tracking & payout status, CSV export |
| **Public Classifieds Page** | `src/components/views/ClassifiedsPage.tsx` | `localStorage` via `vigyapanService` | Category filtering, campaign detail view, live ad slot linkage |
| **Google AdSense Slots** | `src/components/adsense/AdSlot.tsx`, `src/config/adsenseConfig.ts` | Static config + `public/ads.txt` | Header/inline/footer ad placeholders |
| **Legacy Firestore Ad Service** | `src/services/advertisementService.ts` | Firestore `/advertisements` (unused by UI) | Basic banner CRUD & impression/click counter helpers |

---

## 4. Network Expansion, Freelancing, Careers & Entrepreneur Modules

| Module | Primary File(s) | Persistence Layer | Capabilities |
| :--- | :--- | :--- | :--- |
| **Appointment & Vacancy Directory** | `src/services/networkDirectoryService.ts`, `src/components/directory/NetworkDirectoryPanel.tsx` | `localStorage` (`vartenora_network_directory_v1`, `vartenora_vacancy_applications_v1`) | 6-level hierarchy (`national` → `state` → `division` → `district` → `block` → `village`), cascading filters, vacant slot direct applications, upper-authority approval routing, CSV export |
| **Future With Us (Careers Portal)** | `src/components/views/FutureWithUsPage.tsx`, `src/components/careers/CareersAdminPanel.tsx`, `src/services/careersEngine.ts`, `src/services/careersApiClient.ts` | Express JSON ledger (`data/careers_ledger.json`) via `/api/careers/*` | 5 departments, 12 tailored Vartenora job openings, detail modal, online application form with ref code, Admin/Super Admin applicant tracking & job publisher, optional Resend email notification + `mailto:` fallback |
| **Entrepreneur / Gram-Udyami Hub** | `src/components/views/EntrepreneurHubPage.tsx`, `src/data/entrepreneurData.ts` | `localStorage` | Revenue calculator, case studies, civic issues tracker, local jobs/gigs board, Shubhkamna & local ad packages |

---

## 5. Performance, Trust Score, Leaderboards & Rewards

| Module | Primary File(s) | Persistence Layer | Capabilities |
| :--- | :--- | :--- | :--- |
| **Points Engine & Scoring Rules** | `pointsEngine.ts`, `pointsApiClient.ts`, `PointRulesManagerPanel.tsx` | Express JSON (`data/performance_ledger.json`) | Configurable point rules, daily/monthly caps, duplicate lock, refunds/reversals, disputes |
| **Trust Score Engine** | `trustScoreEngine.ts`, `trustApiClient.ts`, `EditorialTrustReviewPanel.tsx`, `TrustScoreDashboardCard.tsx` | Express JSON (`data/trust_ledger.json`) | 6-pillar 0–100 weighted trust score, grievance cases, reporter response, appeals |
| **Leaderboard System** | `LeaderboardPage.tsx`, `leaderboardEngine.ts`, `leaderboardApiClient.ts` | Express JSON (`data/leaderboard_ledger.json`) | Multi-tier geo/role rankings, podium UI, period finalization, historical archive |
| **Rewards & Recognition (Puraskar)** | `RewardsPage.tsx`, `rewardsEngine.ts`, `rewardsApiClient.ts` | Express JSON (`data/rewards_ledger.json`) | 10-category catalog, budget caps, nominee generation, approvals, disbursements, disqualification appeals |
| **Performance Analytics Dashboards** | `AdminPerformanceAnalyticsSection.tsx`, `FranchiseOwnerSection.tsx`, `FreelancerPerformanceSection.tsx`, `ReporterPerformanceSection.tsx` | Express `/api/analytics/*` | Role-scoped overview metrics |

---

## 6. Notifications & Messaging Inventory

| Channel | Current State | Classification |
| :--- | :--- | :--- |
| **In-App Firestore Notifications** (`notificationService.ts` → `/notifications`) | Service implemented, **not wired to UI** | **Confirmed (dormant)** |
| **Rewards Notifications** (`/api/rewards/my` + read mark) | Implemented on Express JSON ledger | **Confirmed** |
| **Emergency Broadcast Bar** (`SuperAdminConsole.tsx`) | `localStorage` only (`vartenora_emergency_broadcast`) — visible only inside same browser | **Confirmed (local-only)** |
| **Transactional Email (Careers)** | Optional Resend REST API hook in `server.ts` (`RESEND_API_KEY`); logs for admin otherwise + `mailto:` button | **Confirmed** |
| **Push Notifications (FCM)** | Absent | **Missing implementation** |
| **WhatsApp / SMS Alerts** | Absent | **Missing implementation** |
| **Direct User-to-User / Mentor / Support Chat** | Absent | **Missing implementation** |

---

## 7. Gap Summary Against Target Integrated Network

| Target Pillar | Already Exists (Partial / Local) | Missing for Production |
| :--- | :--- | :--- |
| **National Media** | UI, 6 role dashboards, Press ID, Search, 36 states | Live Firestore news sync, URL routing/SEO, real media upload to Storage |
| **Skills & Training** | Entrepreneur overview copy | Courses, lessons, quizzes, completion tracking, verified digital certificates |
| **Business Network** | Classifieds/Vigyapan, basic local wishes/ads | Verified business profiles, services catalog, B2B inquiries, vendor subscriptions |
| **Freelance Employment** | Future With Us careers, basic local gigs mock, directory vacancies | Full gig/project marketplace, proposals, milestones, escrow/payout ledger, ratings |
| **Unified Trust & Governance** | Points, Trust Score, Leaderboards, Rewards, RBAC rules | Production `firebase-admin` auth verification, private KYC vault, unified Firestore persistence |
