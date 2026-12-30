# PHASE 2 — ADDITIVE FIRESTORE SCHEMA, STORAGE & INDEXES PLAN

> **Status:** Planning Only — **NO collections created, NO files modified, NO indexes deployed.**  
> **Rule:** Strictly **additive** alongside all 28 existing Firestore collections. Zero renames, zero deletions, zero overwrites of existing documents or fields.

---

## 1. Existing Collections Status (Preserved Unchanged)

### A. Core Newsroom Collections (16 — Kept As-Is)
- `/users/{userId}` — Auth `uid` doc *(only optional additive fields proposed below)*
- `/news/{articleId}` — Editorial articles *(non-breaking field adapter planned for UI drift)*
- `/categories/{categoryId}`, `/subcategories/{subcategoryId}`
- `/countries/{countryId}`, `/states/{stateId}`, `/districts/{districtId}`, `/talukas/{talukaId}`, `/cities/{cityId}`, `/villages/{villageId}`
- `/comments/{commentId}`
- `/notifications/{notificationId}`
- `/assignments/{assignmentId}`
- `/advertisements/{adId}` *(legacy display ads — untouched; new Vigyapan uses dedicated collections)*
- `/settings/{settingDoc}`
- `/activity_logs/{logId}` *(canonical; deprecate duplicate `/activityLogs` alias only after audit confirms 0 reads in Phase 3)*

### B. Performance, Trust Score, Leaderboard & Rewards (13 — Kept As-Is)
- `/performance_point_rules/{ruleId}`
- `/performance_point_transactions/{txId}`
- `/performance_tx_locks/{lockKey}`
- `/user_performance_summaries/{userId}`
- `/trust_score_records/{userId}`
- `/trust_score_history/{historyId}`
- `/leaderboard_periods/{periodId}`
- `/leaderboard_entries/{entryId}`
- `/reward_definitions/{rewardId}`
- `/reward_allocations/{allocationId}`
- `/performance_disputes/{disputeId}`
- `/performance_audit_logs/{logId}`
- `/performance_migrations/{migrationId}`

### C. Non-Breaking Bridge for `NewsArticle` (UI) ↔ `NewsDocument` (Firestore)
Instead of altering existing Firestore documents, Phase 3 introduces a single mapper module (`src/services/adapters/newsAdapter.ts`):

| Firestore Field (`NewsDocument`, Canonical) | UI Field (`NewsArticle`) | Mapping Strategy |
| :--- | :--- | :--- |
| `shortDescription` | `summary` | Bidirectional mapper |
| `content` (`string` markdown/paragraphs) | `content` (`string[]`) | Split/join safely on `\n\n` (preserve legacy arrays on read) |
| `featuredImage` | `imageUrl` | Bidirectional mapper |
| `categoryId` (+ optional `categoryLabelHi`) | `category`, `categoryLabelHi` | Resolve via category map with fallback |
| `views`, `likes` | `viewsCount`, `likesCount` | Read either, write canonical `views`/`likes` |
| `stateId`, `districtId`, `talukaId`, `cityId`, `villageId` | `location: { state, stateId, district?, taluka? }` | Denormalize display labels cleanly |

---

## 2. Additive Core Extensions & PII Isolation

### A. Optional Additive Fields on `/users/{userId}` (Non-Breaking)
- `memberTracks?: string[]` *(bounded `<= 8`, allowlist: `media`, `freelance`, `business`, `skills`, `farmer`, `opportunity_center`)*
- `assignedDivisionId?: string | null`
- `assignedBlockId?: string | null`
- `assignedWardId?: string | null`
- `assignedVillageId?: string | null`
- `pressIdCode?: string | null` *(read-only to owner; server/admin assigned)*
- `pressIdStatus?: 'none' | 'pending' | 'active' | 'revoked'`
- `kycTier?: 'none' | 'basic' | 'verified' | 'rejected'` *(status flag ONLY — never store raw ID numbers here)*
- `primaryAuthMethod?: 'password' | 'google' | 'phone'`
- `linkedProviders?: string[]` *(bounded `<= 5`)*
- `schemaVersion?: number`

