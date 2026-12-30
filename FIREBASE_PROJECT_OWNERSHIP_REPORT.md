# FIREBASE PROJECT OWNERSHIP & ENVIRONMENT REPORT

> **Status:** Read-Only Verification — **NO IAM, billing, project ownership, credentials, or live Firebase settings were changed.**  
> **Overall Ownership Verdict:** **`UNCONFIRMED`** *(Cannot be verified from the current local workspace/container environment.)*

---

## 1. Evidence Found in This Workspace

| Check | Result | Evidence |
| :--- | :--- | :--- |
| `.firebaserc` file | **Absent** | Not present in workspace root |
| `firebase-applet-config.json` | **Absent** | Not present in workspace root |
| `firebase.json` | **Present (minimal)** | Contains only `firestore` (`rules`, `indexes`) and `storage` (`rules`) — no project binding or emulator block |
| `VITE_FIREBASE_API_KEY` | **`[UNSET]`** | Verified unset in container `process.env` |
| `VITE_FIREBASE_PROJECT_ID` | **`[UNSET]`** | Verified unset in container `process.env` (`src/config/firebase.ts` falls back to placeholder `'vartenora-news'`) |
| `VITE_FIREBASE_AUTH_DOMAIN` | **`[UNSET]`** | Falls back to placeholder `'vartenora-news.firebaseapp.com'` |
| `VITE_FIREBASE_STORAGE_BUCKET` | **`[UNSET]`** | Falls back to placeholder `'vartenora-news.appspot.com'` |
| `GOOGLE_CLOUD_PROJECT` / `GCLOUD_PROJECT` | **`[UNSET]`** | Verified unset in container `process.env` |
| `FIREBASE_CONFIG` | **`[UNSET]`** | Verified unset in container `process.env` |
| `GOOGLE_APPLICATION_CREDENTIALS` | **`[UNSET]`** | Verified unset (and no static service-account key file exists — good!) |
| Firebase CLI (`firebase`) | **Installed (`v15.39.0`)** | Located at `/usr/local/bin/firebase` |
| Java Runtime (`java`) | **NOT Installed** | `java: not found` — blocks local Firestore & Storage Emulator JAR execution inside this container |
| Node / npm | **Installed** | `node v22.24.0`, `npm 10.9.9` |

---

## 2. Direct Answers to Your 5 Ownership Questions

1. **Current Firebase project type and ownership evidence:** **`UNCONFIRMED`**. No live project ID, `.firebaserc`, or `firebase-applet-config.json` is stored in this workspace. Without a bound project ID or GCP console/IAM access, it is impossible to distinguish a **user-owned Google Cloud/Firebase project** from a **Google-hosted Starter Tier project** created by AI Studio.
2. **Do you have access to Google Cloud IAM?** **`UNCONFIRMED`** *(cannot check from inside this container).*
3. **Is billing controlled by your Google account?** **`UNCONFIRMED`** *(cannot check from inside this container).*
4. **Are server-side Firebase Admin SDK operations supported?**
   - **ID Token Verification (`adminAuth.verifyIdToken(token)`):** **YES — supported on ANY Firebase project (no IAM required)** as soon as the real `FIREBASE_PROJECT_ID` / `VITE_FIREBASE_PROJECT_ID` is set in server environment variables.
   - **IAM-Dependent Admin SDK Operations (server-side Firestore writes, Auth user management, `setCustomUserClaims`, token revocation checks via `verifyIdToken(token, true)`):** **`UNCONFIRMED` / Blocked until ownership is verified.** On Google-hosted Starter Tier projects, IAM cannot be granted to the runtime service account. On user-owned projects, least-privilege IAM roles (`roles/datastore.user` and, only if managing Auth users/claims, `roles/firebaseauth.admin`) must be granted manually in Google Cloud Console.
5. **Limitations of the current Google AI Studio container environment:**
   - No real Firebase project credentials or `.firebaserc` are injected into this shell.
   - No GCP IAM/billing inspection tools are available in this workspace.
   - **Java JDK is not installed**, so the local Firestore and Storage Emulator processes cannot launch inside this container (rules static validation + Node/unit tests run here; full emulator JAR runs require a machine/CI runner with Java 11+/21+).
   - Preview server runs under an AI Studio-managed runtime service account; never hardcode or commit service-account JSON private keys.

---

## 3. Manual Verification Instructions (Takes 2 Minutes)

Please check these three screens while signed into **`futureweb3india@gmail.com`** and share the **project type + project ID** (do **NOT** share any API keys, private keys, or secrets):

1. **Find Your Active Project ID:**
   - Open [Firebase Console](https://console.firebase.google.com/) → click your existing Vartenora project → **Project Settings (gear icon) → General** → note the **Project ID** and **Project Number**.
2. **Check IAM Access (User-Owned vs. Starter Tier):**
   - Open [Google Cloud Console IAM](https://console.cloud.google.com/iam-admin/iam) and select that same Project ID.
   - If you can view/edit IAM principals and see yourself listed as **Owner** or **IAM Admin**, it is a **user-owned project**.
   - If IAM is unavailable or states the project is Google-managed without billing, it is a **Starter Tier project** (see [Starter Tier docs](https://docs.cloud.google.com/docs/starter-tier)).
3. **Check Billing Control:**
   - Open [Google Cloud Console Billing](https://console.cloud.google.com/billing) → verify whether your project is linked to **Spark (free, no billing)** or **Blaze (your billing account)**.
   - Confirm in **Firebase Console → Build → Firestore Database** whether your database ID is **`(default)`** or a **named database ID**.
