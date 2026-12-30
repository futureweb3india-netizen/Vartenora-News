# Vartenora News — Existing Project Audit Report (Phase 1)

> **Audit Mode:** Read-Only Inspection — **zero source files, configs, schemas, or records were modified.**  
> **Project:** Vartenora News (`vartenora-news`)  
> **Brand Slogan (Fixed Hindi-only, `translate="no"`):** `"हर खबर, हर आवाज़, हर जगह"`  
> **Audit Date:** 2026-12-22

---

## Executive Summary

**Vartenora News** is a React 18 + Vite 5 + TypeScript + Tailwind CSS v4 Single-Page Application (SPA) with **in-memory state routing** (no React Router, no Express/Node backend server). It already includes:
- A complete **Firebase Backend Foundation** (`src/config/firebase.ts`, 11 Firestore/Storage service modules in `src/services/`, `firestore.rules`, `storage.rules`, and full TypeScript schemas in `src/types/`).
- A **dual-mode persistence architecture**: because live Firebase credentials are not configured in `.env`, the app runs seamlessly in a `localStorage` simulation fallback mode.
- **6 RBAC user roles** (`super_admin`, `admin`, `editor`, `correspondent`, `reporter`, `user`) with `ProtectedRoute` guards and 5 role-specific dashboard views.
- A **public news portal** (Hero, State News for all 28 Indian states + 8 UTs, District Local, Multimedia, Fact-Check/Editorial, Markets, Search, Legal) and **28-language localization** (dictionary + Google Translate widget).
- A **frontend/`localStorage`-only Entrepreneur Hub** (Partner Studio, Civic Issues, Wishes/Ads, Local Jobs, Playbook) wired into the homepage and navigation, not yet backed by Firestore or a real payment gateway.

**Critical Finding:** Only **2 UI files** (`AdminDashboard.tsx` and `AuthModal.tsx`) currently import from `src/services/`. The other 10 service modules (`newsService`, `categoryService`, `locationService`, `commentService`, `notificationService`, `advertisementService`, `assignmentService`, `settingsService`, `activityLogService`, `storageService`) exist as ready-to-wire foundations while the active UI reads/writes `localStorage` or static mock data directly.

---

## 1. Existing Project Architecture

### 1.1 Tech Stack & Build Setup
| Layer | Technology | Source |
|---|---|---|
| Frontend Framework | React `18.3.1` + React DOM `18.3.1` | `package.json` |
| Build Tool & Dev Server | Vite `5.4.2` (`@vitejs/plugin-react`), port `3000`, host `0.0.0.0` | `package.json`, `vite.config.ts` |
| Language | TypeScript `5.5.3` (`strict: true`, `noEmit: true`) | `tsconfig.json` |
| Styling | Tailwind CSS `4.0.9` via `@tailwindcss/vite` (`@import "tailwindcss";`) | `src/index.css`, `vite.config.ts` |
| Icons | `lucide-react` `^1.16.0` | `package.json` |
| Backend SDK | Firebase Client SDK `^12.19.0` (Auth, Firestore, Storage) | `package.json`, `src/config/firebase.ts` |
| Server / REST Backend | **None** — no `server.ts`, no Express server, no `/api/*` routes | Repo root |
| Routing | **In-memory React state** (`currentView`, `viewPayload` in `src/App.tsx`) — no React Router / URL sync | `src/App.tsx` |
| Scripts | `dev`: `vite`, `build`: `tsc && vite build`, `preview`: `vite preview`, `lint`: `tsc --noEmit` | `package.json` |