### B. PII & Sensitive Profile Isolation (Split Subcollections)
To comply with Eight-Pillar PII Isolation without breaking existing `users/{uid}` reads:
- `/users/{userId}/public/profile` — Public display card (`displayName`, `avatarStoragePath`, `designation`, `bio`, `verifiedBadges[] <= 10`, `stateId`, `districtId`, `memberTracks[]`). Public read allowed for verified public authors/freelancers/instructors.
- `/users/{userId}/private/contact` — `email`, `phone`, `whatsapp`, `addressLine`, `pinCode`. **Owner + Admin SDK only.**
- `/users/{userId}/private/kyc` — Verification metadata (`docType`, `docLast4` ONLY, `storagePath`, `status`, `reviewedBy`, `reviewedAt`, `rejectionReason`). **Owner create/read-status; Admin review only. Never store full Aadhaar/PAN/bank numbers in readable plaintext docs.**
- `/users/{userId}/private/payout_profile` — Masked bank/UPI settlement metadata (`upiMasked`, `bankLast4`, `ifsc`, `accountHolderName`, `verifiedAt`). **Owner + Finance Admin / Server only.**

### C. Canonical Geo & Taxonomy Extension (Additive)
Extend existing location hierarchy cleanly for national + rural depth:
- Existing: `countries` → `states` → `districts` → `talukas` → `cities` / `villages`
- Additive:
  - `/divisions/{divisionId}` *(optional administrative division between `state` and `district`)*
  - `/wards/{wardId}` *(urban ward child of `cities/{cityId}`)*
  - `/geo_scopes` — Standardized compact key convention on every geo-scoped document:
    `countryId`, `stateId`, `divisionId?`, `districtId?`, `talukaId?`, `cityId?`, `wardId?`, `villageId?`, `geoLevel` (`national | state | division | district | taluka | city | ward | village`).

---

## 3. Unified Schema for Live Existing Modules (Targeted for Phase 3 Migration)

| Collection Path | Replaces (After Approval) | Key Fields & Constraints | Relationships |
| :--- | :--- | :--- | :--- |
| `/directory_slots/{slotId}` | `vartenora_network_directory_v1` | `slotCode`, `slotType` (`reporter`, `correspondent`, `bureau`, `franchise`, `opportunity_center`), `title`, `geoLevel`, `stateId`..`villageId`, `capacity`, `filledCount`, `status` (`vacant`, `open`, `filled`, `suspended`), `assignedUserId?`, `authorityRole`, `authorityScopeId` | Links to `users`, `locations` |
| `/vacancy_applications/{appId}` | `vartenora_vacancy_applications_v1` | `slotId`, `applicantUserId`, `applicantName`, `stateId`..`villageId`, `resumeStoragePath?`, `experienceSummary` (`<= 2000`), `status` (`submitted`, `under_review`, `endorsed`, `approved`, `rejected`, `withdrawn`), `reviewerChain[]` (subcollection preferred for history), `currentApproverRole`, `createdAt`, `updatedAt` | Links to `directory_slots`, `users` |
| `/vacancy_applications/{appId}/reviews/{reviewId}` | *(new)* | `reviewerUid`, `reviewerRole`, `decision`, `comment` (`<= 1000`), `createdAt` | Immutable hierarchical approval log |
| `/vigyapan_rate_cards/{cardId}` | `vartenora_vigyapan_rate_card_v1` | `code`, `label`, `adType`, `geoLevel`, `basePriceInr`, `gstPercent`, `active`, `effectiveFrom`, `updatedBy` | Admin managed |
| `/vigyapan_campaigns/{campaignId}` | `vartenora_vigyapan_campaigns_v1` | `advertiserName`, `submittedByUid`, `adType`, `geoLevel`, `stateId`..`villageId`, `rateCardId`, `quotedAmountInr`, `gstAmountInr`, `totalAmountInr`, `creativeStoragePath?`, `targetUrl?`, `startDate`, `endDate`, `status` (`draft`, `submitted`, `endorsed`, `approved`, `payment_pending`, `live`, `paused`, `completed`, `rejected`), `paymentRecordId?`, `earningLedgerId?` | Links to `vigyapan_rate_cards`, `payment_records`, `earning_ledgers` |
| `/career_jobs/{jobId}` | `data/careers_ledger.json` (jobs) | `slug`, `title`, `department`, `employmentType`, `locationLabel`, `openings`, `requirements[] <= 20`, `status` (`open`, `paused`, `closed`), `publishedAt`, `updatedAt` | Public catalog |
| `/career_applications/{appId}` | `data/careers_ledger.json` (apps) | `jobId`, `applicantUid?`, `fullName`, `email`, `phone`, `stateId`, `districtId`, `portfolioUrl?`, `resumeStoragePath?`, `coverNote` (`<= 2000`), `status` (`new`, `shortlisted`, `interview`, `offered`, `hired`, `rejected`), `reviewedBy?`, `createdAt` | Admin/Super Admin read only |
| `/civic_issues/{issueId}` | Entrepreneur Hub civic items | `reporterUid`, `title`, `description`, `category`, `stateId`..`villageId`, `mediaPaths[] <= 5`, `status` (`submitted`, `verified`, `in_progress`, `resolved`, `rejected`), `votesCount`, `createdAt` | Hyperlocal civic module |
| `/press_id_records/{pressId}` | Client-generated Press ID & base64 photos | `userId`, `pressIdCode` (unique), `cardTier`, `designation`, `beatLabel`, `bloodGroup?`, `portraitStoragePath`, `qrVerifyTokenHash`, `validFrom`, `validUntil`, `status` (`pending`, `active`, `suspended`, `revoked`), `issuedBy`, `issuedAt` | Public minimal verify endpoint (`status`, `name`, `designation`, `validUntil` only) |
| `/portal_broadcasts/{broadcastId}` | `vartenora_emergency_broadcast` | `severity` (`info`, `warning`, `emergency`), `title`, `message`, `targetGeoLevel`, `targetGeoId`, `active`, `startsAt`, `expiresAt`, `createdBy` | Super Admin / Admin only |

