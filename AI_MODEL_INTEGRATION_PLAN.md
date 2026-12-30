# Phase 3: AI Model Integration Plan

## 1. SDK & Server-Side Execution

All model calls execute exclusively on the backend (`server/aiNewsroomEngine.ts`) using the official **`@google/genai`** TypeScript SDK via the **Interactions API (`ai.interactions.create`)**.

- **Zero Client Exposure:** `GEMINI_API_KEY` is read strictly from `process.env.GEMINI_API_KEY`. The frontend never imports `@google/genai`, never holds API keys, and never provides API-key input fields.
- **Privacy Flag:** Every interaction call sets `store: false` so sensitive unpublished investigative drafts, interviews, and sources are not retained server-side by the model API.
- **Client Headers:** Outgoing requests pass `User-Agent: 'aistudio-build'` via `httpOptions`.

## 2. Model Routing Table

| Workload | Client Config | Model | Output Contract |
|---|---|---|---|
| Headlines, Summary, Translation (14 Indian languages), Grammar, Script, Social Captions, Video Descriptions, Source Verification, Fact-Check Flags, Categorization | Default `GoogleGenAI` | `gemini-helium` | `response_format: { type: 'text', mime_type: 'application/json' }` |
| Pre-recorded Video Transcription (`video/*`) | Default `GoogleGenAI` | `gemini-helium` | Multimodal `video` + `text` input → verbatim transcript |
| Pre-recorded Audio & Interview Transcription (`audio/*`) | `GoogleGenAI` (`apiVersion: 'v1beta'`) | `gemini-3.5-transcribe` | Multimodal `audio` + `text` input → speaker-labeled / verbatim transcript |

## 3. Multilingual Coverage (`SUPPORTED_INDIAN_LANGUAGES`)

The translation pipeline supports 14 languages:
Hindi (`hi`), English (`en`), Bengali (`bn`), Marathi (`mr`), Telugu (`te`), Tamil (`ta`), Gujarati (`gu`), Urdu (`ur`), Punjabi (`pa`), Kannada (`kn`), Malayalam (`ml`), Odia (`or`), Assamese (`as`), and Bhojpuri (`bho`).

## 4. Resilience & Deterministic Fallback

When `GEMINI_API_KEY` is absent, rate-limited, times out, or returns malformed JSON, `runAiNewsroomTask` seamlessly degrades to `runDeterministicAssist`:

- Returns `mode: 'deterministic_fallback'` and `modelUsed: 'deterministic_rules_v1'`.
- Preserves identical response schema and hard safeguard flags (`isAiSuggestion: true`, `humanEditorialApprovalRequired: true`, `canAutoPublish: false`).
- Still runs real duplicate/similar article detection, rule-based categorization, unverified/viral claim regex flagging, and missing-source warnings.
- Live transcription explicitly throws `TRANSCRIPTION_MODEL_UNAVAILABLE` if the Gemini client is unavailable instead of returning fake transcribed text.

## 5. Cost & Payload Controls

- Prompt inputs are bounded (`title <= 260 chars`, `body <= 6000 chars` sent to LLM, `sources <= 10`).
- Transcription enforces `MAX_TRANSCRIPTION_BYTES = 15 MB` and route-level `express.json({ limit: '22mb' })` strictly on `/api/newsroom/transcribe` so standard API endpoints retain tight body limits.
- Client requests use deduplicated staff-only actions (no background polling loops on AI endpoints) to prevent preview/API 429 exhaustion.
