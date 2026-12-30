# FIREBASE COLLECTIONS & PATHS CATALOG (Cloud Firestore)

> **Status:** Planning Only — **NO collections created, renamed, overwritten, or deleted.**  
> **Database:** Existing **Cloud Firestore** instance. Shallow architecture (max **2 levels** deep).

---

## 1. Existing Collections & Paths (Preserved 100% Untouched — 29 Paths + 1 Deprecated Alias)

| # | Firestore Path | Domain | Status |
| :---: | :--- | :--- | :--- |
| 1 | `/users/{userId}` | Core Identity & Primary Role | **Preserved** *(optional additive fields only)* |
| 2 | `/news/{articleId}` | Newsroom Articles | **Preserved** *(adapter bridges UI `NewsArticle`)* |
| 3 | `/categories/{categoryId}` | News Categories | **Preserved** |
| 4 | `/subcategories/{subcategoryId}` | News Subcategories | **Preserved** |
| 5 | `/countries/{countryId}` | Geo Hierarchy L0 | **Preserved** |
| 6 | `/states/{stateId}` | Geo Hierarchy L1 | **Preserved** |
| 7 | `/districts/{districtId}` | Geo Hierarchy L2 | **Preserved** |
| 8 | `/talukas/{talukaId}` | Geo Hierarchy L3 (Block/Tehsil) | **Preserved** |
| 9 | `/cities/{cityId}` | Geo Hierarchy L3 (Urban) | **Preserved** |
| 10 | `/villages/{villageId}` | Geo Hierarchy L4 (Rural) | **Preserved** |
| 11 | `/comments/{commentId}` | Article Comments | **Preserved** *(hardened: auth required)* |
| 12 | `/notifications/{notificationId}` | Entity **S** — Notifications | **Preserved** *(additive optional metadata)* |
| 13 | `/assignments/{assignmentId}` | Legacy Editorial Beat Assignments | **Preserved** *(untouched)* |
| 14 | `/advertisements/{adId}` | Legacy Banner Ads | **Preserved** *(untouched)* |
| 15 | `/settings/{settingDoc}` | Portal Settings | **Preserved** |
| 16 | `/activity_logs/{logId}` | Entity **T** — Canonical Staff Logs | **Preserved** *(server-create only in draft)* |
| — | `/activityLogs/{logId}` | Deprecated Alias | **Read-only legacy** *(do not delete yet)* |
| 17 | `/performance_point_rules/{ruleId}` | Entity **M** — Point Rules | **Preserved verbatim** |
| 18 | `/performance_point_transactions/{txId}` | Entity **N** — Point Ledger | **Preserved verbatim** |
| 19 | `/performance_tx_locks/{lockKey}` | Entity **N** — Idempotency Lock | **Preserved verbatim** |
| 20 | `/user_performance_summaries/{userId}` | Entity **N** — 1:1 Rollup | **Preserved verbatim** |
| 21 | `/trust_score_records/{userId}` | Entity **O** — Current Trust Score | **Preserved verbatim** |
| 22 | `/trust_score_history/{historyId}` | Entity **O** — Trust History | **Preserved verbatim** |
| 23 | `/leaderboard_periods/{periodId}` | Entity **P** — Periods | **Preserved verbatim** |
| 24 | `/leaderboard_entries/{entryId}` | Entity **P** — Snapshots | **Preserved verbatim** |
| 25 | `/reward_definitions/{rewardId}` | Entity **Q** — Definitions | **Preserved verbatim** |
| 26 | `/reward_allocations/{allocationId}` | Entity **Q** — Allocations | **Preserved verbatim** |
| 27 | `/performance_disputes/{disputeId}` | Entity **R** — Point Disputes | **Preserved verbatim** |
| 28 | `/performance_audit_logs/{logId}` | Entity **T** — Perf Audit Logs | **Preserved verbatim** |
| 29 | `/performance_migrations/{migrationId}` | Migration Tracking | **Preserved verbatim** |

---

## 2. Additive New Collections & Paths (Entities A–T + Live Module Unification)

### Identity, PII Isolation & Geo Extensions (Entity A + Geo)
| Firestore Path | Entity | Doc ID Pattern | Nesting |
| :--- | :---: | :--- | :---: |
| `/users/{userId}/public/profile` | A | Literal `'profile'` | Level 2 |
| `/users/{userId}/private/contact` | A | Literal `'contact'` | Level 2 |
| `/users/{userId}/private/kyc` | A | Literal `'kyc'` | Level 2 |
| `/users/{userId}/private/payout_profile` | A | Literal `'payout_profile'` | Level 2 |
| `/user_roles/{roleAssignmentId}` | A | `${userId}_${roleKey}` | Level 1 |
| `/divisions/{divisionId}` | Geo | Slug ID | Level 1 |
| `/wards/{wardId}` | Geo | `${cityId}_ward_${num}` | Level 1 |

### Unified Existing Live Modules (Phase 3 Target)
| Firestore Path | Source Today | Doc ID Pattern | Nesting |
| :--- | :--- | :--- | :---: |
| `/directory_slots/{slotId}` | `localStorage` | `dir-*` / generated | Level 1 |
| `/vacancy_applications/{appId}` | `localStorage` | Generated ID | Level 1 |
| `/vacancy_applications/{appId}/reviews/{reviewId}` | *(new)* | Generated ID | Level 2 |
| `/vigyapan_rate_cards/{cardId}` | `localStorage` | `default_v1` / versioned | Level 1 |
| `/vigyapan_campaigns/{campaignId}` | `localStorage` | Generated ID | Level 1 |
| `/career_jobs/{jobId}` | `data/careers_ledger.json` | `job-*` | Level 1 |
| `/career_applications/{appId}` | `data/careers_ledger.json` | Generated ID | Level 1 |
| `/civic_issues/{issueId}` | `localStorage` | Generated ID | Level 1 |
| `/press_id_records/{pressId}` | Client / `localStorage` | `VN-*` hash / ID | Level 1 |
| `/portal_broadcasts/{broadcastId}` | `localStorage` | Generated ID | Level 1 |

