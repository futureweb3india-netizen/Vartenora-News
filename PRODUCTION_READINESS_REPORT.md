# Production Readiness Report — Read-Only Audit

**Audit Date:** 2026-12-29  
**VERDICT: NOT PRODUCTION READY**

Despite a clean TypeScript compile, healthy preview build, and 55 passing unit tests, the application has **critical infrastructure, persistence, security, and verification blockers** that prevent safe production deployment.

---

## Readiness Scorecard by Severity

### CRITICAL Blockers (Immediate Launch Blockers)
1. **No Live Firebase Project / Credentials:** `.env`, `.firebaserc`, and `firebase-applet-config.json` do not exist. `src/config/firebase.ts` falls back to placeholder demo credentials. Ownership, billing, and IAM remain `UNCONFIRMED`.
2. **Ephemeral Flat-File Backend Persistence:** All 8 Express engine domains (`/api/marketplace`, `/api/rewards`, `/api/earnings`, `/api/trust`, `/api/performance`, `/api/leaderboards`, `/api/auth`, `/api/careers`) write to local JSON files under `data/*.json` via `fs.writeFileSync`. On Cloud Run or containerized restarts/scaling, **data is lost or diverges across instances**.
3. **Hardcoded Plaintext Staff Passwords in Client Bundle:** `src/services/userService.ts` ships plaintext staff passwords (`admin123`, `editor123`, `reporter123`, `user123`) and `src/context/AuthContext.tsx` stores fallback registered passwords in plaintext in `localStorage`.
4. **Vulnerable Live Rules & Undeployed Hardened Drafts:** Current `firestore.rules` permits unauthenticated tampering with news/ad counters, unauthenticated guest comments, and client-side audit log creation, while omitting rules for all newly introduced platform collections.

### HIGH Blockers
5. **Unverified Security Rules (Emulator Blocked):** 11 Firebase emulator tests cannot run in this environment because Java is not installed (`NO_JAVA`).
6. **Cross-User Classified Media Overwrite Risk in `DRAFT_storage.rules`:** Lines 84–88 omit campaign ownership checks on `/media/classifieds/{campaignId}/{fileName}`.
7. **Core Modules Missing Backend/DB Persistence:**
   - All-India Network Directory & Placements (`networkDirectoryService.ts`): 100% `localStorage`.
   - Dynamic 3-Tier Vigyapan / Classifieds (`vigyapanService.ts`): 100% `localStorage`.
   - Village/Ward Opportunity Hub (`EntrepreneurHubPage.tsx`): 100% `localStorage`.
   - Earnings Ledger: backend exists (13 routes), **zero frontend UI**.
   - Local Business Directory, Farmer/Producer Network, Skills/Training: **not implemented**.
8. **Session Secret & Production Auth Unverified:** `PERFORMANCE_SESSION_SECRET` is unset (random bytes per restart). `NODE_ENV=production` live Firebase ID-token flow has not been E2E verified.
9. **Backup, Disaster Recovery & Multi-Instance Safety:** No automated Firestore backups, PITR, export schedule, or distributed locking for `data/*.json`.

### MEDIUM Issues
10. **Bundle & Asset Bloat:**
    - `dist/assets/index-BxXlJdnK.js` = **2.2 MB** (single large entry chunk).
    - `dist/assets/index-CTg_RZv6.css` = **185 KB**.
    - Total `dist/assets/` = **21 MB** (`du -sh`: `22M`), driven by uncompressed generated JPEG assets (e.g., Vigyapan images are 668 KB–923 KB each; hero JPEGs ~863 KB–874 KB).
11. **SEO & Ad Monetization Placeholders:**
    - Zero JSON-LD (`application/ld+json`) structured data (`NO_JSON_LD`).
    - `public/ads.txt` contains placeholder ID `google.com, pub-9876543210123456, DIRECT, f08c47fec0942fa0`.
    - `public/robots.txt` references `https://vartenora.news/sitemap.xml` and `https://vartenora.news/news-sitemap.xml`, neither of which exists in `public/`.
12. **Email Delivery Unconfigured:** Careers/applications email notifications require `RESEND_API_KEY` (not configured).
13. **Direct `localStorage` Coupling in Portal Views:** 5 core portal views (`SuperAdminConsole`, `UserPortalPage`, `EditorialPortalPage`, `ReporterPortalPage`, `CorrespondentPortalPage`) access `localStorage` directly outside service abstractions.
14. **Logging / Monitoring / Alerting:** No structured cloud logging sink, APM, error tracking (e.g., Sentry/Cloud Monitoring), or uptime alerts configured.

### LOW Issues
15. **`SocialShareBar.tsx` line 22 uses `window.open`** (`noopener,noreferrer` is correctly set; minor iframe compatibility note).
16. **Orphaned Code/Tests:** `src/components/common/RoleAccessTestBar.tsx` is unused; `src/utils/rbac.test.ts` is not included in `package.json` scripts.
17. **Draft Rule Admin Restriction:** `DRAFT_firestore.rules` lines 284–295 restrict non-owner user updates to `super_admin` only (excluding regular `admin`).

---

## Go-Live Gate Checklist (All Required Before Production)

- [ ] Confirm official Firebase project ownership, billing, IAM, and production env vars.
- [ ] Replace ephemeral `data/*.json` backend storage with Firestore/Admin SDK transactions.
- [ ] Remove hardcoded plaintext passwords and `localStorage` password storage.
- [ ] Fix `DRAFT_storage.rules` classifieds overwrite vulnerability, reconcile & deploy hardened rules/indexes, and pass all 11 emulator tests (install Java in CI/dev runner).
- [ ] Build missing Earnings Ledger UI and connect Vigyapan, Directory, and Opportunity Center to Firestore + Express APIs.
- [ ] Run full Express integration tests and Playwright E2E suite on staging.
- [ ] Compress assets (`webp`/resized JPEGs), code-split `index-*.js`, replace placeholder `ads.txt`, generate dynamic `sitemap.xml` / `news-sitemap.xml`, and add NewsArticle JSON-LD.
- [ ] Configure backups, monitoring, `RESEND_API_KEY`, and stable `PERFORMANCE_SESSION_SECRET`.
