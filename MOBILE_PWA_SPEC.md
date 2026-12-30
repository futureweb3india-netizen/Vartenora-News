# Module 12: Mobile-First Experience & Progressive Web App (PWA) — Specification

**Date:** 2026-12-29 | **Status:** Planning Only (Not Implemented)

---

## 1. Objective

Transform Vartenora into a fast, installable, mobile-first PWA tailored for low-to-mid-range Android devices and variable rural/semi-urban Indian mobile networks — **without caching private or confidential data**.

## 2. Existing Assets & Baseline Findings to Address

- Current production build warning from audit: `dist/assets/index-BxXlJdnK.js` is **2.2 MB** and `dist/assets/` totals **21 MB** due to uncompressed generated JPEGs (668 KB–923 KB each).
- `public/favicon.svg` and `public/vartenora-logo.svg` already exist.

## 3. Mobile Performance & Asset Targets

- **Bundle Splitting:** Route-level `React.lazy()` + Vite `manualChunks` (`react`, `firebase`, `lucide-react`, dashboard views) targeting **< 300 KB gzipped** initial JS.
- **Image Optimization:** Convert bundled editorial/Vigyapan JPEGs to compressed **WebP** (responsive `srcset`, `loading="lazy"`, `width`/`height` set to prevent CLS).
- **Video Optimization:** Poster-first lazy loading, compressed MP4 H.264 / adaptive HLS later for `video_text` Vigyapan and news videos; respect `Save-Data` header.
- **Low-Bandwidth Mode Toggle:** User preference hiding auto-playing previews/heavy hero media on 2G/3G networks.

## 4. PWA Architecture & Safe Caching Strategy

- **Web App Manifest (`public/manifest.webmanifest`):** Name, Hindi/English short name, theme color, standalone display, maskable 192×192 & 512×512 PNG icons, shortcuts (`News`, `Jobs`, `Classifieds`, `Post Tip`).
- **Service Worker (Network-First / Cache-First strictly scoped):**
  - **Cache Allowed:** App shell static assets (JS/CSS/fonts/icons) and public read-only editorial snapshots (`offline.html` fallback).
  - **NEVER Cache (Network-Only):** `/api/auth/*`, `/api/earnings/*`, `/api/marketplace/*`, `/api/trust/*`, `/private/*` Storage URLs, KYC, contracts, resumes, invoices, user profiles, or dispute evidence.
  - On logout (`vartenora_logout`), immediately purge any user-specific client state.

## 5. Field-Friendly UX Patterns

- Persistent **draft autosave** for reporter stories, job applications, and farmer listings (non-sensitive draft text only, cleared on submit/logout).
- Visible upload progress bars, resumable chunk retry, and clear Hindi/English error recovery messages.
- Bottom thumb-zone navigation bar on `< 768px` screens for core public destinations.

## 6. Phase & Complexity

- **Phase:** Phase 1B (code splitting + WebP compression — biggest immediate UX win) + Phase 2 (manifest + safe service worker + low-bandwidth mode). **Complexity:** Medium.
