# FIREBASE TARGET SCHEMA — Integrated National Media, Skills, Business & Freelance Employment Network

> **Status:** Target Architecture Blueprint — **DO NOT IMPLEMENT OR MIGRATE UNTIL APPROVED.**  
> **Database Engine:** **Cloud Firestore** *(reusing existing database — NO Realtime Database, NO second auth system, NO deletions/renames/overwrites of existing collections or paths).*  
> **Auth Anchor:** Single existing **Firebase Authentication** (`request.auth.uid` → `/users/{uid}`).

---

## 0. Global Firestore Architecture Standards

### 0.1 Naming Conventions (Matching Existing Repo)
- **Core & New Network Entities (A–L, S, T):** `snake_case` collection names, `camelCase` field names (matching existing `users`, `news`, `comments`, `notifications`, `assignments`, `advertisements`, `activity_logs`).
- **Existing Performance/Trust/Leaderboard/Rewards Entities (M–R):** Preserve existing `snake_case` collection names **and** `snake_case` field names (`user_id`, `activity_type`, `transaction_reference`, `leaderboard_period_id`, `created_at`) verbatim from `firebase-blueprint.json` and `firestore.indexes.json`.
- **Financial Amounts:** Always integer **paise** (`*Paise: number` — e.g., ₹500.00 = `50000`). Never floating-point rupees.
- **Timestamps:** Firestore `Timestamp` on live writes (ISO 8601 strings supported transparently during read/legacy migration).
- **Document IDs:** `^[a-zA-Z0-9_-]{3,128}$`. Deterministic IDs for uniqueness (`{courseId}_{uid}`, `{bizId}_{uid}`, `{periodId}_{geoKey}_{role}_{uid}`) to eliminate duplicate queries.

### 0.2 Standard 5-Level Scalable Geo Envelope (`GeoScope`)
Every geographically discoverable entity embeds this compact, flat, index-friendly block (max ~200 bytes):

```ts
geoLevel: 'national' | 'state' | 'district' | 'block' | 'village_ward';
countryId: string;           // e.g. 'IN'
stateId: string | null;      // e.g. 'madhya_pradesh'
districtId: string | null;   // e.g. 'bhopal'
blockId: string | null;      // taluka / tehsil / block (maps to existing assignedTalukaId)
villageId: string | null;    // rural village ID
wardId: string | null;       // urban ward ID (mutually optional with villageId)
geoScopeKey: string;         // precomputed equality key: e.g. 'IN|madhya_pradesh|bhopal|berasia|ratibad'
```
*Why `geoScopeKey`?* Allows exact single-field hot filtering without exploding composite index permutations across all 5 geo levels.

### 0.3 Firestore Scalability Rules Applied Across All 20 Entities
- **1 MB Document Limit:** Zero base64 images/PDFs inside Firestore docs. Media lives exclusively in **Firebase Storage**; Firestore stores `storagePath` only. Target doc size: `< 20 KB` (avg `1–4 KB`).
- **Flat Over Deep Nesting:** Max **2 levels deep** (`collection/{id}` or `collection/{id}/subcollection/{subId}`). No 4–6 level hierarchies that break cross-region queries.
- **Bounded Arrays Only:** Arrays strictly capped (`<= 10` to `<= 25` items). Unbounded lists (members, milestones, messages, applications, reviews, transactions) ALWAYS live in top-level collections or 1-level subcollections.
- **Cursor Pagination:** Every list query uses `.limit(N)` (`20` default, `50` max) + deterministic tie-breaker `orderBy(documentId())` + `startAfter(lastVal, lastId)`.
- **Controlled Denormalization:** Store `{refId, displayName}` snapshots on feed cards (e.g., `authorName`, `businessName`, `courseTitle`) to avoid N+1 reads. Update snapshots asynchronously or accept historical snapshot semantics for immutable records (invoices, certificates, finalized leaderboards).
- **Transaction Boundaries:** All balance updates, escrow holds/releases, point awards/reversals, dispute resolutions, and slot capacity increments execute inside **server-side `runTransaction()`** paired with an idempotency lock doc (`ledger_tx_locks` / `performance_tx_locks`).
- **Mandatory 4-Way Ledger Separation:** Performance Points (**M–N**), Trust Score (**O**), User Earnings/Balances (**L**), and Payment/Settlement Records (**L**) are strictly separated. Zero recruitment/MLM commissions and zero guaranteed-income fields exist anywhere in the schema.

---

## A. User Profiles and Multiple Roles

- **Collection / Path Names:**
  - `/users/{userId}` *(existing — additive optional fields only)*
  - `/users/{userId}/public/profile` *(additive — non-PII public card)*
  - `/users/{userId}/private/{docId}` *(additive — `contact`, `kyc`, `payout_profile`)*
  - `/user_roles/{userId}_{roleKey}` *(additive — multi-role & scoped assignment registry without breaking legacy `users.role` string)*
- **Document Structure:**
  - **`/users/{userId}` (existing + additive):** Keeps existing primary `role` string for 100% backward compatibility with `AuthContext`/`ProtectedRoute`/`rbac.ts`, plus additive `memberTracks[]` (`media`, `freelance`, `business`, `skills`, `farmer`, `opportunity_partner`).
  - **`/user_roles/{userId}_{roleKey}`:** Supports **multiple simultaneous roles** per user (e.g., a verified `farmer` who is also a `freelancer` and `village_partner`), each scoped geographically with independent approval status.
  - **`/users/{userId}/private/kyc`:** Stores ONLY verification metadata (`docType`, `docLast4`, `storagePath`, `status`, `reviewedBy`, `reviewedAt`, `rejectionReason`). **Never stores plaintext Aadhaar/PAN/bank numbers.**
- **Required Fields:**
  - `/users/{userId}`: `uid` (string), `name` (string `<=150`), `email` (string `<=254`), `role` (enum: existing 6 roles), `status` (enum: `active | inactive | suspended`), `emailVerified` (bool), `createdAt` (Timestamp), `updatedAt` (Timestamp).
  - `/user_roles/{id}`: `userId` (string), `roleKey` (enum: `super_admin | admin | editor | correspondent | reporter | user | freelancer | business_owner | farmer | producer | instructor | opportunity_partner`), `status` (`pending | active | suspended | revoked`), `geoLevel`, `countryId`, `assignedByUid` (string), `createdAt` (Timestamp).
