# FIREBASE INDEX PLAN (Cloud Firestore)

> **Status:** Planning Only — **NO live `firestore.indexes.json` changes or deployments performed.**  
> **Strategy:** Keep all **22 existing indexes** verbatim; add missing core portal indexes + indexes paired 1-to-1 with real query patterns for Entities A–T.

---

## 1. Existing Composite Indexes (22 — Preserved Verbatim)

Already defined in `firestore.indexes.json` (do **not** remove):
- `performance_point_rules` (2 indexes)
- `performance_point_transactions` (4 indexes)
- `user_performance_summaries` (2 indexes)
- `trust_score_records` (1 index)
- `trust_score_history` (1 index)
- `leaderboard_periods` (1 index)
- `leaderboard_entries` (2 indexes)
- `reward_definitions` (1 index)
- `reward_allocations` (2 indexes)
- `performance_disputes` (3 indexes)
- `performance_audit_logs` (3 indexes)

---

## 2. Priority 1 — Missing Core Portal Indexes (Fixes Live Query Gaps)

| Collection | Index Fields (Order) | Query Pattern Served |
| :--- | :--- | :--- |
| `news` | `status ASC`, `publishedAt DESC` | Homepage latest published feed |
| `news` | `status ASC`, `categoryId ASC`, `publishedAt DESC` | Category news feed |
| `news` | `status ASC`, `stateId ASC`, `districtId ASC`, `publishedAt DESC` | Hyperlocal state/district news search |
| `news` | `authorId ASC`, `createdAt DESC` | Reporter dashboard "My Stories" |
| `users` | `role ASC`, `status ASC` | Admin staff directory |
| `users` | `assignedStateId ASC`, `assignedDistrictId ASC`, `role ASC` | Regional staff lookup |
| `comments` | `articleId ASC`, `status ASC`, `createdAt DESC` | Approved comments per article |
| `notifications` | `targetUserId ASC`, `isRead ASC`, `createdAt DESC` | **Fixes existing live query failure** (unread inbox) |
| `notifications` | `targetRole ASC`, `isRead ASC`, `createdAt DESC` | Role-targeted unread alerts |
| `assignments` | `assignedToUserId ASC`, `status ASC`, `updatedAt DESC` | Reporter active beats |
| `advertisements` | `status ASC`, `placement ASC` | Live legacy ad slots |
| `activity_logs` | `userId ASC`, `createdAt DESC` | Admin per-user audit history |

---

## 3. Priority 2 — Entities A–T Additive Composite Indexes

