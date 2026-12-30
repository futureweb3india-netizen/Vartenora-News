# Firebase Emulator Suite Test Guide (Local Only)

These tests run strictly against the synthetic local project `demo-vartenora-local` using `firebase.emulator.json` (`DRAFT_firestore.rules`, `DRAFT_storage.rules`, `DRAFT_firestore.indexes.json`). **They never connect to production Firebase.**

## Prerequisites
- Node.js 20+ (installed: `v22.24.0`)
- Firebase CLI (`firebase-tools`, installed: `15.39.0`)
- **Java JDK 11+ or 21+** *(required by Google's Firestore & Storage emulator JARs — currently NOT installed inside the AI Studio container)*

## Run Commands
```bash
# Runs everywhere (no Java needed) — tests zero-IAM Firebase ID token helper
npm run test:auth

# Runs full Auth + Firestore Rules + Storage Rules test suite (requires Java JDK)
npm run test:emulators
```

## Covered Guarantees
- Unauthenticated draft read & counter-tampering blocked
- Guest comment spam blocked
- Suspended accounts blocked across Firestore & Storage
- Role / regional assignment self-elevation blocked
- Private PII (`/users/{uid}/private/*`) isolated from peers and editors
- 4-way ledger isolation (no client writes to wallets, earnings, payments, points, trust, certificates, or audit logs)
- Regional ABAC enforcement (`reporter_mp` scoped to Bhopal, blocked from Lucknow)
- Unfiltered private collection `list` queries rejected
- Skills paid module gated by enrollment doc
- Private Storage KYC/contract isolation + SVG upload rejection