- **Optional Fields:**
  - `/users/{userId}`: `photoURL`, `phone`, `bio`, `designation`, `assignedCountryId`, `assignedStateId`, `assignedDistrictId`, `assignedTalukaId` *(existing)*; **additive:** `assignedBlockId`, `assignedVillageId`, `assignedWardId`, `assignedCategories[] <= 15`, `memberTracks[] <= 8`, `pressIdCode`, `pressIdStatus`, `kycTier` (`none | basic | verified | rejected`), `primaryAuthMethod` (`password | google | phone`), `linkedProviders[] <= 5`, `lastLoginAt`, `schemaVersion`.
  - `/user_roles/{id}`: `stateId`, `districtId`, `blockId`, `villageId`, `wardId`, `expiresAt`, `revocationReason`, `updatedAt`.
- **Data Types:** Strings, booleans, bounded `string[]`, `Timestamp | null`, enum strings.
- **Document Ownership:** `users/{userId}` owned by `userId`; `user_roles` owned/managed strictly by Admin/Server.
- **Read Permissions:**
  - `/users/{uid}`: Owner or Admin (`list`: Admin only).
  - `/users/{uid}/public/profile`: Public `read`.
  - `/users/{uid}/private/*`: Owner or Admin **only** (never editors/peers/public).
  - `/user_roles`: Owner (own roles) or Admin.
- **Write Permissions:**
  - Self-create `/users/{uid}` with `role == 'user'`, `status in ['active','inactive']`.
  - Self-update strictly allowlisted fields (`name`, `photoURL`, `phone`, `bio`, `designation`, `updatedAt`, `lastLoginAt`).
  - `/user_roles` & protected fields (`role`, `status`, `assigned*`, `pressIdCode`, `kycTier`): **Admin / Server-side API only.**
- **Index Requirements:**
  - `users`: `(role ASC, status ASC)`, `(assignedStateId ASC, assignedDistrictId ASC, role ASC)`
  - `user_roles`: `(userId ASC, status ASC)`, `(roleKey ASC, status ASC, stateId ASC, districtId ASC)`
- **Relationships:** Root identity anchor referenced by `userId` / `ownerUid` / `clientUid` / `freelancerUid` across **all** entities B–T.

---

## B. Skills and Portfolio

- **Collection / Path Names:**
  - `/skill_profiles/{userId}` *(1:1 additive profile for freelancers, creators, journalists, trainees)*
  - `/portfolio_items/{itemId}` *(flat top-level so items can be featured/searched across India)*
- **Document Structure:**
  - `skill_profiles/{userId}` holds headline, skill tags, languages, availability, geo scope, and aggregate read-only stats (`completedAssignmentsCount`, `avgRating`, `verifiedSkillCount`).
  - `portfolio_items/{itemId}` stores individual work samples with Storage paths (never inline blobs).
- **Required Fields:**
  - `skill_profiles`: `userId`, `displayName`, `headline` (`<=160`), `skills` (`string[] <=25`), `languages` (`string[] <=10`), `geoLevel`, `countryId`, `availability` (`open | busy | paused`), `visibility` (`public | network | private`), `createdAt`, `updatedAt`.
  - `portfolio_items`: `id`, `userId`, `title` (`<=160`), `category`, `itemType` (`article | video | design | code | photo | audio | case_study | pdf`), `summary` (`<=1000`), `status` (`draft | published | hidden`), `createdAt`, `updatedAt`.
- **Optional Fields:**
  - `skill_profiles`: `bio` (`<=2000`), `stateId`, `districtId`, `blockId`, `villageId`, `wardId`, `hourlyRatePaise` (int), `certCount` (int), `completedAssignmentsCount` (int, server-only), `avgRating` (number, server-only), `kycBadge` (`none | verified`, server-only), `socialLinks[] <= 5`.
  - `portfolio_items`: `mediaStoragePaths[] <= 8`, `externalUrl` (`https://` validated), `skillTags[] <= 10`, `relatedAssignmentId`, `relatedCourseId`, `verifiedByClient` (bool, server-only), `publishedAt`.
- **Data Types:** Strings, integer `paise`, float `0..5`, bounded `string[]`, booleans, `Timestamp`.
- **Document Ownership:** `userId` (`request.auth.uid`).
- **Read Permissions:** Public when `visibility == 'public'` / `status == 'published'`; Owner & Admin always.
- **Write Permissions:** Owner creates/updates own non-authoritative fields. Server/Admin only updates `kycBadge`, `avgRating`, `completedAssignmentsCount`, `certCount`, `verifiedByClient`.
- **Index Requirements:**
  - `skill_profiles`: `(visibility ASC, availability ASC, stateId ASC, districtId ASC)`, `(skills ARRAY_CONTAINS, visibility ASC, avgRating DESC)`
  - `portfolio_items`: `(userId ASC, status ASC, createdAt DESC)`, `(category ASC, status ASC, publishedAt DESC)`
- **Relationships:** Links to `users/{uid}`, `work_assignments`, `skill_certificates` (K), `freelance_work_posts` (C).

---

## C. Freelancer Work Posts

- **Collection / Path Name:** `/work_posts/{postId}` *(unified work marketplace — supports freelance gigs, journalism commissions, local media shoots, business tasks, and agri/rural service briefs)*
- **Document Structure:** Flat top-level document with embedded `GeoScope`, integer paise budget, skill tags, and server-maintained `applicationCount`.
- **Required Fields:** `id`, `clientUid`, `clientName`, `title` (`<=200`), `description` (`<=5000`), `category`, `workMode` (`remote | onsite | hybrid | field`), `budgetType` (`fixed | milestone`), `budgetMinPaise` (int `>0`), `budgetMaxPaise` (int `>= budgetMinPaise`), `requiredSkills` (`string[] <=15`), `geoLevel`, `countryId`, `geoScopeKey`, `status` (`draft | open | paused | assigned | completed | cancelled | closed`), `applicationCount` (int `>=0`), `createdAt`, `updatedAt`.
- **Optional Fields:** `stateId`, `districtId`, `blockId`, `villageId`, `wardId`, `businessId`, `deadlineAt`, `attachments[] <= 5` (Storage paths), `experienceLevel` (`entry | intermediate | expert`), `maxApplications` (int, default 50), `disclaimerText` (string — no guaranteed-income claims), `moderationNote`, `publishedAt`.
- **Data Types:** Strings, integer paise/counts, bounded `string[]`, `Timestamp`, enums.
- **Document Ownership:** `clientUid`.
- **Read Permissions:** Public read when `status == 'open'`; `clientUid` and Admin always.
- **Write Permissions:** Active user creates (`status in ['draft','open']`, `applicationCount == 0`). Owner edits safe fields while `draft`/`open`. Server/Admin updates `applicationCount`, moderation flags, and `assigned`/`completed` transitions.
- **Index Requirements:**
  - `(status ASC, category ASC, createdAt DESC)`
  - `(status ASC, stateId ASC, districtId ASC, createdAt DESC)`
  - `(status ASC, geoScopeKey ASC, createdAt DESC)`
  - `(clientUid ASC, status ASC, createdAt DESC)`
