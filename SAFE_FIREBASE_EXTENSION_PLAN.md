# SAFE FIREBASE EXTENSION PLAN — Vartenora Integrated Network

> **Phase 1: Read-Only Architecture Plan (DO NOT IMPLEMENT YET)**  
> Strategy for safely extending Vartenora News into an **Integrated National Media, Skills, Business & Freelance Employment Network** on **Cloud Firestore + Firebase Auth + Firebase Storage** — strictly additive, zero destruction of existing data or workflows.

---

## 1. Non-Destructive Core Principles

1. **Additive-Only Schema:** Never rename, delete, or overwrite existing Firestore collections (`/users`, `/news`, `/categories`, `/states`, etc.) or break existing API contracts.
2. **Keep Existing UI Working During Migration:** Introduce dual-write / feature-flagged repository adapters so `localStorage` and Express JSON ledgers transition smoothly into Firestore without downtime.
3. **Production Auth First:** Replace preview-only HMAC token issuance with real `firebase-admin` ID token verification **before** enabling public user writes for Skills, Business, Freelance, or Payout features.
4. **Separate Public vs. Private Storage:** Create dedicated non-public Storage prefixes for KYC, resumes, contracts, and invoices before accepting sensitive user uploads.
5. **Preserve Server-Authoritative Finance & Scoring:** All points, trust scores, commissions, ad approvals, escrow releases, and certificates must remain server-side / Admin-SDK controlled — never calculated strictly in the browser.

---

## 2. Exact Existing Files & Firebase Resources That Will Need Changes (In Future Phases)

### Firebase Resources / Config Files
- `.firebaserc` *(new — bind target project alias safely)*
- `firebase.json` *(add `emulators` / optional `functions` or `hosting` sections only when approved)*
- `firestore.rules` *(additive rules for new collections + harden public counters + restrict `performance_audit_logs` create + allowlist `/users` updates + add KYC privacy rules)*
- `firestore.indexes.json` *(add composite indexes for `news`, `users`, `comments`, `notifications`, `assignments`, `advertisements`, plus new Skills/Business/Freelance collections)*
- `storage.rules` *(add private paths `/private/kyc/{userId}/**`, `/private/resumes/{userId}/**`, `/private/invoices/{userId}/**`, `/media/classifieds/**`, `/media/business/**`, `/media/certificates/**`, and controlled PDF/video rules)*
- `firebase-blueprint.json` *(add entity schemas for newly unified collections)*
- `.gitignore` *(add `.env`, `.env.*` keeping `!.env.example`, and `data/`)*

### Backend / Server Files
- `package.json` *(add `firebase-admin` for real ID token verification & server-side Firestore writes)*
- `server.ts` *(verify Firebase ID tokens in `requireAuth`; migrate `data/*.json` repositories to Firestore behind an env toggle; add rate-limiting/validation for public endpoints; add API routes for Skills, Business, Freelance, KYC, Directory, and Vigyapan)*

### Existing Frontend Files (Surgical Wiring Only)
- `src/config/firebase.ts` *(optional App Check init when enabled in console)*
- `src/services/firestoreCollections.ts` *(additively register new collection constants)*
- `src/types/user.ts` *(add optional non-breaking fields: `assignedDivisionId`, `assignedBlockId`, `assignedVillageId`, `pressIdCode`, `kycStatus`, `memberTracks[]` — e.g. `media | skills | business | freelance`)*
- `src/services/userService.ts` *(gate `DEFAULT_STAFF_ACCOUNTS` demo passwords strictly to dev preview mode; sync role updates via Admin API)*
- `src/services/storageService.ts` *(add `private_resumes`, `private_kyc`, `classifieds`, `business`, `certificates` categories + PDF support)*
- `src/services/vigyapanService.ts`, `src/services/networkDirectoryService.ts`, `src/services/careersApiClient.ts` *(migrate storage backends from `localStorage`/JSON to Firestore-backed APIs)*
- `src/components/dashboard/PressIdCard.tsx` *(optionally upload portrait to Firebase Storage `/media/profiles/{uid}/` instead of base64 `localStorage`)*
- `src/utils/rbac.ts` *(add optional non-breaking route keys & permissions such as `future-with-us`, `skills-hub`, `business-directory`, `freelance-marketplace`)*
- `src/App.tsx` *(add lazy routes for new hubs; optional URL hash/History sync)*

---

## 3. Recommended Additive Firestore Collections

*(All strictly new — zero collision with existing 28 collections)*

