# Priority Bugs and Fix Plan — Read-Only Audit

**Audit Date:** 2026-12-29  
**Status:** **PROPOSAL ONLY — NO CHANGES IMPLEMENTED.** Awaiting explicit user approval before modifying any source code, Firebase config, security rules, indexes, or dependencies.

---

## P0 — Critical Security & Infrastructure (Do First)

| ID | Issue | Impact | Recommended Fix |
| :- | :--- | :--- | :--- |
| P0-1 | Hardcoded plaintext staff passwords in `src/services/userService.ts` & plaintext password fallback in `src/context/AuthContext.tsx` | Full account takeover by inspecting client JS bundle or browser `localStorage` | Remove all hardcoded passwords and `localStorage` password validation; enforce Firebase Auth exclusively outside isolated local emulator/mock unit tests. |
| P0-2 | Missing real Firebase project credentials & unconfirmed ownership | App runs on placeholder config; zero real cloud auth/persistence | Confirm Firebase project ownership/IAM, provision or link the approved project, configure server-side Admin SDK credentials & `.env` / secret manager (`PERFORMANCE_SESSION_SECRET`, `RESEND_API_KEY`). |
| P0-3 | Live `firestore.rules` vulnerabilities (guest counter reset, guest comment spam, ad metric tampering, client audit log forgery, missing rules for new modules) | Public data tampering, spam, forged audit logs, unauthorized access | Reconcile `DRAFT_firestore.rules` & `DRAFT_storage.rules` with all additive collections, fix `P1-2` and `P2-4`, run emulator verification, then deploy only after approval. |
| P0-4 | Ephemeral local JSON flat-file storage (`data/*.json`) on backend | Data loss on restart/redeploy; broken horizontal scaling on Cloud Run | Replace JSON persistence layer with Firestore repositories using transactions/batched writes while keeping existing collection names intact. |

---

## P1 — High-Priority Functional, Rules & Persistence Gaps

| ID | Issue | Impact | Recommended Fix |
| :- | :--- | :--- | :--- |
| P1-1 | Firebase emulator tests blocked (`NO_JAVA`) | 11 security rule tests never executed | Add JDK 21 to CI / dev environment and run `npm run test:emulators` as a required merge gate. |
| P1-2 | Cross-user overwrite bug in `DRAFT_storage.rules` lines 84–88 (`/media/classifieds/{campaignId}/{fileName}`) | Any active user can overwrite another advertiser's classified image | Enforce campaign ownership (`ownerUid == request.auth.uid`) or privileged staff role check via Firestore lookup before allowing writes. |
| P1-3 | Missing Earnings Ledger frontend UI (`NO_EARNINGS_UI`) | 13 working `/api/earnings/*` routes are unreachable to users/finance operators | Build `earningsApiClient.ts` + read-only user earnings history view + Finance Operator adjustment/approval dashboard (strictly preserving no-escrow/no-credential rules). |
| P1-4 | `vigyapanService.ts`, `networkDirectoryService.ts`, and `EntrepreneurHubPage.tsx` are 100% `localStorage` | Listings, placements, vacancies, and civic issues do not persist across users/devices | Back all three with additive Firestore collections + Express APIs with regional ABAC and server-side validation. |
| P1-5 | Unverified `NODE_ENV=production` Firebase ID-token & Custom Claims flow | Preview HMAC auth fallback must be confirmed disabled in prod; multi-role claims unactivated | Enable Firebase Admin token verification & controlled Custom Claims sync, add token-refresh handling, and run staging smoke tests with `ALLOW_PREVIEW_AUTH=false`. |
| P1-6 | Direct `localStorage` writes inside 5 portal views (`SuperAdminConsole`, `UserPortalPage`, `EditorialPortalPage`, `ReporterPortalPage`, `CorrespondentPortalPage`) | Split-brain state between UI and backend/Firestore | Route all reads/writes through service layer backed by Firestore/Express APIs. |

---

## P2 — Medium-Priority Product Completeness, Performance & SEO

| ID | Issue | Impact | Recommended Fix |
| :- | :--- | :--- | :--- |
| P2-1 | Unimplemented platform modules: Local Business Directory, Farmer & Producer Network, Skills/Training & Skill Certificates | 3 core vision pillars at ~5% completion | Implement incrementally after P0/P1 foundation is live on Firestore: start with data services + Express APIs + rules + UIs for Business, then Farmers, then Skills/Courses. |
| P2-2 | Asset & bundle bloat (`index-*.js` 2.2 MB, `dist/assets/` 21 MB) | Slow mobile loads & high bandwidth cost | Route-level lazy loading / `manualChunks` in Vite; convert bundled hero & Vigyapan JPEGs to compressed WebP (~80–150 KB each). |
| P2-3 | Missing JSON-LD, missing `/sitemap.xml` & `/news-sitemap.xml`, placeholder `public/ads.txt` | Degraded SEO/Google News indexing & non-revenue AdSense | Add dynamic `NewsArticle` JSON-LD, Express sitemap endpoints referencing real articles, and replace `pub-9876543210123456` with verified publisher ID. |
| P2-4 | `DRAFT_firestore.rules` lines 284–295 allow only `super_admin` (not `admin`) to update other users | Operational bottleneck for routine staff management | Allow `admin` to update non-privileged fields on non-`super_admin` accounts while preventing role escalation to `super_admin`. |
| P2-5 | Missing Express integration tests & Playwright E2E tests | High regression risk on 98 routes & portal UIs | Add API integration test suite (auth, malformed input, RBAC) and Playwright E2E smoke tests for news publishing, Vigyapan, directory, marketplace, and earnings. |
| P2-6 | No dedicated support ticket system & mock gallery/video/market feeds | Partial user support and static media/market screens | Add support ticket collection/UI and wire real media storage queries + live market feed API (or clearly label simulated data). |

---

## P3 — Low-Priority Cleanup

| ID | Issue | Recommended Fix |
| :- | :--- | :--- |
| P3-1 | Orphaned `src/utils/rbac.test.ts` not in `package.json` scripts | Add `"test:rbac"` script or include in a unified `npm test` command. |
| P3-2 | Unused `src/components/common/RoleAccessTestBar.tsx` | Remove or mount behind an explicit dev-only admin diagnostic flag. |
| P3-3 | `SocialShareBar.tsx` line 22 uses `window.open` | Keep `noopener,noreferrer` or provide copy-link fallback inside restricted iframes. |

---

## Recommended Execution Order

1. **Approve P0-1 & P0-2** — Lock down Firebase project ownership, env vars, and remove hardcoded plaintext passwords.
2. **Approve P0-3, P1-1 & P1-2** — Fix `DRAFT_storage.rules`, run all 11 emulator tests with Java, and finalize security rules.
3. **Approve P0-4 & P1-4** — Migrate backend JSON engines, Vigyapan, Directory, and Opportunity Center onto real Firestore collections.
4. **Approve P1-3 & P1-6** — Build Earnings Ledger UI and remove direct `localStorage` usage from portal views.
5. **Approve P2-1..P2-6** — Ship Business, Farmer, and Skills modules; optimize bundle/media; wire SEO/sitemaps/ads.txt; add E2E tests.
6. **Approve P3 cleanup** — Wire `rbac.test.ts` and clean orphaned component.