- **Relationships:** Links to `users/{clientUid}`, optional `business_profiles/{businessId}` (G), parent of `work_applications` (D) and `work_assignments` (E).

---

## D. Work Applications

- **Collection / Path Name:** `/work_applications/{appId}` *(deterministic ID `${postId}_${applicantUid}` prevents duplicate applications!)*
- **Document Structure:** Flat top-level doc linking applicant to work post with proposed quote, timeline, and optional milestone breakdown (bounded `<= 10`).
- **Required Fields:** `id`, `postId`, `clientUid` *(denormalized from `work_posts` for secure list rules!)*, `applicantUid`, `applicantName`, `coverLetter` (`<=3000`), `quotedAmountPaise` (int `>0`), `estimatedDays` (int `1..365`), `status` (`submitted | shortlisted | accepted | rejected | withdrawn`), `createdAt`, `updatedAt`.
- **Optional Fields:** `proposedMilestones` (`map[] <= 10`: `{title, amountPaise, dueDays}`), `portfolioItemIds[] <= 5`, `resumeStoragePath`, `clientNote` (`<=1000`), `reviewedAt`.
- **Data Types:** Strings, integer paise/days, bounded arrays, `Timestamp`, enums.
- **Document Ownership:** `applicantUid` (with `clientUid` co-read access).
- **Read Permissions:** `applicantUid`, `clientUid`, and Admin **only**. Never public or unrelated users.
- **Write Permissions:** Active user creates (`status == 'submitted'`, `applicantUid == auth.uid`). Applicant may only transition `submitted → withdrawn`. `clientUid` / Server transitions `shortlisted | rejected | accepted` (acceptance creates `work_assignments` atomically via server transaction!).
- **Index Requirements:**
  - `(postId ASC, status ASC, createdAt DESC)`
  - `(applicantUid ASC, status ASC, createdAt DESC)`
  - `(clientUid ASC, status ASC, createdAt DESC)`
- **Relationships:** References `work_posts/{postId}` (C), `users/{applicantUid}` (A), `portfolio_items` (B), transitions into `work_assignments` (E).

---

## E. Work Assignments

- **Collection / Path Names:**
  - `/work_assignments/{assignmentId}` *(covers BOTH freelance contracts and extended editorial/field/partner assignments — existing `/assignments` remains untouched!)*
  - `/work_assignments/{assignmentId}/milestones/{milestoneId}` *(1-level subcollection; max ~20 milestones per assignment)*
- **Document Structure:**
  - Parent tracks contracting parties, agreed integer paise total, platform fee bps, escrow payment ref, disclaimer acknowledgment, and lifecycle state.
  - Subcollection `milestones` holds each deliverable payment gate cleanly without bloating parent doc.
- **Required Fields:**
  - Parent: `id`, `sourceType` (`freelance_post | editorial_beat | business_task | partner_task`), `postId` (nullable), `applicationId` (nullable), `clientUid`, `workerUid`, `title` (`<=200`), `totalAmountPaise` (int `>=0`), `platformFeeBps` (int `0..3000`), `status` (`awaiting_funding | active | submitted | revision_requested | completed | cancelled | disputed`), `createdAt`, `updatedAt`.
  - Milestone: `id`, `orderIndex` (int), `title` (`<=160`), `amountPaise` (int `>0`), `status` (`pending | funded | submitted | revision_requested | approved | released | disputed`), `updatedAt`.
- **Optional Fields:**
  - Parent: `escrowPaymentId`, `geoLevel`, `stateId`, `districtId`, `blockId`, `villageId`, `wardId`, `dueAt`, `disclaimerAckAt`, `completedAt`, `cancelledReason`.
  - Milestone: `dueAt`, `deliverableId`, `paymentReleaseLedgerId`, `approvedAt`, `releasedAt`.
- **Data Types:** Strings, integer paise/bps/index, `Timestamp`, enums.
- **Document Ownership:** Co-owned by `clientUid` and `workerUid`; authoritative state controlled by Server/Admin SDK.
- **Read Permissions:** `clientUid`, `workerUid`, Admin **only** (Milestones use Master Gate `get()` on parent assignment).
- **Write Permissions:** **Server/Admin SDK only** for creation, funding status, fee fields, completion, cancellation, and milestone fund release (`earning_ledgers` credit inside atomic `runTransaction()`).
- **Index Requirements:**
  - `(clientUid ASC, status ASC, createdAt DESC)`
  - `(workerUid ASC, status ASC, createdAt DESC)`
  - `(status ASC, stateId ASC, createdAt DESC)`
  - `(postId ASC)`
- **Relationships:** Links `work_posts` (C), `work_applications` (D), `deliverables` (F), `payment_records` & `earning_ledgers` (L), `disputes` (R).

---

## F. Deliverables and Reviews

- **Collection / Path Names:**
  - `/work_deliverables/{deliverableId}` *(top-level for auditability & admin dispute review)*
  - `/work_reviews/{reviewId}` *(deterministic ID `${assignmentId}_${reviewerUid}` — strictly 1 review per party per completed assignment)*
- **Document Structure:** Flat immutable submission versions (`versionNumber: 1, 2, ...`) referencing private Storage `/private/contracts/{assignmentId}/...`. Reviews link strictly to verified completed assignments (zero fake reviews!).
- **Required Fields:**
  - `work_deliverables`: `id`, `assignmentId`, `milestoneId` (nullable), `clientUid`, `workerUid`, `versionNumber` (int `>=1`), `summary` (`<=2500`), `status` (`submitted | revision_requested | accepted | rejected`), `submittedAt`.
  - `work_reviews`: `id`, `assignmentId`, `reviewerUid`, `revieweeUid`, `reviewerRole` (`client | worker`), `rating` (int `1..5`), `comment` (`<=1500`), `status` (`published | flagged | removed`), `createdAt`.
- **Optional Fields:**
  - `work_deliverables`: `storagePaths[] <= 10`, `externalUrls[] <= 5`, `reviewerFeedback` (`<=2000`), `reviewedByUid`, `reviewedAt`.
  - `work_reviews`: `dimensionScores` (`map`: `{quality, timeliness, communication}` each `1..5`), `responseText` (`<=1000`), `respondedAt`.
- **Data Types:** Strings, integers, bounded arrays, `map<string, number>`, `Timestamp`, enums.
- **Document Ownership:** Deliverables owned by `workerUid` (with `clientUid` access); Reviews owned by `reviewerUid`.
- **Read Permissions:**
  - `work_deliverables`: `workerUid`, `clientUid`, Admin only.
  - `work_reviews`: Public when `status == 'published'`; Admin always.