---

## 4. Separated Financial & Earnings Ledger Schema (Shared Across Phases 4–6)

> **Strictly Server-Write Only (`allow write: if false;` for all clients).**

| Collection Path | Key Fields | Integrity Invariant |
| :--- | :--- | :--- |
| `/earning_wallets/{userId}` | `userId`, `currency` (`'INR'`), `availableBalancePaise` (int), `pendingBalancePaise` (int), `escrowHeldPaise` (int), `totalEarnedPaise` (int), `totalWithdrawnPaise` (int), `updatedAt`, `version` | Amounts stored strictly in **integer paise** (never floating point rupees) |
| `/earning_ledgers/{entryId}` | `userId`, `entryType` (`credit`, `debit`, `hold`, `release`, `reversal`), `amountPaise` (int `> 0`), `sourceType` (`freelance_milestone`, `ad_campaign_sale`, `editorial_assignment_fee`, `course_instructor_share`, `verified_service_fee`, `payout_debit`, `adjustment_reversal`), `sourceReferenceId`, `idempotencyKey`, `reversesEntryId?`, `description`, `createdBy`, `createdAt` | **NO recruitment/MLM enums permitted.** Append-only (`update, delete: if false`) |
| `/payment_records/{paymentId}` | `payerUid`, `payeeUid?`, `purpose` (`freelance_escrow`, `vigyapan_ad`, `course_purchase`, `business_feature`, `payout_settlement`), `referenceId`, `amountPaise`, `gstPaise`, `tdsPaise`, `netPaise`, `gatewayProvider`, `gatewayOrderId`, `gatewayPaymentId?`, `status` (`initiated`, `authorized`, `captured`, `failed`, `refunded`, `settled`), `idempotencyKey`, `createdAt`, `updatedAt` | Authoritative money-in/money-out record; never merged with points/trust |
| `/payout_requests/{payoutId}` | `userId`, `amountPaise`, `tdsPaise`, `netPayablePaise`, `payoutProfileVersion`, `status` (`requested`, `under_review`, `approved`, `processing`, `paid`, `rejected`, `on_hold`), `utrReference?`, `paymentRecordId?`, `reviewedBy?`, `requestedAt`, `processedAt?` | Checks KYC `'verified'` + `availableBalancePaise >= amountPaise` server-side |
| `/tax_invoices/{invoiceId}` | `invoiceNumber` (unique), `partyUid`, `purpose`, `referenceId`, `subtotalPaise`, `gstPaise`, `totalPaise`, `pdfStoragePath`, `issuedAt`, `fyCode` | Immutable; PDF lives in `/private/invoices/{userId}/` |
| `/ledger_tx_locks/{idempotencyKey}` | `key`, `module`, `referenceId`, `createdAt` | Unique transaction lock preventing double credits/payouts |

---

## 5. Phase 4 Schema — Freelance Marketplace

