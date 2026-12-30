# Module 4: Local Business Digital Growth Engine — Specification

**Date:** 2026-12-29 | **Status:** Planning Only (Not Implemented)

---

## 1. Objective

Enable small shops, MSMEs, startups, NGOs, clinics, coaching centers, and service providers to establish verified digital profiles, showcase products/services, manage customer leads, book transparent promotional campaigns, and hire verified freelancers directly inside the platform.

## 2. Existing Assets to Reuse

- `business_profiles`, `business_profiles/{bizId}/services`, `business_inquiries`, `business_reviews`, `business_verification_requests` (already protected in `firestore.rules` & `storage.rules` `/media/business/{bizId}/*`)
- Dynamic 3-tier **Vigyapan / Classifieds** (`src/types/vigyapan.ts`, `src/components/ads/VigyapanAdCard.tsx`)
- **Freelance Marketplace** (`server/marketplaceEngine.ts`, 17 categories already cover graphic design, photography, videography, editing, social media, writing, marketing, translation, promotion)
- `src/types/multiRole.ts` (`business_owner` role)

## 3. Core Features

1. Business onboarding & verification request workflow (Admin/Regional Coordinator review).
2. Public storefront page (`/business/:slug`) with products, services, images/videos, operating hours, and service areas.
3. Product catalogue (`business_products` subcollection) & Service catalogue (`business_profiles/{id}/services`).
4. Digital offers / coupons (with clear validity dates and disclosures).
5. Lead & enquiry inbox (`business_inquiries`) with status pipeline (`new → contacted → quoted → closed`).
6. Integrated **"Hire a Freelancer"** action that creates a pre-filled draft gig in `freelance_gigs` referencing the business ID.
7. Integrated **"Boost with Vigyapan"** action opening the 3-tier classified campaign builder (`text`, `image_text`, `video_text`).
8. Verified customer reviews & business owner replies (anti-fake-review guards in Module 7).
9. Business updates feed (distinct from independent editorial news — labelled `"Business Update / Sponsored"`).

## 4. Additive Firestore Schema Extensions

- `business_profiles/{bizId}/products/{productId}`: `name`, `category`, `priceInr`, `unit`, `description`, `mediaPaths[]` (<= 8), `inStock`, `isActive`, `createdAt`, `updatedAt`.
- `business_profiles/{bizId}/offers/{offerId}`: `title`, `terms`, `discountLabel`, `validFrom`, `validUntil`, `status`, `createdAt`.
- Reuses `business_profiles`, `business_inquiries`, `business_reviews`, `business_verification_requests`.

## 5. API Specification (`/api/business/*`)

- `GET /api/business` — Paginated discovery with state/district/category/verified/search filters.
- `GET /api/business/:slug` — Public storefront + active products/services/offers/reviews.
- `POST /api/business` / `PATCH /api/business/:bizId` — Owner CRUD (cannot self-verify!).
- `POST /api/business/:bizId/verify-request` — Submits verification docs to `/private/kyc/` or business doc queue.
- `POST /api/business/:bizId/products` & `PATCH /api/business/:bizId/products/:pid` — Catalogue management.
- `POST /api/business/:bizId/inquiries` — Authenticated customer lead submission (rate-limited).
- `POST /api/business/:bizId/hire-freelancer` — Creates linked `freelance_gigs` draft.
- `POST /api/business/:bizId/reviews` — Verified customer review with anti-spam guards.

## 6. Revenue Transparency & Editorial Integrity

- Revenue streams: paid business listing upgrades, 3-tier Vigyapan bookings, verified promotional campaigns, clearly disclosed marketplace service fees.
- **Always disclose exact INR price + GST + platform fee before checkout.**
- Paid/sponsored listings MUST carry a clear **"Sponsored / Paid Listing"** label and never masquerade as independent news or editorial endorsements.

## 7. Phase & Complexity

- **Phase:** Phase 2B (high business value; rules already written in `firestore.rules` & `storage.rules`).
- **Complexity:** Medium.
- **Dependencies:** Migrate `vigyapanService.ts` from `localStorage` to Firestore + live Storage uploads.
