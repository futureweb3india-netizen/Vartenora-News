/**
 * Server-Side Multi-Role Authorization Engine
 *
 * Strictly separates:
 *   1. Identity (`identities`: uid, email, accountStatus, claimVersion)
 *   2. Profile (`profiles`: self-editable display fields only)
 *   3. Authorization (`roleAssignments`: `/user_roles/{uid}_{roleKey}`)
 *   4. Immutable Audit Logs (`auditLogs`: append-only, never edited/deleted)
 *
 * Zero duplicate accounts: every role assignment references the existing UID.
 * Zero client self-escalation: privileged roles require authorized admin approval.
 */

import crypto from 'node:crypto';
import type { UserRole, UserStatus } from '../src/types/user';
import {
  AuthAuditLogEntry,
  CompactCustomClaims,
  deriveLegacyRoleFromMultiRoles,
  GeoAssignmentScope,
  mapLegacyRoleToMultiRole,
  MULTI_ROLE_DEFINITIONS,
  MultiRoleKey,
  PermissionKey,
  SELF_EDITABLE_PROFILE_FIELDS,
  SeparatedUserProfile,
  UserIdentityRecord,
  UserRoleAssignment,
} from '../src/types/multiRole';

export const MAX_CUSTOM_CLAIMS_BYTES = 900; // Safe margin under Firebase's 1000-byte limit

/** Roles that ONLY National Administrator may approve/revoke */
const PRIVILEGED_ROLES: ReadonlySet<MultiRoleKey> = new Set([
  'national_admin',
  'finance_operator',
  'editor',
  'state_team',
  'franchise_owner',
]);

/** Roles a scoped regional manager (State/District Team) may approve INSIDE their own region */
const REGIONAL_GRANTABLE_BY_STATE: ReadonlySet<MultiRoleKey> = new Set([
  'district_team',
  'block_coordinator',
  'ward_coordinator',
  'village_opportunity_partner',
  'reporter',
  'citizen_contributor',
  'wfh_contributor',
  'freelancer',
  'farmer_producer',
  'business_owner',
  'trainer',
]);

const REGIONAL_GRANTABLE_BY_DISTRICT: ReadonlySet<MultiRoleKey> = new Set([
  'block_coordinator',
  'ward_coordinator',
  'village_opportunity_partner',
  'reporter',
  'citizen_contributor',
  'farmer_producer',
  'business_owner',
]);

export interface MultiRoleStoreState {
  identities: Record<string, UserIdentityRecord>;
  profiles: Record<string, SeparatedUserProfile>;
  roleAssignments: Record<string, UserRoleAssignment>; // Key: `${uid}_${roleKey}`
  auditLogs: AuthAuditLogEntry[];
}

export function createEmptyMultiRoleStore(): MultiRoleStoreState {
  return {
    identities: {},
    profiles: {},
    roleAssignments: {},
    auditLogs: [],
  };
}

const nowIso = () => new Date().toISOString();
const makeAuditId = () => `aud_${crypto.randomBytes(6).toString('hex')}`;
const assignmentId = (uid: string, roleKey: MultiRoleKey) => `${uid}_${roleKey}`;

const normalizeScope = (raw?: Partial<GeoAssignmentScope>): GeoAssignmentScope => ({
  geoLevel: raw?.geoLevel || 'national',
  countryId: (raw?.countryId || 'IN').trim().slice(0, 16) || 'IN',
  stateId: raw?.stateId ? String(raw.stateId).trim().slice(0, 128) : null,
  districtId: raw?.districtId ? String(raw.districtId).trim().slice(0, 128) : null,
  blockId: raw?.blockId ? String(raw.blockId).trim().slice(0, 128) : null,
  villageId: raw?.villageId ? String(raw.villageId).trim().slice(0, 128) : null,
  wardId: raw?.wardId ? String(raw.wardId).trim().slice(0, 128) : null,
});

const formatScopeSummary = (s: GeoAssignmentScope): string =>
  [s.geoLevel, s.countryId, s.stateId, s.districtId, s.blockId, s.villageId || s.wardId]
    .filter(Boolean)
    .join('/');