| Collection Path | Key Fields | Access / Integrity |
| :--- | :--- | :--- |
| `/freelance_profiles/{userId}` | `userId`, `headline`, `bio`, `skills[] <= 25`, `hourlyRatePaise?`, `languages[] <= 10`, `stateId`, `districtId`, `portfolioLinks[] <= 10`, `availability` (`open`, `busy`, `paused`), `completedGigsCount`, `avgRating`, `kycBadge` (`none`, `verified`), `updatedAt` | Public read (active/non-suspended); owner edits non-authoritative fields only |
| `/freelance_gigs/{gigId}` | `clientUid`, `title`, `description`, `category`, `requiredSkills[] <= 15`, `budgetType` (`fixed`, `milestone`), `budgetMinPaise`, `budgetMaxPaise`, `geoScope` (`remote`, `state`, `district`, `local`), `stateId?`, `districtId?`, `deadlineAt`, `status` (`draft`, `open`, `in_review`, `assigned`, `completed`, `cancelled`, `disputed`), `proposalCount`, `createdAt`, `updatedAt` | Public read when `status == 'open'`; client owns draft/edit; admin moderates |
| `/freelance_proposals/{proposalId}` | `gigId`, `freelancerUid`, `coverLetter` (`<= 3000`), `quotedAmountPaise`, `estimatedDays`, `proposedMilestones[] <= 10`, `status` (`submitted`, `shortlisted`, `accepted`, `rejected`, `withdrawn`), `createdAt`, `updatedAt` | Readable ONLY by proposal owner, gig client, and Admin |
| `/freelance_contracts/{contractId}` | `gigId`, `proposalId`, `clientUid`, `freelancerUid`, `totalAmountPaise`, `platformFeeBps`, `status` (`awaiting_funding`, `active`, `completed`, `cancelled`, `disputed`), `escrowPaymentId?`, `disclaimerAckAt`, `createdAt`, `completedAt?` | Parties + Admin only; financial fields server-only |
| `/freelance_contracts/{contractId}/milestones/{milestoneId}` | `title`, `amountPaise`, `dueAt`, `status` (`pending`, `funded`, `submitted`, `revision_requested`, `approved`, `released`, `disputed`), `deliverableNote?`, `deliverableStoragePaths[] <= 10`, `paymentReleaseEntryId?`, `updatedAt` | Server releases `earning_ledgers` credit ONLY when client/admin approves |
| `/freelance_disputes/{disputeId}` | `contractId`, `milestoneId?`, `raisedByUid`, `reason`, `evidencePaths[] <= 10`, `status` (`open`, `under_review`, `resolved_client`, `resolved_freelancer`, `split`), `resolutionNote?`, `resolvedBy?`, `createdAt` | Parties + Admin mediator only |

---

## 6. Phase 5 Schema — Verified Business Directory & Local Business Network

| Collection Path | Key Fields | Access / Integrity |
| :--- | :--- | :--- |
| `/business_profiles/{bizId}` | `ownerUid`, `slug`, `businessName`, `businessType` (`shop`, `service`, `startup`, `msme`, `ngo`, `farmer_producer`, `fpo`, `education`), `category`, `description`, `stateId`..`villageId`, `addressPublic`, `contactPublicPhone?`, `websiteUrl?`, `logoStoragePath?`, `coverStoragePath?`, `galleryPaths[] <= 10`, `verificationStatus` (`unverified`, `pending`, `verified`, `suspended`, `rejected`), `verifiedBadgeAt?`, `verifiedBy?`, `avgRating`, `reviewsCount`, `status` (`draft`, `active`, `hidden`, `suspended`), `createdAt`, `updatedAt` | Public read when `status == 'active'`; owner edits profile fields; **only Admin/Server modifies `verificationStatus`, `verifiedBadgeAt`, `avgRating`** |
| `/business_profiles/{bizId}/services/{serviceId}` | `title`, `description`, `priceType` (`fixed`, `starting_from`, `quote`), `pricePaise?`, `unitLabel?`, `active`, `mediaPath?`, `updatedAt` | Public read when parent active; owner writes |
| `/business_inquiries/{inqId}` | `bizId`, `bizOwnerUid`, `senderUid`, `message` (`<= 2000`), `phoneShared?`, `status` (`new`, `replied`, `closed`, `spam`), `createdAt` | Sender + Business Owner + Admin only |
| `/business_reviews/{reviewId}` | `bizId`, `reviewerUid`, `rating` (int `1..5`), `comment` (`<= 1500`), `status` (`published`, `flagged`, `removed`), `createdAt` | Verified signed-in user (one review per user/biz via deterministic ID `${bizId}_${uid}`); Admin moderates |
| `/business_verification_requests/{reqId}` | `bizId`, `ownerUid`, `gstLast4?`, `udyamLast4?`, `docStoragePaths[] <= 5` (in `/private/kyc/`), `status` (`pending`, `under_review`, `approved`, `rejected`), `reviewerUid?`, `reviewNote?`, `createdAt` | Owner create/read own; **Admin only review** |

