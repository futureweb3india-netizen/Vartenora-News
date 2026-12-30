# FIREBASE PROJECT AUDIT — Vartenora News & Media Network

> **Phase 1: Read-Only Technical Audit**  
> No code, Firebase resources, database records, security rules, indexes, authentication settings, or production configurations were modified.  
> **No secret values, API keys, passwords, or private credentials are printed in this document.**

---

## 1. Executive Summary

| Dimension | Finding | Classification |
| :--- | :--- | :--- |
| **Database Engine** | **Cloud Firestore** (`firebase/firestore`, `getFirestore(app)`). **NOT** Firebase Realtime Database. | **Confirmed implementation** |
| **Realtime Database** | Zero imports or references to `firebase/database`, `getDatabase`, `onValue`, or `databaseURL`. | **Confirmed implementation (absent)** |
| **Frontend Framework** | React 18.3.1 + TypeScript 5.5.3 + Vite 5.4.2 + Tailwind CSS 4.0.9 (`@tailwindcss/vite`) | **Confirmed implementation** |
| **Server / Full-Stack** | Express 5.3.0 running via `tsx server.ts` mounting Vite middleware in dev and serving `dist/` in prod | **Confirmed implementation** |
| **Routing Mechanism** | State-driven SPA view switching inside `src/App.tsx` (`currentView` + `viewPayload`) — no React Router / URL path routing | **Confirmed implementation** |
| **Firebase Storage** | SDK initialized + `storageService.ts` + `storage.rules` exist, **but zero UI components invoke `storageService`** | **Confirmed implementation (unused in UI)** |
| **Cloud Functions** | Absent — no `functions/` directory, no `firebase-functions`, no `httpsCallable`, no `firebase-admin` SDK | **Missing implementation** |
| **Firebase Hosting** | Not configured in `firebase.json` (only `firestore` and `storage` blocks present) | **Missing implementation** |
| **Actual Active Persistence** | Split across 3 disconnected layers: (1) Firestore SDK + rules (mostly dormant), (2) Express JSON file ledgers (`data/*.json`), (3) Browser `localStorage` | **Confirmed implementation** |

---

## 2. Frontend Framework, Build System & Routing

### Confirmed implementation
- **Runtime & Libraries** (`package.json`):
  - `react` `^18.3.1`, `react-dom` `^18.3.1`
  - `firebase` `^12.19.0` (client SDK only)
  - `express` `^5.3.0`, `@types/express` `^5.0.6`
  - `lucide-react` `^1.16.0`
  - `tsx` `^4.23.16`
- **Dev Tooling** (`package.json`):
  - `vite` `^5.4.2`, `@vitejs/plugin-react` `^4.3.1`
  - `tailwindcss` `^4.0.9`, `@tailwindcss/vite` `^4.0.9`
  - `typescript` `^5.5.3`
- **Build & Run Scripts**:
  - `"dev": "tsx server.ts"` (port `3000`, host `0.0.0.0`, `hmr: false`, `ws: false`, `allowedHosts: true`)
  - `"start": "tsx server.ts"`
  - `"build": "tsc && vite build"`
  - `"preview": "vite preview"`
  - `"lint": "tsc --noEmit"`
  - Unit tests: `test:points`, `test:trust`, `test:leaderboards`, `test:rewards` (run via `tsx --test tests/*.test.ts`)
- **Vite Config** (`vite.config.ts`):
  - Plugins: `react()`, `tailwindcss()`
  - `server.allowedHosts: true`, `hmr: false`, `ws: false`, `port: 3000`
- **Client Routing** (`src/App.tsx`):
  - Pure React `useState` view router (`currentView`, `viewPayload`) with `React.lazy` code-splitting for 19 view components.
  - Role guards enforced via `ProtectedRoute` + `src/utils/rbac.ts` (`ROUTE_PERMISSIONS`).
  - **Consequence:** Deep-linking via browser URLs, browser back/forward history synchronization, and per-route SSR/SEO metadata are **missing**.

### Missing implementation
- No URL router (`react-router-dom` or History API sync).
- No server-side dynamic meta-tag injection / SSR for individual news articles, jobs, classifieds, or business profiles.
- No Progressive Web App manifest or service worker.

---

## 3. Firebase Project Configuration

### Confirmed implementation
- **Config Entry Point:** `src/config/firebase.ts`
  - Reads 6 Vite client environment variables:
    - `VITE_FIREBASE_API_KEY`
    - `VITE_FIREBASE_AUTH_DOMAIN`
    - `VITE_FIREBASE_PROJECT_ID`
    - `VITE_FIREBASE_STORAGE_BUCKET`
    - `VITE_FIREBASE_MESSAGING_SENDER_ID`
    - `VITE_FIREBASE_APP_ID`
  - Contains non-functional placeholder fallback strings when env vars are missing.
  - Exports: `isFirebaseConfigured` (boolean), `auth`, `db` (`getFirestore`), `storage` (`getStorage`), and default `app`.
  - Singleton guard: `getApps().length === 0 ? initializeApp(firebaseConfig) : getApp()`.
- **Firebase CLI Config (`firebase.json`):**
  ```json
  {
    "firestore": { "rules": "firestore.rules", "indexes": "firestore.indexes.json" },
    "storage": { "rules": "storage.rules" }
  }
  ```
- **Present Firebase Artifacts in Repo Root:**
  - `firebase.json`
  - `firestore.rules` (775 lines, Phase 3.7 + additive Performance v1)
  - `storage.rules` (340 lines, Phase 3.8)
  - `firestore.indexes.json` (193 lines, 22 composite indexes)
  - `firebase-blueprint.json` (271 lines, 11 entities / 13 performance collection mappings)

