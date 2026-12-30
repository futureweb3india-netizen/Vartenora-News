# Phase 3: Editorial Workflows & Safeguards

## 1. Seven-Stage Editorial Pipeline

Every story submitted through the AI Newsroom Command Desk moves strictly through the following tracked stages:

```
submission → ai_assist → editor_review → fact_check → revision → approved → published
```

1. **`submission`**: Field reporter or correspondent submits draft. `originalTitle` and `originalBody` are locked immutably at creation.
2. **`ai_assist`**: Optional AI drafting aid (headlines, summary, 14-language translation, grammar, broadcast script, social captions, video description, categorization, source verification checklist). Increments `aiAssistCount` and records `source: 'ai_assisted_human_saved'` when a human saves edits.
3. **`editor_review`**: Human editor inspects original vs. edited text, tone, attribution, and sponsored disclosure label.
4. **`fact_check`**: Editorial desk checks unverified/viral claim flags, verifies primary sources, and updates `factCheckStatus` (`pending` | `flagged` | `verified`).
5. **`revision`**: Story may return to the author for source confirmation, right-of-reply updates, or copy tightening.
6. **`approved`**: **Human-only gate** (`editor`, `admin`, `super_admin`, `national_admin`). Reporters and correspondents are blocked server-side with `EDITOR_APPROVAL_REQUIRED`.
7. **`published`**: **Human-only gate**. If `factCheckStatus === 'flagged'`, an explicit editor verification note is mandatory (`UNVERIFIED_FLAGS_REQUIRE_EDITOR_NOTE`).

## 2. Hard Journalism Safeguards

- **No Autonomous Publishing:** AI responses always return `isAiSuggestion: true`, `humanEditorialApprovalRequired: true`, and `canAutoPublish: false`.
- **Zero Fabricated Quotes/Sources:** System instructions explicitly forbid inventing quotes, statistics, names, dates, or unnamed sources.
- **Immutable Original Reporting:** `originalTitle` and `originalBody` are never overwritten by transitions, AI edits, or corrections. Editors can inspect the original side-by-side inside `AI DESK`.
- **Unverified Claim Flagging:** Both live Gemini and deterministic fallback highlight viral language, missing primary sources, unreferenced numbers, and short context.
- **Revision & Correction History:**
  - Every stage transition appends an immutable entry to `story.revisions[]` with timestamp, actor UID/name/role, stage delta, note, and edit source.
  - Published updates append to `story.corrections[]` via `addPostPublicationCorrection`, preserving full accountability.
- **Sponsored Content Labeling:** Any story marked `isSponsored: true` requires a non-empty `sponsorLabel`. Attempting to clear it while sponsored throws `SPONSOR_LABEL_REQUIRED`.
- **Editorial Independence:** Separation of roles prevents self-approval and protects commercial/sponsored disclosure transparency.

## 3. Audio, Video & Interview Workflow

1. Reporter selects an `audio/*` or `video/*` clip (max `15 MB`) in the `TRANSCRIBE` tab.
2. Chooses transcription mode:
   - `audio`: verbatim audio transcription marking unclear sections as `[unclear]`.
   - `video`: narration/dialogue transcription marking unclear parts as `[अस्पष्ट / unclear]`.
   - `interview`: speaker-labeled transcript (`Speaker 1 / Interviewer`, `Speaker 2 / Guest`) with timestamps where natural.
3. Server validates MIME prefix and payload size, runs model transcription with `store: false`, and returns a warning requiring human verification against original media before publishing any direct quote.
4. One-click transfer sends the transcript straight into `AI DESK` for summarization, translation, or script drafting.

## 4. Duplicate & Archive Review Workflow

- Before publishing, reporters/editors run duplicate detection against both desk drafts and portal archive titles.
- Overlap scores `>= 60%` surface as **`duplicate_risk`**; scores `>= 28%` surface as **`similar_article`**.
- Editors can filter the archive by free-text query, desk, stage, language, and `sponsoredOnly`.
