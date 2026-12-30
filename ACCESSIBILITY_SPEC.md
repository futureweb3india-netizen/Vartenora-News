# Module 13: Accessibility & Inclusive Design — Specification

**Date:** 2026-12-29 | **Status:** Planning Only (Not Implemented)

---

## 1. Objective

Achieve **WCAG 2.1 AA** usability across Hindi and regional scripts so farmers, senior citizens, homemakers, first-time internet users, students, and persons with disabilities can use the portal confidently on mobile or desktop.

## 2. Existing Assets to Reuse

- `src/components/article/AudioReaderPlayer.tsx` (audio news reading for low-literacy / visually impaired readers)
- `src/components/article/ReadingPreferencesBar.tsx` (font size & sepia mode)
- Bilingual Hindi/English UI copy patterns across existing views

## 3. Accessibility Standards Checklist

1. **Typography & Scripts:** Minimum 16px body text on mobile; `line-height >= 1.6` for Devanagari and Indic scripts so vowel marks (matras) never clip; user font-scaling up to 200% without horizontal overflow.
2. **Color Contrast:** Minimum **4.5:1** for normal text and **3:1** for large text/UI controls (never convey status by color alone — always pair badge color with text/icon).
3. **Keyboard & Focus:** Every modal (`AuthModal`, `WorkDetailModal`, `CorrectionModal`), tablist, dropdown, and drawer supports `Tab`, `Shift+Tab`, `Arrow`, `Enter`/`Space`, and `Esc` close with visible `:focus-visible` ring.
4. **Screen Readers:** Semantic landmarks (`header`, `nav`, `main`, `article`, `aside`, `footer`), proper heading hierarchy (`h1` per view), `aria-label` on icon-only buttons, `aria-live="polite"` for upload/form/toast status notices.
5. **Simple Hindi & Guided Forms:** Plain, everyday Hindi (avoiding dense English jargon), inline examples, clear step indicators, large touch targets (`>= 44×44 px`), and helpful recovery messages tied to each invalid field.
6. **Inclusive Onboarding:** Optional assisted onboarding via Village/Ward Opportunity Partners for citizens needing human support; clear plain-language privacy summaries before requesting personal data.

## 4. Verification Plan

- Automated checks: `axe-core` / Lighthouse Accessibility >= 90 on key public & dashboard views.
- Manual checks: Keyboard-only flow audit + NVDA/TalkBack screen-reader pass on Article, Classifieds, Marketplace, and Login.

## 5. Phase & Complexity

- **Phase:** Continuous baseline starting Phase 1B (WCAG audit of core templates) and enforced on every new module PR. **Complexity:** Low-Medium.
