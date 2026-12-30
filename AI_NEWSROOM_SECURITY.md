# Phase 3: AI Newsroom Security & Governance

## 1. Authentication & Role-Based Authorization

Every `/api/newsroom/*` endpoint enforces server-side authentication via existing Firebase Auth token verification or signed performance session tokens:

| Role | Access Command Desk | Submit Story / AI Assist / Transcribe | Approve / Publish / Post-Pub Correction |
|---|---|---|---|
| Public / Reader (`user`) | Denied (`403`) | Denied (`403`) | Denied (`403`) |
| Reporter (`reporter`) | Allowed | Allowed | **Denied (`EDITOR_APPROVAL_REQUIRED`)** |
| Correspondent (`correspondent`) | Allowed | Allowed | **Denied (`EDITOR_APPROVAL_REQUIRED`)** |
| Editor (`editor`) | Allowed | Allowed | Allowed |
| Admin / Super Admin / National Admin | Allowed | Allowed | Allowed |

On the frontend, `/src/utils/rbac.ts` registers `'ai-newsroom'` for `['reporter', 'correspondent', 'editor', 'admin', 'super_admin']`, and `App.tsx` wraps the route in `ProtectedRoute` with `noindex, nofollow` robots metadata (`isPrivateView`).

## 2. Secret & Credential Protection

- `GEMINI_API_KEY` lives exclusively in server environment variables (`process.env.GEMINI_API_KEY`) and is never logged, returned in JSON responses, or bundled into Vite client assets.
- `metadata.json` declares `MAJOR_CAPABILITY_SERVER_SIDE_GEMINI_API`.
- All AI calls pass `store: false` to minimize third-party data retention.

## 3. Input Validation & Abuse Prevention

- **Text Sanitization:** `cleanText` trims and caps all string inputs (`title`, `body`, `note`, `sponsorLabel`, `correctionText`, `sources`, `tags`).
- **Media Upload Guards:** `transcribeNewsroomMedia` validates:
  - MIME allowlist (`audio/*`, `video/*` only; rejects PDFs, HTML, executables with `UNSUPPORTED_MEDIA_TYPE`).
  - Non-empty base64 payload (`EMPTY_MEDIA_DATA`).
  - Maximum binary size `15 MB` (`MEDIA_TOO_LARGE_MAX_15MB`).
- **Isolated Body Limit:** Only `POST /api/newsroom/transcribe` mounts `express.json({ limit: '22mb' })`.
- **Safe Output Handling:** AI outputs are parsed as strict JSON and rendered via React JSX text bindings (never `dangerouslySetInnerHTML`).
- **Rate-Limit UX:** `newsroomApiClient.ts` handles `429` responses gracefully with retryable plain-language Hindi/English feedback.

## 4. Auditability & Integrity

- Original reporter submissions (`originalTitle`, `originalBody`) are write-once and immutable across all transitions.
- Every state change records actor UID, name, role, timestamp, stage transition, and edit provenance (`human` vs. `ai_assisted_human_saved`).
- Post-publication corrections are append-only inside `story.corrections[]`.
- Sponsored disclosures cannot be stripped while `isSponsored === true`.
- Atomic JSON writes (`.tmp` + `renameSync`) prevent half-written/corrupted desk state on crash or restart.

## 5. Non-Destructive Scope Verification

- Zero modifications made to `firestore.rules`, `storage.rules`, Firestore indexes, existing user UIDs, or existing Firebase collections.
- Existing `AiNewsroomAssistantPanel`, `server/ecosystemEngine.ts`, Opportunity Intelligence v2 routes, and Vigyapan workflows remain intact.
