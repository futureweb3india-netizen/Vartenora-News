# Module 5: Farmer Digital Market & Agricultural Opportunity Network — Specification

**Date:** 2026-12-29 | **Status:** Planning Only (Not Implemented)

---

## 1. Objective

Empower farmers, FPOs (Farmer Producer Organizations), and rural producers to list agricultural products, discover packaging/transport/equipment services, connect with buyers via structured enquiries, and access dated, source-attributed market information and agricultural training — **without guaranteeing buyers, crop prices, or profits**.

## 2. Existing Assets to Reuse

- `business_profiles` (`businessType: 'farmer_producer' | 'fpo'`) — avoids duplicate entity registries.
- `freelance_gigs` (`category: 'agriculture_services' | 'product_photography' | 'local_business_promotion'`).
- `skill_courses` (agricultural training & expert modules).
- `src/data/indiaGeography.ts` (36 States/UTs, 141 Divisions, 786 Districts).
- `src/types/multiRole.ts` (`farmer_producer` role).

## 3. Core Features

1. Farmer / FPO profile registration (simple Hindi-first form, optional voice/assisted onboarding by Village Opportunity Partner).
2. Crop & seasonal production declarations (crop name, variety, harvest window, approximate quantity, district/village).
3. Agricultural product listings with photos/videos (grade, unit, indicative asking range, availability window, organic/certified proof upload if claimed).
4. Buyer & bulk enquiry workflow (`new → contacted → negotiating → fulfilled/closed`).
5. Local agricultural service discovery: transport/logistics, cold storage, packaging, grading, soil testing, tractor/equipment rental.
6. Local mandi / market price snapshots — **every figure MUST show `source`, `mandiName`, `state/district`, and `recordedDate`**.
7. Farmer-focused news feed (reusing `news` category filter) & agricultural expert/trainer directory.
8. One-click digital promotion request linking to Freelance Marketplace (product photos/videos) or 3-tier Vigyapan.

## 4. Additive Firestore Schema

- `farmer_profiles/{uid}`: `displayName`, `producerType: 'individual' | 'fpo' | 'cooperative'`, `stateId`, `districtId`, `talukaId`, `villageName`, `primaryCrops[]` (<= 20), `languages[]`, `verificationStatus`, `assistedByPartnerUid?`, `createdAt`, `updatedAt`.
- `farm_products/{productId}`: `farmerUid`, `cropName`, `category`, `variety`, `quantityValue`, `quantityUnit`, `indicativePriceMinInr?`, `indicativePriceMaxInr?`, `harvestWindow`, `mediaPaths[]` (<= 8), `stateId`, `districtId`, `status: 'draft' | 'active' | 'sold_out'`, `createdAt`, `updatedAt`.
- `agri_service_requests/{reqId}`: `farmerUid`, `serviceType: 'transport' | 'packaging' | 'equipment' | 'storage' | 'marketing'`, `details`, `stateId`, `districtId`, `preferredDate`, `status`, `createdAt`.
- `market_price_snapshots/{snapId}`: `commodity`, `variety`, `mandiName`, `stateId`, `districtId`, `minPriceInr`, `maxPriceInr`, `modalPriceInr`, `unit`, `sourceName`, `sourceDate`, `importedAt`. (**Read: public; Write: server/Admin SDK only**).
- Reuse `business_inquiries` (or dedicated `productType: 'farm_product'` flag) for buyer enquiries — avoiding a duplicate inquiry collection.

## 5. API Specification (`/api/farmers/*`)

- `GET /api/farmers/products` — Paginated discovery (crop, state, district, season, organic).
- `POST /api/farmers/profile` / `PATCH /api/farmers/profile` — Owner or authorized assisting partner (cannot self-verify).
- `POST /api/farmers/products` / `PATCH /api/farmers/products/:id` — Product CRUD.
- `POST /api/farmers/products/:id/enquiries` — Buyer enquiry (rate-limited, contact shared only after owner accepts).
- `POST /api/farmers/service-requests` — Request transport/packaging/equipment/marketing.
- `GET /api/farmers/market-prices?commodity=...&districtId=...` — Returns snapshots with mandatory source & date.

## 6. Safeguards & Honesty Rules

- Clear notice on every listing & market card: **"Market prices are informational only; no buyer, price, profit, or sale is guaranteed."**
- Never expose farmer personal phone/address publicly before enquiry acceptance (use masked/in-app relay).
- **Phase:** Phase 3 (pilot in 2–3 agricultural districts first with Hindi UX + low-bandwidth image compression). **Complexity:** Medium.
