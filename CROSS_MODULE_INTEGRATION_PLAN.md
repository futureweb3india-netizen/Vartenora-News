# CROSS-MODULE INTEGRATION PLAN — End-to-End Platform Workflows

> **Phase:** Phase 1 — Planning Only (No code or DB modified)  
> **Goal:** Define exact interaction contracts connecting News, Freelance, Business, Farmer, Village/Ward, Skills, Vigyapan, Reputation, Notifications, Disputes, and Finance — while keeping **Points, Trust, Earnings, and Payments strictly isolated**.

---

## 1. Shared Platform Spine (Common Building Blocks)

Every module plugs into **6 shared platform primitives** instead of reinventing its own:

1. **Identity & Roles:** Firebase UID + `/user_roles/{uid}_{roleKey}` (`server/authorizationEngine.ts`).
2. **Geography:** Canonical `GeoRef` (`IN → State → District → Block → Village/Ward`).
3. **Notification Bus:** Unified `/notifications` collection + optional email via Resend.
4. **Verification & Trust Signals:** Separate `verificationStatus` flags per entity + `trust_score_records` (`trustScoreEngine`).
5. **Immutable Audit Trail:** Module-specific append-only logs (`authz`, `performance`, `earnings`, `ecosystem`) + `system_audit_logs`.
6. **Unified Dispute & Appeal Desk:** Single escalation model spanning Work, Business, Farmer, Vigyapan, Performance, and Rewards (with complainant-only appeals and admin-only decisions).

---

## 2. Four-Way Metric & Ledger Isolation Contract

| Ledger / Metric | Authoritative Store | Updated By | Visible To | Explicitly NEVER Mixed With |
| :--- | :--- | :--- | :--- | :--- |
| **Performance Points** | `performance_point_transactions`, `user_performance_summaries` | Editorial & contribution rules (`pointsEngine`) | Self, Leaderboards (opt-in summary), Admins | Cash balance, GST, commissions, payout eligibility |
| **Trust Score** | `trust_score_records`, `trust_score_history` | Verified completions, editorial review, upheld disputes (`trustScoreEngine`) | Public badge tier (high-level), Self dashboard, Authorized reviewers | Cash balance, raw points, sole hiring filter |
| **Actual Earnings Ledger** | `earning_ledgers`, `earnings_records` (integer paise) | Completed accepted work / verified Vigyapan commission (`earningsLedgerEngine`) | Self (`GET /api/earnings/my`), `finance_operator`, `national_admin` | Points, trust score, unverified referrals |
| **Payment & Tax Records** | `payment_records`, `payout_requests`, `tax_invoices` | Finance settlement workflow (append-only, dual-control) | Self (own records), `finance_operator`, `national_admin` | Client-side mutations, raw card/CVV/UPI PIN |

---

## 3. Core Cross-Module Integration Workflows

### Workflow A: Newsroom → Freelance Marketplace → Vigyapan → Earnings
1. **Trigger:** A district bureau/editor (`assignments`) needs video editing or documentary photography beyond staff capacity.
2. **Action:** Editor creates a linked `freelance_gigs` work order referencing `sourceAssignmentId` (stays strictly separated from unpaid editorial tips).
3. **Execution:** Freelancer applies → assigned → uploads deliverable → editor accepts → work moves `ACCEPTED → COMPLETED`.
4. **Cross-Module Effects:**
   - **Reputation Passport:** Appends verified completion badge (category + month, zero contract amount leaked).
   - **Trust Score:** Emits positive reliability event (bounded, anti-gaming capped).
   - **Earnings Ledger:** Creates append-only `earnings_record` in integer paise (`gross`, `platformFeeBps`, `netPayablePaise`).
   - **Notification Center:** Sends assignment/acceptance/settlement alerts to both parties.
   - **Zero Points Double-Count:** Paid freelance work never automatically inflates editorial reporter leaderboard points unless explicitly configured by an independent rule.

### Workflow B: Local Business Growth → Vigyapan → Freelance → Search
1. **Trigger:** Business owner registers `business_profiles` entry + products/services in `EcosystemHubPage`.
2. **Verification:** `state_team` or `national_admin` verifies (`business:verify`; self-verification hard-blocked).
3. **Growth Loop:**
   - Verified business immediately appears in **Smart Search** (`/api/ecosystem/search`).
   - Business can click **"Promote via Vigyapan"** → pre-fills `VigyapanCampaign` with business title, `GeoRef`, image, and CTA (existing 3-tier Vigyapan engine).
   - Business can click **"Hire Local Specialist"** → pre-fills `freelance_gigs` draft (e.g., poster design, product video, Hindi copywriting).
   - **Attribution:** Optional `linkedBusinessId` tracks verified business activity in **Opportunity Intelligence** (aggregated `sampleSize >= 5`).

### Workflow C: Farmer Digital Market → Service Requests → Local Providers / Village Partner
1. **Trigger:** `farmer_producer` publishes produce (`farmer_products`) or requests support (`farmer_service_requests`: packaging, transport, grading, photography, online marketing).
2. **Routing:** Opportunity Graph matches nearest verified `business_profiles` or `freelancer` in the same `block`/`district`, AND notifies the assigned `village_opportunity_partner` (if present).
3. **Safeguard:** Mandi price widget explicitly shows source, timestamp, and *"informational reference only — verify local mandi rate before sale"* disclaimer.
4. **Completion:** When a service request converts to a paid service order, it uses the existing **Freelance Marketplace** lifecycle + **Earnings Ledger** (no parallel payment engine!).