---

## 7. Phase 6 Schema — Skills, Training & Certificates

| Collection Path | Key Fields | Access / Integrity |
| :--- | :--- | :--- |
| `/skill_courses/{courseId}` | `slug`, `title`, `summary`, `category` (`journalism`, `digital_skills`, `business`, `freelancing`, `agriculture`, `civic_leadership`), `instructorUid`, `level` (`beginner`, `intermediate`, `advanced`), `language` (`hi`, `en`, `bilingual`), `thumbnailPath`, `isFree`, `pricePaise`, `durationMinutes`, `modulesCount`, `status` (`draft`, `in_review`, `published`, `archived`), `disclaimerText`, `publishedAt` | Public read when `published`; Instructor drafts; Admin publishes |
| `/skill_courses/{courseId}/modules/{moduleId}` | `orderIndex`, `title`, `contentType` (`video`, `article`, `pdf`, `quiz`), `storagePath?`, `bodyMarkdown?`, `durationMinutes`, `isPreviewFree`, `quizSchema?` | Preview public; full content gated to enrolled learners + Instructor + Admin |
| `/skill_enrollments/{enrollmentId}` | Deterministic ID `${courseId}_${uid}`: `courseId`, `userId`, `paymentRecordId?`, `status` (`active`, `completed`, `revoked`), `completedModuleIds[] <= 100`, `progressPercent`, `assessmentScore?`, `disclaimerAckAt`, `enrolledAt`, `completedAt?` | Learner reads own; progress/score validated server-side before completion |
| `/skill_certificates/{certId}` | `certificateCode` (public unique hash, e.g. `VN-CERT-2027-XXXXX`), `courseId`, `courseTitle`, `userId`, `learnerName`, `issuedAt`, `expiresAt?`, `pdfStoragePath`, `verificationHash`, `status` (`valid`, `revoked`), `issuedBy` | **Server/Admin SDK create only**; public lookup verifies certificate authenticity **without exposing user email/phone** |

---

## 8. Extensibility Reservations (Future Phases — Zero Refactor)

| Future Module | Plug-In Collections / Reuse | Key Shared Anchors |
| :--- | :--- | :--- |
| **Farmer Network** | Reuse `business_profiles` (`businessType: 'farmer_producer' \| 'fpo'`); add `/agri_advisories/{id}`, `/agri_produce_listings/{id}` | `stateId..villageId`, `users/{uid}`, `kycTier` |
| **Village / Ward Opportunity Centers** | Reuse `directory_slots` (`slotType: 'opportunity_center'`); add `/opportunity_center_requests/{id}` | `wardId`, `villageId`, `talukaId`, hierarchical approvals |
| **Messaging & Support Threads** | `/message_threads/{threadId}`, `/message_threads/{threadId}/members/{uid}`, `/message_threads/{threadId}/messages/{msgId}` | Subcollection `members` satisfies Pillar 1 (Master Gate) |

---

## 9. Planned Firebase Storage Path Taxonomy

| Prefix | Read Access | Write Access | Allowed MIME & Max Size |
| :--- | :--- | :--- | :--- |
| `/media/profiles/{userId}/**` | Public (`true`) | Owner (`active`) | `image/(jpeg\|jpg\|png\|webp)`, `<= 5 MB` |
| `/media/news/{articleId}/**` | Public (`true`) | Reporter+ (`active`) | `image/(jpeg\|jpg\|png\|webp)`, `<= 10 MB` |
| `/media/classifieds/{campaignId}/**` | Public (`true`) *(after moderation path or draft gate)* | Owner / Staff (`active`) | `image/(jpeg\|jpg\|png\|webp)`, `<= 8 MB` |
| `/media/business/{bizId}/**` | Public (`true`) | Business Owner / Admin | `image/(jpeg\|jpg\|png\|webp)`, `<= 8 MB` |
| `/media/courses/public/{courseId}/**` | Public (`true`) | Instructor / Admin | `image/*` (`<= 5 MB`) |
| `/media/courses/protected/{courseId}/**` | Enrolled user / Instructor / Admin (via signed URL or rule) | Instructor / Admin | `application/pdf` (`<= 25 MB`), `video/mp4` (`<= 150 MB`) |
| `/private/kyc/{userId}/**` | **Owner + Admin ONLY** (NEVER public!) | Owner (`create` only, no overwrite) | `image/(jpeg\|jpg\|png\|webp)` / `application/pdf`, `<= 5 MB` |
| `/private/resumes/{userId}/**` | **Owner + Admin ONLY** | Owner | `application/pdf`, `<= 5 MB` |
| `/private/contracts/{contractId}/**` | **Contract parties + Admin ONLY** | Parties / Admin | `image/*` / `application/pdf` / `text/plain`, `<= 15 MB` |
| `/private/invoices/{userId}/**` | **Owner + Finance Admin ONLY** | **Server/Admin SDK ONLY** | `application/pdf`, `<= 5 MB` |
| `/private/certificates/{userId}/**` | **Owner + Admin ONLY** *(public verifies via metadata doc)* | **Server/Admin SDK ONLY** | `application/pdf`, `<= 5 MB` |

