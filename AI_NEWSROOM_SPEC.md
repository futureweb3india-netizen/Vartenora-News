# Module 2: AI Newsroom and Journalism Assistant — Specification

**Date:** 2026-12-29 | **Status:** Planning Only (Not Implemented)

---

## 1. Objective

Embed an AI-assisted editorial workspace directly inside the existing `ReporterPortalPage`, `CorrespondentPortalPage`, and `EditorialPortalPage` to speed up writing, translation, transcription, duplicate detection, and verification research — **while enforcing mandatory human editorial approval**.

## 2. Existing Assets to Reuse

- `src/components/views/ReporterPortalPage.tsx`, `CorrespondentPortalPage.tsx`, `EditorialPortalPage.tsx`
- `src/components/article/FactCheckTrustBox.tsx` & `ReportedCorrectionsManager.tsx`
- `src/data/languages.ts` (28 languages including `hi`, `en`, `bn`, `mr`, `te`, `ta`, `gu`, `ur`, `pa`, `kn`, `ml`, `or`)
- `news` collection in `firestore.rules`

## 3. Feature Scope

1. Headline suggestions (multiple angles, neutral journalistic tone).
2. News summary / key-bullet generation.
3. Hindi ↔ English + regional language translation drafts (stored separately, never overwriting original).
4. Grammar, spelling, and readability correction (Unicode Devanagari-safe).
5. Audio/video/interview transcription into draft text (server-side proxy).
6. TV/digital news script, social captions, and video description generation.
7. Duplicate and similar article detection across recent `news` entries (token/embedding similarity).
8. Source verification checklist & fact-check research prompts (flagging unverified claims).
9. Media metadata helper (alt-text, location tag, caption, copyright attribution).
10. Intelligent newsroom archive search.

## 4. Database Design (Additive Firestore)

- `news_revisions/{revisionId}`: `articleId`, `authorUid`, `contentSnapshot`, `source`, `revisionReason`, `isAiAssisted`, `createdAt`. (Immutable append-only).
- `news_translations/{translationId}`: `articleId`, `languageCode`, `title`, `summary`, `content`, `origin: 'human' | 'ai_draft'`, `reviewedByUid`, `status: 'draft' | 'approved'`, `createdAt`.
- `ai_newsroom_jobs/{jobId}`: `requestedByUid`, `articleId`, `taskType`, `inputHash`, `status`, `output`, `humanApproved`, `modelUsed`, `createdAt`. (Audit trail for every AI call).
- **Permissions:** Only active `reporter`, `correspondent`, `editor`, `admin`, `national_admin` can trigger jobs; **write = server/Admin SDK only**.

## 5. API Specification (`/api/ai/newsroom/*`)

All routes require `requireAuth` + editorial role check + rate limiting:
- `POST /api/ai/newsroom/headlines`
- `POST /api/ai/newsroom/summarize`
- `POST /api/ai/newsroom/translate`
- `POST /api/ai/newsroom/proofread`
- `POST /api/ai/newsroom/transcribe` (validated audio/video storage path)
- `POST /api/ai/newsroom/similarity-check`
- `POST /api/ai/newsroom/fact-check-prompts`
- `POST /api/ai/newsroom/social-package`

## 6. Non-Negotiable Editorial Safeguards

- **AI MUST NOT publish directly to `news.status = 'published'`.** Firestore rules + API enforce human `editor` approval.
- Never fabricate quotes, sources, names, statistics, or eyewitness claims.
- Every AI output renders inside a clearly labelled **"AI Suggestion — Verify Before Use"** drawer separate from the reporter's source copy.
- Paid/sponsored content must retain explicit `isSponsored: true` disclosure tags.
- Full revision and correction history remains preserved.

## 7. Security & Cost Controls

- API keys (`GEMINI_API_KEY`) stay strictly server-side in `process.env` — never exposed to Vite client bundle.
- Per-user daily quota caps + token budget logging in `ai_newsroom_jobs`.
- Requires explicit user approval before enabling paid Gemini API usage.
- **Phase:** Phase 2 (Pilot with headlines, proofread, Hindi-English draft translation, similarity check). **Complexity:** Medium.