### 1.2 Folder Structure (`src/` — 100+ files)
```
/
├── .env.example                 # Environment variable template (8 VITE_* keys)
├── BACKEND_SETUP.md             # Firebase setup, rules deployment, & RBAC guide
├── README.md                    # Phase 3 Firebase Foundation documentation
├── firebase.json                # Points to firestore.rules and storage.rules
├── firestore.rules              # 481-line RBAC & lifecycle Firestore rules
├── storage.rules                # 340-line cross-service RBAC Storage rules
├── index.html                   # Hindi lang="hi", Google Fonts, Google Translate script
├── metadata.json                # App name/description & capabilities metadata
├── package.json                 # Dependencies & scripts
├── tsconfig.json                # Strict TS compiler options
├── vite.config.ts               # React + Tailwind Vite plugins, port 3000
├── public/
│   ├── ads.txt                  # Sample AdSense publisher record
│   ├── robots.txt               # Crawl policy & sitemap references
│   ├── favicon.svg
│   ├── vartenora-logo.svg
│   └── assets/
└── src/
    ├── App.tsx                  # Root shell, state router, modal orchestrator
    ├── main.tsx                 # React mount
    ├── index.css                # Tailwind v4 @import, @theme tokens, print & GTranslate CSS
    ├── vite-env.d.ts
    ├── assets/images/           # 3 bundled documentary JPGs
    ├── config/                  # firebase.ts, adsenseConfig.ts
    ├── context/                 # AuthContext.tsx, LanguageContext.tsx
    ├── hooks/                   # useAuth.ts, useUserProfile.ts
    ├── data/                    # languages.ts, authTranslations.ts, translations.ts,
    │                            # indiaStates.ts, mockNewsData.ts, entrepreneurData.ts
    ├── services/                # firestoreCollections.ts + 11 service modules + index.ts
    ├── types/                   # 14 TypeScript schema/domain definition files
    ├── utils/                   # rbac.ts, rbac.test.ts, validation.ts
    └── components/
        ├── admin/               # ReportedCorrectionsManager.tsx
        ├── adsense/             # AdSlot.tsx, index.ts
        ├── article/             # AudioReaderPlayer, CommentsDiscussionModule,
        │                        # CorrectionModal, FactCheckTrustBox,
        │                        # InteractiveReactionModule, ReadingPreferencesBar,
        │                        # SocialShareBar
        ├── auth/                # AuthModal, EmailVerificationBanner,
        │                        # ProtectedRoute, UserProfileMenu
        ├── cards/               # FactCheckCard, LeadHeroCard, NewsCard,
        │                        # PhotoGalleryCard, TrendingNewsCard, VideoNewsCard
        ├── common/              # BreakingNewsBar, EPaperModal, FloatingLanguageWidget,
        │                        # LanguageModal, LanguageToggle, RoleAccessTestBar,
        │                        # VartenoraLogo
        ├── consent/             # CookieConsentBanner
        ├── home/                # DistrictLocalSection, EntrepreneurSpotlightSection,
        │                        # HeroNewsSection, LatestNewsFeed, MultimediaSections,
        │                        # SpecialSpotlightSection, StateNewsSection
        ├── layout/              # Footer, Header, LiveFinancialTicker, NewsTipModal
        └── views/               # 14 top-level page/dashboard views
```

### 1.3 Persistence Dual-State Model
- **Configured live mode:** When real `VITE_FIREBASE_API_KEY` and `VITE_FIREBASE_PROJECT_ID` (without `"placeholder"`) are present (`isFirebaseConfigured === true`), `src/services/*` and `AuthContext.tsx` attempt Firebase Auth / Firestore / Storage first.
- **Simulation fallback mode:** When Firebase is unconfigured (or project-level auth config errors occur), services and auth transparently fall back to browser `localStorage`.
- **UI disconnect:** Most active UI views currently bypass `src/services/*` and write directly to separate `localStorage` keys (detailed in Section 3.3).

---

## 2. Existing Feature Inventory

| Domain | Features Currently Built | Backing / Status |
|---|---|---|
| **Public News Portal** | Homepage (`HeroNewsSection`, `StateNewsSection`, `DistrictLocalSection`, `EntrepreneurSpotlightSection`, `MultimediaSections`, `SpecialSpotlightSection`, `LatestNewsFeed`), `CategoryPage`, `StatePage` (all 28 states + 8 UTs), `ArticleDetailPage`, `SearchPage`, `VideosPage`, `PhotoGalleryPage` | `MOCK_ARTICLES` + `localStorage` (`vartenora_articles`) |
| **Article Engagement** | Audio reader (`AudioReaderPlayer`), reading preferences (`ReadingPreferencesBar`), social sharing (`SocialShareBar` with iframe-safe clipboard fallback), reactions (`InteractiveReactionModule`), fact-check badge (`FactCheckTrustBox`), comments (`CommentsDiscussionModule`), report correction (`CorrectionModal`) | Mostly React state; `CorrectionModal` persists to `vartenora_reported_corrections` |
| **Citizen Tools & Modals** | `BreakingNewsBar`, `LiveFinancialTicker`, `FinancialMarketsPage`, `EPaperModal` (36 states), `NewsTipModal`, `CookieConsentBanner`, `LegalPolicyPage` (5 policy tabs: `about`, `editorial`, `privacy`, `terms`, `contact`) | Static mock data (`MOCK_MARKETS`, `MOCK_BREAKING_NEWS`); `NewsTipModal` is UI-only |
| **Localization** | 28 languages via `LanguageContext` (`languages.ts`, `authTranslations.ts`, `translations.ts`), `LanguageModal`, `LanguageToggle`, `FloatingLanguageWidget`, Google Translate script, state names via `getStateName()` (`indiaStates.ts`). Fixed Hindi-only slogan (`translate="no"`). | `localStorage` (`vartenora_selected_lang`) |
| **Authentication & RBAC** | Email/password login, register, reset password, email verification banner, `UserProfileMenu`, `ProtectedRoute`, 6 roles (`super_admin` to `user`), post-login redirect via `getDashboardRouteForRole()` | `AuthContext.tsx` (Firebase Auth + `localStorage` fallback) & `userService.ts` |
| **Role Dashboards** | `AdminDashboard` (9 tabs), `EditorialPortalPage` (3 tabs), `CorrespondentPortalPage` (4 tabs), `ReporterPortalPage` (6 tabs including Press ID card), `UserPortalPage` (4 tabs) | Local state / `localStorage`; only `AdminDashboard` Users tab uses `userService.ts` |
| **Entrepreneur Hub** | `EntrepreneurHubPage` (6 tabs: `overview`, `territory`, `issues`, `wishes`, `jobs`, `playbook`) & `EntrepreneurSpotlightSection` — self-employment, village/panchayat civic issues, festival wishes/local ads, local job gigs, commission/ledger simulation | `localStorage` (`vartenora_*_v1` keys) — **no Firestore/payment gateway** |
| **Advertising & Monetization** | `AdSlot` (`HeaderAd`, `InContentAd`, `SidebarAd`, `FooterAd`), `adsenseConfig.ts`, `public/ads.txt`, `AdminDashboard` Monetization tab, `advertisementService.ts` (impression/click counters) | Simulated AdSense preview (`testMode: true`); `advertisementService` not wired to UI |
| **Media Storage** | `storageService.ts` with resumable progress, MIME/size validation (`jpeg/jpg/png/webp`; 5MB avatar, 10MB media), `storage.rules` | Foundation built, not wired into dashboard upload forms yet |
| **Audit & Compliance** | `activityLogService.ts`, tamper-proof `activity_logs` rules, `ReportedCorrectionsManager.tsx` | `activityLogService` not wired; corrections manager uses `localStorage` |