- **Write Permissions:** Deliverables submitted by `workerUid` via verified assignment check (immutable after review). Reviews created **only** after server verifies `assignment.status == 'completed'` and `reviewerUid` is a party; Admin moderates `status`.
- **Index Requirements:**
  - `work_deliverables`: `(assignmentId ASC, versionNumber DESC)`, `(milestoneId ASC, status ASC)`
  - `work_reviews`: `(revieweeUid ASC, status ASC, createdAt DESC)`, `(assignmentId ASC)`
- **Relationships:** Links `work_assignments` (E), `users` (A), feeds server-side rollup into `skill_profiles.avgRating` (B) and `trust_score_records` (O).

---

## G. Local Businesses

- **Collection / Path Name:**
  - `/business_profiles/{bizId}` *(directory & network profile)*
  - `/business_verification_requests/{reqId}` *(KYC/GST/Udyam review queue — private)*
- **Document Structure:** Geo-indexed public profile storing masked verification status only; sensitive compliance docs reside in `/private/kyc/` Storage and `business_verification_requests`.
- **Required Fields:** `id`, `ownerUid`, `slug`, `businessName` (`<=200`), `businessType` (`shop | service | startup | msme | ngo | education | cooperative | farmer_producer | fpo`), `category`, `geoLevel`, `countryId`, `stateId`, `geoScopeKey`, `verificationStatus` (`unverified | pending | verified | suspended | rejected`), `status` (`draft | active | hidden | suspended`), `avgRating` (number), `reviewsCount` (int), `createdAt`, `updatedAt`.
- **Optional Fields:** `districtId`, `blockId`, `villageId`, `wardId`, `description` (`<=3000`), `addressPublic` (`<=400`), `contactPublicPhone`, `whatsappPublic`, `websiteUrl`, `operatingHours`, `logoStoragePath`, `coverStoragePath`, `galleryPaths[] <= 10`, `tags[] <= 15`, `verifiedAt`, `verifiedByUid`, `partnerCenterId` *(link to Village/Ward Opportunity Partner J)*.
- **Data Types:** Strings, integer counts, float rating, bounded `string[]`, `Timestamp`, enums.
- **Document Ownership:** `ownerUid`.
- **Read Permissions:** `business_profiles`: Public when `status == 'active'`; Owner & Admin always. `business_verification_requests`: Owner & Admin **only**.
- **Write Permissions:** Owner creates (`verificationStatus: 'unverified'`) and edits safe profile fields. **Admin/Server only** modifies `verificationStatus`, `verifiedAt`, `avgRating`, `reviewsCount`.
- **Index Requirements:**
  - `business_profiles`: `(status ASC, verificationStatus ASC, stateId ASC, districtId ASC, avgRating DESC)`, `(businessType ASC, status ASC, stateId ASC)`, `(geoScopeKey ASC, status ASC, category ASC)`, `(ownerUid ASC, status ASC)`
  - `business_verification_requests`: `(status ASC, createdAt ASC)`, `(ownerUid ASC, createdAt DESC)`
- **Relationships:** Links `users/{ownerUid}` (A), parent of `business_offerings` (H), referenced by `work_posts` (C), `farmer_profiles` (I), `opportunity_partners` (J), `vigyapan_campaigns`.

---

## H. Products and Services

- **Collection / Path Name:** `/business_offerings/{offeringId}` *(flat top-level so marketplace search works across ALL businesses/districts without collectionGroup bloat!)*
- **Document Structure:** Unified catalog item for physical goods, local services, digital offerings, or farm produce.
- **Required Fields:** `id`, `businessId`, `ownerUid` *(denormalized for fast owner rules)*, `offeringType` (`product | service | package`), `title` (`<=180`), `category`, `description` (`<=2500`), `priceType` (`fixed | starting_from | quote`), `currency` (`'INR'`), `stateId`, `geoScopeKey`, `status` (`draft | active | out_of_stock | paused | removed`), `createdAt`, `updatedAt`.
- **Optional Fields:** `pricePaise` (int), `unitLabel` (e.g. `'per kg'`, `'per visit'`), `districtId`, `blockId`, `villageId`, `wardId`, `mediaStoragePaths[] <= 6`, `tags[] <= 10`, `minOrderQty` (number), `businessNameSnapshot`, `businessVerifiedSnapshot` (bool, server-synced), `stockCount` (int).
- **Data Types:** Strings, integer paise/counts, floats, booleans, bounded `string[]`, `Timestamp`, enums.
- **Document Ownership:** `ownerUid` (verified parent business owner).
- **Read Permissions:** Public when `status == 'active'`; Owner & Admin always.
- **Write Permissions:** `ownerUid` creates/updates/pauses own items (`businessId` ownership verified via `get()` on `business_profiles/{businessId}`). Admin moderates `status: 'removed'`.
- **Index Requirements:**
  - `(status ASC, offeringType ASC, stateId ASC, districtId ASC, createdAt DESC)`
  - `(businessId ASC, status ASC, createdAt DESC)`
  - `(category ASC, status ASC, pricePaise ASC)`
- **Relationships:** Links `business_profiles/{businessId}` (G), optionally `farmer_profiles` (I) for agri produce, inquiries routed through `notifications` (S).

---

## I. Farmers and Producer Profiles

- **Collection / Path Name:**
  - `/farmer_profiles/{userId}` *(1:1 additive profile for farmers, FPOs, SHGs, artisans, and rural producers)*
  - `/produce_listings/{listingId}` *(flat top-level for district/mandi discovery & seasonal expiry)*
- **Document Structure:** Captures producer type, crop/craft taxonomy, harvest seasons, farm/unit size bracket (non-sensitive), FPO membership link, and direct market listings without storing private land-deed scans publicly.
- **Required Fields:**
  - `farmer_profiles`: `userId`, `producerType` (`individual_farmer | fpo | shg | dairy_poultry | artisan | processor`), `displayName`, `primaryCropsOrGoods` (`string[] <=20`), `geoLevel`, `countryId`, `stateId`, `districtId`, `geoScopeKey`, `verificationStatus` (`unverified | pending | verified | suspended`), `status` (`active | inactive | suspended`), `createdAt`, `updatedAt`.
  - `produce_listings`: `id`, `producerUid`, `title` (`<=180`), `category` (`grain | vegetable | fruit | spice | dairy | organic | craft | seed | other`), `quantityValue` (number `>0`), `quantityUnit` (`kg | quintal | ton | litre | dozen | piece`), `pricePerUnitPaise` (int `>0`), `stateId`, `districtId`, `geoScopeKey`, `status` (`draft | active | sold_out | expired | removed`), `createdAt`, `updatedAt`.