/** Checks if `actorScope` strictly contains `targetScope` (regional ABAC containment) */
export function doesScopeContain(
  actorScope: GeoAssignmentScope,
  targetScope: GeoAssignmentScope
): boolean {
  if (actorScope.geoLevel === 'national') return true;
  if (actorScope.countryId !== targetScope.countryId) return false;
  if (!actorScope.stateId || actorScope.stateId !== targetScope.stateId) return false;

  if (actorScope.geoLevel === 'state') return true;
  if (!actorScope.districtId || actorScope.districtId !== targetScope.districtId) return false;

  if (actorScope.geoLevel === 'district') return true;
  if (!actorScope.blockId || actorScope.blockId !== targetScope.blockId) return false;

  if (actorScope.geoLevel === 'block') return true;
  if (actorScope.villageId) return actorScope.villageId === targetScope.villageId;
  if (actorScope.wardId) return actorScope.wardId === targetScope.wardId;
  return false;
}

function appendAudit(
  store: MultiRoleStoreState,
  entry: Omit<AuthAuditLogEntry, 'id' | 'timestamp'>
): AuthAuditLogEntry {
  const full: AuthAuditLogEntry = {
    id: makeAuditId(),
    timestamp: nowIso(),
    ...entry,
  };
  store.auditLogs.push(full);
  return full;
}

/** Returns all currently ACTIVE role assignment records for a user */
export function getActiveRoleAssignments(
  store: MultiRoleStoreState,
  uid: string
): UserRoleAssignment[] {
  const id = store.identities[uid];
  if (!id || id.accountStatus !== 'active') return [];
  return Object.values(store.roleAssignments).filter(
    (r) => r.userId === uid && r.status === 'active'
  );
}

/** Returns all active MultiRoleKey values for a user */
export function getActiveRoles(store: MultiRoleStoreState, uid: string): MultiRoleKey[] {
  return getActiveRoleAssignments(store, uid).map((r) => r.roleKey);
}

/** Computes deduplicated effective permissions union across all active roles */
export function getEffectivePermissions(
  store: MultiRoleStoreState,
  uid: string
): Set<PermissionKey> {
  const perms = new Set<PermissionKey>();
  for (const roleKey of getActiveRoles(store, uid)) {
    const def = MULTI_ROLE_DEFINITIONS[roleKey];
    if (def) {
      for (const p of def.permissions) perms.add(p);
    }
  }
  return perms;
}

/** Checks permission (optionally scoped to a target geographic region) */
export function hasPermission(
  store: MultiRoleStoreState,
  uid: string,
  permission: PermissionKey,
  targetScope?: Partial<GeoAssignmentScope>
): boolean {
  const identity = store.identities[uid];
  if (!identity || identity.accountStatus !== 'active') return false;

  const assignments = getActiveRoleAssignments(store, uid);
  for (const assignment of assignments) {
    const def = MULTI_ROLE_DEFINITIONS[assignment.roleKey];
    if (!def || !def.permissions.includes(permission)) continue;
    if (!targetScope) return true;
    if (doesScopeContain(assignment.scope, normalizeScope(targetScope))) return true;
  }
  return false;
}

/** Builds compact Firebase Custom Claims payload and checks the 1000-byte safety budget */
export function buildCompactCustomClaims(
  store: MultiRoleStoreState,
  uid: string
): { claims: CompactCustomClaims; byteLength: number; withinLimit: boolean } {
  const identity = store.identities[uid];
  if (!identity) {
    throw new Error('NOT_FOUND: Identity record does not exist.');
  }
  const activeCodes = getActiveRoles(store, uid)
    .map((k) => MULTI_ROLE_DEFINITIONS[k]?.shortClaimCode)
    .filter(Boolean)
    .sort();

  const statusCode: CompactCustomClaims['s'] =
    identity.accountStatus === 'active'
      ? 'a'
      : identity.accountStatus === 'suspended'
      ? 's'
      : 'i';

  const claims: CompactCustomClaims = {
    r: activeCodes,
    s: statusCode,
    v: identity.claimVersion,
  };
  const byteLength = Buffer.byteLength(JSON.stringify(claims), 'utf8');
  return { claims, byteLength, withinLimit: byteLength <= MAX_CUSTOM_CLAIMS_BYTES };
}

