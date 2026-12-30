# MULTI-ROLE PERMISSION MATRIX & CUSTOM CLAIMS EVALUATION

> **Scope:** Extends existing Firebase Authentication (Email/Password; Phone/OAuth ready) without breaking login, signup, password reset, existing UIDs, or active user sessions.  
> **Production Safety:** Production Firebase Auth settings and live `firestore.rules` were **NOT** modified.

---

## 1. Three-Layer Separation Architecture (Single UID Anchor)

| Layer | Storage Location | Responsibility | Who Can Modify |
| :--- | :--- | :--- | :--- |
| **1. Identity** | Firebase Authentication (`uid`, `email`, `emailVerified`, future `phoneNumber` / OAuth) | Who the user IS (immutable `uid`) | Firebase Auth / User (password reset, email verify) |
| **2. Profile Data** | `/users/{uid}` (+ `/public/profile` & `/private/{contact,kyc,payout_profile}`) | Display name, photo, bio, designation, language | User edits **strict allowlist only** (`name`, `photoURL`, `phone`, `bio`, `designation`, `preferredLanguage`) |
| **3. Authorization Data** | `/user_roles/{uid}_{roleKey}` (`status`, `scope`, `approvedByUid`, `revokedAt`) + immutable audit log | What roles & regions the user is approved for | **Authorized Admin via Server Engine ONLY** (`allow write: if false` on clients) |

*A single authenticated UID can simultaneously hold multiple approved roles (e.g., `public_user` + `farmer_producer` + `freelancer` + `village_opportunity_partner`) — zero duplicate accounts ever created.*

---

## 2. Full 17-Role & Permission Matrix

| Role Key | Hindi / English Label | Legacy UI Map | Geo Scope | Self-Request? | Key Permissions |
| :--- | :--- | :--- | :--- | :---: | :--- |
| `public_user` | Public User / पाठक | `user` | National | Auto on signup | Read public news, post work, enroll in courses, view own ledger, edit own safe profile, request roles |
| `citizen_contributor` | Citizen Contributor | `user` | Village/Ward | Yes (`pending`) | Submit local civic issues & community tips |
| `wfh_contributor` | Work From Home Contributor | `user` | National | Yes (`pending`) | Apply to remote tasks, submit deliverables, view own earnings |
| `freelancer` | Freelancer | `user` | National | Yes (`pending`) | Apply to gigs, submit deliverables, submit Vigyapan, view own earnings |
| `farmer_producer` | Farmer / Producer | `user` | Village/Ward | Yes (`pending`) | Manage own farmer profile & produce listings, view own earnings |
| `business_owner` | Business Owner | `user` | District | Yes (`pending`) | Manage own business profile/offerings, post work, submit Vigyapan |
| `village_opportunity_partner` | Village Opportunity Partner | `user` | Village/Ward | Yes (`pending`) | Serve local citizen/farmer requests, view regional directory, submit Vigyapan |
| `reporter` | Reporter / संवाददाता | `reporter` | District | Yes (`pending`) | Submit draft stories, Vigyapan, view regional directory |
| `ward_coordinator` | Ward Coordinator | `reporter` | Village/Ward | Yes (`pending`) | Serve ward requests, endorse ward-level applications, submit tips |
| `trainer` | Trainer / प्रशिक्षक | `correspondent` | National | Yes (`pending`) | Author/teach courses, manage training progress, view own earnings |
| `block_coordinator` | Block Coordinator | `correspondent` | Block | Yes (`pending`) | Endorse village/ward apps, submit drafts, serve block requests |
| `franchise_owner` | Franchise Owner | `correspondent` | District | Yes (`pending`) | Endorse local directory/ads, submit Vigyapan, manage own franchise profile *(non-MLM)* |
| `district_team` | District Team | `correspondent` | District | **Admin only** | Approve non-privileged roles/directory/Vigyapan **inside assigned district only**; read regional audit |
| `editor` | Editor / संपादक | `editor` | State | **Admin only** | Approve/publish news, assign beats, publish courses, read regional audit |
| `state_team` | State Team | `editor` | State | **Admin only** | Approve district/block/ward/partner roles, verify businesses & farmers, suspend regional users **inside assigned state only** |
| `finance_operator` | Finance Operator | `admin` | National | **Admin only** | Review payouts, reconcile payments/GST/TDS *(strictly separated from granting roles!)* |
| `national_admin` | National Administrator | `super_admin` | National | **Admin only** | Full governance, privileged role grants/revocations, account suspensions, security settings, full audit logs |

### Strict Escalation & Regional Boundaries
- **No self-approval:** Users can never approve or revoke their own privileged roles.
- **No self-suspension:** Admins cannot suspend themselves; only `national_admin` can modify another `national_admin`.
- **Ceiling Enforcement:**
  - `district_team` can grant/revoke only `block_coordinator`, `ward_coordinator`, `village_opportunity_partner`, `reporter`, `citizen_contributor`, `farmer_producer`, `business_owner` **within their exact `stateId + districtId`**.
  - `state_team` can grant/revoke regional roles + `district_team` **within their exact `stateId`**.
  - Only `national_admin` can grant/revoke `national_admin`, `finance_operator`, `editor`, `state_team`, and `franchise_owner`.
- **Suspended Account Lock:** Setting `accountStatus = 'suspended'` instantly denies all role permissions, profile edits, and role requests without deleting historical data or UID.

---

## 3. Firebase Custom Claims Suitability Evaluation

### Recommendation: **YES for compact flags ONLY — Hybrid Model (Server-Gated Until IAM Confirmed)**

| Criterion | Assessment |
| :--- | :--- |
| **Suitability** | **Suitable as a performance optimization** alongside `/user_roles` — reduces Firestore rule `get()` reads on every request. |
| **Current Blocker** | Setting Custom Claims requires **`firebase-admin` `setCustomUserClaims()`**, which needs **`roles/firebaseauth.admin` IAM** on a **user-owned project**. Since project ownership is currently **`UNCONFIRMED`**, live claim syncing must remain **disabled behind an explicit flag** until ownership/IAM is confirmed. |
| **1,000-Byte Payload Limit** | **SAFE with compact schema:** `{ r: ['pu','fl','fp','vp'], s: 'a', v: 3 }` is **~40–90 bytes** even with all 17 roles encoded as 2-char codes (`<= 900 byte` enforced guard). **Never** store names, emails, phones, addresses, bios, or regional arrays inside Custom Claims! |
| **Regional Scope Placement** | Keep detailed geo scopes (`stateId`, `districtId`, `blockId`, `villageId`, `wardId`) strictly in `/user_roles/{uid}_{roleKey}` and verify server-side / in Firestore rules — NOT inside claims. |
| **Token Refresh & Revocation Lag** | Firebase ID tokens cache claims for up to **1 hour**. Handle safely via monotonic **`claimVersion` (`v`)**: every role grant, revocation, or suspension increments `claimVersion`; `/api/auth/me` returns the authoritative version, prompting the client to call `auth.currentUser.getIdToken(true)` immediately when `token.v < server.claimVersion`. For instant lockouts on sensitive routes, verify account status in `/users/{uid}` / backend store (never rely solely on a stale token!). |
| **Security Guarantee** | Claims can **only** be written by trusted server-side Admin SDK code — never by client SDKs. |
