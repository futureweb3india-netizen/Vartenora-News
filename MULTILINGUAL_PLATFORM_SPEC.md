# Module 8: Multilingual National Platform — Specification

**Date:** 2026-12-29 | **Status:** Planning Only (Not Implemented)

---

## 1. Objective

Deliver a seamless, Unicode-safe multilingual experience across **Hindi (`hi`), English (`en`), Marathi (`mr`), Gujarati (`gu`), Bengali (`bn`), Tamil (`ta`), Telugu (`te`), Kannada (`kn`), Malayalam (`ml`), Punjabi (`pa`), and Odia (`or`)** — preserving original user/editorial content separately from translations.

## 2. Existing Assets to Reuse

- `src/data/languages.ts` — **ALREADY defines 28 languages** including all 11 requested Indian languages (`hi`, `en`, `bn`, `mr`, `te`, `ta`, `gu`, `ur`, `pa`, `kn`, `ml`, `or`, etc.)!
- `src/data/translations.ts` & `src/data/authTranslations.ts`
- `src/context/LanguageContext.tsx` (existing language selector state)

## 3. Architecture & Localization Strategy

1. **UI Shell Strings (Namespace Split):** Refactor monolithic `translations.ts` into lazy-loaded per-language JSON bundles (`/locales/{code}/common.json`, `auth.json`, `marketplace.json`, `business.json`, `farmers.json`, `earnings.json`) so initial JS stays small.
2. **Content Localization (Never Overwrite Original):**
   - Original document stays untouched with `originalLanguage: 'hi' | 'en' | ...`.
   - Translations live in additive `news_translations/{id}` (or `translations: Record<langCode, LocalizedFields>` subcollection for gigs/businesses/courses) carrying `origin: 'human' | 'ai_draft'`, `reviewedByUid`, `status: 'draft' | 'approved'`.
   - UI always renders a toggle: **"Show Original (मूल भाषा देखें)"** and clearly marks machine-draft translations until reviewed.
3. **Unicode & Typography:** Load script-appropriate Noto Sans / Noto Serif subsets via `font-display: swap` (Devanagari, Bengali, Gujarati, Tamil, Telugu, Kannada, Malayalam, Gurmukhi, Odia) with safe line-height (`>= 1.6`) to prevent matra clipping.
4. **Multilingual Notifications & Forms:** Store `preferredLanguage` on `users/{uid}` and pick localized templates in `notificationHub`. Validate inputs in Unicode-safe mode (`Intl.Segmenter` / NFC normalization).
5. **Cross-Language Search:** Index normalized title/summary/tags per language code with `lang` filter facet.

## 4. Phased Language Rollout

- **Wave 1 (Pilot — Complete 100% UI + Editorial):** Hindi (`hi`), English (`en`).
- **Wave 2 (Regional Expansion):** Marathi (`mr`), Gujarati (`gu`), Bengali (`bn`), Punjabi (`pa`).
- **Wave 3 (South & East India):** Tamil (`ta`), Telugu (`te`), Kannada (`kn`), Malayalam (`ml`), Odia (`or`).

## 5. Complexity & Dependencies

- **Phase:** Incremental across Phases 1–4.
- **Complexity:** Medium (engineering) + Ongoing (native editorial review & translation QA).