/**
 * Ensures an existing or newly registered Firebase Auth UID is represented
 * without EVER creating duplicate accounts or overwriting existing roles.
 */
export function syncOrRegisterUser(
  store: MultiRoleStoreState,
  input: {
    uid: string;
    email: string;
    name?: string;
    emailVerified?: boolean;
    legacyRoleHint?: UserRole; // Only used when bootstrapping an EXISTING legacy user!
    isExistingLegacyUser?: boolean;
  }
): {
  identity: UserIdentityRecord;
  profile: SeparatedUserProfile;
  roles: MultiRoleKey[];
  isNew: boolean;
} {
  const uid = input.uid.trim();
  if (!uid || uid.length < 3 || uid.length > 128) {
    throw new Error('INVALID_UID: Valid Firebase Auth UID is required.');
  }
  const email = input.email.trim().toLowerCase().slice(0, 254);
  if (!email.includes('@')) {
    throw new Error('INVALID_EMAIL: Valid email is required.');
  }

  const existing = store.identities[uid];
  if (existing) {
    // Existing user login: preserve UID, status, claimVersion, and all approved roles untouched!
    existing.email = email;
    existing.emailVerified = Boolean(input.emailVerified ?? existing.emailVerified);
    const profile = store.profiles[uid];
    return {
      identity: existing,
      profile,
      roles: getActiveRoles(store, uid),
      isNew: false,
    };
  }

  const ts = nowIso();
  // New self-registration ALWAYS receives `public_user` only — never trusts client role hints!
  const initialRole: MultiRoleKey =
    input.isExistingLegacyUser && input.legacyRoleHint
      ? mapLegacyRoleToMultiRole(input.legacyRoleHint)
      : 'public_user';

  const identity: UserIdentityRecord = {
    uid,
    email,
    emailVerified: Boolean(input.emailVerified),
    accountStatus: 'active',
    claimVersion: 1,
    legacyPrimaryRole: deriveLegacyRoleFromMultiRoles([initialRole]),
    createdAt: ts,
  };
  const profile: SeparatedUserProfile = {
    uid,
    name: (input.name || email.split('@')[0] || 'Member').trim().slice(0, 150),
    email,
    photoURL: null,
    phone: null,
    bio: null,
    designation: null,
    preferredLanguage: 'hi',
    updatedAt: ts,
  };

  store.identities[uid] = identity;
  store.profiles[uid] = profile;

  const baseId = assignmentId(uid, 'public_user');
  store.roleAssignments[baseId] = {
    id: baseId,
    userId: uid,
    roleKey: 'public_user',
    status: 'active',
    scope: normalizeScope({ geoLevel: 'national', countryId: 'IN' }),
    approvedByUid: 'system',
    approvedAt: ts,
    createdAt: ts,
    updatedAt: ts,
  };

  if (initialRole !== 'public_user') {
    const legId = assignmentId(uid, initialRole);
    store.roleAssignments[legId] = {
      id: legId,
      userId: uid,
      roleKey: initialRole,
      status: 'active',
      scope: normalizeScope({ geoLevel: 'national', countryId: 'IN' }),
      approvedByUid: 'legacy_migration_sync',
      approvedAt: ts,
      createdAt: ts,
      updatedAt: ts,
    };
  }

  appendAudit(store, {
    actorUid: uid,
    actorRoles: getActiveRoles(store, uid),
    action: input.isExistingLegacyUser ? 'legacy_user_synced' : 'user_registered',
    targetUid: uid,
    roleKey: initialRole,
    claimVersionAfter: identity.claimVersion,
  });

  return { identity, profile, roles: getActiveRoles(store, uid), isNew: true };
}