---

## 3. Existing Database Schema & Storage

### 3.1 Firestore Collections (16 named collections + 1 rules alias)
Defined in `src/services/firestoreCollections.ts` and secured in `firestore.rules`:

| # | Constant | Collection Path | Schema File | Key Relationships / Notes |
|---|---|---|---|---|
| 1 | `USERS` | `/users/{uid}` | `src/types/user.ts` | Canonical profile, `role`, `status`, beat assignments (`assignedCountryId`, `assignedStateId`, `assignedDistrictId`, `assignedTalukaId`, `assignedCategories`) |
| 2 | `NEWS` | `/news/{articleId}` | `src/types/news.ts` | 7-stage lifecycle (`draft`, `pending`, `approved`, `rejected`, `published`, `scheduled`, `archived`); links `authorId`, category/subcategory IDs, multi-tier location IDs; atomic `views`/`likes`/`comments` counters |
| 3 | `CATEGORIES` | `/categories/{categoryId}` | `src/types/category.ts` | Top-level editorial taxonomy |
| 4 | `SUBCATEGORIES` | `/subcategories/{subcategoryId}` | `src/types/category.ts` | Child beat referencing `categoryId` |
| 5 | `COUNTRIES` | `/countries/{countryId}` | `src/types/location.ts` | Location hierarchy level 1 |
| 6 | `STATES` | `/states/{stateId}` | `src/types/location.ts` | Level 2; references `countryId` |
| 7 | `DISTRICTS` | `/districts/{districtId}` | `src/types/location.ts` | Level 3; references `stateId` |
| 8 | `TALUKAS` | `/talukas/{talukaId}` | `src/types/location.ts` | Level 4; references `districtId` |
| 9 | `CITIES` | `/cities/{cityId}` | `src/types/location.ts` | Level 5; urban local units |
| 10 | `VILLAGES` | `/villages/{villageId}` | `src/types/location.ts` | Level 5; rural panchayat/village units referencing `talukaId` |
| 11 | `COMMENTS` | `/comments/{commentId}` | `src/types/comment.ts` | Moderation status (`pending`, `approved`, `rejected`, `spam`), links article & author |
| 12 | `NOTIFICATIONS` | `/notifications/{notificationId}` | `src/types/notification.ts` | Targets `all`, `role`, or `user` |
| 13 | `ASSIGNMENTS` | `/assignments/{assignmentId}` | `src/types/assignment.ts` | Beat tasks from Editors to Reporters/Correspondents with priority & status |
| 14 | `ADVERTISEMENTS` | `/advertisements/{adId}` | `src/types/advertisement.ts` | Ad campaigns (`banner`, `adsense`, `custom_html`, `sponsored`), placements, impressions & clicks |
| 15 | `SETTINGS` | `/settings/{settingDoc}` | `src/types/settings.ts` | Portal config docs (`General`, `Seo`, `Contact`, `Social`, `Monetization`, `Editorial`) |
| 16 | `ACTIVITY_LOGS` | `/activity_logs/{logId}` | `src/types/activityLog.ts` | Append-only, immutable audit trail (no update/delete allowed). **Note:** `firestore.rules` also carries an `activityLogs` camelCase alias. |

### 3.2 Firebase Cloud Storage Buckets/Paths (`storage.rules` & `src/services/storageService.ts`)
- `media/profiles/` — User avatars (max **5 MB**, `image/jpeg|jpg|png|webp`).
- `media/news/` — Featured/inline news photos (max **10 MB**).
- `media/gallery/` — Photo essays/gallery albums (max **10 MB**).
- `media/thumbnails/` — Video thumbnails (max **10 MB**).
- `media/other/` — Branding/editorial/sponsored graphics (max **10 MB**).
- Enforces `firestore.get(...)` cross-service RBAC and `metadata.uploaderUid == request.auth.uid`.

