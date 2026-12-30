# Phase 3: AI Newsroom & Journalism Assistant Architecture

## 1. Purpose & Non-Destructive Integration

The AI Newsroom Command Desk integrates directly into the existing **Vartenora News** portal without modifying or removing any legacy news portal routes, Firebase schemas, reporter hierarchies, Vigyapan workflows, Opportunity Intelligence v2 dashboards, or the pre-existing `AiNewsroomAssistantPanel`.

- **Primary UI:** `src/components/views/AiNewsroomCommandDesk.tsx` (dark-slate broadcast command desk modeled on multi-desk editorial rundown tools).
- **Entry Points:**
  - `Header.tsx`: scrollable navigation link `AI न्यूज़रूम` / `AI Newsroom` (`ai-newsroom` view).
  - `EditorialPortalPage.tsx`: `AI न्यूज़रूम डेस्क` quick-launch button beside the review queue action.
  - `App.tsx`: lazy-loaded behind `ProtectedRoute` (`reporter`, `correspondent`, `editor`, `admin`, `super_admin`) with `noindex, nofollow` metadata and dedicated full-screen layout chrome toggle.
- **API Client:** `src/services/newsroomApiClient.ts` (never imports `@google/genai`; uses Bearer Firebase ID token or session token with 401 retry and friendly 429 rate-limit feedback).
- **Backend Engine:** `server/aiNewsroomEngine.ts` (server-side only `@google/genai` integration + atomic JSON store `data/newsroom_desk_store.json`).

## 2. All 17 Core Features Mapped to Implementation

| # | Feature | Backend Implementation | UI Surface |
|---|---|---|---|
| 1 | AI headline suggestions | `runAiNewsroomTask` (`task: 'headlines'`) | `AI DESK` tab |
| 2 | News summarization | `runAiNewsroomTask` (`task: 'summary'`) | `AI DESK` tab |
| 3 | Hindi–English translation | `runAiNewsroomTask` (`task: 'translate'`) | `AI DESK` tab |
| 4 | Multiple Indian languages | `SUPPORTED_INDIAN_LANGUAGES` (14 languages) | `AI DESK` language selector |
| 5 | Grammar correction | `runAiNewsroomTask` (`task: 'grammar'`) | `AI DESK` tab |
| 6 | Audio-to-text transcription | `transcribeNewsroomMedia` (`mode: 'audio'`) | `TRANSCRIBE` tab |
| 7 | Video transcription | `transcribeNewsroomMedia` (`mode: 'video'`) | `TRANSCRIBE` tab |
| 8 | Interview transcription | `transcribeNewsroomMedia` (`mode: 'interview'`) | `TRANSCRIBE` tab |
| 9 | News script assistance | `runAiNewsroomTask` (`task: 'script'`) | `AI DESK` tab |
| 10 | Social media captions | `socialCaptions: { whatsapp, instagram, x }` | `AI DESK` tab |
| 11 | Video descriptions | `runAiNewsroomTask` (`task: 'video_description'`) | `AI DESK` tab |
| 12 | Duplicate news detection | `detectDuplicatesAndSimilar` (`>= 60%` overlap) | `ARCHIVE` & `AI DESK` |
| 13 | Similar article detection | `detectDuplicatesAndSimilar` (`>= 28%` overlap) | `ARCHIVE` & `AI DESK` |
| 14 | Source verification assistance | `sourceVerificationChecklist` | `AI DESK` & `FEEDS` |
| 15 | Fact-check research assistance | `factCheckFlags` & `fact_check` task | `AI DESK` & `FEEDS` |
| 16 | Editorial archive search | `searchEditorialArchive` | `ARCHIVE` tab |
| 17 | AI-assisted categorization | `suggestedCategory` & `suggestedDesk` | `AI DESK` tab |

## 3. Command Desk Layout Architecture

- **Canvas:** `#0d1522` deep slate background with `#0a1019` top bar & slim left icon rail (orange `+` new story trigger).
- **Desk Columns (`PLAN`):** 5 editorial desks (`national`, `regional`, `business`, `sports`, `fact_check`) inside `#131e30` columns with color-coded headers, collapsible `Top stories` and `Stories` buckets, and a 5-panel bottom Editorial Calendar strip.
- **Navigation Tabs:**
  - `HOME`: KPI overview & desk readiness.
  - `PLAN`: Multi-desk broadcast rundown board + calendar strip.
  - `TIMELINE`: 7-stage editorial pipeline board.
  - `AI DESK`: Full text/language AI workbench + immutable original draft panel + human transition & correction controls.
  - `TRANSCRIBE`: Audio/video/interview upload (max 15 MB) with one-click send to `AI DESK`.
  - `ARCHIVE`: Full-text search, desk/stage/sponsored filters, and duplicate/similar check against desk and portal articles.
  - `FEEDS`: Fact-check queue and sponsored disclosure tracker.

## 4. API Surface (`server.ts`)

All 8 routes are additive and require authenticated newsroom staff roles:

- `GET /api/newsroom/desk` — Load desk stories, calendar events, and supported languages.
- `POST /api/newsroom/stories` — Create a new story submission with immutable `originalTitle`/`originalBody`.
- `POST /api/newsroom/stories/:id/transition` — Advance story stage with human-only editor gate for `approved`/`published`.
- `POST /api/newsroom/stories/:id/correction` — Append an auditable post-publication correction (editor/admin only).
- `POST /api/newsroom/assist` — Execute AI text/editorial assistance via Gemini (`gemini-helium`) with deterministic fallback.
- `POST /api/newsroom/transcribe` — Transcribe uploaded `audio/*` or `video/*` (route-level `22mb` JSON body parser, `15 MB` binary cap).
- `POST /api/newsroom/duplicates` — Compare draft against desk stories and submitted portal archive titles.
- `GET /api/newsroom/archive` — Filter and search editorial archive records.

## 5. Persistence Strategy

Phase 3 stores editorial command desk state atomically in `data/newsroom_desk_store.json` (temp-file write + rename) seeded with 7 realistic Hindi/English stories and 5 calendar items. Existing Firebase Auth tokens and roles govern authorization without altering Firestore collections, indexes, or security rules.