### Separated Financial & Earnings Ledger (Entity L — 100% Server-Write Only)
| Firestore Path | Purpose | Doc ID Pattern | Nesting |
| :--- | :--- | :--- | :---: |
| `/earning_wallets/{userId}` | 1:1 monetary balance (paise) | Auth `uid` | Level 1 |
| `/earning_ledgers/{entryId}` | Append-only earned credit/debit | Generated ID | Level 1 |
| `/payment_records/{paymentId}` | Gateway money-in/out receipts | Generated ID | Level 1 |
| `/payout_requests/{payoutId}` | Withdrawal request & UTR | Generated ID | Level 1 |
| `/tax_invoices/{invoiceId}` | GST/TDS invoice metadata | Generated ID | Level 1 |
| `/ledger_tx_locks/{idempotencyKey}` | Double-spend / replay lock | Hash/key | Level 1 |

### Integrated Network Domain Hubs (Entities B–K, R, T)
| Firestore Path | Entity | Doc ID Pattern | Nesting |
| :--- | :---: | :--- | :---: |
| `/skill_profiles/{userId}` | B | Auth `uid` | Level 1 |
| `/portfolio_items/{itemId}` | B | Generated ID | Level 1 |
| `/work_posts/{postId}` | C | Generated ID | Level 1 |
| `/work_applications/{appId}` | D | `${postId}_${applicantUid}` | Level 1 |
| `/work_assignments/{assignmentId}` | E | Generated ID | Level 1 |
| `/work_assignments/{assignmentId}/milestones/{milestoneId}` | E | `ms_${orderIndex}` | Level 2 |
| `/work_deliverables/{deliverableId}` | F | Generated ID | Level 1 |
| `/work_reviews/{reviewId}` | F | `${assignmentId}_${reviewerUid}` | Level 1 |
| `/business_profiles/{bizId}` | G | Generated ID | Level 1 |
| `/business_verification_requests/{reqId}` | G | Generated ID | Level 1 |
| `/business_offerings/{offeringId}` | H | Generated ID | Level 1 |
| `/farmer_profiles/{userId}` | I | Auth `uid` | Level 1 |
| `/produce_listings/{listingId}` | I | Generated ID | Level 1 |
| `/opportunity_partners/{partnerId}` | J | Generated ID | Level 1 |
| `/partner_service_requests/{reqId}` | J | Generated ID | Level 1 |
| `/skill_courses/{courseId}` | K | Generated ID | Level 1 |
| `/skill_courses/{courseId}/modules/{moduleId}` | K | `mod_${orderIndex}` | Level 2 |
| `/skill_enrollments/{enrollmentId}` | K | `${courseId}_${userId}` | Level 1 |
| `/skill_certificates/{certId}` | K | Generated ID + unique `certificateCode` | Level 1 |
| `/platform_disputes/{disputeId}` | R | Generated ID | Level 1 |
| `/system_audit_logs/{logId}` | T | Generated ID | Level 1 |

---

## 3. High-Level Entity Relationship Map

```text
users/{uid} (Single Auth Anchor)
 ├── 1:N ── user_roles (multi-role + regional scope)
 ├── 1:1 ── users/{uid}/public/profile & private/{contact|kyc|payout_profile}
 ├── 1:1 ── skill_profiles ── 1:N ── portfolio_items
 ├── 1:1 ── farmer_profiles ── 1:N ── produce_listings
 ├── 1:N ── business_profiles ── 1:N ── business_offerings
 │               └── 1:N ── business_verification_requests
 ├── 1:N ── opportunity_partners ── 1:N ── partner_service_requests
 ├── 1:N ── work_posts ── 1:N ── work_applications ── 1:1 ── work_assignments
 │                                                              ├── 1:N ── milestones
 │                                                              ├── 1:N ── work_deliverables
 │                                                              └── 1:2 ── work_reviews
 ├── 1:N ── skill_enrollments ──> skill_courses ── 1:N ── modules
 │               └── 0:1 ── skill_certificates (server-issued)
 ├── 1:1 ── earning_wallets  (SEPARATE: monetary INR paise)
 │          earning_ledgers ── payment_records ── payout_requests / tax_invoices
 ├── 1:1 ── user_performance_summaries  (SEPARATE: non-cash points)
 │          performance_point_transactions ──> performance_point_rules
 ├── 1:1 ── trust_score_records  (SEPARATE: 0-100 credibility)
 │          trust_score_history
 ├── 1:N ── leaderboard_entries ──> leaderboard_periods ──> reward_allocations
 ├── 1:N ── platform_disputes / performance_disputes
 ├── 1:N ── notifications
 └── 1:N ── system_audit_logs / activity_logs / performance_audit_logs
```

---

## 4. Nesting & Duplication Guardrails
- **Maximum depth = 2 levels** (`/{collection}/{id}/{subcollection}/{subId}`). Never nest 3+ levels deep.
- **Zero uncontrolled duplication:** Denormalize **at most 2–3 immutable/display fields** (`displayName`, `businessNameSnapshot`, `clientUid` for rules security). Never copy full profiles or arrays across documents.
- **No Realtime Database paths:** Everything resides in Cloud Firestore + Firebase Storage (`media/*` and `private/*`).