### Unknown configuration
- **No `.firebaserc`** file exists in the repository root, so the default deployed Firebase CLI project alias cannot be confirmed from local files alone.
- **Live Cloud Console state** (whether `firestore.rules`, `storage.rules`, and `firestore.indexes.json` are actually deployed to the bound Firebase project, Firestore region/mode, Auth Authorized Domains, billing/Blaze plan, or real production records) cannot be inspected in a read-only local repo audit.
- **Deployed container env presence:** Runtime Vite env values appear injected by the AI Studio environment (confirmed indirectly during prior Vite dev transforms without reading secret values), whereas server-side `.env` secrets are not committed.

### Missing implementation
- No `.firebaserc`.
- No `firebase-admin` SDK in `package.json` or `server.ts`.
- No `firebase.json` configuration for `functions`, `hosting`, or `emulators`.
- No `firebase/analytics`, `firebase/messaging` (FCM), `firebase/remote-config`, or `firebase/app-check`.

---

## 4. Storage, Cloud Functions & Backend Server Usage

### Firebase Storage
- **Confirmed implementation:** `src/config/firebase.ts` exports `storage`; `src/services/storageService.ts` (414 lines) implements `validateMediaFile`, `uploadMediaWithProgress`, `uploadMediaFile`, `getMediaDownloadUrl`, and `deleteMediaFile` with MIME checks (`jpeg`, `jpg`, `png`, `webp`), dangerous extension blocklist, 10 MB standard / 5 MB profile caps, and `uploaderUid` metadata attribution.
- **Missing implementation (UI integration gap):** `grep` confirms zero UI components import or call `storageService` (only `src/services/index.ts` re-exports it). Press ID card photo upload stores base64 data URLs directly in `localStorage`.
- **Missing media types for expansion:** No support yet for PDF resumes/CVs, KYC identity docs (private), certificates, business brochures, or video deliverables.

### Cloud Functions
- **Missing implementation:** Zero Cloud Functions exist (`functions/` directory absent, no `firebase-functions` dependency, no `httpsCallable` calls).

### Express Backend (`server.ts`, 2,238 lines)
- **Confirmed implementation:** Express serves:
  - `/api/health`
  - `/api/performance/*` (points ledger, rules, transactions, disputes, session issuer)
  - `/api/trust/*` (weights, badges, dashboard, evaluations, grievances, appeals)
  - `/api/leaderboards/*` (meta, periods, snapshots, rankings, profiles)
  - `/api/rewards/*` (meta, showcase, my rewards, admin programmes/allocations/disbursements/appeals)
  - `/api/analytics/*` (my-overview, franchise-overview, admin-overview)
  - `/api/careers/*` (jobs, apply, admin overview/jobs/applications/settings)
- **Persistence caveat (Confirmed):** Server modules persist to local JSON files under `./data/` (`performance_ledger.json`, `trust_ledger.json`, `leaderboard_ledger.json`, `rewards_ledger.json`, `careers_ledger.json`). Currently `data/` does not exist on disk until first write. These files are **not** backed by Firestore and may be ephemeral across container redeploys.

---

## 5. Environment Variables & Secrets Handling (Names Only)

| Variable Name | Scope | Purpose | Status |
| :--- | :--- | :--- | :--- |
| `VITE_FIREBASE_API_KEY` | Client | Firebase Web SDK init | Confirmed in `src/config/firebase.ts` & `.env.example` |
| `VITE_FIREBASE_AUTH_DOMAIN` | Client | Firebase Auth domain | Confirmed in `src/config/firebase.ts` & `.env.example` |
| `VITE_FIREBASE_PROJECT_ID` | Client | Firebase project binding | Confirmed in `src/config/firebase.ts` & `.env.example` |
| `VITE_FIREBASE_STORAGE_BUCKET` | Client | Firebase Storage bucket | Confirmed in `src/config/firebase.ts` & `.env.example` |
| `VITE_FIREBASE_MESSAGING_SENDER_ID` | Client | Firebase sender ID | Confirmed in `src/config/firebase.ts` & `.env.example` |
| `VITE_FIREBASE_APP_ID` | Client | Firebase Web App ID | Confirmed in `src/config/firebase.ts` & `.env.example` |
| `VITE_SITE_URL` | Client | Base site URL | Listed in `.env.example` |
| `VITE_DEFAULT_LANGUAGE` | Client | Default UI locale (`hi`) | Listed in `.env.example` |
| `PERFORMANCE_INTERNAL_SECRET` | Server | `x-internal-secret` server-to-server auth header | Confirmed in `server.ts` & `.env.example` |
| `PERFORMANCE_SESSION_SECRET` | Server | HMAC key for dev preview tokens (random ephemeral fallback if unset) | Confirmed in `server.ts` |
| `ALLOW_PREVIEW_AUTH` | Server | Opt-in flag to permit preview session endpoint in production | Confirmed in `server.ts` |
| `PORT` / `NODE_ENV` | Server | Express listen port (`3000`) and runtime mode | Confirmed in `server.ts` |
| `CAREERS_NOTIFY_EMAIL` | Server | Destination address for Future With Us job alerts | Confirmed in `server.ts` & `.env.example` |
| `CAREERS_FROM_EMAIL` | Server | Sender address for Resend email API | Confirmed in `server.ts` & `.env.example` |
| `RESEND_API_KEY` | Server | Optional Resend transactional email API key | Confirmed in `server.ts` & `.env.example` |

> **Security Hygiene Note:** `.gitignore` ignores `*.local` and `node_modules`/`dist`, **but does NOT explicitly list `.env`, `.env.*`, or `data/`**. This should be tightened before any real secrets or server data files are saved locally.