- **Optional Fields:**
  - `farmer_profiles`: `blockId`, `villageId`, `wardId`, `fpoBusinessId`, `certifications[] <= 10` (e.g., `organic`, `gi_tag`), `landBracket` (`marginal | small | medium | large`), `preferredLanguages[] <= 5`, `opportunityPartnerId` (J), `avatarStoragePath`, `avgRating` (server-only).
  - `produce_listings`: `blockId`, `villageId`, `mandiLabel`, `harvestDate`, `availableUntil`, `mediaStoragePaths[] <= 5`, `organicFlag` (bool), `pickupAvailable` (bool), `notes` (`<=1000`).
- **Data Types:** Strings, numbers, integer paise, booleans, bounded `string[]`, `Timestamp`, enums.
- **Document Ownership:** `userId` / `producerUid`.
- **Read Permissions:** Public read for `status == 'active'` profiles & listings (zero private phone/address leaked — contact flows via inquiry/partner); Owner & Admin always.
- **Write Permissions:** Owner creates/updates own non-verified fields. **Admin/Partner Verification API only** sets `verificationStatus` and `avgRating`.
- **Index Requirements:**
  - `farmer_profiles`: `(status ASC, producerType ASC, stateId ASC, districtId ASC)`, `(geoScopeKey ASC, verificationStatus ASC)`
  - `produce_listings`: `(status ASC, category ASC, stateId ASC, districtId ASC, createdAt DESC)`, `(producerUid ASC, status ASC, createdAt DESC)`
- **Relationships:** Links `users/{uid}` (A), optional FPO `business_profiles` (G), local `opportunity_partners` (J), `work_posts` (C), `skill_courses` (K).

---

## J. Village and Ward Opportunity Partners

- **Collection / Path Name:**
  - `/opportunity_partners/{partnerId}` *(represents authorized local centers/facilitators at block, village, or urban ward level)*
  - `/partner_service_requests/{reqId}` *(citizen/farmer/youth intake requests handled locally)*
- **Document Structure:** Links a verified `userId` to a specific `directory_slots` seat (no overlapping active seats in same ward/village without Admin approval). Tracks services offered (job help, business onboarding, farmer listing help, skill guidance, civic grievance help) — **purely service-fee/assignment based, ZERO recruitment MLM trees.**
- **Required Fields:**
  - `opportunity_partners`: `id`, `userId`, `centerCode` (unique, e.g., `VN-OC-MP-BPL-012`), `centerName` (`<=180`), `centerType` (`village_center | ward_center | block_hub`), `geoLevel` (`block | village_ward`), `countryId`, `stateId`, `districtId`, `geoScopeKey`, `servicesOffered` (`string[] <=15`), `status` (`pending | active | suspended | closed`), `createdAt`, `updatedAt`.
  - `partner_service_requests`: `id`, `partnerId`, `partnerUid`, `requesterUid`, `serviceType` (`media_tip | business_onboarding | farmer_listing | skill_guidance | freelance_help | civic_issue`), `summary` (`<=1500`), `status` (`new | in_progress | completed | escalated | closed`), `createdAt`, `updatedAt`.
- **Optional Fields:**
  - `opportunity_partners`: `directorySlotId`, `blockId`, `villageId`, `wardId`, `publicAddress`, `operatingHours`, `supervisorUid`, `completedRequestsCount` (server-only), `approvedByUid`, `approvedAt`.
  - `partner_service_requests`: `resolutionNote`, `relatedEntityId`, `completedAt`.
- **Data Types:** Strings, integer counts, bounded `string[]`, `Timestamp`, enums.
- **Document Ownership:** `opportunity_partners` governed by Admin (`userId` operates); `partner_service_requests` co-owned by `requesterUid` & `partnerUid`.
- **Read Permissions:** Active `opportunity_partners` directory is public (zero private PII); `partner_service_requests` strictly `requesterUid`, `partnerUid`, scoped regional Editor/Admin.
- **Write Permissions:** `opportunity_partners` **Admin/Server API only** (prevents unauthorized self-appointment). `partner_service_requests`: active user creates; `partnerUid` / Admin updates status.
- **Index Requirements:**
  - `opportunity_partners`: `(status ASC, stateId ASC, districtId ASC, centerType ASC)`, `(geoScopeKey ASC, status ASC)`, `(userId ASC)`
  - `partner_service_requests`: `(partnerUid ASC, status ASC, createdAt DESC)`, `(requesterUid ASC, createdAt DESC)`
- **Relationships:** Links `users/{uid}` (A), `directory_slots`, `business_profiles` (G), `farmer_profiles` (I), `civic_issues`, `earning_ledgers` (L — strictly verified service fees only).

---

## K. Courses and Training Progress

- **Collection / Path Names:**
  - `/skill_courses/{courseId}`
  - `/skill_courses/{courseId}/modules/{moduleId}` *(1-level subcollection; ordered curriculum)*
  - `/skill_enrollments/{courseId}_{userId}` *(deterministic ID prevents duplicate enrollment)*
  - `/skill_certificates/{certId}` *(immutable verifiable credential issued strictly server-side)*
- **Document Structure:** Course catalog public; full module media protected under `/media/courses/protected/{courseId}/`; enrollment tracks bounded `completedModuleIds[] <= 100` & quiz score; certificate holds unique `certificateCode` & hash without exposing user email/phone.
- **Required Fields:**
  - `skill_courses`: `id`, `slug`, `title` (`<=200`), `summary` (`<=1000`), `category` (`journalism | digital_skills | business | freelancing | agriculture | civic_leadership`), `instructorUid`, `level` (`beginner | intermediate | advanced`), `language` (`hi | en | bilingual`), `isFree` (bool), `pricePaise` (int `>=0`), `modulesCount` (int), `status` (`draft | in_review | published | archived`), `createdAt`, `updatedAt`.
  - `modules`: `id`, `orderIndex` (int), `title` (`<=180`), `contentType` (`video | article | pdf | quiz`), `durationMinutes` (int), `isPreviewFree` (bool).
  - `skill_enrollments`: `id`, `courseId`, `userId`, `status` (`active | completed | revoked`), `completedModuleIds` (`string[] <=100`), `progressPercent` (int `0..100`), `enrolledAt`, `updatedAt`.
  - `skill_certificates`: `id`, `certificateCode` (unique), `courseId`, `courseTitle`, `userId`, `learnerName`, `verificationHash`, `status` (`valid | revoked`), `issuedAt`, `issuedBy`.