### 3.3 Active `localStorage` Keys (Dual Persistence Inventory)
**Direct UI keys (currently primary source of truth in preview):**
- `vartenora_articles` (`App.tsx`)
- `vartenora_reporter_stories` (`ReporterPortalPage.tsx`)
- `vartenora_submitted_stories` (`ReporterPortalPage.tsx`, `CorrespondentPortalPage.tsx`, `EditorialPortalPage.tsx`)
- `vartenora_user_bookmarks` (`UserPortalPage.tsx`)
- `vartenora_reported_corrections` (`CorrectionModal.tsx`, `ReportedCorrectionsManager.tsx`)
- `vartenora_selected_lang` (`LanguageContext.tsx`)
- `vartenora_cookie_consent` (`CookieConsentBanner.tsx`)
- `vartenora_auth_user`, `vartenora_registered_users` (`AuthContext.tsx`)
- `vartenora_partner_studio_v1`, `vartenora_civic_issues_v1`, `vartenora_wishes_ads_v1`, `vartenora_local_jobs_v1`, `vartenora_partner_ledger_v1` (`entrepreneurData.ts`)

**Service-layer offline cache keys (`src/services/*.ts`):**
- `vartenora_cached_user_profiles`, `vartenora_cached_news_docs`, `vartenora_cached_categories`, `vartenora_cached_subcategories`, `vartenora_cached_countries`, `vartenora_cached_states`, `vartenora_cached_districts`, `vartenora_cached_talukas`, `vartenora_cached_cities`, `vartenora_cached_villages`, `vartenora_cached_comments`, `vartenora_cached_notifications`, `vartenora_cached_assignments`, `vartenora_cached_advertisements`, `vartenora_cached_settings`, `vartenora_cached_activity_logs`.

> **Important Schema Gap:** There are **no Firestore collections or security rules yet** for Entrepreneur Hub entities (`partnerStudios`, `civicIssues`, `wishesAndAds`, `localJobs`, `partnerCommissionLedger`), **no `news_tips` collection**, **no `corrections` collection**, and **no `payments`/`transactions`/`payouts` collection**.

---

## 4. Existing Authentication System, Roles & Permissions

### 4.1 Authentication (`src/context/AuthContext.tsx`, `src/hooks/useAuth.ts`, `src/hooks/useUserProfile.ts`)
- Methods: `login`, `register`, `logout`, `sendPasswordReset`, `resendVerificationEmail`, `refreshUser`, `quickLoginRole`.
- Monitors `onAuthStateChanged` with a `1000ms` anti-stall fallback timer and immediate `localStorage` session restoration.
- Public sign-ups always default to `role: 'user'` and `status: 'active'`.
- `updateUserProfile` strips client attempts to modify `role` or `status`.
- `DEFAULT_STAFF_ACCOUNTS` in `src/services/userService.ts` defines 6 demo staff/reader accounts for testing (credentials intentionally omitted from this report).
- **Security Observations (see Risks):**
  - In local fallback mode, `AuthContext.tsx` lines 215–216 use `if (password !== expectedPassword && password.length < 6)`, which accepts any 6+ character password for seeded staff accounts when Firebase login is bypassed/unconfigured.
  - `RoleAccessTestBar.tsx` includes a 1-click `quickLoginRole` UI (currently **not mounted** in `App.tsx`, though the function remains exposed on `AuthContext`).

### 4.2 Role Hierarchy & Dashboard Mapping (`src/utils/rbac.ts`, `src/types/user.ts`)
| Role | Hindi Title | Canonical Level (`rbac.ts`) | Account Statuses | Default Post-Login Route | Access Scope |
|---|---|---|---|---|---|
| `super_admin` | सुपर व्यवस्थापक | `100` | `active` / `inactive` / `suspended` | `admin` | Universal override, role assignment, delete users, system/security settings |
| `admin` | व्यवस्थापक | `80` | same | `admin` | Newsroom, taxonomy, locations, ads/monetization, corrections, direct publish |
| `editor` | संपादक | `60` | same | `editorial-dashboard` | Read all news, approve/reject/schedule/publish, fact-check, manage assignments |
| `correspondent` | विशेष संवाददाता | `40` | same | `correspondent-dashboard` | Published + own news, submit drafts/pending, bureau assignments |
| `reporter` | संवाददाता | `30` | same | `reporter-dashboard` | Published + own news, submit drafts/pending, field desk & digital press ID |
| `user` | पाठक | `10` | same | `user-dashboard` | Published news, bookmarks, profile, verified comments, citizen tips |

*Discrepancy noted:* `RoleAccessTestBar.tsx` displays levels `reporter: 50, correspondent: 60, editor: 80, admin: 90, super_admin: 100`, which differ from canonical `rbac.ts`/`user.ts` levels (`30/40/60/80/100`).

---

## 5. Existing APIs & Backend Services

