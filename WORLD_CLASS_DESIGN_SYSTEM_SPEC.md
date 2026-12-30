# Module 17: World-Class Design System — Specification

**Date:** 2026-12-29 | **Status:** Planning Only (Not Implemented)

---

## 1. Objective

Unify all existing newsroom views and future ecosystem modules (Business, Farmers, Opportunity Centers, Skills, Passport, Intelligence) under **one crisp, trustworthy Indian national media design language** that stays clean, fast, accessible, and clutter-free for every role.

## 2. Existing Assets to Reuse

- `src/components/layout/` (shared header/footer/nav chrome)
- `src/components/dashboard/RoleDashboardShell.tsx` (unified dashboard sidebar/layout shell already used by Admin, User, Reporter, Correspondent, Editorial!)
- `src/components/common/VartenoraLogo.tsx`
- Tailwind CSS v4 (`@import "tailwindcss";` global setup)

## 3. Core Visual Tokens

- **Palette (Editorial Authority + Civic Trust):**
  - Primary Canvas: Crisp Newsprint White (`#FFFFFF`) & Soft Slate (`#F8FAFC`)
  - Ink / Text: Deep Charcoal (`#0F172A`), Secondary Slate (`#475569`)
  - Editorial Brand Accent: Authoritative Crimson (`#B91C1C`) for breaking news / newsroom masthead only
  - Civic / Growth / Verified Accent: Deep Emerald (`#047857`) for verified badges, completed work, farmers & earnings
  - Warning / Dispute / Sponsored Disclosure: Amber (`#B45309` / `#FEF3C7` surface)
  - Critical / Error / Alert: Rose (`#BE123C`)
- **Typography:**
  - Headlines: Authoritative serif (`Noto Serif Devanagari` + editorial serif fallback)
  - Body & UI: Crisp sans-serif (`Noto Sans Devanagari` + `Inter` / system sans fallback), min 16px body, `leading-relaxed` (`>= 1.6`) for Indic matra clarity
  - Numbers / Ledgers / Metrics: Monospace `tabular-nums` (used in `EarningsLedgerPanel` & `UserPortalPage`)
- **Layout Rhythm & Anti-Clutter Rules:**
  - Max reading width `720px` on articles; `1280px` max container on hubs/dashboards.
  - Role-specific progressive disclosure: **only show tabs/actions permitted for the active user's approved roles** (`RoleDashboardShell`).
  - Prefer clean hairline borders (`border-slate-200`) over stacked heavy drop-shadows.
  - Standardize Loading (skeleton rows), Empty (clear icon + single primary action), and Error (friendly Hindi/English message + retry) components across all modules.
  - Always label paid/sponsored content (`"Sponsored / Vigyapan"`) and AI outputs (`"AI Suggestion — Verify Before Use"`) visually distinctly from verified journalism.

## 4. Core Shared Component Inventory (To Standardize)

`RoleDashboardShell` (exists) • `VerifiedBadge` (with tooltip distinguishing KYC vs Editorial vs Business) • `DisclosureTag` (`Sponsored` / `AI Draft` / `Actual Data` / `Estimate`) • `HierarchyFilterBar` (reusing 6-level `indiaGeography.ts`) • `DataTable` (responsive + mobile card fallback + pagination) • `FileUploader` (MIME/size validation + progress bar + error retry) • `EmptyState` / `ErrorBanner` / `SkeletonCard`.

## 5. Phase & Complexity

- **Phase:** Incremental — extract shared tokens/primitives during Phase 1B and apply uniformly across all Phase 2–4 screens. **Complexity:** Low-Medium.