- **Optional Fields:** `thumbnailPath`, `disclaimerText` (no guaranteed-income promises), `publishedAt`, `storagePath`, `bodyMarkdown`, `quizSchema`, `paymentRecordId`, `assessmentScore`, `completedAt`, `pdfStoragePath`, `expiresAt`.
- **Data Types:** Strings, integers, booleans, bounded `string[]`, `Timestamp`, enums.
- **Document Ownership:** Course managed by `instructorUid`/Admin; Enrollment owned by `userId`; Certificate issued strictly by Server/Admin SDK.
- **Read Permissions:** Published courses & preview modules public; paid modules gated to enrolled users (`exists(skill_enrollments/{courseId}_{uid})`) / Instructor / Admin; Enrollments: Owner & Admin; Certificates: public **verification API only** (minimal `{valid, learnerName, courseTitle, issuedAt, status}` — zero PII leak!).
- **Write Permissions:** Courses/modules: Admin/approved Instructor API. Enrollments & Certificates: **Server/Admin SDK only** (validates payment/completion/quiz server-side).
- **Index Requirements:**
  - `skill_courses`: `(status ASC, category ASC, publishedAt DESC)`, `(instructorUid ASC, status ASC)`
  - `skill_enrollments`: `(userId ASC, status ASC, enrolledAt DESC)`, `(courseId ASC, status ASC)`
  - `skill_certificates`: `(certificateCode ASC)`, `(userId ASC, issuedAt DESC)`
- **Relationships:** Links `users` (A), `skill_profiles` (B), `payment_records` (L), `performance_point_transactions` (N — `training_completed_verified`).

---

## L. Payment and Earnings Ledger *(STRICTLY SEPARATED FROM POINTS & TRUST)*

- **Collection / Path Names:**
  - `/earning_wallets/{userId}` *(1:1 materialized integer-paise balance)*
  - `/earning_ledgers/{entryId}` *(append-only earnings journal — NEVER recruitment/MLM!)*
  - `/payment_records/{paymentId}` *(gateway money-in / settlement money-out receipts)*
  - `/payout_requests/{payoutId}` *(user withdrawal workflow)*
  - `/tax_invoices/{invoiceId}` *(immutable GST/TDS invoice metadata)*
  - `/ledger_tx_locks/{idempotencyKey}` *(transaction idempotency lock)*
- **Document Structure:** All amounts strictly integer **paise** (`>0` on ledger entry, directional via `entryType`). `earning_ledgers` enforces a strict non-recruitment `sourceType` allowlist.
- **Required Fields:**
  - `earning_wallets`: `userId`, `currency` (`'INR'`), `availableBalancePaise`, `pendingBalancePaise`, `escrowHeldPaise`, `totalEarnedPaise`, `totalWithdrawnPaise`, `version` (int), `updatedAt`.
  - `earning_ledgers`: `id`, `userId`, `entryType` (`credit | debit | hold | release | reversal`), `amountPaise` (int `>0`), `sourceType` (`freelance_milestone | ad_campaign_sale | editorial_assignment_fee | course_instructor_share | verified_service_fee | payout_debit | adjustment_reversal`), `sourceReferenceId`, `idempotencyKey`, `description`, `createdBy`, `createdAt`.
  - `payment_records`: `id`, `payerUid`, `purpose` (`freelance_escrow | vigyapan_ad | course_purchase | business_feature | payout_settlement`), `referenceId`, `amountPaise`, `gstPaise`, `tdsPaise`, `netPaise`, `gatewayProvider`, `gatewayOrderId`, `status` (`initiated | authorized | captured | failed | refunded | settled`), `idempotencyKey`, `createdAt`, `updatedAt`.
  - `payout_requests`: `id`, `userId`, `amountPaise`, `tdsPaise`, `netPayablePaise`, `payoutProfileVersion`, `status` (`requested | under_review | approved | processing | paid | rejected | on_hold`), `requestedAt`.
  - `tax_invoices`: `id`, `invoiceNumber`, `partyUid`, `purpose`, `referenceId`, `subtotalPaise`, `gstPaise`, `totalPaise`, `fyCode`, `issuedAt`.
- **Optional Fields:** `reversesEntryId`, `payeeUid`, `gatewayPaymentId`, `utrReference`, `paymentRecordId`, `reviewedBy`, `processedAt`, `pdfStoragePath`, `rejectionReason`.
- **Data Types:** Integer paise/version, strings, `Timestamp`, strict enums.
- **Document Ownership:** Scoped to `userId` / `payerUid` / `partyUid` for reading; **100% Server-owned for writing.**
- **Read Permissions:** Owner (`isOwner`) or Admin/Finance Admin **only**. `ledger_tx_locks`: **zero client access**.
- **Write Permissions:** **`allow write: if false;` for ALL clients (including Admin/Super Admin client SDKs).** Writes strictly inside server-side `runTransaction()` with idempotency lock + webhook HMAC verification.
- **Index Requirements:**
  - `earning_ledgers`: `(userId ASC, createdAt DESC)`, `(userId ASC, sourceType ASC, createdAt DESC)`, `(idempotencyKey ASC)`
  - `payment_records`: `(payerUid ASC, status ASC, createdAt DESC)`, `(referenceId ASC, purpose ASC)`
  - `payout_requests`: `(status ASC, requestedAt ASC)`, `(userId ASC, requestedAt DESC)`
  - `tax_invoices`: `(partyUid ASC, issuedAt DESC)`, `(invoiceNumber ASC)`
- **Relationships:** Links `work_assignments` (E), `vigyapan_campaigns`, `skill_courses` (K), `users/{uid}/private/payout_profile` (A). **Zero foreign-key link to convert points/trust into money.**

---

## M. Performance Point Rules *(Existing — Preserved Verbatim)*

- **Collection / Path Name:** `/performance_point_rules/{ruleId}` *(existing)*
- **Document Structure:** Configurable rule metadata with caps, approval gate, and effective date. *Safeguard: all existing rules remain strictly **non-monetary** (`isMonetary: false` additive flag).*
- **Required Fields:** `id`, `activity_type` (string), `activity_category` (`editorial | civic_impact | advertising | franchise | freelance | community | penalty`), `points` (number), `maximum_daily_limit` (number), `maximum_monthly_limit` (number), `approval_required` (bool), `active` (bool), `effective_from` (date-time/Timestamp), `created_by` (string), `created_at` (date-time/Timestamp).
- **Optional Fields:** `story_point_cap`, `unit_amount_inr`, `min_retention_days`, `description`, `is_configurable`, `isMonetary` *(additive: always `false`)*.
- **Data Types:** Strings, numbers, booleans, date-time/Timestamp, enums.
- **Document Ownership:** System / Super Admin.
- **Read Permissions:** Active authenticated users (`isActiveUser()`).
- **Write Permissions:** **Server/Admin API only** (`allow write: if false;` for client).
- **Index Requirements:** *(Existing)* `(active ASC, activity_category ASC, effective_from DESC)`, `(activity_type ASC, active ASC, effective_from DESC)`.
- **Relationships:** Referenced by `performance_point_transactions` (N).