There are **no HTTP REST endpoints (`/api/*`), no Express server, and no Cloud Functions** in the repository. All backend operations are client-side TypeScript modules under `src/services/` (re-exported via `src/services/index.ts`):

| Service Module | Exported Functions | Wired in UI? |
|---|---|---|
| `userService.ts` | `DEFAULT_STAFF_ACCOUNTS`, `getLocalProfiles`, `saveLocalProfile`, `createUserProfile`, `getUserProfile`, `updateUserProfile`, `getAllUserProfiles`, `getLocalUserProfilesList`, `adminUpdateUserRoleAndStatus`, `switchUserRole` | **Yes** (`AdminDashboard.tsx`, `AuthModal.tsx`, `AuthContext.tsx`, `useUserProfile.ts`) |
| `newsService.ts` | `generateSlug`, `createNews`, `getNewsById`, `getNewsBySlug`, `updateNews`, `deleteNews`, `queryNews`, `incrementNewsViews`, `incrementNewsLikes` | No |
| `categoryService.ts` | `createCategory`, `getCategories`, `getCategoryById`, `getCategoryBySlug`, `updateCategory`, `deleteCategory`, `createSubcategory`, `getSubcategories`, `updateSubcategory`, `deleteSubcategory` | No |
| `locationService.ts` | `create/get/update/delete` for Countries, States, Districts, Talukas; `create/get` for Cities & Villages; `resolveLocationHierarchy` | No |
| `commentService.ts` | `createComment`, `getComments`, `moderateComment`, `likeComment`, `deleteComment` | No |
| `notificationService.ts` | `createNotification`, `getNotifications`, `markNotificationRead`, `deleteNotification` | No |
| `advertisementService.ts` | `createAd`, `getAds`, `getAdById`, `updateAd`, `deleteAd`, `recordAdImpression`, `recordAdClick` | No |
| `assignmentService.ts` | `createAssignment`, `getAssignments`, `getAssignmentById`, `updateAssignment`, `deleteAssignment` | No |
| `settingsService.ts` | `DEFAULT_*_SETTINGS`, `getSettingsSection`, `updateSettingsSection` | No |
| `activityLogService.ts` | `logActivity`, `getActivityLogs` | No |
| `storageService.ts` | `validateMediaFile`, `generateUniqueFileName`, `uploadMediaWithProgress`, `uploadMediaFile`, `uploadMultipleMediaFiles`, `getMediaDownloadUrl`, `deleteMediaFile`, `storageService` | No |

---

## 6. Existing Navigation Structure & Routes

All navigation is driven by `handleNavigate(view, payload)` in `src/App.tsx` and guarded by `ROUTE_PERMISSIONS` in `src/utils/rbac.ts`:

- **Public views:** `home`, `article`, `category` (plus alias routes: `national`, `business`, `district`, `world`, `sports`, `editorial`, `technology`, `fact-check`, `trending`), `state` (plus `taluka` alias), `markets`, `videos`, `photos` (`gallery` alias), `search`, `legal` (`about`, `editorial`, `privacy`, `terms`, `contact`).
- **Public Entrepreneur Hub views:** `entrepreneur`, `civic-issues`, `shubhkamna`, `local-jobs` (note: all 4 currently `'public'` in `rbac.ts`).
- **Authenticated Reader views (`user+`):** `user-dashboard`, `user-profile`, `user-settings`.
- **Field Reporter views (`reporter+`):** `reporter-dashboard`, `reporter-submit`, `reporter-news`, `reporter-id`.
- **Correspondent views (`reporter+`):** `correspondent-dashboard`, `assigned-news`, `submit-news`, `my-news`.
- **Editorial views (`editor+`):** `editorial-dashboard`, `pending-news`, `review-news`.
- **Admin views (`admin+`):** `admin`, `admin-dashboard`, `admin-users`, `admin-categories`, `admin-locations`, `admin-news`, `admin-media`, `admin-ads`, `admin-settings`.
- **Global Persistent Chrome:** `Header` (top utility bar, masthead, nav, search, profile menu) → `EmailVerificationBanner` → `BreakingNewsBar` → `LiveFinancialTicker` → `HeaderAd` → `<main>` → `Footer` → Modals (`NewsTipModal`, `EPaperModal`, `AuthModal`, `LanguageModal`), `FloatingLanguageWidget`, `CookieConsentBanner`.

---

## 7. Existing News Publishing Workflow & Dashboards

### 7.1 Dual Publishing Workflows Found
1. **Designed Firestore Workflow (`newsService.ts`, `firestore.rules`):**  
   7-stage lifecycle: `draft` → `pending` → `approved` → `published` → `archived` (with branches for `rejected` and `scheduled`). Reporters/Correspondents may only create `draft` or `pending` documents; Editors/Admins/Super Admins approve and publish.
