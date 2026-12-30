# FIREBASE DATA ACCESS MATRIX (RBAC + Regional ABAC)

> **Status:** Architecture Specification — **NO live rules modified.**  
> **Legend:** `✓` Allowed | `Own` Own records only | `Scope` Assigned geo region only | `Pub` Public/published only | `Party` Contract/thread participants only | `API` Via verified Express server route only | `✗` Denied

---

## 1. Roles Overview

| Role Key | Source | Notes |
| :--- | :--- | :--- |
| **Guest** | Unauthenticated | Read-only public catalog/news/directory |
| **`user`** | Existing primary role | Standard active member (may hold `freelancer`, `business_owner`, `farmer`, `learner` tracks via `/user_roles` & ownership) |
| **`partner`** | `/user_roles` (`opportunity_partner`) | Village/Ward/Block Opportunity Center operator (scoped to assigned ward/village/block) |
| **`reporter` / `correspondent`** | Existing primary roles | Field journalism + regional endorsement within assigned district/state |
| **`editor`** | Existing primary role | Editorial approval, moderation, state-level endorsements |
| **`admin`** | Existing primary role | Operational management, verifications, payouts review *(still **cannot** directly write client SDK to financial/points/audit ledgers!)* |
| **`super_admin`** | Existing primary role | Supreme governance, role grants, security settings, full audit reads |
| **Server / Admin SDK** | Verified backend | Sole writer for financial ledgers, points, trust, snapshots, certificates, and audit logs |

---

## 2. Full Entity-by-Entity Read / Write Access Matrix (Entities A–T)

| Entity & Collection(s) | Op | Guest | `user` | `partner` | `reporter`/`corr` | `editor` | `admin` | `super_admin` | Server SDK |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **A. `/users/{uid}`** | R / W | ✗ / ✗ | Own / Safe | Own / Safe | Own / Safe | Own / Safe | ✓ / ✗* | ✓ / ✓ | ✓ / ✓ |
| **A. `/users/{uid}/private/*`** *(contact, kyc, payout)* | R / W | ✗ / ✗ | Own / Own* | Own / Own* | Own / Own* | Own / Own* | ✓ / KYC* | ✓ / ✓ | ✓ / ✓ |
| **A. `/user_roles/*`** | R / W | ✗ / ✗ | Own / ✗ | Own / ✗ | Own / ✗ | Own / ✗ | ✓ / API | ✓ / API | ✓ / ✓ |
| **B. `/skill_profiles/*`, `/portfolio_items/*`** | R / W | Pub / ✗ | Pub+Own / Own | Pub+Own / Own | Pub+Own / Own | Pub+Own / Own | ✓ / Mod | ✓ / Mod | ✓ / ✓ |
| **C. `/work_posts/*`** | R / W | Pub / ✗ | Pub+Own / Own | Pub+Own / Own | Pub+Own / Own | Pub+Own / Own | ✓ / Mod | ✓ / Mod | ✓ / ✓ |
| **D. `/work_applications/*`** | R / W | ✗ / ✗ | Party / Own* | Party / Own* | Party / Own* | Party / Own* | ✓ / Mod | ✓ / Mod | ✓ / ✓ |
| **E. `/work_assignments/*` + `milestones`** | R / W | ✗ / ✗ | Party / API | Party / API | Party / API | Party / API | ✓ / API | ✓ / API | ✓ / ✓ |
| **F. `/work_deliverables/*`** | R / W | ✗ / ✗ | Party / Worker | Party / Worker | Party / Worker | Party / Worker | ✓ / API | ✓ / API | ✓ / ✓ |
| **F. `/work_reviews/*`** | R / W | Pub / ✗ | Pub / API* | Pub / API* | Pub / API* | Pub / API* | ✓ / Mod | ✓ / Mod | ✓ / ✓ |
| **G. `/business_profiles/*`** | R / W | Pub / ✗ | Pub+Own / Own* | Pub+Own / Own* | Pub+Own / Own* | Pub+Own / Own* | ✓ / Verify | ✓ / Verify | ✓ / ✓ |
| **G. `/business_verification_requests/*`** | R / W | ✗ / ✗ | Own / Create | Own / Create | Own / Create | Own / Create | ✓ / API | ✓ / API | ✓ / ✓ |
| **H. `/business_offerings/*`** | R / W | Pub / ✗ | Pub+Own / Own | Pub+Own / Own | Pub+Own / Own | Pub+Own / Own | ✓ / Mod | ✓ / Mod | ✓ / ✓ |
| **I. `/farmer_profiles/*`, `/produce_listings/*`** | R / W | Pub / ✗ | Pub+Own / Own* | Pub+Own / Own* | Pub+Own / Own* | Pub+Own / Own* | ✓ / Verify | ✓ / Verify | ✓ / ✓ |
| **J. `/opportunity_partners/*`** | R / W | Pub / ✗ | Pub / ✗ | Pub+Own / ✗ | Pub / ✗ | Pub / ✗ | ✓ / API | ✓ / API | ✓ / ✓ |
| **J. `/partner_service_requests/*`** | R / W | ✗ / ✗ | Own / Create | Scope / Update | ✗ / ✗ | Scope / Read | ✓ / ✓ | ✓ / ✓ | ✓ / ✓ |
| **K. `/skill_courses/*` (+ preview modules)** | R / W | Pub / ✗ | Pub / ✗ | Pub / ✗ | Pub / ✗ | Pub / ✗ | ✓ / ✓ | ✓ / ✓ | ✓ / ✓ |
| **K. `modules` (paid)** | R / W | ✗ / ✗ | Enrolled / ✗ | Enrolled / ✗ | Enrolled / ✗ | Enrolled / ✗ | ✓ / ✓ | ✓ / ✓ | ✓ / ✓ |
| **K. `/skill_enrollments/*`** | R / W | ✗ / ✗ | Own / ✗ | Own / ✗ | Own / ✗ | Own / ✗ | ✓ / ✗ | ✓ / ✗ | ✓ / ✓ |
| **K. `/skill_certificates/*`** | R / W | API* / ✗ | API* / ✗ | API* / ✗ | API* / ✗ | API* / ✗ | API* / ✗ | API* / ✗ | ✓ / ✓ |
| **L. `/earning_wallets/*`, `/earning_ledgers/*`** | R / W | ✗ / ✗ | Own / ✗ | Own / ✗ | Own / ✗ | Own / ✗ | ✓ / ✗ | ✓ / ✗ | ✓ / ✓ |
| **L. `/payment_records/*`, `/tax_invoices/*`** | R / W | ✗ / ✗ | Own / ✗ | Own / ✗ | Own / ✗ | Own / ✗ | ✓ / ✗ | ✓ / ✗ | ✓ / ✓ |
| **L. `/payout_requests/*`** | R / W | ✗ / ✗ | Own / API | Own / API | Own / API | Own / API | ✓ / API | ✓ / API | ✓ / ✓ |
| **L. `/ledger_tx_locks/*`** | R / W | ✗ / ✗ | ✗ / ✗ | ✗ / ✗ | ✗ / ✗ | ✗ / ✗ | ✗ / ✗ | ✗ / ✗ | ✓ / ✓ |
| **M. `/performance_point_rules/*`** | R / W | ✗ / ✗ | ✓ / ✗ | ✓ / ✗ | ✓ / ✗ | ✓ / ✗ | ✓ / API | ✓ / API | ✓ / ✓ |
| **N. `/performance_point_transactions/*`, `summaries`** | R / W | ✗ / ✗ | Own / ✗ | Own / ✗ | Own / ✗ | Own / ✗ | ✓ / ✗ | ✓ / ✗ | ✓ / ✓ |
| **O. `/trust_score_records/*`, `history`** | R / W | ✗ / ✗ | Own / ✗ | Own / ✗ | Own / ✗ | Own / ✗ | ✓ / ✗ | ✓ / ✗ | ✓ / ✓ |
| **P. `/leaderboard_periods/*`, `entries`** | R / W | Pub / ✗ | Pub / ✗ | Pub / ✗ | Pub / ✗ | Pub / ✗ | ✓ / ✗ | ✓ / ✗ | ✓ / ✓ |
| **Q. `/reward_definitions/*` / `allocations`** | R / W | Pub / ✗ | Pub+Own / ✗ | Pub+Own / ✗ | Pub+Own / ✗ | Pub+Own / ✗ | ✓ / API | ✓ / API | ✓ / ✓ |
| **R. `/performance_disputes/*`, `/platform_disputes/*`** | R / W | ✗ / ✗ | Party / Create | Party / Create | Party / Create | Party / Create | ✓ / API | ✓ / API | ✓ / ✓ |
| **S. `/notifications/*`** | R / W | ✗ / ✗ | Own / `isRead` | Own / `isRead` | Own / `isRead` | Own / `isRead` | ✓ / ✓ | ✓ / ✓ | ✓ / ✓ |
| **T. `/activity_logs/*`, `performance_audit_logs`, `system_audit_logs`** | R / W | ✗ / ✗ | ✗* / ✗ | ✗* / ✗ | ✗* / ✗ | ✗* / ✗ | Scoped / ✗ | ✓ / ✗ | ✓ / Create Only |

