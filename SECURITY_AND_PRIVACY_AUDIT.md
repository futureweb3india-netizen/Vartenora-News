# Security and Privacy Audit — Read-Only Audit

**Audit Date:** 2026-12-29  
**Severity Scale:** `CRITICAL` (must fix before any public launch) | `HIGH` | `MEDIUM` | `LOW`

---

## Findings Summary

| ID | Severity | Area | Finding | Evidence |
| :- | :-: | :--- | :--- | :--- |
| SEC-01 | **CRITICAL** | Client Auth | Hardcoded plaintext staff passwords shipped in client JS bundle | `src/services/userService.ts` lines 50–102 (`'admin123'`, `'editor123'`, `'reporter123'`, `'user123'`) |
| SEC-02 | **CRITICAL** | Client Auth / PII | Plaintext fallback passwords validated & stored in browser `localStorage` | `src/context/AuthContext.tsx` lines 226–227, 316–327 |
| SEC-03 | **CRITICAL** | Credentials & DB | No live Firebase env vars/ownership confirmed; placeholder API key fallback in client config | Absent `.env`, `.firebaserc`, `firebase-applet-config.json`; `src/config/firebase.ts` placeholder fallbacks |
| SEC-04 | **CRITICAL** | Firestore Rules (Live) | Unauthenticated public writes allowed to news counters, guest comments, and ad metrics | `firestore.rules` lines 194–213, 302–315, 417–424 |
| SEC-05 | **CRITICAL** | Firestore Rules (Live) | Client-side audit log creation allowed for active users (audit forgery risk) | `firestore.rules` lines 460–462, 757–762 (`activity_logs`, `performance_audit_logs`) |
| SEC-06 | **CRITICAL** | Firestore Rules Coverage | Zero live rules for new modules (`user_roles`, `earnings_*`, `freelance_*`, `business_*`, `skill_*`, `vigyapan_*`, `directory_slots`, `vacancy_applications`, `civic_issues`, `message_threads`) | `firestore.rules` (774 lines) vs `DRAFT_firestore.rules` (899 lines) |
| SEC-07 | **HIGH** | Storage Rules (Draft) | Any active user can overwrite another user's classified campaign image (no campaign ownership check) | `DRAFT_storage.rules` lines 84–88 (`/media/classifieds/{campaignId}/{fileName}`) |
| SEC-08 | **HIGH** | Rules Verification | Draft rules & 11 emulator security tests have never been executed in this container | `tests/firebase/rules.emulator.test.ts`; `NO_JAVA` in environment |
| SEC-09 | **HIGH** | Session / Preview Auth | Preview HMAC session fallback derives tokens from caller-supplied `{ uid, role }` when Firebase Auth is inactive | `server.ts` `/api/performance/session` fallback (gated off in `NODE_ENV=production` unless `ALLOW_PREVIEW_AUTH=true`; unverified in live prod) |
| SEC-10 | **HIGH** | Session Secret Volatility | Ephemeral random session secret per restart invalidates tokens on redeploy/horizontal scaling | `PERFORMANCE_SESSION_SECRET` absent in env |
| SEC-11 | **MEDIUM** | Iframe / Browser APIs | `window.open` used for external social share link | `src/components/article/SocialShareBar.tsx` line 22 (uses `noopener,noreferrer`) |
| SEC-12 | **LOW** | Draft Firestore Rules | Regular `admin` cannot update non-`super_admin` user status/assignments via client Firestore (`isSuperAdmin()` only) | `DRAFT_firestore.rules` lines 284–295 |

---

## Positive Security Controls Verified

- **Zero XSS / Dynamic Code Execution Sinks Found:** `grep` across `src/`, `server/`, and `server.ts` found **0** usages of `dangerouslySetInnerHTML`, `innerHTML`, `eval(`, `new Function`, or `window.alert`.
- **Financial & Credential Hygiene in Backend Engines:** `server/earningsLedgerEngine.ts` uses append-only ledger records, rejects stored bank passwords / UPI PINs / raw card data, and avoids escrow/stored-value wallets without legal/payment-provider approval (8/8 unit tests PASS).
- **Performance Points & Trust Safeguards:** Idempotency keys prevent duplicate point awards; complaints alone do not automatically reduce trust scores; backend blocks self-approval/gaming patterns (verified by 9/9 points + 7/7 trust + 8/8 leaderboard + 5/5 rewards unit tests).
- **Marketplace Authorization Guards:** Server prevents duplicate applications per job where policy requires, blocks unauthorized assignment changes, and prevents self-acceptance of work (5/5 unit tests PASS).
- **Draft Rules Hardening Direction:** `DRAFT_firestore.rules` (899 lines) and `DRAFT_storage.rules` (162 lines) significantly tighten PII isolation, immutable audit/financial deletes, and guest write restrictions compared to live rules — they just remain **undeployed and untested**.

---

## Privacy & Data Residency Notes

1. **Unverified Firebase Ownership:** `.firebaserc` and `firebase-applet-config.json` do not exist; `FIREBASE_PROJECT_OWNERSHIP_REPORT.md` marks project ownership/IAM/billing as `UNCONFIRMED`.
2. **Client `localStorage` PII Exposure:** Fallback auth stores user records (including plaintext passwords) in browser `localStorage`; portal dashboards and `networkDirectoryService.ts` persist applicant phone numbers/emails/placements locally on shared devices.
3. **Rule File Comparison (`wc -l`):**
   - `firestore.rules`: 774 lines (current)
   - `storage.rules`: 339 lines (current)
   - `DRAFT_firestore.rules`: 899 lines (unapplied)
   - `DRAFT_storage.rules`: 162 lines (unapplied)