2. **Active UI Workflow (currently disconnected from `articles` on Homepage!):**
   - `ReporterPortalPage` writes to `localStorage` (`vartenora_reporter_stories` **and** `vartenora_submitted_stories`).
   - `CorrespondentPortalPage` & `EditorialPortalPage` read/write `vartenora_submitted_stories`.
   - `AdminDashboard` adds directly to `App.tsx` state & `vartenora_articles` (which **is** what the Homepage renders).
   - Therefore, stories approved in `EditorialPortalPage` do **not** currently appear on the public Homepage (`vartenora_articles`) unless unified.

### 7.2 Existing Dashboard Tabs
| Dashboard | File | Tabs | Current Data Source |
|---|---|---|---|
| Admin / Super Admin | `AdminDashboard.tsx` | `articles`, `new-article`, `corrections`, `monetization`, `users`, `categories`, `locations`, `media`, `settings` | `users` uses `userService.ts`; `articles` uses `App.tsx` state; `corrections` uses `localStorage`; `categories`/`locations`/`media`/`monetization`/`settings` are largely static/read-only cards |
| Editor | `EditorialPortalPage.tsx` | `dashboard`, `pending`, `review` | `localStorage` (`vartenora_submitted_stories`) |
| Correspondent | `CorrespondentPortalPage.tsx` | `dashboard`, `submit`, `my-news`, `assigned` | `localStorage` (`vartenora_submitted_stories`) |
| Field Reporter | `ReporterPortalPage.tsx` | `dashboard`, `submit`, `my-news`, `press-id`, `assignments`, `safety` | `localStorage` (`vartenora_reporter_stories`, `vartenora_submitted_stories`) |
| Reader | `UserPortalPage.tsx` | `dashboard`, `bookmarks`, `profile`, `settings` | `localStorage` (`vartenora_user_bookmarks`) + `useUserProfile` |
| Entrepreneur Hub | `EntrepreneurHubPage.tsx` | `overview`, `territory`, `issues`, `wishes`, `jobs`, `playbook` | `localStorage` (`vartenora_*_v1`) |

---

## 8. Existing Financial, Advertising & Payment Modules

- **Google AdSense (`AdSlot.tsx`, `adsenseConfig.ts`, `public/ads.txt`):** Configured with `testMode: true` and placeholder publisher ID (`ca-pub-9876543210123456`). Renders safe simulated ad boxes in 4 placements (`HeaderAd`, `InContentAd`, `SidebarAd`, `FooterAd`).
- **Firestore Ad Service (`advertisementService.ts`):** Supports `banner`, `adsense`, `custom_html`, `sponsored` ads with impression/click counters — **not yet connected to `AdSlot` or `AdminDashboard`**.
- **Financial Markets (`LiveFinancialTicker.tsx`, `FinancialMarketsPage.tsx`):** Driven by static `MOCK_MARKETS` data (no live stock/market API).
- **Entrepreneur Revenue/Ledger (`entrepreneurData.ts`):** Simulated client-side rate cards and commission ledger in `localStorage`.
- **Payments / Payouts:** **Not implemented.** No Razorpay, Stripe, UPI, KYC, wallet, invoice, or withdrawal backend exists yet.

---

## 9. Reusable UI Components Inventory

| Category | Reusable Components (`src/components/`) |
|---|---|
| Cards | `LeadHeroCard`, `NewsCard`, `TrendingNewsCard`, `FactCheckCard`, `VideoNewsCard`, `PhotoGalleryCard` |
| Article Widgets | `AudioReaderPlayer`, `CommentsDiscussionModule`, `CorrectionModal`, `FactCheckTrustBox`, `InteractiveReactionModule`, `ReadingPreferencesBar`, `SocialShareBar` |
| Ads | `AdSlot`, `HeaderAd`, `InContentAd`, `SidebarAd`, `FooterAd` |
| Auth & Access | `AuthModal`, `ProtectedRoute`, `UserProfileMenu`, `EmailVerificationBanner` |
| Localization & Brand | `VartenoraLogo`, `LanguageToggle`, `LanguageModal`, `FloatingLanguageWidget`, `BreakingNewsBar`, `EPaperModal` |
| Admin / Utility | `ReportedCorrectionsManager`, `CookieConsentBanner`, `RoleAccessTestBar` (unmounted dev tool) |

---

## 10. Design Tokens, Typography & Visual Patterns

From `index.html` and `src/index.css`:
- **Fonts:**
  - `--font-sans`: `Plus Jakarta Sans` (UI, body, labels)
  - `--font-serif` & `--font-editorial`: `Noto Serif Devanagari`, `Martel` (Hindi headlines & editorial prose)
  - `--font-brand`: `Cinzel` (masthead wordmark)
- **Color System (Tailwind utilities):**
  - Canvas/Neutrals: `bg-slate-100/60`, `bg-white`, `border-slate-200`, `text-slate-900` / `slate-600` / `slate-500`
  - Primary Newsroom Accent: `red-600` / `red-700` (CTAs, active tabs, breaking bar, badges)
  - Editorial / Premium Accent: `amber-400/500/600` (highlights, Super Admin badge)
  - Verified / Positive / Earnings: `emerald-600/700`
  - Role Badges (`ROLE_SPECIFICATIONS`): `rose` (super_admin), `red` (admin), `purple` (editor), `blue` (correspondent), `sky` (reporter), `slate` (user)
