# Vartenora News — डिजिटल समाचार एवं मल्टीमीडिया नेटवर्क

## Firebase Backend Foundation (Phase 3 Completed)

Vartenora News features a production-ready **Firebase Backend Foundation** (Authentication, Firestore, Cloud Storage, and Security Rules) designed for a high-traffic, multi-tier Indian news and multimedia portal.

For detailed backend configuration, deployment commands, and production considerations, refer to **`BACKEND_SETUP.md`**.

---

### Phase 3 Key Accomplishments

- **Phase 3.1 — Firebase Initialization & Client SDK**:
  - Modular Firebase v10 initialization (`src/config/firebase.ts`) supporting Auth, Firestore, and Storage.
  - Safe environment variable encapsulation (`.env.example`) without any hardcoded credentials or server secrets.
  - Singleton pattern ensuring zero duplicate instances across hot module refreshes.

- **Phase 3.2 — Firebase Authentication Engine**:
  - Email & Password registration with automatic verification email dispatch.
  - Privacy-safe password reset avoiding user enumeration vulnerabilities.
  - Persistent session management with `onAuthStateChanged` and instant anti-flash restoration.
  - Friendly Hindi/English error messaging.

- **Phase 3.3 — Firestore User Profile & Role Foundation (`/users/{uid}`)**:
  - Six distinct roles: `super_admin`, `admin`, `editor`, `correspondent`, `reporter`, `user`.
  - Account statuses: `active`, `inactive`, `suspended`.
  - Self-healing profile hydration: missing profiles are safely initialized on first login without crashing.
  - Strict anti-privilege escalation: clients cannot modify their own roles or account statuses.

- **Phase 3.4 — Route Protection & RBAC Guards**:
  - `ProtectedRoute` component protecting admin, editorial, reporter, and reader consoles.
  - Anti-flash loading screen while credentials and permissions are evaluated.
  - Granular 403 Access Denied and Suspended Account screens with one-click return to permitted zones.

- **Phase 3.5 — Scalable Firestore News Architecture**:
  - 7-stage news lifecycle: `draft` ➔ `pending` ➔ `approved` ➔ `rejected` ➔ `published` ➔ `scheduled` ➔ `archived`.
  - Multi-tier Indian geographic tagging: National, State, District, Taluka/Tehsil/Block, City, Village.
  - Atomic engagement counters (`increment(1)`) for views, likes, and comment tallies.
  - Compound indexing with cursor-based pagination (`startAfter`).

- **Phase 3.6 — Firebase Cloud Storage Architecture**:
  - Dedicated storage paths: `media/news/`, `media/gallery/`, `media/profiles/`, `media/thumbnails/`, and `media/other/`.
  - Resumable uploads with progress percentage tracking.
  - Client-side MIME validation and file size limits (5 MB avatars, 10 MB news/media).

- **Phase 3.7 — Production Firestore Security Rules (`firestore.rules`)**:
  - Real-time cross-document RBAC: checks caller's role against `/users/{request.auth.uid}`.
  - Suspended account lockdown: users with `status != 'active'` cannot perform any writes.
  - Editorial workflow enforcement: reporters can only create `draft` or `pending` articles.
  - Immutable audit logs: `/activity_logs/` cannot be updated or deleted by any user.

- **Phase 3.8 — Production Storage Security Rules (`storage.rules`)**:
  - Storage Rules v2 integrating Firestore roles via `firestore.get(...)`.
  - MIME type validation: `image/(jpeg|jpg|png|webp)`.
  - Uploader UID attribution metadata enforcement (`metadata.uploaderUid == request.auth.uid`).
  - Strict overwrite and deletion guards preventing unauthorized media replacement.

- **Phase 3.9 — Final Integration & Verification**:
  - Comprehensive TypeScript type safety across all services, hooks, and views.
  - Clean build without warnings or breaking changes.
  - Dual-mode operation: live Firebase when credentials are present, resilient local simulation when offline.

---

### Quick Start & Environment Variables

Duplicate `.env.example` to `.env` and fill in your Firebase project credentials:

```env
# Vartenora News Portal Config
VITE_SITE_URL=https://vartenora.news
VITE_DEFAULT_LANGUAGE=hi

# Firebase Client SDK Configuration
VITE_FIREBASE_API_KEY=your_firebase_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_project_id.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_project_id.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=your_messaging_sender_id
VITE_FIREBASE_APP_ID=your_app_id
```

Run development server:
```bash
npm run dev
```

Run build & lint checks:
```bash
npm run lint
npm run build
```

#### Prepared Account Statuses:
| Status | Hindi Label | Description |
|---|---|---|
| `active` | सक्रिय | Normal authorized account |
| `inactive` | निष्क्रिय | Deactivated account |
| `suspended` | निलंबित | Temporarily or permanently suspended |

#### Security Invariants:
1. **Default Reader Privilege**: All public registrations are strictly assigned the `"user"` role. Users cannot select or request elevated roles during sign-up.
2. **Anti-Privilege Escalation**: `updateUserProfile` only permits modifications to safe client fields (`name`, `photoURL`, `phone`, `emailVerified`). Any attempts by the client to alter `role` or `status` are stripped.
3. **No Hardcoded Admin Credentials**: Elevation to administrative roles is strictly reserved for administrative backend/console operations.
4. **Resilient Missing-Profile Handling**: If an authenticated session has no Firestore profile (e.g. legacy account or missing doc), `useUserProfile` handles it gracefully and self-heals without crashing the app.

---

### 6. Verification & Testing Checklist

- [x] **Registration**: Enter name, valid email, and secure password (≥ 6 characters). Creates Firebase user, dispatches verification email, and writes document to `users/{uid}` with `role: "user"` and `status: "active"`.
- [x] **User Document Creation**: Automatically populates `uid`, `name`, `email`, `role`, `status`, `createdAt`, and `updatedAt`.
- [x] **Login & Profile Retrieval**: Authenticating retrieves the Firestore profile via `getUserProfile` and makes it accessible through `useUserProfile`.
- [x] **Page Refresh**: Session and profile persist seamlessly across browser reloads.
- [x] **Missing Profile Handling**: Gracefully initializes missing profiles for existing authenticated users without UI interruptions.
- [x] **UI Integration**: Header profile dropdown displays user's full name, email, verified badge, and role badge (`पाठक (Reader)`).

