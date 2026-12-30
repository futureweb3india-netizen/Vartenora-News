# Phase 3: AI Newsroom Test Plan

## 1. Automated Unit Tests (`tests/aiNewsroomEngine.test.ts`)

Run via `npm run test:newsroom` (included in `npm run test:all`):

1. **Multilingual Registry:** Verifies `SUPPORTED_INDIAN_LANGUAGES` includes at least 14 Indian languages (`hi`, `en`, `bn`, `mr`, `te`, `ta`, `gu`, `ur`, `pa`, `bho`, etc.).
2. **Immutable Original Reporting:** Confirms `originalTitle` and `originalBody` remain unchanged after AI-assisted edits, `ai_assist`, `approved`, and `published` transitions, and verifies `revisions.length` and `aiAssistCount`.
3. **Human-Only Editor Gate:** Verifies `reporter` and `correspondent` are rejected with `EDITOR_APPROVAL_REQUIRED` on `approved`, `published`, and `addPostPublicationCorrection`, while `editor` succeeds and appends an audited correction entry.
4. **Sponsored Disclosure Enforcement:** Verifies sponsored submissions always carry a non-empty label and clearing `sponsorLabel` on transition throws `SPONSOR_LABEL_REQUIRED`.
5. **Duplicate & Similar Detection:** Verifies exact/high-overlap desk matches classify as `duplicate_risk` (`>= 60%`) and external archive comparisons return matches properly.
6. **Editorial Archive Filtering:** Verifies `searchEditorialArchive` filters accurately by `q`, `deskId`, and `sponsoredOnly`.
7. **Transcription Media Validation:** Verifies rejection of unsupported MIME types (`UNSUPPORTED_MEDIA_TYPE`), empty base64 (`EMPTY_MEDIA_DATA`), and oversized payloads exceeding `15 MB` (`MEDIA_TOO_LARGE_MAX_15MB`).
8. **AI Safeguard Invariants:** Verifies `runAiNewsroomTask` always returns `isAiSuggestion: true`, `humanEditorialApprovalRequired: true`, `canAutoPublish: false`, flags viral/unverified wording and missing sources, and populates headlines and social captions.

## 2. Build & Static Checks

- `compile_applet` (`tsc && vite build`): Confirms zero TypeScript errors in client code and valid production bundle build.
- `lint_applet` (`tsc --noEmit`): Confirms zero syntax/import errors.
- Full regression suite (`npm run test:all`): Confirms all 16 unit test suites pass with zero regressions in existing modules (points, trust, leaderboards, rewards, auth, multirole, marketplace, earnings, ecosystem, opportunity graph, opportunity intelligence, newsroom, notifications, vigyapan, rbac, static Firebase rules).

## 3. Live API Smoke Checks

After server restart on `http://127.0.0.1:3000`:

- `GET /` returns `200` (portal + dark newsroom bundle loads cleanly).
- `GET /api/newsroom/desk` unauthenticated returns `401`.
- `POST /api/newsroom/assist` unauthenticated returns `401`.
- `POST /api/newsroom/transcribe` unauthenticated returns `401`.
- `GET /api/intelligence/dashboard?include=scenarios,growth` continues returning `200` (zero regression on Phase 2).

## 4. Manual Editorial UAT Checklist

- [ ] Open `AI न्यूज़रूम` from Header or `AI न्यूज़रूम डेस्क` from Editorial Portal.
- [ ] Confirm dark-slate broadcast desk renders full-screen without duplicate light header/footer.
- [ ] Submit a new story via the orange `+` button with sponsored toggle ON and confirm sponsor label displays.
- [ ] Run headline/summary/translation/grammar/script/social/video-desc/fact-check tasks in `AI DESK`.
- [ ] Switch language selector across Hindi, English, Bengali, Marathi, Tamil, etc.
- [ ] Upload a short audio or video clip (`< 15 MB`) in `TRANSCRIBE` and click Send to AI Desk.
- [ ] Test duplicate check and archive filters in `ARCHIVE`.
- [ ] As a `reporter`, verify `approved`/`published` actions are blocked; as an `editor`, verify approval and post-publication correction logging succeed.
- [ ] Note: Firebase Emulator tests (`npm run test:emulators`) require a Java runtime and are not executed in Java-less containers.