/** Strict allowlist profile update — blocks editing role, status, uid, email, kyc, etc. */
export function updateOwnProfile(
  store: MultiRoleStoreState,
  actorUid: string,
  patch: Record<string, unknown>
): SeparatedUserProfile {
  const identity = store.identities[actorUid];
  if (!identity) throw new Error('NOT_FOUND: User identity not found.');
  if (identity.accountStatus !== 'active') {
    throw new Error('FORBIDDEN_SUSPENDED: Suspended or inactive accounts cannot update profile.');
  }
  const profile = store.profiles[actorUid];
  if (!profile) throw new Error('NOT_FOUND: Profile not found.');

  const allowed = new Set<string>(SELF_EDITABLE_PROFILE_FIELDS);
  for (const key of Object.keys(patch)) {
    if (!allowed.has(key)) {
      appendAudit(store, {
        actorUid,
        actorRoles: getActiveRoles(store, actorUid),
        action: 'unauthorized_attempt',
        targetUid: actorUid,
        reason: `Blocked disallowed profile field: ${key.slice(0, 64)}`,
      });
      throw new Error(`FORBIDDEN_FIELD: Field '${key}' cannot be modified by user.`);
    }
  }

  if (patch.name !== undefined) {
    if (typeof patch.name !== 'string' || patch.name.trim().length < 1 || patch.name.trim().length > 150) {
      throw new Error('INVALID_NAME: Name must be 1-150 characters.');
    }
    profile.name = patch.name.trim();
  }
  if (patch.bio !== undefined) {
    if (patch.bio === null) {
      profile.bio = null;
    } else if (typeof patch.bio === 'string' && patch.bio.length <= 1000) {
      profile.bio = patch.bio;
    } else {
      throw new Error('INVALID_BIO: Bio must be <= 1000 characters.');
    }
  }
  if (patch.designation !== undefined) {
    if (patch.designation === null) {
      profile.designation = null;
    } else if (typeof patch.designation === 'string' && patch.designation.length <= 120) {
      profile.designation = patch.designation;
    } else {
      throw new Error('INVALID_DESIGNATION: Designation must be <= 120 characters.');
    }
  }
  if (patch.phone !== undefined) {
    if (patch.phone === null) {
      profile.phone = null;
    } else if (typeof patch.phone === 'string' && /^[+\d\s-]{6,20}$/.test(patch.phone)) {
      profile.phone = patch.phone;
    } else {
      throw new Error('INVALID_PHONE: Invalid phone format.');
    }
  }
  if (patch.photoURL !== undefined) {
    if (patch.photoURL === null) {
      profile.photoURL = null;
    } else if (typeof patch.photoURL === 'string' && /^https?:\/\//.test(patch.photoURL)) {
      profile.photoURL = patch.photoURL;
    } else {
      throw new Error('INVALID_PHOTO_URL: Photo URL must use http/https.');
    }
  }
  if (patch.preferredLanguage !== undefined) {
    if (typeof patch.preferredLanguage !== 'string' || patch.preferredLanguage.length > 10) {
      throw new Error('INVALID_LANGUAGE: Invalid language code.');
    }
    profile.preferredLanguage = patch.preferredLanguage;
  }

  profile.updatedAt = nowIso();
  appendAudit(store, {
    actorUid,
    actorRoles: getActiveRoles(store, actorUid),
    action: 'profile_updated',
    targetUid: actorUid,
  });
  return profile;
}