---

## N. Point Transactions *(Existing — Preserved Verbatim)*

- **Collection / Path Names:**
  - `/performance_point_transactions/{txId}` *(existing append-only ledger)*
  - `/performance_tx_locks/{lockKey}` *(existing idempotency lock)*
  - `/user_performance_summaries/{userId}` *(existing 1:1 rollup)*
- **Document Structure:** Immutable credit/reversal entry; corrections create linked reversal docs rather than mutating old records.
- **Required Fields:** `id`, `user_id`, `activity_id`, `activity_type`, `points_awarded` (number), `status` (`pending | approved | rejected | reversed`), `verification_status` (`unverified | pending_review | verified | flagged`), `transaction_reference` (unique via `performance_tx_locks`), `created_at`.
- **Optional Fields:** `approved_by`, `story_id`, `reverses_tx_id`, `rejection_reason`, `verified_at`.
- **Data Types:** Strings, numbers, date-time/Timestamp, enums.
- **Document Ownership:** Scoped to `user_id`; **server-owned write.**
- **Read Permissions:** Owner (`user_id == auth.uid`) or Admin. `performance_tx_locks`: **zero client access**.
- **Write Permissions:** **Server/Admin SDK only** (`allow write: if false;` for clients).
- **Index Requirements:** *(Existing 6 indexes preserved)* — `(user_id, status, created_at DESC)`, `(user_id, activity_type, created_at DESC)`, `(status, verification_status, created_at DESC)`, `(transaction_reference, created_at DESC)`, plus summary leaderboards.
- **Relationships:** Links `users/{user_id}` (A), `performance_point_rules` (M), feeds `leaderboard_entries` (P) and `performance_disputes` (R).

---

## O. Trust Score History *(Existing — Preserved Verbatim)*

- **Collection / Path Names:**
  - `/trust_score_records/{userId}` *(existing 1:1 current 0–100 score)*
  - `/trust_score_history/{historyId}` *(existing immutable transition log)*
- **Document Structure:** 6 weighted pillars summing to 100% (`35/20/20/10/10/5`) completely independent from Performance Points and Earnings.
- **Required Fields:**
  - `trust_score_records`: `id`, `user_id`, `accuracy_score`, `source_quality_score`, `editorial_compliance_score`, `responsibility_score`, `grievance_resolution_score`, `correction_transparency_score`, `total_trust_score` (0..100), `calculated_at`.
  - `trust_score_history`: `id`, `user_id`, `previous_score`, `new_score`, `reason` (`<=500`), `created_at`.
- **Optional Fields:** `reviewed_by`, `evidence_reference` (`<=1500`), `reviewer_id`, `grievance_id`, `appeal_id`.
- **Data Types:** Strings, numbers `0..100`, date-time/Timestamp.
- **Document Ownership:** Scoped to `user_id`; **server-owned write.**
- **Read Permissions:** Owner or Admin (public badges expose band label only via summary/API).
- **Write Permissions:** **Server/Admin SDK only** (requires formal investigation + due process before adverse changes).
- **Index Requirements:** *(Existing)* `(total_trust_score DESC, calculated_at DESC)` on records; `(user_id ASC, created_at DESC)` on history.
- **Relationships:** Links `users/{user_id}` (A), `work_reviews` (F), `performance_disputes` (R), gates eligibility on `leaderboard_entries` (P).

---

## P. Leaderboards and Monthly Snapshots *(Existing — Preserved Verbatim)*

- **Collection / Path Names:**
  - `/leaderboard_periods/{periodId}` *(existing)*
  - `/leaderboard_entries/{entryId}` *(existing — deterministic ID `${periodId}_${geographical_level}_${geographical_id}_${role_category}_${user_id}`)*
- **Document Structure:** Finalized monthly/quarterly/annual snapshots become **immutable** once `status in ['closed','published','archived']`; corrections append audit log entries.
- **Required Fields:**
  - `leaderboard_periods`: `id`, `period_type` (`monthly | quarterly | annual`), `start_date`, `end_date`, `status` (`open | closed | published | archived`).
  - `leaderboard_entries`: `id`, `leaderboard_period_id`, `user_id`, `role_category` (`all | franchise | reporter | correspondent | freelancer | advertising`), `geographical_level` (`national | state | district | block | village`), `geographical_id`, `total_points`, `trust_score`, `rank`, `eligible` (bool), `calculated_at`.
- **Optional Fields:** `published_at`, `display_name_snapshot`, `tie_breaker_active_days`, `correction_note`.
- **Data Types:** Strings, numbers, booleans, date-time/Timestamp, enums.
- **Document Ownership:** System / Server generated.
- **Read Permissions:** Public read (zero PII — only display name, rank, points, trust band, geo label).
- **Write Permissions:** **Server/Admin SDK only.**
- **Index Requirements:** *(Existing)* `(period_type, status, start_date DESC)`, `(leaderboard_period_id, geographical_level, geographical_id, role_category, eligible, rank ASC)`, `(user_id, leaderboard_period_id DESC)`.
- **Relationships:** Derived from `user_performance_summaries` (N) + `trust_score_records` (O); nominates candidates for `reward_allocations` (Q).

---

## Q. Rewards *(Existing — Preserved Verbatim)*

- **Collection / Path Names:**
  - `/reward_definitions/{rewardId}` *(existing)*
  - `/reward_allocations/{allocationId}` *(existing)*
- **Document Structure:** Merit-based recognition catalog (badges, certificates, trophies, spotlight, ad credits, optional stipend subject to budget cap & manual approval — NEVER auto-distributed!).
- **Required Fields:**
  - `reward_definitions`: `id`, `reward_name`, `reward_type` (`cash_stipend | ad_credit | verified_badge | certificate | homepage_spotlight | trophy`), `reward_description`, `eligibility_rules` (map), `active` (bool).
  - `reward_allocations`: `id`, `user_id`, `reward_id`, `leaderboard_period_id`, `status` (`pending | approved | awarded | on_hold | rejected`).