### Workflow D: Skills Academy → Certificates → Reputation Passport → Opportunity Graph
1. **Trigger:** Any `public_user` enrolls in a `skill_courses` module (`POST /api/ecosystem/courses/:courseId/enroll`).
2. **Completion:** Server tracks module completion (`progressPercent`, guarded against empty modules), issues immutable `VRT-SKL-XXXXXXXX` certificate on 100%.
3. **Cross-Module Effects:**
   - **Public Verification:** Anyone can verify via `GET /api/ecosystem/certificates/verify/:code` (minimal PII: holder display name, course title, issuer, date).
   - **Reputation Passport:** Certificate auto-links as a verified skill credential (`CERTIFIED`).
   - **Opportunity Graph:** Grants `HAS_SKILL` certified weight for relevant matching work listings (without promising placement).

### Workflow E: Village / Ward Opportunity Center → Directory → Civic News & Local Commerce
1. **Trigger:** Citizen or trader visits a `village_opportunity_partner` / `ward_coordinator` center.
2. **Facilitated Actions (With User Consent):**
   - Submit civic issue tip → routes to `civic_issues` / local `reporter` editorial queue (human editor verifies before publishing news!).
   - Draft local Vigyapan ad → routes to Vigyapan approval queue (never auto-published by partner).
   - Register local business/farmer profile → enters verification queue.
3. **Transparency Rule:** Partner earns service/facilitation fees only for verified completed deliverables or approved ad sales — **never** for signing up users or building a downline.

### Workflow F: Unified Dispute, Fraud Signal & Appeal Loop
1. **Trigger:** Any user files a dispute (Work, Business, Farmer, Vigyapan, Performance, Rewards) OR AI Fraud Evaluator raises a review flag.
2. **Freeze:** Affected record (`earnings_records`, `freelance_gigs`, or `vigyapan_campaigns`) enters `disputed` / `held` state — blocking premature payout or public badge promotion.
3. **Human Decision:** Authorized reviewer (`admin` / `national_admin` / `editor` per domain) reviews evidence and records reasoned decision.
4. **Appeal:** Complainant alone may submit **one** structured appeal (`POST /api/ecosystem/disputes/:id/appeal` or `/api/trust/appeals`).
5. **Post-Resolution:** Reverses/restores prior status atomically, logs immutable audit entry, and notifies both parties.

### Workflow G: AI Newsroom Editorial Pipeline
1. **Draft Input:** Reporter pastes raw notes, field bullets, Hindi/English draft, or transcript.
2. **Assist (`POST /api/ecosystem/newsroom-assist` → planned Gemini proxy):** Returns clearly labeled `aiSuggestion` blocks (headline options, summary, grammar fix, translation, duplicate check, unverified-claim warnings).
3. **Hard Editorial Gate:** Draft **always** remains `status: 'draft' | 'pending_review'` with `requiresHumanApproval: true`. AI can **never** flip `status: 'published'`.
4. **Attribution & Corrections:** Original reporter byline, source metadata, and revision history are preserved permanently; sponsored/paid content always carries `isSponsored: true` disclosure.

---

## 4. Internal Domain Event Catalog (Decoupled Integration)

To keep engines decoupled (avoiding circular imports), Phase 4+ introduces a lightweight typed internal event bus (`server/domainEvents.ts`) that writes notifications, intelligence counters, and audit entries cleanly:

| Event Name | Emitted By | Consumers |
| :--- | :--- | :--- |
| `auth.role.changed` | `authorizationEngine` | Claims sync, Audit log, Notification Center |
| `news.article.published` | Editorial flow | Smart Search index, Sitemap, Follower alerts, Opportunity Intelligence (if geo-tagged) |
| `vigyapan.campaign.status_changed` | Vigyapan API | Live slot cache, Owner notification, Earnings ledger (on approved ad commission) |
| `marketplace.work.completed` | `marketplaceEngine` | Earnings ledger draft, Reputation Passport, Trust signal, Notification Center |
| `earnings.settlement.paid` | `earningsLedgerEngine` | Tax invoice metadata, User notification |
| `ecosystem.business.verified` | `ecosystemEngine` | Smart Search index, Opportunity Graph, Owner notification |
| `ecosystem.certificate.issued` | `ecosystemEngine` | Reputation Passport, Opportunity Graph (`HAS_SKILL`), Notification Center |
| `ecosystem.dispute.updated` | `ecosystemEngine` / `marketplace` / `trust` | Record freeze/unfreeze, Audit log, Complainant/respondent notifications |
| `fraud.signal.flagged` | Planned Fraud Evaluator | Human moderation queue (never direct account ban) |

---

## 5. Failure Handling & Idempotency Rules

- Every financial or status-changing cross-module trigger carries a deterministic **idempotency key** (e.g., `earn_work_{workId}`, `vig_comm_{campaignId}`, `cert_{courseId}_{uid}`).
- Duplicate event delivery is a **no-op** (locked via `ledger_tx_locks` / `performance_tx_locks`).
- Notification or analytics failures **never** roll back the primary business transaction — they retry asynchronously via idempotent outbox queue in Phase 6+.