/** Authenticated active user requests an additional role (ALWAYS creates `pending` — NEVER `active`!) */
export function requestAdditionalRole(
  store: MultiRoleStoreState,
  actorUid: string,
  roleKey: MultiRoleKey,
  rawScope?: Partial<GeoAssignmentScope>,
  reason?: string
): UserRoleAssignment {
  const identity = store.identities[actorUid];
  if (!identity) throw new Error('NOT_FOUND: User identity not found.');
  if (identity.accountStatus !== 'active') {
    throw new Error('FORBIDDEN_SUSPENDED: Account is suspended or inactive.');
  }
  const def = MULTI_ROLE_DEFINITIONS[roleKey];
  if (!def) throw new Error('INVALID_ROLE: Unknown role key.');
  if (!def.selfRequestable) {
    appendAudit(store, {
      actorUid,
      actorRoles: getActiveRoles(store, actorUid),
      action: 'unauthorized_attempt',
      targetUid: actorUid,
      roleKey,
      reason: 'Attempted self-request of non-requestable privileged role.',
    });
    throw new Error(`FORBIDDEN_ROLE_REQUEST: Role '${roleKey}' cannot be self-requested.`);
  }

  const scope = normalizeScope(rawScope);
  const id = assignmentId(actorUid, roleKey);
  const existing = store.roleAssignments[id];
  if (existing && existing.status === 'active') {
    throw new Error('DUPLICATE_ROLE: User already holds this active role.');
  }

  const ts = nowIso();
  const assignment: UserRoleAssignment = {
    id,
    userId: actorUid,
    roleKey,
    status: 'pending',
    scope,
    requestedReason: (reason || '').trim().slice(0, 1000),
    createdAt: existing?.createdAt || ts,
    updatedAt: ts,
  };
  store.roleAssignments[id] = assignment;

  appendAudit(store, {
    actorUid,
    actorRoles: getActiveRoles(store, actorUid),
    action: 'role_requested',
    targetUid: actorUid,
    roleKey,
    scopeSummary: formatScopeSummary(scope),
  });
  return assignment;
}

/** Validates whether `actorUid` is authorized to approve/revoke `roleKey` in `targetScope` */
function canAdminManageRole(
  store: MultiRoleStoreState,
  actorUid: string,
  targetUid: string,
  roleKey: MultiRoleKey,
  targetScope: GeoAssignmentScope
): boolean {
  const actorIdentity = store.identities[actorUid];
  if (!actorIdentity || actorIdentity.accountStatus !== 'active') return false;
  if (actorUid === targetUid && roleKey !== 'public_user') return false; // Never self-approve/revoke privileged roles!

  const actorAssignments = getActiveRoleAssignments(store, actorUid);
  const isNationalAdmin = actorAssignments.some((a) => a.roleKey === 'national_admin');
  if (isNationalAdmin) return true;

  if (PRIVILEGED_ROLES.has(roleKey)) return false;

  for (const a of actorAssignments) {
    if (
      a.roleKey === 'state_team' &&
      REGIONAL_GRANTABLE_BY_STATE.has(roleKey) &&
      doesScopeContain(a.scope, targetScope)
    ) {
      return true;
    }
    if (
      a.roleKey === 'district_team' &&
      REGIONAL_GRANTABLE_BY_DISTRICT.has(roleKey) &&
      doesScopeContain(a.scope, targetScope)
    ) {
      return true;
    }
  }
  return false;
}

/** Authorized administrator approves/assigns an additional role on the SAME existing UID */
export function approveRoleAssignment(
  store: MultiRoleStoreState,
  actorUid: string,
  targetUid: string,
  roleKey: MultiRoleKey,
  rawScope?: Partial<GeoAssignmentScope>,
  reason?: string
): { assignment: UserRoleAssignment; claimVersion: number } {
  const targetIdentity = store.identities[targetUid];
  if (!targetIdentity) throw new Error('NOT_FOUND: Target user does not exist.');
  if (!MULTI_ROLE_DEFINITIONS[roleKey]) throw new Error('INVALID_ROLE: Unknown role key.');

  const scope = normalizeScope(rawScope || store.roleAssignments[assignmentId(targetUid, roleKey)]?.scope);

  if (!canAdminManageRole(store, actorUid, targetUid, roleKey, scope)) {
    appendAudit(store, {
      actorUid,
      actorRoles: getActiveRoles(store, actorUid),
      action: 'unauthorized_attempt',
      targetUid,
      roleKey,
      scopeSummary: formatScopeSummary(scope),
      reason: 'Unauthorized role approval attempt blocked.',
    });
    throw new Error('FORBIDDEN: Not authorized to grant this role in the specified region.');
  }

  const ts = nowIso();
  const id = assignmentId(targetUid, roleKey);
  const existing = store.roleAssignments[id];
  const assignment: UserRoleAssignment = {
    id,
    userId: targetUid,
    roleKey,
    status: 'active',
    scope,
    requestedReason: existing?.requestedReason,
    approvedByUid: actorUid,
    approvedAt: ts,
    revokedByUid: null,
    revokedAt: null,
    revocationReason: null,
    createdAt: existing?.createdAt || ts,
    updatedAt: ts,
  };
  store.roleAssignments[id] = assignment;

  targetIdentity.claimVersion += 1;
  targetIdentity.legacyPrimaryRole = deriveLegacyRoleFromMultiRoles(getActiveRoles(store, targetUid));

  appendAudit(store, {
    actorUid,
    actorRoles: getActiveRoles(store, actorUid),
    action: 'role_approved',
    targetUid,
    roleKey,
    scopeSummary: formatScopeSummary(scope),
    reason: (reason || '').trim().slice(0, 500),
    claimVersionAfter: targetIdentity.claimVersion,
  });

  return { assignment, claimVersion: targetIdentity.claimVersion };
}