---

## 10. Planned Additive Composite Indexes (`firestore.indexes.json`)

*(Add alongside the existing 22 Performance/Trust/Leaderboard/Rewards indexes — do NOT remove any existing index.)*

### Core Portal Fixes (High Priority — Missing Today)
- `news`: `(status ASC, publishedAt DESC)`, `(status ASC, categoryId ASC, publishedAt DESC)`, `(status ASC, stateId ASC, districtId ASC, publishedAt DESC)`, `(authorId ASC, createdAt DESC)`
- `users`: `(role ASC, status ASC)`, `(assignedStateId ASC, assignedDistrictId ASC, role ASC)`
- `comments`: `(articleId ASC, status ASC, createdAt DESC)`
- `notifications`: `(targetUserId ASC, isRead ASC, createdAt DESC)`, `(targetRole ASC, isRead ASC, createdAt DESC)` *(fixes live query failure identified in Phase 1)*
- `assignments`: `(assignedToUserId ASC, status ASC, updatedAt DESC)`
- `advertisements`: `(status ASC, placement ASC)`
- `activity_logs`: `(userId ASC, createdAt DESC)`

### Unified Phase 3 Modules
- `directory_slots`: `(stateId ASC, districtId ASC, slotType ASC, status ASC)`
- `vacancy_applications`: `(slotId ASC, status ASC, createdAt DESC)`, `(stateId ASC, currentApproverRole ASC, status ASC)`, `(applicantUserId ASC, createdAt DESC)`
- `vigyapan_campaigns`: `(status ASC, stateId ASC, startDate DESC)`, `(submittedByUid ASC, createdAt DESC)`
- `career_applications`: `(jobId ASC, status ASC, createdAt DESC)`
- `civic_issues`: `(stateId ASC, districtId ASC, status ASC, createdAt DESC)`

### Financial & Earnings Ledgers (Server Queries)
- `earning_ledgers`: `(userId ASC, createdAt DESC)`, `(userId ASC, sourceType ASC, createdAt DESC)`, `(idempotencyKey ASC)`
- `payment_records`: `(payerUid ASC, status ASC, createdAt DESC)`, `(referenceId ASC, purpose ASC)`
- `payout_requests`: `(status ASC, requestedAt ASC)`, `(userId ASC, requestedAt DESC)`

### Phase 4–6 Hubs
- `freelance_gigs`: `(status ASC, category ASC, createdAt DESC)`, `(status ASC, stateId ASC, createdAt DESC)`, `(clientUid ASC, createdAt DESC)`
- `freelance_proposals`: `(gigId ASC, status ASC, createdAt DESC)`, `(freelancerUid ASC, createdAt DESC)`
- `freelance_contracts`: `(clientUid ASC, status ASC, createdAt DESC)`, `(freelancerUid ASC, status ASC, createdAt DESC)`
- `business_profiles`: `(status ASC, verificationStatus ASC, stateId ASC, districtId ASC, avgRating DESC)`, `(businessType ASC, status ASC, stateId ASC)`
- `business_inquiries`: `(bizOwnerUid ASC, status ASC, createdAt DESC)`, `(senderUid ASC, createdAt DESC)`
- `skill_courses`: `(status ASC, category ASC, publishedAt DESC)`
- `skill_enrollments`: `(userId ASC, status ASC, enrolledAt DESC)`
- `skill_certificates`: `(certificateCode ASC)`, `(userId ASC, issuedAt DESC)`