| Entity | Collection | Composite Index Fields | Query Pattern Served |
| :---: | :--- | :--- | :--- |
| **A** | `user_roles` | `userId ASC, status ASC` | Active roles for signed-in user |
| **A** | `user_roles` | `roleKey ASC, status ASC, stateId ASC, districtId ASC` | Regional partner/role directory |
| **B** | `skill_profiles` | `visibility ASC, availability ASC, stateId ASC, districtId ASC` | Local talent discovery |
| **B** | `skill_profiles` | `skills CONTAINS, visibility ASC, avgRating DESC` | Skill-based freelancer search |
| **B** | `portfolio_items` | `userId ASC, status ASC, createdAt DESC` | User portfolio gallery |
| **B** | `portfolio_items` | `category ASC, status ASC, publishedAt DESC` | Featured showcase by category |
| **C** | `work_posts` | `status ASC, category ASC, createdAt DESC` | Open gigs by category |
| **C** | `work_posts` | `status ASC, stateId ASC, districtId ASC, createdAt DESC` | Local work board |
| **C** | `work_posts` | `status ASC, geoScopeKey ASC, createdAt DESC` | Exact block/village/ward work feed |
| **C** | `work_posts` | `clientUid ASC, status ASC, createdAt DESC` | Client posted jobs |
| **D** | `work_applications` | `postId ASC, status ASC, createdAt DESC` | Client reviewing applicants |
| **D** | `work_applications` | `applicantUid ASC, status ASC, createdAt DESC` | Freelancer "My Applications" |
| **D** | `work_applications` | `clientUid ASC, status ASC, createdAt DESC` | Client inbox across all posts |
| **E** | `work_assignments` | `clientUid ASC, status ASC, createdAt DESC` | Client active contracts |
| **E** | `work_assignments` | `workerUid ASC, status ASC, createdAt DESC` | Worker active assignments |
| **E** | `work_assignments` | `status ASC, stateId ASC, createdAt DESC` | Admin monitoring regional assignments |
| **F** | `work_deliverables` | `assignmentId ASC, versionNumber DESC` | Latest deliverable versions |
| **F** | `work_reviews` | `revieweeUid ASC, status ASC, createdAt DESC` | Public verified reviews for profile |
| **G** | `business_profiles` | `status ASC, verificationStatus ASC, stateId ASC, districtId ASC, avgRating DESC` | Verified local business directory |
| **G** | `business_profiles` | `businessType ASC, status ASC, stateId ASC` | Filter by MSME/FPO/NGO/Startup |
| **G** | `business_profiles` | `geoScopeKey ASC, status ASC, category ASC` | Block/ward business lookup |
| **G** | `business_verification_requests` | `status ASC, createdAt ASC` | Admin verification FIFO queue |
| **H** | `business_offerings` | `status ASC, offeringType ASC, stateId ASC, districtId ASC, createdAt DESC` | Regional products/services catalog |
| **H** | `business_offerings` | `businessId ASC, status ASC, createdAt DESC` | Business storefront page |
| **H** | `business_offerings` | `category ASC, status ASC, pricePaise ASC` | Price-sorted category browse |
| **I** | `farmer_profiles` | `status ASC, producerType ASC, stateId ASC, districtId ASC` | State/district farmer & FPO directory |
| **I** | `produce_listings` | `status ASC, category ASC, stateId ASC, districtId ASC, createdAt DESC` | Fresh regional produce marketplace |
| **I** | `produce_listings` | `producerUid ASC, status ASC, createdAt DESC` | Farmer "My Listings" |
| **J** | `opportunity_partners` | `status ASC, stateId ASC, districtId ASC, centerType ASC` | Find local village/ward center |
| **J** | `partner_service_requests` | `partnerUid ASC, status ASC, createdAt DESC` | Partner active request queue |
| **J** | `partner_service_requests` | `requesterUid ASC, createdAt DESC` | Citizen request tracker |
| **K** | `skill_courses` | `status ASC, category ASC, publishedAt DESC` | Published course catalog |
| **K** | `skill_enrollments` | `userId ASC, status ASC, enrolledAt DESC` | Learner "My Courses" |
| **K** | `skill_certificates` | `certificateCode ASC` | Public authenticity verification lookup |
| **K** | `skill_certificates` | `userId ASC, issuedAt DESC` | User certificate wallet |
| **L** | `earning_ledgers` | `userId ASC, createdAt DESC` | User earnings statement |
| **L** | `earning_ledgers` | `userId ASC, sourceType ASC, createdAt DESC` | Filter by work/ad/course source |
| **L** | `payment_records` | `payerUid ASC, status ASC, createdAt DESC` | User payment history |
| **L** | `payment_records` | `referenceId ASC, purpose ASC` | Server webhook lookup |
| **L** | `payout_requests` | `status ASC, requestedAt ASC` | Finance Admin payout queue |
| **L** | `payout_requests` | `userId ASC, requestedAt DESC` | User withdrawal tracker |
| **L** | `tax_invoices` | `partyUid ASC, issuedAt DESC` | User GST/TDS invoice list |
| **R** | `platform_disputes` | `status ASC, priority ASC, createdAt ASC` | Admin dispute SLA queue |
| **R** | `platform_disputes` | `raisedByUid ASC, createdAt DESC` | Complainant tracker |
| **R** | `platform_disputes` | `respondentUid ASC, status ASC, createdAt DESC` | Respondent inbox |
| **T** | `system_audit_logs` | `domain ASC, timestamp DESC` | Super Admin security audit by domain |
| **T** | `system_audit_logs` | `actorUid ASC, timestamp DESC` | Actions by staff actor |
| **T** | `system_audit_logs` | `affectedUserId ASC, timestamp DESC` | Transparency trail per user |

---

## 4. Field Exemptions & Write-Quota Optimization

To prevent unnecessary Firestore index writes & storage costs on large text/map fields, add `fieldOverrides` exemptions (after Emulator validation) for:
- `news.content`, `work_posts.description`, `work_applications.coverLetter`, `work_deliverables.summary`, `skill_courses.summary`, `business_profiles.description`
- `system_audit_logs.oldValueRedacted`, `system_audit_logs.newValueRedacted`
- `performance_audit_logs.old_value`, `performance_audit_logs.new_value`

## 5. Pagination Rule
Append `orderBy(documentId())` as final tie-breaker on paginated queries using `startAfter(lastFieldValue, lastDoc.id)` and bound **every** query with `.limit(20)` (or max `50`).