| Domain | New Collection Paths | Access Model |
| :--- | :--- | :--- |
| **Unified Network Directory** | `/directory_slots/{slotId}`, `/vacancy_applications/{appId}` | Public read vacant slots; authenticated apply; hierarchical authority + Admin approve |
| **Advertising & Classifieds** | `/vigyapan_campaigns/{campaignId}`, `/vigyapan_rate_cards/{cardId}`, `/commission_payouts/{payoutId}` | Public read approved live campaigns; staff/freelancer submit; upper authority endorse/approve; Admin payout |
| **Careers (Future With Us)** | `/career_jobs/{jobId}`, `/career_applications/{appId}` | Public read open jobs & create validated applications; Admin/Super Admin read/manage applications |
| **Civic & Hyperlocal Hub** | `/civic_issues/{issueId}`, `/local_greetings_ads/{itemId}` | Public read approved; authenticated submit; moderation queue |
| **Skills & Training** | `/skill_courses/{courseId}`, `/skill_enrollments/{enrollId}`, `/skill_certificates/{certId}` | Public read catalog; learner owns enrollment; server issues immutable verifiable certificate |
| **Business Directory** | `/business_profiles/{bizId}`, `/business_services/{serviceId}`, `/business_inquiries/{inqId}` | Public read verified businesses; owner edits draft/profile; Admin verifies badge |
| **Freelance Marketplace** | `/freelance_gigs/{gigId}`, `/freelance_proposals/{propId}`, `/freelance_contracts/{contractId}`, `/freelance_wallets/{userId}`, `/wallet_transactions/{txId}` | Public read open gigs; authenticated apply/bid; **server-only** writes to wallets/ledger/escrow |
| **Verification & Compliance** | `/kyc_submissions/{userId}` | **Strictly owner-create + Admin-read/review only** (never public!) |
| **Messaging & Broadcasts** | `/portal_broadcasts/{broadcastId}`, `/message_threads/{threadId}`, `/message_threads/{threadId}/messages/{msgId}` | Participant-only threads; Admin-only emergency broadcasts |

---

## 4. Phased Implementation Roadmap (Awaiting Approval)

| Phase | Scope | Risk | Verification Gate |
| :--- | :--- | :---: | :--- |
| **Phase 2 — Security & Auth Foundation** | Tighten `.gitignore`, add `firebase-admin` ID token verification in `server.ts`, gate demo passwords out of prod, harden `firestore.rules` counters/audit/allowlists, add missing core `firestore.indexes.json`, deploy & test in Firebase Emulator | Low–Med | Auth matrix + rules unit tests pass |
| **Phase 3 — Unify Live Modules onto Firestore** | Migrate `careers`, `vigyapan`, `network_directory`, `performance/trust/leaderboards/rewards` JSON ledgers & `localStorage` into Firestore behind env feature flags; keep read fallback until verified | Medium | Dual-read parity check + rollback tested |
| **Phase 4 — Media & Storage Hardening** | Wire `storageService` into Newsroom, Press ID, Vigyapan banners; add private KYC/resume paths and server-signed access | Low | Upload MIME/size/RBAC negative tests |
| **Phase 5 — Skills, Business & Freelance Hubs** | Add Skills/Courses/Certificates, Verified Business Directory, and Freelance Marketplace (gigs, proposals, contracts, commission/wallet ledger) reusing Trust Score, Leaderboards, and Rewards | Medium | E2E workflow tests + server-only financial invariants |
| **Phase 6 — Messaging, Push & SEO Routing** | Add URL routing (`react-router` or History sync), real-time Firestore notifications, FCM push, and email gateway (`RESEND_API_KEY`) | Low–Med | Lighthouse/SEO + notification delivery checks |

---

## 5. Immediate Pre-Implementation Decisions Needed From You

Before Phase 2 begins, please confirm:
1. Should we **keep the existing Firebase project** and connect `firebase-admin` via service account secret (or Cloud Run default credentials) in production?
2. Do you want **Google OAuth and/or Phone OTP login** enabled alongside Email/Password?
3. Should **legacy `data/*.json` / `localStorage` seed data** be imported into Firestore during Phase 3, or start clean in Firestore?
4. Which new module should be built first after Security & Migration: **(a) Freelance Marketplace**, **(b) Verified Business Directory**, or **(c) Skills & Certificates**?
5. Do you approve setting up **Firebase Emulator tests** before touching any live rules or indexes?
