/**
 * Server-side Firebase ID Token Verification Helper (Zero-IAM Safe)
 *
 * Uses ONLY `verifyIdToken(token)` from `firebase-admin/auth`, which verifies
 * Firebase Auth JWT signatures against Google's public certs (or the local
 * Auth Emulator when `FIREBASE_AUTH_EMULATOR_HOST` is set).
 *
 * IMPORTANT:
 * - Does NOT require static service-account private keys.
 * - Does NOT call IAM-dependent Admin SDK APIs (`getFirestore`, `setCustomUserClaims`,
 *   `getUser`, or revocation checks `verifyIdToken(token, true)`), because
 *   Firebase project ownership/IAM is currently UNCONFIRMED.
 */

import { getApp, getApps, initializeApp } from 'firebase-admin/app';
import { DecodedIdToken, getAuth } from 'firebase-admin/auth';

export type VerifiedActorRole =
  | 'super_admin'
  | 'admin'
  | 'editor'
  | 'correspondent'
  | 'reporter'
  | 'user';

const VALID_ROLES: ReadonlySet<VerifiedActorRole> = new Set([
  'super_admin',
  'admin',
  'editor',
  'correspondent',
  'reporter',
  'user',
]);

export interface VerifiedFirebaseCaller {
  uid: string;
  email: string | null;
  emailVerified: boolean;
  role: VerifiedActorRole;
  status: 'active' | 'inactive' | 'suspended';
  authSource: 'firebase_id_token';
  token: DecodedIdToken;
}

const getConfiguredProjectId = (): string | null => {
  const candidates = [
    process.env.FIREBASE_PROJECT_ID,
    process.env.GOOGLE_CLOUD_PROJECT,
    process.env.GCLOUD_PROJECT,
    process.env.VITE_FIREBASE_PROJECT_ID,
  ];
  for (const raw of candidates) {
    const cleaned = (raw || '').trim();
    if (cleaned && !cleaned.includes('placeholder') && cleaned !== 'remixed-project-id') {
      return cleaned;
    }
  }
  return null;
};

export const isFirebaseTokenVerificationConfigured = (): boolean => {
  return Boolean(getConfiguredProjectId() || process.env.FIREBASE_AUTH_EMULATOR_HOST?.trim());
};

const getAdminAuth = () => {
  const projectId =
    getConfiguredProjectId() ||
    (process.env.FIREBASE_AUTH_EMULATOR_HOST ? 'demo-vartenora-local' : null);

  if (!projectId) {
    throw new Error('FIREBASE_PROJECT_ID_UNSET');
  }

  const app = getApps().length > 0 ? getApp() : initializeApp({ projectId });
  return getAuth(app);
};

/**
 * Verifies a raw Firebase Auth ID token from `Authorization: Bearer <token>`.
 * Defaults role strictly to `'user'` unless a verified Custom Claim is present
 * in the signed token — never trusts client-supplied role headers or bodies.
 */
export async function verifyFirebaseIdToken(
  idToken: string
): Promise<VerifiedFirebaseCaller | null> {
  if (!idToken || idToken.startsWith('vpt.')) {
    return null;
  }
  if (!isFirebaseTokenVerificationConfigured()) {
    return null;
  }
  try {
    const decoded = await getAdminAuth().verifyIdToken(idToken);
    if (!decoded || typeof decoded.uid !== 'string' || !decoded.uid) {
      return null;
    }
    const rawClaimRole = typeof decoded.role === 'string' ? decoded.role : '';
    const role: VerifiedActorRole = VALID_ROLES.has(rawClaimRole as VerifiedActorRole)
      ? (rawClaimRole as VerifiedActorRole)
      : 'user';

    const rawStatus = typeof decoded.status === 'string' ? decoded.status : 'active';
    const status: VerifiedFirebaseCaller['status'] =
      rawStatus === 'suspended' || rawStatus === 'inactive' ? rawStatus : 'active';

    return {
      uid: decoded.uid,
      email: typeof decoded.email === 'string' ? decoded.email : null,
      emailVerified: Boolean(decoded.email_verified),
      role,
      status,
      authSource: 'firebase_id_token',
      token: decoded,
    };
  } catch {
    return null;
  }
}
