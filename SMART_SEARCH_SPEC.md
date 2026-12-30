# Module 9: Smart Search & Discovery Engine — Specification

**Date:** 2026-12-29 | **Status:** Planning Only (Not Implemented)

---

## 1. Objective

Provide **one unified, fast, privacy-safe search experience** across News, Jobs/Gigs, Freelancers, Reporters, Businesses, Products, Farmers, Agricultural Services, Training Courses, Public Certificate Verification, Local Opportunities, and Village/Ward Centers — **with strict pagination and zero unrestricted collection scans**.

## 2. Existing Assets to Reuse

- `src/components/views/SearchPage.tsx` (existing news search UI)
- `src/services/marketplaceApiClient.ts` (paginated gig filter API)
- `src/data/indiaGeography.ts` (State/Division/District filters)
- `src/data/languages.ts` (language facet)

## 3. Search Index Architecture (Staged Cost-Aware Design)

- **Stage 1 (Pilot — Zero Extra Paid Service):** Maintain a lightweight server-written Firestore projection collection `search_index_docs/{entityType_entityId}` with normalized lowercase tokens (`searchTokens[]`, max 40 terms), `entityType`, `title`, `summary`, `stateId`, `districtId`, `category`, `language`, `isVerified`, `budgetBucket`, `availability`, `isPublic: true`, `publishedAt`.
  - Queries ALWAYS require indexed composite filters + `limit(20)` + cursor pagination (`startAfter`). Zero full-collection reads!
- **Stage 2 (Scale — Approval Required for Paid Vendor):** Optionally sync `search_index_docs` to **Typesense** or **Meilisearch** (or Algolia) for typo tolerance, Devanagari/transliteration stemming, facet counts, and sub-50ms geo-radius queries.

## 4. Supported Facets & Filters

`q` (keyword) • `type` (`news | gig | freelancer | reporter | business | product | farmer | agri_service | course | opportunity_center`) • `stateId` • `districtId` • `category` • `skills[]` • `lang` • `availableOnly` • `verifiedOnly` • `minBudget` / `maxBudget` • `dateFrom` / `dateTo` • `cursor` • `limit` (max 50).

## 5. Privacy & Security Rules

- **NEVER index:** KYC documents, phone numbers, personal emails, home addresses, private contracts, draft/rejected news, earnings ledgers, disputes, suspended accounts, or unapproved certificates.
- Firestore rules: `search_index_docs` is `allow read: if resource.data.isPublic == true; allow write: if false;` (server-indexed only).
- API enforces query length bounds (<= 120 chars), rate limiting (e.g., 60 req/min/IP), and strict field projection.

## 6. API Specification

- `GET /api/search?q=...&type=...&stateId=...&districtId=...&lang=...&limit=20&cursor=...`
- `GET /api/search/suggest?q=...` — Typeahead (public titles/categories/districts only).

## 7. Phase & Complexity

- **Phase:** Phase 2 (Stage 1 Firestore projection), Phase 4 (Stage 2 dedicated search engine if traffic warrants).
- **Complexity:** Medium.