- **Layout Patterns:** `max-w-7xl mx-auto px-4` containers, `rounded-xl`/`rounded-2xl` bordered white cards (`shadow-2xs`/`shadow-sm`), tab pill bars, sticky header navigation, print-safe `.no-print` rules, and Google Translate banner suppression.
- **Preserved Brand Rules:** Fixed Hindi slogan `"हर खबर, हर आवाज़, हर जगह"` (`translate="no"` / `notranslate`); all 36 Indian states/UTs localized via `getStateName()`.

---

## 11. Technical Dependencies, External Integrations & Env Vars

### 11.1 NPM Dependencies (`package.json`)
- **Runtime:** `react` (`^18.3.1`), `react-dom` (`^18.3.1`), `firebase` (`^12.19.0`), `lucide-react` (`^1.16.0`)
- **Dev:** `@vitejs/plugin-react` (`^4.3.1`), `@tailwindcss/vite` (`^4.0.9`), `tailwindcss` (`^4.0.9`), `typescript` (`^5.5.3`), `vite` (`^5.4.2`), `@types/react` (`^18.3.3`), `@types/react-dom` (`^18.3.0`)

### 11.2 External Integrations & Assets
- **Firebase (Auth, Firestore, Storage):** Client SDK initialized in `src/config/firebase.ts`.
- **Google Fonts:** Loaded via `https://fonts.googleapis.com` in `index.html`.
- **Google Translate Widget:** Loaded via `https://translate.google.com/translate_a/element.js` in `index.html` (28 languages).
- **WhatsApp Share Link:** `https://api.whatsapp.com/send` in `SocialShareBar.tsx`.
- **Unsplash External Image URLs:** Still present in `src/data/mockNewsData.ts` and `AdminDashboard.tsx` default image/avatar fallbacks.
- **Bundled Local Images:** 3 generated documentary JPGs under `src/assets/images/` (`rural_entrepreneur_hero_*.jpg`, `gram_panchayat_report_*.jpg`, `local_business_studio_*.jpg`).
- **Capability Note:** `metadata.json` declares `MAJOR_CAPABILITY_SERVER_SIDE_GEMINI_API`, though no Gemini SDK or server-side route is currently installed or used.

### 11.3 Environment Variables (`.env.example` — Names Only, No Secrets)
- `VITE_SITE_URL`
- `VITE_DEFAULT_LANGUAGE`
- `VITE_FIREBASE_API_KEY`
- `VITE_FIREBASE_AUTH_DOMAIN`
- `VITE_FIREBASE_PROJECT_ID`
- `VITE_FIREBASE_STORAGE_BUCKET`
- `VITE_FIREBASE_MESSAGING_SENDER_ID`
- `VITE_FIREBASE_APP_ID`

---

## 12. Incomplete, Disconnected, or Placeholder Modules

1. **Firestore Services Disconnected from UI:** 10 of 11 services under `src/services/` are never imported by UI components.
2. **Publishing Pipeline Split:** `EditorialPortalPage` approves stories in `vartenora_submitted_stories`, which never merges into `App.tsx`'s `vartenora_articles` homepage feed.
3. **Static Admin Tabs:** `categories`, `locations`, `media`, `monetization`, and `settings` tabs in `AdminDashboard.tsx` display static summary cards rather than CRUD controls connected to their services.
4. **Placeholder Auth / AdSense / Markets:** Placeholder Firebase fallback config, `ADSENSE_CONFIG.testMode = true` with sample publisher ID, and static `MOCK_MARKETS`.
5. **Non-Persisted Citizen Forms:** `NewsTipModal.tsx` shows a confirmation state without saving anywhere; `CommentsDiscussionModule.tsx` holds comments only in React component state.
6. **Unused Helper in `App.tsx`:** `handleSearch` is declared at `src/App.tsx:185` but not passed to `<Header>` (Header calls `onNavigate('search', { query })` directly, which works).
7. **Entrepreneur Hub Backend Gap:** No Firestore collections, security rules, franchise role/approval workflow, or real payment/payout gateway exist yet.
8. **No URL-Based Routing / SEO Deep Links:** Reloading always resets `currentView` to `'home'`; article/state/entrepreneur pages lack shareable URLs.
9. **External Mock Images:** `mockNewsData.ts` and `AdminDashboard.tsx` fallbacks rely on `images.unsplash.com`.
10. **Minor Hierarchy Mismatch:** `RoleAccessTestBar.tsx` displays different numeric role weights than canonical `rbac.ts`/`user.ts`.

---

## 13. Potential Integration Points (Non-Destructive)

