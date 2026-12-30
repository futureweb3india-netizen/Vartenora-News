# Vartenora News — Firebase Backend Foundation Setup Guide (Phase 3)

This document provides complete instructions for setting up, deploying, testing, and managing the Firebase Backend Foundation for the **Vartenora News Portal** (डिजिटल समाचार एवं मल्टीमीडिया नेटवर्क).

---

## 1. Firebase Project Setup

1. Open the [Firebase Console](https://console.firebase.google.com/).
2. Click **Add project** (or select your existing project).
3. Name your project (e.g., `vartenora-news`).
4. (Optional) Enable Google Analytics for portal usage tracking.
5. Click **Create Project** and wait for provisioning to complete.

---

## 2. Authentication Setup

1. In the Firebase Console, go to **Build** → **Authentication**.
2. Click **Get Started**.
3. Under the **Sign-in method** tab:
   - Select **Email/Password**.
   - Enable **Email/Password** (first toggle).
   - Leave "Email link (passwordless sign-in)" disabled unless specifically required.
   - Click **Save**.
4. In the **Templates** tab:
   - Customize the **Email address verification** template with Vartenora News branding and Hindi/English localized copy.
   - Customize the **Password reset** template with secure instructions.
   - Set the Sender Name to `Vartenora Newsroom` (`noreply@vartenora.news`).

---

## 3. Cloud Firestore Setup

1. In the Firebase Console, go to **Build** → **Firestore Database**.
2. Click **Create database**.
3. Select your Database ID (default `(default)`) and choose a Cloud Firestore location (recommended for India: `asia-south1` Mumbai, or closest regional cluster).
4. Select **Start in production mode** (this will block public writes until rules are applied).
5. Deploy `firestore.rules` (see Section 6).

### Firestore Data Model Collections:
- `/users/{uid}`: Canonical user profiles, authentication attributes, roles, and beat assignments.
- `/news/{articleId}`: Core news articles with 7-stage editorial lifecycle, multi-tier location tagging, and engagement counters.
- `/categories/{categoryId}`: Top-level news categories (e.g. National, Business, Sports).
- `/subcategories/{subcategoryId}`: Sub-beats (e.g. Economy, Cricket, Startups).
- Dynamic Location Hierarchy:
  - `/countries/{countryId}`
  - `/states/{stateId}`
  - `/districts/{districtId}`
  - `/talukas/{talukaId}`
  - `/cities/{cityId}`
  - `/villages/{villageId}`
- `/comments/{commentId}`: Public reader comments, moderation states, and spam flags.
- `/notifications/{notificationId}`: System alerts, targeted staff notifications, and public broadcasts.
- `/assignments/{assignmentId}`: Editorial news beat assignments from Editors to Reporters/Correspondents.
- `/advertisements/{adId}`: Native ad units, sponsor banners, impression and click tracking.
- `/settings/{settingDoc}`: Global portal configuration (General, SEO, Social, Contact, Monetization).
- `/activity_logs/{logId}`: Append-only, tamper-proof administrative and editorial audit trail.

---

## 4. Firebase Storage Setup

1. In the Firebase Console, go to **Build** → **Storage**.
2. Click **Get Started**.
3. Select **Start in production mode**.
4. Choose the cloud storage location (same region as Firestore, e.g. `asia-south1`).
5. Deploy `storage.rules` (see Section 6).

### Storage Media Folders:
- `media/news/`: Featured news photos and story inline images (max 10 MB, JPEG/PNG/WebP).
- `media/gallery/`: Press photo gallery albums and photo essays (max 10 MB).
- `media/profiles/`: Author bylines and user profile avatars (max 5 MB).
- `media/thumbnails/`: Video thumbnails and stream cards (max 10 MB).
- `media/other/`: Editorial graphics, branding assets, and sponsored graphics (max 10 MB).

---

## 5. Environment Variables Configuration

In the project root, duplicate `.env.example` to `.env` (or configure via cloud hosting environment manager):

```env
# Vartenora News Portal General Config
VITE_SITE_URL=https://vartenora.news
VITE_DEFAULT_LANGUAGE=hi

# Firebase Client SDK Configuration (Safe for Client Browser)
VITE_FIREBASE_API_KEY=AIzaSy...
VITE_FIREBASE_AUTH_DOMAIN=vartenora-news.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=vartenora-news
VITE_FIREBASE_STORAGE_BUCKET=vartenora-news.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=100000000000
VITE_FIREBASE_APP_ID=1:100000000000:web:abcdef123456
```

> **Security Note**: Never place Firebase Admin private keys (`serviceAccountKey.json`), database secret tokens, or server-only credentials into any client-side environment variables or source files. All `VITE_` variables are public bundle constants.

---

## 6. Security Rules Deployment

Install the Firebase CLI and login:
```bash
npm install -g firebase-tools
firebase login
```

Initialize or link your project:
```bash
firebase use --add
# Select your project (e.g. vartenora-news)
```

Deploy Firestore and Storage security rules:
```bash
# Deploy both Firestore and Storage rules together:
firebase deploy --only firestore:rules,storage

# Or deploy individually:
firebase deploy --only firestore:rules
firebase deploy --only storage
```

The repository includes `firebase.json`:
```json
{
  "firestore": {
    "rules": "firestore.rules"
  },
  "storage": {
    "rules": "storage.rules"
  }
}
```

---

## 7. Role-Based Access Control (RBAC) Architecture

### Roles & Access Matrix:
| Role | Hindi Designation | Read News | Submit Drafts | Approve / Publish | Manage Taxonomy & Ads | Manage Users & System |
|---|---|:---:|:---:|:---:|:---:|:---:|
| `super_admin` | सुपर व्यवस्थापक | All | Yes | Yes | Yes | Full (including delete users) |
| `admin` | व्यवस्थापक | All | Yes | Yes | Yes | Yes (cannot elevate to super_admin) |
| `editor` | संपादक | All | Yes | Yes | Read only | Read only |
| `correspondent`| विशेष संवाददाता | Published + Own | Yes (draft/pending) | No | Read only | No |
| `reporter` | संवाददाता | Published + Own | Yes (draft/pending) | No | Read only | No |
| `user` | पाठक | Published only | No | No | Read only | No |

### Account Statuses:
- `active`: Normal functioning authorized account.
- `inactive`: Account deactivated by user or staff (privileged writes blocked).
- `suspended`: Account suspended for policy or security reasons (all writes strictly blocked).

---

## 8. Editorial News Lifecycle Workflow

Articles advance through 7 controlled lifecycle states:

```
[draft] ---> [pending] ---> [approved] ---> [published] ---> [archived]
                 |
                 v
            [rejected]
```

1. **draft**: Created by Reporters, Correspondents, or Editors. Private to author and editorial staff.
2. **pending**: Submitted by Reporter/Correspondent for editorial review.
3. **approved**: Cleared by Editor for publication.
4. **rejected**: Returned by Editor to Reporter with rejection feedback.
5. **published**: Publicly readable by readers, syndication bots, and search engines.
6. **scheduled**: Queued for automated future release at `scheduledAt`.
7. **archived**: Retained for historical record, unlisted from active front-page feeds.

---

## 9. Local Development & Testing

### Running the App Locally:
```bash
# Start Vite development server
npm run dev
```

### Offline / Preview Simulation:
- If `VITE_FIREBASE_API_KEY` is not yet configured, the portal seamlessly uses a resilient local simulation fallback.
- Registration, login, profile caching, draft creation, and image uploads work without throwing exceptions or blocking user interaction.
- As soon as valid Firebase credentials are provided in `.env`, the portal connects automatically to live Firestore and Firebase Storage.

### Validating Code Quality:
```bash
# Run TypeScript compilation and lint checks
npm run lint

# Run production build
npm run build
```

---

## 10. Firebase Emulator / Security Rules Testing Checklist

Run Firebase Local Emulator Suite:
```bash
firebase emulators:start --only firestore,storage,auth
```

### Verification Checklist:
- [x] **Unauthenticated Access**:
  - Published news (`status == 'published'`) is readable.
  - Drafts and pending submissions return Permission Denied.
  - Categories, states, and settings are readable.
  - All write operations to news, categories, settings, and media are blocked.
- [x] **Reader Account**:
  - Registration sets `role: 'user'` and `status: 'active'`.
  - Self-promotion attempts to `super_admin` or `admin` are blocked by Firestore rules.
  - Updating other users' profile documents is denied.
  - Uploading to `/media/news/` is denied.
  - Uploading avatar to `/media/profiles/` (<= 5 MB, JPEG/PNG/WebP) is permitted.
- [x] **Reporter / Correspondent**:
  - Can create news only with `status: 'draft'` or `status: 'pending'`.
  - Attempting to create article with `status: 'published'` is denied.
  - Updating other reporters' drafts is denied.
  - Uploading photos to `/media/news/` (<= 10 MB) is permitted.
- [x] **Editor**:
  - Can read all articles across all lifecycle states.
  - Can approve, reject, schedule, or publish submissions.
  - Can manage beat assignments.
- [x] **Admin & Super Admin**:
  - Full access to categories, location taxonomy, advertisements, and news.
  - Super Admin has exclusive permission to delete user profiles.
- [x] **Suspended Accounts**:
  - Users with `status == 'suspended'` cannot submit news, post comments, or upload files.
- [x] **Audit Trail Immutability**:
  - Creating activity logs is permitted for active authenticated staff.
  - Updates and deletions on `/activity_logs/` are strictly blocked for all users.
