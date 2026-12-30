# MASTER API ARCHITECTURE — Express 5 Unified Gateway

> **Phase:** Phase 1 — Planning Only (No routes or code modified)  
> **Verified Baseline:** **124 Express routes** already registered in `server.ts` (2026-12-30).  
> **Core Principle:** Extend the existing Express API gateway additively with strict versioning/consistency — zero parallel microservices, zero duplicate auth routes.

---

## 1. Verified Existing Route Inventory (124 Routes)

| Domain Prefix | Existing Count | Auth Tier | Current Backing Engine | Planned Evolution |
| :--- | :---: | :--- | :--- | :--- |
| `/api/health` | 1 | Public | Stateless health check | Add shallow dependency readiness flag (no secret leak) |
| `/api/auth` | 8 | Mixed (`catalog` public; rest `requireAuth`) | `server/authorizationEngine.ts` | Add live `verifyIdToken` + Custom Claims sync toggle |
| `/api/performance` | 12 | Mixed (`rules` public; writes authed/admin) | `server.ts` Points Engine | Swap JSON store to Firestore repo + tx locks |
| `/api/trust` | 12 | Mixed (`weights`, `badge` public; dashboards/actions authed) | `server.ts` Trust Engine | Add fraud risk review hook |
| `/api/leaderboards` | 8 | Public read; authed profile/admin snapshots | `server.ts` Leaderboard Engine | Add scheduled monthly snapshot trigger |
| `/api/rewards` | 15 | Mixed (`meta`, `showcase` public; rest authed/admin) | `server.ts` Rewards Engine | Pipe notifications into unified `/api/notifications` |
| `/api/analytics` | 3 | `requireAuth` (scoped: self, franchise, admin) | `server.ts` runtime aggregation | Add Firestore-backed cross-module finance summary |
| `/api/careers` | 7 | Public `jobs`/`apply`; admin review | `server.ts` Careers Engine + optional Resend | Migrate to `career_jobs` / `career_applications` |
| `/api/marketplace` | 19 | Public browse; `requireAuth` for mutations | `server/marketplaceEngine.ts` | Wire deliverable uploads to Firebase Storage signed URLs |
| `/api/earnings` | 13 | `requireAuth` (self) / `requireFinanceAdmin` (all) | `server/earningsLedgerEngine.ts` | Connect Vigyapan approved commission creation via idempotency key |
| `/api/ecosystem` | 24 | Public read (`search`, `businesses`, `farmers`, `courses`, `intelligence`, `passport/:handle`, `certificates/verify`); `requireAuth` mutations | `server/ecosystemEngine.ts` | Upgrade `newsroom-assist` to server-side Gemini proxy; migrate to Firestore repo |
| `/sitemap.xml` + `/news-sitemap.xml` | 2 | Public | Dynamic XML generator | Extend sitemap to include public verified businesses & skill courses |
| **Total** | **124** | — | **All running in one Express 5 process** | **Zero duplicate servers needed** |

---

## 2. Planned Additive API Endpoints (No Duplication of Existing Routes)

Add ONLY the gaps where client `localStorage` or cross-module capabilities lack server APIs today:

### 2.1 Vigyapan & Classifieds Server API (`/api/vigyapan/*` — replaces `localStorage`)
- `GET /api/vigyapan/rate-card` (Public) & `PUT /api/vigyapan/rate-card` (`national_admin` only, server-clamped pricing).
- `GET /api/vigyapan/campaigns` (Public returns `isVigyapanLive === true` only; authed returns own/scoped queue).
- `GET /api/vigyapan/summary` (`requireAuth`, regional/admin scoped — exact parity with `getVigyapanFinancialSummary`).
- `POST /api/vigyapan/campaigns` (`requireAuth`, server recomputes pricing — never trusts client totals!).
- `PATCH /api/vigyapan/campaigns/:id` (Owner edit re-routes live ad to `pending_review`; admin edit stays live).
- `POST /api/vigyapan/campaigns/:id/status` (`approved`, `paused`, `closed`, `rejected`, `revision_requested`).
- `POST /api/vigyapan/campaigns/:id/renew` (Restart schedule cleanly).
- `POST /api/vigyapan/campaigns/:id/replace` (Atomic slot handoff: closes old ad + links `replacedById` ↔ `replacedFromId`).
- `POST /api/vigyapan/campaigns/:id/metrics` (Rate-limited server-side impression/click/inquiry counter increment).