*\*Footnotes:*
- **Users (`Safe`):** Positive allowlist strictly permits `name`, `photoURL`, `phone`, `bio`, `designation`, `updatedAt`, `lastLoginAt` — never `role`, `status`, `assigned*`, `pressIdCode`, or `kycTier`.
- **Private KYC (`Own*`):** Owner creates & resubmits only when `status in ['rejected','none']`; Admin reviews via audited route. Never deleted.
- **Work Applications / Reviews / Business / Farmer (`Own*`):** Owners cannot self-verify badges, ratings, or payment statuses; reviews require server-confirmed completed assignment.
- **Certificates (`API*`):** Public endpoint `/api/certificates/verify/:code` returns `{ valid, learnerName, courseTitle, issuedAt, status }` ONLY (zero email/phone/UID leakage).
- **Audit Logs (`✗*`):** Users may read only their own `affected_user_id` entries in `performance_audit_logs` where policy enables transparency; **nobody** (not even `super_admin` or Server) updates or deletes audit records.

---

## 3. Core Non-Negotiable Security Invariants

1. **Zero Unfiltered Private List Queries:** Firestore rules enforce ownership filters (`resource.data.userId == auth.uid`, `clientUid`, `applicantUid`, `ownerUid`) on every private collection `list`.
2. **Zero Client-Side Financial/Score Writes:** Clients (even `admin` and `super_admin` SDKs) can never directly create/modify `earning_wallets`, `earning_ledgers`, `payment_records`, `tax_invoices`, `performance_point_transactions`, `trust_score_records`, `leaderboard_entries`, `skill_certificates`, or `*_audit_logs`.
3. **Regional Containment:** Local staff/partners only act inside their assigned `stateId` / `districtId` / `blockId` / `villageId` / `wardId` unless explicitly escalated to Admin/Super Admin.
4. **Zero Suspended Account Access:** Every authenticated write and staff read requires `users/{uid}.status == 'active'`.
5. **Zero Recruitment Commissions:** Server-side `earning_ledgers` validation accepts only verified work, ad-sale, assignment, course-instructor, or service-fee enums backed by a valid reference ID.