/** Authorized administrator revokes a specific role without deleting the user account or other roles */
export function revokeRoleAssignment(
  store: MultiRoleStoreState,
  actorUid: string,
  targetUid: string,
  roleKey: MultiRoleKey,
  reason: string
): { assignment: UserRoleAssignment; claimVersion: number } {
  const targetIdentity = store.identities[targetUid];
  if (!targetIdentity) throw new Error('NOT_FOUND: Target user does not exist.');

  const id = assignmentId(targetUid, roleKey);
  const existing = store.roleAssignments[id];
  if (!existing) throw new Error('NOT_FOUND: Role assignment does not exist.');
  if (roleKey === 'public_user') {
    throw new Error('FORBIDDEN: Base public_user role cannot be revoked; suspend account instead.');
  }

  if (!canAdminManageRole(store, actorUid, targetUid, roleKey, existing.scope)) {
    appendAudit(store, {
      actorUid,
      actorRoles: getActiveRoles(store, actorUid),
      action: 'unauthorized_attempt',
      targetUid,
      roleKey,
      scopeSummary: formatScopeSummary(existing.scope),
      reason: 'Unauthorized role revocation attempt blocked.',
    });
    throw new Error('FORBIDDEN: Not authorized to revoke this role in the specified region.');
  }

  const ts = nowIso();
  existing.status = 'revoked';
  existing.revokedByUid = actorUid;
  existing.revokedAt = ts;
  existing.revocationReason = reason.trim().slice(0, 500) || 'Revoked by administrator';
  existing.updatedAt = ts;

  targetIdentity.claimVersion += 1;
  targetIdentity.legacyPrimaryRole = deriveLegacyRoleFromMultiRoles(getActiveRoles(store, targetUid));

  appendAudit(store, {
    actorUid,
    actorRoles: getActiveRoles(store, actorUid),
    action: 'role_revoked',
    targetUid,
    roleKey,
    scopeSummary: formatScopeSummary(existing.scope),
    reason: existing.revocationReason,
    claimVersionAfter: targetIdentity.claimVersion,
  });

  return { assignment: existing, claimVersion: targetIdentity.claimVersion };
}