- **Optional Fields:** `approved_by`, `awarded_at`, `budget_month`, `payment_record_id` *(linked ONLY if an approved non-recruitment cash stipend/honorarium is disbursed via L!)*, `certificate_id`, `disqualification_reason`.
- **Data Types:** Strings, booleans, maps, date-time/Timestamp, enums.
- **Document Ownership:** System definitions; allocations scoped to `user_id`.
- **Read Permissions:** `reward_definitions`: Public read. `reward_allocations`: Owner or Admin (public showcase exposes winner name/badge only via API).
- **Write Permissions:** **Server/Admin SDK only** (blocks self-approval!).
- **Index Requirements:** *(Existing)* `(active, reward_type)`, `(leaderboard_period_id, status, awarded_at DESC)`, `(user_id, leaderboard_period_id DESC)`.
- **Relationships:** Links `leaderboard_periods` (P), `users` (A), optionally `payment_records` (L).

---

## R. Disputes and Complaints

- **Collection / Path Names:**
  - `/performance_disputes/{disputeId}` *(existing — preserved verbatim for point transaction disputes)*
  - `/platform_disputes/{disputeId}` *(additive — unified disputes & grievances across Freelance assignments, Businesses, Farmers, Payments, Content/Trust, and Opportunity Partners)*
- **Document Structure:** Formal state machine (`open → investigating → awaiting_response → resolved_* | rejected | withdrawn`) preventing unilateral penalties.
- **Required Fields:**
  - `performance_disputes` *(existing)*: `id`, `user_id`, `transaction_id`, `dispute_reason`, `status`, `created_at`.
  - `platform_disputes` *(additive)*: `id`, `domain` (`freelance_assignment | payment | business | farmer_listing | skill_course | trust_grievance | partner_service | content_report`), `referenceId`, `raisedByUid`, `reason` (`<=3000`), `status` (`open | investigating | awaiting_response | resolved_complainant | resolved_respondent | split_settlement | rejected | withdrawn`), `priority` (`low | normal | high | urgent`), `createdAt`, `updatedAt`.
- **Optional Fields:** `respondentUid`, `evidenceStoragePaths[] <= 10`, `responseText`, `resolutionNote`, `resolvedByUid`, `resolvedAt`, `linkedReversalLedgerId`, `slaDueAt`.
- **Data Types:** Strings, bounded `string[]`, `Timestamp`, enums.
- **Document Ownership:** `raisedByUid` (+ `respondentUid` read/respond).
- **Read Permissions:** Parties (`raisedByUid`, `respondentUid`) and assigned Mediator/Admin **only**.
- **Write Permissions:** Active user creates (`status: 'open'`, `raisedByUid == auth.uid`). Resolution, reversals, and SLA changes: **Server/Admin SDK only** (blocks self-resolution!).
- **Index Requirements:**
  - `performance_disputes`: *(existing 3 preserved)*.
  - `platform_disputes`: `(status ASC, priority ASC, createdAt ASC)`, `(raisedByUid ASC, createdAt DESC)`, `(respondentUid ASC, status ASC, createdAt DESC)`, `(domain ASC, referenceId ASC)`.
- **Relationships:** Links `users` (A), `work_assignments` (E), `business_profiles` (G), `produce_listings` (I), `payment_records` (L), `trust_score_history` (O).

---

## S. Notifications

- **Collection / Path Name:** `/notifications/{notificationId}` *(existing — preserved verbatim + additive optional `category` & `metadata`)*
- **Document Structure:** Compact inbox docs targeted to single `targetUserId`, role bucket (`targetRole`), or `'all'` broadcast.
- **Required Fields:** `id`, `title` (`<=180`), `message` (`<=1000`), `type` (string), `target` (`user | role | all`), `isRead` (bool), `createdAt`.
- **Optional Fields:** `targetUserId`, `targetRole`, `category` (`media | freelance | business | farmer | partner | skills | finance | trust | system`), `linkUrl`, `articleId`, `referenceId`, `expiresAt`, `channelsSent[] <= 4` (`in_app | email | push`).
- **Data Types:** Strings, booleans, bounded `string[]`, `Timestamp`.
- **Document Ownership:** Targeted user (`targetUserId`) for read/mark-read; System/Admin for creation.
- **Read Permissions:** Target user (`targetUserId == auth.uid`), matching `'all'`, or Admin.
- **Write Permissions:** Create/delete: Admin/Server only. Target user updates **`isRead` only**.
- **Index Requirements:** *(Missing in live repo — added in plan!)* `(targetUserId ASC, isRead ASC, createdAt DESC)`, `(targetRole ASC, isRead ASC, createdAt DESC)`.
- **Relationships:** Triggered by events across **all** entities A–R.

---

## T. Administrative Audit Logs

- **Collection / Path Names:**
  - `/activity_logs/{logId}` *(existing canonical portal staff audit log; `/activityLogs` alias deprecated read-only)*
  - `/performance_audit_logs/{logId}` *(existing immutable performance/trust/reward audit log)*
  - `/system_audit_logs/{logId}` *(additive — cross-domain immutable audit log for role changes, KYC reviews, financial adjustments, payouts, certificate issuance, dispute rulings, and migration batches)*
- **Document Structure:** Strictly append-only snapshot storing `actorId`, `action`, `domain`, `targetCollection`, `targetId`, redacted `oldValue`/`newValue` diffs (NEVER raw passwords, tokens, full Aadhaar/PAN, or bank account numbers!).
- **Required Fields:**
  - `system_audit_logs`: `id`, `actorUid`, `actorRole`, `action` (`<=100`), `domain` (`auth_role | kyc | finance | payout | freelance | business | farmer | partner | skills | directory | vigyapan | security | migration`), `targetCollection`, `targetId`, `severity` (`info | warning | critical`), `timestamp`.
- **Optional Fields:** `affectedUserId`, `oldValueRedacted` (map), `newValueRedacted` (map), `reason` (`<=1000`), `requestId`, `migrationBatchId`.
- **Data Types:** Strings, redacted maps, `Timestamp`, enums.
- **Document Ownership:** System-owned immutable record.
- **Read Permissions:** `super_admin` (all); `admin` (scoped non-security logs); affected user only for designated transparency logs (`performance_audit_logs`).
- **Write Permissions:** **`allow create, update, delete: if false;` for ALL clients (Server/Admin SDK create only; zero update or delete ever — even by Super Admin!).**
- **Index Requirements:**
  - `activity_logs`: `(userId ASC, createdAt DESC)`
  - `performance_audit_logs`: *(existing 3 preserved)*
  - `system_audit_logs`: `(domain ASC, timestamp DESC)`, `(actorUid ASC, timestamp DESC)`, `(affectedUserId ASC, timestamp DESC)`, `(targetId ASC, timestamp DESC)`
- **Relationships:** Observes and records privileged mutations across **all** entities A–S.