New modules can plug cleanly into existing seams without rewriting the app:
- **Route Registry:** Extend `ROUTE_PERMISSIONS` in `src/utils/rbac.ts` and add conditional render blocks in `src/App.tsx` (using `ProtectedRoute` for role-gated modules).
- **Navigation:** Append links/items in `Header.tsx` and `Footer.tsx`, and dashboard deep-links using existing `initialTab` / `subSection` props.
- **Role Dashboards:** Reuse existing tab structures (`AdminDashboard`, `EditorialPortalPage`, `CorrespondentPortalPage`, `ReporterPortalPage`, `UserPortalPage`) or add modular sub-panels under `src/components/admin/` or new `src/components/<module>/` folders.
- **Firestore & Storage Layer:** Reuse `src/services/firestoreCollections.ts` (append new collection keys without renaming existing 16), follow the existing dual-mode `isFirebaseConfigured` + `localStorage` fallback pattern used in `src/services/*`, and extend `firestore.rules` / `storage.rules` additively.
- **Media Uploads:** Wire existing `storageService.ts` (`uploadMediaWithProgress`, `validateMediaFile`) into new/existing submission forms.
- **Design System & i18n:** Reuse Tailwind tokens in `src/index.css`, `UI_DICTIONARY` in `src/data/languages.ts`, and `getStateName()` in `src/data/indiaStates.ts`.

---

## 14. Risks of Modifying Existing Modules

| Risk | Severity | Area | Mitigation |
|---|---|---|---|
| **Dual-persistence divergence (`localStorage` vs Firestore)** | High | `App.tsx`, portals, `src/services/*` | Introduce new features via existing service pattern and migrate one workflow at a time without deleting existing keys. |
| **Auth fallback password check** | High | `AuthContext.tsx:215-216` | In fallback mode, any 6+ char password matches seeded staff accounts. Never deploy preview fallback to production; require live Firebase Auth before real user data/payments. |
| **Unprotected new routes or client-only RBAC** | High | `rbac.ts`, `firestore.rules` | Always pair `ProtectedRoute` + `ROUTE_PERMISSIONS` with matching server-side `firestore.rules` checks. |
| **Breaking existing role dashboards / `initialTab` syncing** | Medium | `App.tsx` + 5 dashboard views | Keep all existing `initialTab`/`subSection` props and `getDashboardRouteForRole()` mappings intact. |
| **Breaking 28-language / 36-state / fixed-slogan guarantees** | Medium | `languages.ts`, `indiaStates.ts`, `VartenoraLogo.tsx` | Keep `translate="no"` on slogan `"हर खबर, हर आवाज़, हर जगह"` and route all state labels through `getStateName()`. |
| **No backend server for payment webhooks/secrets** | High (for payments) | Repo root (no `server.ts`) | Do not put payment gateway secrets or Gemini/API keys in client `VITE_*` vars; add a proper `server.ts` / backend API or Cloud Functions before implementing real payments. |
| **URL reload loss (state-based routing)** | Medium | `App.tsx` | Beware that payment gateway redirects and OAuth callbacks won't return to a sub-view cleanly unless URL routing or callback handling is added carefully. |
| **Replacing `firestore.rules` / `storage.rules`** | High | `firestore.rules`, `storage.rules` | Only append new collection/path match blocks; never remove existing rules or the `activity_logs` immutability guard. |

---

## 15. Proposed Safe Integration Plan (Awaiting Approval)

Once approved, new modules should be added incrementally using the following preservation-first sequence:

1. **Step 1 — Align Architecture & Schema (Additive Only)**
   - Define new TypeScript interfaces and append new collection constants in `src/services/firestoreCollections.ts` (keeping all 16 existing collection names untouched).
   - Add corresponding service modules in `src/services/` mirroring the existing `isFirebaseConfigured` + `localStorage` fallback pattern.
   - Additively extend `firestore.rules` and `storage.rules` without touching existing role or audit-log rules.
2. **Step 2 — Connect Existing Foundations Before Duplicating**
   - Unify the existing publishing flow (`EditorialPortalPage` approval → live article feed) and optionally wire `newsService`, `categoryService`, `locationService`, `commentService`, `advertisementService`, and `storageService` where new modules depend on them.
   - Connect `NewsTipModal` and `CorrectionModal` to persistent storage/queues rather than building duplicate intake forms.
3. **Step 3 — Add New Modules Using Existing UI Shell**
   - Build new features as isolated components under `src/components/<new-module>/` reusing existing card/modal/badge styles, `src/index.css` tokens, `getStateName()`, and `useLanguage()`.
   - Register new routes additively in `src/utils/rbac.ts` and `src/App.tsx`, wrapped with `ProtectedRoute` where authorization is required.
4. **Step 4 — Backend Security & Real Integrations (If Needed)**
   - Provision real Firebase credentials (replacing fallback demo mode) and introduce a server-side layer (`server.ts` or Cloud Functions) before adding real payment gateways, payouts, or secret API integrations.
5. **Step 5 — Non-Regression Verification**
   - Verify all 6 roles, dashboard `Home` buttons, 28 languages, all 36 states/UTs, fixed Hindi slogan, and `tsc --noEmit` + `npm run build` after every phase.

---

*No existing code was modified to produce this report. Please review and confirm which new modules and phase order you approve before implementation begins.*