### 2.2 Regional Directory & Vacancy API (`/api/directory/*` — replaces `localStorage`)
- `GET /api/directory/locations` (Lazy hierarchy loader: `stateId` → `districts`, `districtId` → `talukas`/`cities`, etc.).
- `GET /api/directory/slots` (Public regional seat availability).
- `POST /api/directory/slots` / `PATCH /api/directory/slots/:id` (`district_team` / `state_team` / `national_admin` inside scope).
- `POST /api/directory/applications` (`requireAuth`) & `POST /api/directory/applications/:id/decision` (Endorse/approve workflow).

### 2.3 Unified Notifications Center (`/api/notifications/*`)
- `GET /api/notifications` (`requireAuth`, cursor-paginated, filterable by `module`, `unreadOnly`).
- `POST /api/notifications/:id/read` & `POST /api/notifications/read-all` (`requireAuth`, owner-only).
- `GET /api/notifications/preferences` & `PUT /api/notifications/preferences` (Language, email digest, category toggles).

### 2.4 Opportunity Graph & Recommendations (`/api/opportunities/*`)
- `GET /api/opportunities/recommendations` (`requireAuth`, personalized by user skills, `GeoRef`, language, preferences — returns explainable reason tags + `dataType` metadata).
- `POST /api/opportunities/feedback` (`requireAuth`, dismiss / save / not-relevant preference update).
- `GET /api/opportunities/gaps` (Public regional gap explorer, enforces `sampleSize >= 5` suppression).

### 2.5 AI Newsroom & Fraud Signal API (Server-Side Proxies)
- Upgrade existing `POST /api/ecosystem/newsroom-assist` (`requireAuth`, reporter/editor/admin only) to invoke Gemini via `@google/genai` **server-side** (`GEMINI_API_KEY` never exposed to browser) for: headlines, summary, Hindi-English & regional translation, grammar correction, audio/video transcription metadata, script drafting, social captions, duplicate detection, and unverified-claim flags. **Always returns `requiresHumanApproval: true`.**
- `GET /api/fraud/signals` (`admin` / `national_admin` / `state_team` scoped) & `POST /api/fraud/signals/:id/review` (Human triage: `dismiss` | `escalate_dispute` | `hold_listing`).

---

## 3. Standard API Contracts & Middleware Pipeline

Every request follows one predictable pipeline:

```
Request
  → Security Headers & CORS Allowlist
  → Rate Limiter (stricter on /auth, /apply, /newsroom-assist, /metrics)
  → Request ID & Structured Audit Logger (redacts tokens/PII)
  → Input Validation (allowlists, finite numeric clamps, URL sanitization)
  → Authentication Middleware (requireAuth -> Firebase verifyIdToken + accountStatus)
  → Authorization Guard (role permissions + GeoAssignmentScope containment)
  → Domain Engine (idempotency check -> state transition -> atomic write)
  → Standard JSON Envelope + Domain Event Emit
```

### Standard Response Envelope (Target Convention for New Routes)
```json
{
  "ok": true,
  "data": {},
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 84,
    "requestId": "req_...",
    "dataType": "actual_verified"
  }
}
```
### Standard Error Envelope
```json
{
  "ok": false,
  "error": {
    "code": "GEO_SCOPE_DENIED",
    "message": "Action is outside your assigned district scope."
  }
}
```

### Cross-Cutting Rules
- **Server-Calculated Financials:** Client never supplies authoritative `grossTotal`, `commissionAmount`, `platformFeePaise`, `progressPercent`, or `trustScore`.
- **Idempotency Keys:** All financial POST routes accept `Idempotency-Key` header (enforced in `earningsLedgerEngine` already — extend to Vigyapan payments & settlements).
- **Cursor / Limit Pagination:** Max `limit=50` on all list endpoints to prevent unbounded Firestore read bills.
- **No Raw Credentials:** Reject payloads containing card numbers, CVVs, UPI PINs, or bank passwords (existing safeguard in `earningsLedgerEngine` verified by `test:earnings` #2).
- **API Key Isolation:** All AI (`@google/genai`), email (`RESEND_API_KEY`), and Firebase Admin calls stay strictly inside `server.ts` / `server/*` — never in `VITE_*` variables.