/** Authorized administrator suspends or reactivates an account (never self-suspend!) */
export function setAccountStatus(
  store: MultiRoleStoreState,
  actorUid: string,
  targetUid: string,
  nextStatus: UserStatus,
  reason: string
): UserIdentityRecord {
  const actorIdentity = store.identities[actorUid];
  const targetIdentity = store.identities[targetUid];
  if (!actorIdentity || actorIdentity.accountStatus !== 'active') {
    throw new Error('FORBIDDEN: Actor account must be active.');
  }
  if (!targetIdentity) throw new Error('NOT_FOUND: Target user not found.');
  if (actorUid === targetUid) throw new Error('FORBIDDEN: Cannot change your own account status.');

  const actorIsNational = getActiveRoles(store, actorUid).includes('national_admin');
  const targetIsNational = getActiveRoles(store, targetUid).includes('national_admin');
  if (targetIsNational && !actorIsNational) {
    appendAudit(store, {
      actorUid,
      actorRoles: getActiveRoles(store, actorUid),
      action: 'unauthorized_attempt',
      targetUid,
      reason: 'Non-national actor attempted to alter National Administrator status.',
    });
    throw new Error('FORBIDDEN: Only National Administrator can modify another National Administrator.');
  }

  if (!actorIsNational) {
    // Regional suspension allowed ONLY for State Team when ALL non-base roles are inside their state scope
    const targetScopes = Object.values(store.roleAssignments)
      .filter((r) => r.userId === targetUid && r.status === 'active' && r.roleKey !== 'public_user')
      .map((r) => r.scope);
    const canRegionalSuspend =
      targetScopes.length > 0 &&
      targetScopes.every((sc) => hasPermission(store, actorUid, 'users:suspend_regional', sc));
    if (!canRegionalSuspend) {
      appendAudit(store, {
        actorUid,
        actorRoles: getActiveRoles(store, actorUid),
        action: 'unauthorized_attempt',
        targetUid,
        reason: 'Unauthorized account status change blocked.',
      });
      throw new Error('FORBIDDEN: Insufficient regional/admin authority to change account status.');
    }
  }

  const ts = nowIso();
  targetIdentity.accountStatus = nextStatus;
  targetIdentity.claimVersion += 1;
  if (nextStatus === 'suspended') {
    targetIdentity.suspendedReason = reason.trim().slice(0, 500) || 'Suspended by administrator';
    targetIdentity.suspendedByUid = actorUid;
    targetIdentity.suspendedAt = ts;
  } else if (nextStatus === 'active') {
    targetIdentity.suspendedReason = null;
    targetIdentity.suspendedByUid = null;
    targetIdentity.suspendedAt = null;
  }

  appendAudit(store, {
    actorUid,
    actorRoles: getActiveRoles(store, actorUid),
    action: nextStatus === 'suspended' ? 'account_suspended' : 'account_reactivated',
    targetUid,
    reason: reason.trim().slice(0, 500),
    claimVersionAfter: targetIdentity.claimVersion,
  });

  return targetIdentity;
}

/** Reads audit logs strictly for National Admin or scoped regional reviewers */
export function queryAuthAuditLogs(
  store: MultiRoleStoreState,
  actorUid: string,
  limit: number = 100
): AuthAuditLogEntry[] {
  if (hasPermission(store, actorUid, 'audit:read_all')) {
    return store.auditLogs.slice(-Math.min(limit, 500)).reverse();
  }
  if (hasPermission(store, actorUid, 'audit:read_regional')) {
    return store.auditLogs
      .filter((l) => l.action !== 'unauthorized_attempt' || l.targetUid === actorUid)
      .slice(-Math.min(limit, 200))
      .reverse();
  }
  throw new Error('FORBIDDEN: Insufficient permissions to read authorization audit logs.');
}

/** Lists role assignments strictly for National Admin or regional role approvers */
export function listRoleAssignmentsForAdmin(
  store: MultiRoleStoreState,
  actorUid: string,
  statusFilter?: string
): {
  assignments: UserRoleAssignment[];
  pendingCount: number;
} {
  const canReadAll = hasPermission(store, actorUid, 'roles:approve_privileged') || hasPermission(store, actorUid, 'audit:read_all');
  const canReadRegional = hasPermission(store, actorUid, 'roles:approve_regional');
  if (!canReadAll && !canReadRegional) {
    throw new Error('FORBIDDEN: Insufficient permissions to review role assignments.');
  }

  const all = Object.values(store.roleAssignments);
  const pendingCount = all.filter((a) => a.status === 'pending').length;
  const filtered = statusFilter && statusFilter !== 'all'
    ? all.filter((a) => a.status === statusFilter)
    : all;

  filtered.sort((a, b) => {
    if (a.status === 'pending' && b.status !== 'pending') return -1;
    if (a.status !== 'pending' && b.status === 'pending') return 1;
    return b.updatedAt.localeCompare(a.updatedAt);
  });

  return { assignments: filtered.slice(0, 200), pendingCount };
}
