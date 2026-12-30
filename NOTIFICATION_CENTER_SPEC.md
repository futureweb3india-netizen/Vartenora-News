# Module 10: National Notification & Communication Center — Specification

**Date:** 2026-12-29 | **Status:** Planning Only (Not Implemented)

---

## 1. Objective

Unify all in-app, email, and optional push notifications across News, Freelance Marketplace, Business Enquiries, Farmer Enquiries, Training/Certificates, Earnings/Payments, Regional Announcements, and Disputes — with granular user consent, rate limits, and zero sensitive data in notification previews.

## 2. Existing Assets to Reuse

- `notifications` collection (`src/services/notificationService.ts` + hardened rules in `firestore.rules`)
- Rewards notification logic (`src/services/performance/rewardsEngine.ts`)
- Email integration pattern already referenced by Careers (`RESEND_API_KEY`, server-side only)

## 3. Notification Categories

`job_recommendation` • `application_update` • `assignment_update` • `submission_revision` • `payment_status` • `business_enquiry` • `farmer_enquiry` • `training_reminder` • `certificate_update` • `editorial_assignment` • `news_published` • `regional_announcement` • `dispute_update`

## 4. Database Design (Additive Firestore)

- Reuse `notifications/{id}` (extend with additive fields: `category`, `entityType`, `entityId`, `actionRoute`, `language`, `deliveryChannels[]`, `emailStatus`, `pushStatus`, `expiresAt`).
- New `notification_preferences/{uid}`: `channels: { inApp, email, push }`, `categories: Record<Category, boolean>`, `preferredLanguage`, `quietHoursStart`, `quietHoursEnd`, `marketingConsent: false` (explicit opt-in only!), `updatedAt`.
- **Permissions:** Owner reads/updates own `notification_preferences`; `notifications` creation is **server/Admin SDK only** (owner may flip `isRead` only).

## 5. Delivery, Privacy & Anti-Spam Rules

- **Never put PII, payment UTRs, KYC details, or private dispute evidence inside email subjects or push lock-screen previews.** Use generic safe text (`"You have a new payment status update — sign in to view details."`).
- Per-user & per-category rate limits (e.g., digest batching for job recommendations; max 1 announcement push/day/region).
- One-click unsubscribe & explicit consent toggle for non-transactional updates.
- Transactional email (`RESEND_API_KEY`) and Web Push (`FCM`) require explicit approval and env secret provisioning.

## 6. API Specification

- `GET /api/notifications?unreadOnly=true&limit=20&cursor=...`
- `PATCH /api/notifications/:id/read` / `POST /api/notifications/mark-all-read`
- `GET /api/notifications/preferences` / `PATCH /api/notifications/preferences`
- Internal server helper `dispatchNotification(event)` invoked by all domain engines.

## 7. Phase & Complexity

- **Phase:** Phase 1 (unify in-app notifications + preferences on Firestore) + Phase 3 (email/FCM push once approved). **Complexity:** Medium.
