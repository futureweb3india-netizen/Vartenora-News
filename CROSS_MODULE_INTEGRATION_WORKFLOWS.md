# Cross-Module Integration Workflows — Specification

**Date:** 2026-12-29 | **Status:** Planning Only (Not Implemented)

---

## 1. Objective

Ensure every module works as **one connected ecosystem** over the same Firebase Auth UID, shared `indiaGeography.ts` hierarchy, single `notifications` hub, and four-way separated ledgers — zero disconnected silos.

---

## 2. Workflow A — Local Business → Freelance Marketplace → Earnings → Points → Trust → Passport

1. Business (`business_owner`) registers/updates profile in `business_profiles`.
2. Business clicks **"Hire a Freelancer"** → creates linked `DRAFT` gig in `freelance_gigs` (`linkedBusinessId`).
3. Gig moves `DRAFT → PUBLISHED → APPLICATIONS_OPEN` (passes deterministic fraud/scam check).
4. Verified Freelancer (`freelancer`) discovers gig via Unified Search (`/api/search`) or Intelligence recommendation → applies (`freelance_proposals`, duplicate prevented).
5. Business shortlists & assigns → `ASSIGNED → IN_PROGRESS` (notifications dispatched to both parties).
6. Freelancer uploads deliverables to `/private/contracts/{contractId}/*` → `SUBMITTED`.
7. Business reviews (requests revision if needed, or accepts; self-acceptance blocked) → `ACCEPTED → COMPLETED`.
8. Server creates append-only `earnings_records` entry (`agreedAmountPaise`, locked fee snapshot) → `finance_operator` approves & records settled UTR via approved workflow (`EarningsLedgerPanel`).
9. Separate server event (idempotent key) awards verified points in `performance_point_transactions`.
10. Evidence-based timeliness/quality/feedback event updates `trust_score_records` (provisional/insufficient history handled fairly).
11. Completed gig summary (NO private contract/earnings amount) appends to Freelancer's Verified Work & Reputation Passport (`users/{uid}/public/passport`).

---

## 3. Workflow B — Farmer Product → Discovery → Buyer Enquiry → Local Services → Digital Promotion

1. Farmer (`farmer_producer`, optionally assisted by `village_opportunity_partner` with documented consent) lists crop/product in `farm_products`.
2. Server indexes safe public fields into `search_index_docs` (no personal phone/address!).
3. Buyer discovers product & submits enquiry → `business_inquiries` (masked notification sent to farmer; contact shared only upon acceptance).
4. Farmer clicks **"Need Packaging / Transport"** → creates `agri_service_requests` routed to local District/Block providers & `opportunity_centers`.
5. Farmer clicks **"Create Product Photos / Promo"** → launches linked `freelance_gigs` draft (`category: 'product_photography'` or `'local_business_promotion'`) or 3-tier Vigyapan booking (`video_text` / `image_text`).
6. Regional aggregate counters update inside `opportunity_aggregates` (`sampleSize >= 5` threshold).

---

## 4. Workflow C — Reporter Assignment → AI Newsroom Assist → Editorial Review → Publish → Passport

1. Editor assigns beat via `assignments` (scoped to reporter's State/District).
2. Reporter submits draft article + media (`/media/news/*`) in `ReporterPortalPage`.
3. Optional AI Newsroom Assistant runs server-side (`/api/ai/newsroom/*`): transcription, proofread, headline options, Hindi/English draft translation, duplicate check. Outputs saved to `ai_newsroom_jobs` / `news_translations` — **never overwrites reporter original**.
4. Human Editor reviews in `EditorialPortalPage`, checks any similarity/fraud flag, approves/revises/rejects, and publishes `news` (`status = 'published'`).
5. Dynamic `/news-sitemap.xml`, `NewsArticle` JSON-LD, and `search_index_docs` update automatically.
6. Reporter's verified published article count increments in `users/{uid}/public/passport` & triggers idempotent points transaction in `performance_point_transactions`.

---

## 5. Workflow D — Dispute / Integrity Cross-Link

Any disputed workflow (Workflow A/B/C) opens a linked `support_disputes` ticket (and freezes affected `earnings_records` transition if monetary) → private evidence goes to `/private/disputes/*` → human reviewer decides → appeal routed to senior independent reviewer → immutable audit log appended → notifications sent to both parties.

---

## 6. Shared Domain Event Contract (Internal Server Bus)

| Event | Triggering Module | Downstream Subscribers |
| :--- | :--- | :--- |
| `work.completed` | Marketplace | Earnings (record draft), Points (idempotent award), Trust (timeliness), Passport (count), Notify, Intelligence |
| `earnings.paid` | Earnings Ledger | Notify (generic safe notice), Analytics (revenue rollup) |
| `news.published` | Newsroom | Search Index, Sitemap Cache, Points, Passport, Notify, Intelligence |
| `business.verified` | Business Engine | Search Index (`isVerified`), Notify, Intelligence |
| `fraud.flag_opened` | Fraud Signals | Admin Queue, Audit Log, Notification (reviewer only) |
| `dispute.updated` | Dispute Desk | Related Ledger Freeze/Unfreeze, Audit Log, Notify |
