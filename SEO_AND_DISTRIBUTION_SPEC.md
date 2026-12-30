# Module 14: SEO, Content Distribution & Discoverability — Specification

**Date:** 2026-12-29 | **Status:** Planning Only (Not Implemented)

---

## 1. Objective

Maximize organic reach, Google News eligibility, and rich social sharing across news articles, categories, regional pages, verified businesses, public opportunities, and courses — **while strictly preventing private dashboard indexing and duplicate/thin SEO spam**.

## 2. Existing Assets Already Completed

- `public/robots.txt` (references `/sitemap.xml` and `/news-sitemap.xml`)
- Express dynamic `GET /sitemap.xml` and `GET /news-sitemap.xml` (already live in `server.ts`, returning HTTP 200!)
- Safe `NewsArticle` JSON-LD injected via `useEffect` in `src/components/views/ArticleDetailPage.tsx` (zero `dangerouslySetInnerHTML`)
- OpenGraph meta tags in `index.html`

## 3. Target Enhancements

1. **Dynamic Clean URLs (History API / Router):** Replace pure state-only view switches with indexable canonical paths (`/news/:slug`, `/state/:stateSlug/:districtSlug`, `/business/:slug`, `/freelance/:slug`, `/courses/:slug`, `/author/:handle`).
2. **Expanded Structured Data (JSON-LD):**
   - `NewsArticle` (include `dateModified`, `publisher.logo`, `mainEntityOfPage`, `correction` link when updated).
   - `BreadcrumbList` across category/state/district/article pages.
   - `LocalBusiness` on verified public business profiles.
   - `JobPosting` on verified open freelance/career listings (never expired gigs!).
   - `Course` on published skill courses.
   - `Organization` + `WebSite` (`SearchAction`) on homepage.
3. **Real Article-Backed Sitemaps:** Once Firestore is live, dynamically query the latest published `news` (last 48 hours for `news-sitemap.xml`), `business_profiles`, and `skill_courses` (paginated sitemap index at `/sitemap-index.xml`, max 50,000 URLs/file).
4. **Indexing Controls (`noindex, nofollow`):** Add `<meta name="robots" content="noindex, nofollow">` and `robots.txt` `Disallow` rules for `/admin`, `/super-admin`, `/editorial`, `/reporter`, `/user-dashboard`, `/earnings`, `/api/`, and `/private/`.
5. **Social Previews & Syndication:** Dynamic OG/Twitter images (1200×630 compressed WebP/JPG) + RSS/Atom feeds (`/rss.xml`, per-category feeds) + verified publisher ID in `public/ads.txt` (replacing placeholder `pub-9876543210123456`).
6. **Quality Guardrails:** Never auto-generate mass doorway/empty district pages — emit `noindex` when a regional page has 0 published records.

## 4. Phase & Complexity

- **Phase:** Phase 1B (noindex private routes, real `ads.txt`, canonical meta) + Phase 2 (dynamic article/business sitemaps + SSR/prerender if required for crawler rendering). **Complexity:** Medium.
