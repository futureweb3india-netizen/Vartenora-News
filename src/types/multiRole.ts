/**
 * Multi-Role Authorization Types & Catalog — Vartenora Integrated Network
 *
 * Extends (never replaces) existing 6 legacy UserRole values (`src/types/user.ts`).
 * A single authenticated Firebase Auth UID may hold multiple approved roles
 * stored separately from profile data in `/user_roles/{uid}_{roleKey}`.
 */

import type { UserRole, UserStatus } from './user';

export type MultiRoleKey =
  | 'public_user'
  | 'freelancer'
  | 'reporter'
  | 'citizen_contributor'
  | 'wfh_contributor'
  | 'farmer_producer'
  | 'business_owner'
  | 'village_opportunity_partner'
  | 'ward_coordinator'
  | 'block_coordinator'
  | 'district_team'
  | 'state_team'
  | 'franchise_owner'
  | 'editor'
  | 'trainer'
  | 'finance_operator'
  | 'national_admin';

export type RoleAssignmentStatus = 'pending' | 'active' | 'suspended' | 'revoked' | 'rejected';

export type GeoScopeLevel = 'national' | 'state' | 'district' | 'block' | 'village_ward';

export interface GeoAssignmentScope {
  geoLevel: GeoScopeLevel;
  countryId: string;
  stateId: string | null;
  districtId: string | null;
  blockId: string | null;
  villageId: string | null;
  wardId: string | null;
}

export type PermissionKey =
  | 'profile:edit_self'
  | 'news:read_public'
  | 'news:submit_draft'
  | 'news:submit_citizen_tip'
  | 'news:approve_publish'
  | 'news:manage_assignments'
  | 'work:post'
  | 'work:apply'
  | 'work:submit_deliverable'
  | 'business:manage_own'
  | 'business:verify'
  | 'farmer:manage_own'
  | 'farmer:verify'
  | 'partner:serve_local_requests'
  | 'course:enroll'
  | 'course:teach'
  | 'course:publish'
  | 'directory:view_region'
  | 'directory:endorse_region'
  | 'directory:approve_region'
  | 'vigyapan:submit'
  | 'vigyapan:approve_region'
  | 'finance:view_own_ledger'
  | 'finance:review_payouts'
  | 'finance:view_all_payments'
  | 'roles:request_self'
  | 'roles:approve_regional'
  | 'roles:approve_privileged'
  | 'users:suspend_regional'
  | 'users:suspend_any'
  | 'audit:read_regional'
  | 'audit:read_all'
  | 'platform:manage_settings';

export interface MultiRoleDefinition {
  key: MultiRoleKey;
  shortClaimCode: string; // Compact 2-char code for optional Custom Claims (< 900B budget)
  labelEn: string;
  labelHi: string;
  hierarchyLevel: number;
  requiredGeoLevel: GeoScopeLevel;
  selfRequestable: boolean; // True = user may submit a `pending` request; NEVER auto-approved for privileged roles
  autoGrantOnSignup?: boolean;
  legacyRoleMapping: UserRole; // Backward compatibility with existing ProtectedRoute/rbac.ts
  permissions: readonly PermissionKey[];
  descriptionEn: string;
}

export const MULTI_ROLE_DEFINITIONS: Record<MultiRoleKey, MultiRoleDefinition> = {
  public_user: {
    key: 'public_user',
    shortClaimCode: 'pu',
    labelEn: 'Public User',
    labelHi: 'पाठक / नागरिक',
    hierarchyLevel: 10,
    requiredGeoLevel: 'national',
    selfRequestable: false,
    autoGrantOnSignup: true,
    legacyRoleMapping: 'user',
    permissions: [
      'profile:edit_self',
      'news:read_public',
      'work:post',
      'course:enroll',
      'finance:view_own_ledger',
      'roles:request_self',
    ],
    descriptionEn: 'Default authenticated citizen/reader account.',
  },
  citizen_contributor: {
    key: 'citizen_contributor',
    shortClaimCode: 'cc',
    labelEn: 'Citizen Contributor',
    labelHi: 'नागरिक योगदानकर्ता',
    hierarchyLevel: 15,
    requiredGeoLevel: 'village_ward',
    selfRequestable: true,
    legacyRoleMapping: 'user',
    permissions: ['profile:edit_self', 'news:read_public', 'news:submit_citizen_tip', 'roles:request_self'],
    descriptionEn: 'Verified local citizen submitting civic issues and community tips.',
  },
  wfh_contributor: {
    key: 'wfh_contributor',
    shortClaimCode: 'wf',
    labelEn: 'Work From Home Contributor',
    labelHi: 'वर्क फ्रॉम होम योगदानकर्ता',
    hierarchyLevel: 18,
    requiredGeoLevel: 'national',
    selfRequestable: true,
    legacyRoleMapping: 'user',
    permissions: [
      'profile:edit_self',
      'news:read_public',
      'work:apply',
      'work:submit_deliverable',
      'finance:view_own_ledger',
      'roles:request_self',
    ],
    descriptionEn: 'Remote approved contributor completing assigned digital tasks.',
  },
  freelancer: {
    key: 'freelancer',
    shortClaimCode: 'fl',
    labelEn: 'Freelancer',
    labelHi: 'फ्रीलांसर',
    hierarchyLevel: 20,
    requiredGeoLevel: 'national',
    selfRequestable: true,
    legacyRoleMapping: 'user',
    permissions: [
      'profile:edit_self',
      'news:read_public',
      'work:apply',
      'work:submit_deliverable',
      'vigyapan:submit',
      'finance:view_own_ledger',
      'roles:request_self',
    ],
    descriptionEn: 'Approved independent specialist delivering milestone-based work.',
  },
  farmer_producer: {
    key: 'farmer_producer',
    shortClaimCode: 'fp',
    labelEn: 'Farmer / Producer',
    labelHi: 'किसान / उत्पादक',
    hierarchyLevel: 20,
    requiredGeoLevel: 'village_ward',
    selfRequestable: true,
    legacyRoleMapping: 'user',
    permissions: ['profile:edit_self', 'news:read_public', 'farmer:manage_own', 'finance:view_own_ledger', 'roles:request_self'],
    descriptionEn: 'Verified farmer, FPO, SHG, dairy, or rural artisan producer.',
  },
  business_owner: {
    key: 'business_owner',
    shortClaimCode: 'bo',
    labelEn: 'Business Owner',
    labelHi: 'व्यवसाय स्वामी',
    hierarchyLevel: 20,
    requiredGeoLevel: 'district',
    selfRequestable: true,
    legacyRoleMapping: 'user',
    permissions: ['profile:edit_self', 'news:read_public', 'business:manage_own', 'work:post', 'vigyapan:submit', 'finance:view_own_ledger', 'roles:request_self'],
    descriptionEn: 'Local business, MSME, startup, NGO, or service provider.',
  },
  village_opportunity_partner: {
    key: 'village_opportunity_partner',
    shortClaimCode: 'vp',
    labelEn: 'Village Opportunity Partner',
    labelHi: 'ग्राम अवसर सहभागी',
    hierarchyLevel: 25,
    requiredGeoLevel: 'village_ward',
    selfRequestable: true,
    legacyRoleMapping: 'user',
    permissions: [
      'profile:edit_self',
      'news:read_public',
      'partner:serve_local_requests',
      'directory:view_region',
      'vigyapan:submit',
      'finance:view_own_ledger',
      'roles:request_self',
    ],
    descriptionEn: 'Authorized village-level service facilitation center operator.',
  },
  reporter: {
    key: 'reporter',
    shortClaimCode: 'rp',
    labelEn: 'Reporter',
    labelHi: 'संवाददाता / रिपोर्टर',
    hierarchyLevel: 30,
    requiredGeoLevel: 'district',
    selfRequestable: true,
    legacyRoleMapping: 'reporter',
    permissions: [
      'profile:edit_self',
      'news:read_public',
      'news:submit_draft',
      'vigyapan:submit',
      'directory:view_region',
      'finance:view_own_ledger',
      'roles:request_self',
    ],
    descriptionEn: 'Field journalist covering local beats within assigned district/block.',
  },
  trainer: {
    key: 'trainer',
    shortClaimCode: 'tr',
    labelEn: 'Trainer',
    labelHi: 'प्रशिक्षक',
    hierarchyLevel: 35,
    requiredGeoLevel: 'national',
    selfRequestable: true,
    legacyRoleMapping: 'correspondent',
    permissions: ['profile:edit_self', 'news:read_public', 'course:teach', 'course:enroll', 'finance:view_own_ledger', 'roles:request_self'],
    descriptionEn: 'Approved instructor authoring courses and mentoring learners.',
  },
  ward_coordinator: {
    key: 'ward_coordinator',
    shortClaimCode: 'wc',
    labelEn: 'Ward Coordinator',
    labelHi: 'वार्ड समन्वयक',
    hierarchyLevel: 32,
    requiredGeoLevel: 'village_ward',
    selfRequestable: true,
    legacyRoleMapping: 'reporter',
    permissions: [
      'profile:edit_self',
      'news:read_public',
      'news:submit_citizen_tip',
      'partner:serve_local_requests',
      'directory:view_region',
      'directory:endorse_region',
      'finance:view_own_ledger',
    ],
    descriptionEn: 'Urban ward coordinator managing ward-level opportunities & tips.',
  },
  block_coordinator: {
    key: 'block_coordinator',
    shortClaimCode: 'bc',
    labelEn: 'Block Coordinator',
    labelHi: 'ब्लॉक समन्वयक',
    hierarchyLevel: 40,
    requiredGeoLevel: 'block',
    selfRequestable: true,
    legacyRoleMapping: 'correspondent',
    permissions: [
      'profile:edit_self',
      'news:read_public',
      'news:submit_draft',
      'directory:view_region',
      'directory:endorse_region',
      'partner:serve_local_requests',
      'finance:view_own_ledger',
    ],
    descriptionEn: 'Block/taluka coordinator endorsing local village/ward applications.',
  },
  franchise_owner: {
    key: 'franchise_owner',
    shortClaimCode: 'fo',
    labelEn: 'Franchise Owner',
    labelHi: 'फ्रैंचाइज़ी प्रमुख',
    hierarchyLevel: 50,
    requiredGeoLevel: 'district',
    selfRequestable: true,
    legacyRoleMapping: 'correspondent',
    permissions: [
      'profile:edit_self',
      'news:read_public',
      'directory:view_region',
      'directory:endorse_region',
      'vigyapan:submit',
      'business:manage_own',
      'finance:view_own_ledger',
    ],
    descriptionEn: 'Authorized district/regional franchise operator (non-MLM service & ad sales).',
  },
  district_team: {
    key: 'district_team',
    shortClaimCode: 'dt',
    labelEn: 'District Team',
    labelHi: 'जिला टीम',
    hierarchyLevel: 55,
    requiredGeoLevel: 'district',
    selfRequestable: false,
    legacyRoleMapping: 'correspondent',
    permissions: [
      'profile:edit_self',
      'news:read_public',
      'news:submit_draft',
      'directory:view_region',
      'directory:endorse_region',
      'directory:approve_region',
      'vigyapan:approve_region',
      'roles:approve_regional',
      'audit:read_regional',
    ],
    descriptionEn: 'District coordination team scoped strictly to assigned district.',
  },
  editor: {
    key: 'editor',
    shortClaimCode: 'ed',
    labelEn: 'Editor',
    labelHi: 'संपादक / एडिटर',
    hierarchyLevel: 60,
    requiredGeoLevel: 'state',
    selfRequestable: false,
    legacyRoleMapping: 'editor',
    permissions: [
      'profile:edit_self',
      'news:read_public',
      'news:submit_draft',
      'news:approve_publish',
      'news:manage_assignments',
      'course:publish',
      'directory:view_region',
      'directory:endorse_region',
      'audit:read_regional',
    ],
    descriptionEn: 'Editorial approval, fact-checking, and reporter assignment lead.',
  },
  state_team: {
    key: 'state_team',
    shortClaimCode: 'st',
    labelEn: 'State Team',
    labelHi: 'राज्य टीम',
    hierarchyLevel: 70,
    requiredGeoLevel: 'state',
    selfRequestable: false,
    legacyRoleMapping: 'editor',
    permissions: [
      'profile:edit_self',
      'news:read_public',
      'news:approve_publish',
      'directory:view_region',
      'directory:endorse_region',
      'directory:approve_region',
      'vigyapan:approve_region',
      'business:verify',
      'farmer:verify',
      'roles:approve_regional',
      'users:suspend_regional',
      'audit:read_regional',
    ],
    descriptionEn: 'State-level operations and verification authority scoped to assigned state.',
  },
  finance_operator: {
    key: 'finance_operator',
    shortClaimCode: 'fn',
    labelEn: 'Finance Operator',
    labelHi: 'वित्त संचालक',
    hierarchyLevel: 75,
    requiredGeoLevel: 'national',
    selfRequestable: false,
    legacyRoleMapping: 'admin',
    permissions: [
      'profile:edit_self',
      'news:read_public',
      'finance:view_own_ledger',
      'finance:review_payouts',
      'finance:view_all_payments',
    ],
    descriptionEn: 'Dedicated financial settlement & GST/TDS reconciliation role (separated from role grants).',
  },
  national_admin: {
    key: 'national_admin',
    shortClaimCode: 'na',
    labelEn: 'National Administrator',
    labelHi: 'राष्ट्रीय प्रशासक',
    hierarchyLevel: 100,
    requiredGeoLevel: 'national',
    selfRequestable: false,
    legacyRoleMapping: 'super_admin',
    permissions: [
      'profile:edit_self',
      'news:read_public',
      'news:submit_draft',
      'news:approve_publish',
      'news:manage_assignments',
      'work:post',
      'business:verify',
      'farmer:verify',
      'course:publish',
      'directory:view_region',
      'directory:endorse_region',
      'directory:approve_region',
      'vigyapan:approve_region',
      'finance:view_own_ledger',
      'finance:view_all_payments',
      'finance:review_payouts',
      'roles:approve_regional',
      'roles:approve_privileged',
      'users:suspend_regional',
      'users:suspend_any',
      'audit:read_regional',
      'audit:read_all',
      'platform:manage_settings',
    ],
    descriptionEn: 'Supreme national governance, privileged role grants, and security audit authority.',
  },
};

export const ALL_MULTI_ROLE_KEYS = Object.keys(MULTI_ROLE_DEFINITIONS) as MultiRoleKey[];

/** Strict positive allowlist of profile fields a user may edit on their own profile */
export const SELF_EDITABLE_PROFILE_FIELDS = [
  'name',
  'photoURL',
  'phone',
  'bio',
  'designation',
  'preferredLanguage',
] as const;

export type SelfEditableProfileField = (typeof SELF_EDITABLE_PROFILE_FIELDS)[number];

/** Separated authorization record stored in `/user_roles/{uid}_{roleKey}` */
export interface UserRoleAssignment {
  id: string; // Deterministic `${userId}_${roleKey}`
  userId: string;
  roleKey: MultiRoleKey;
  status: RoleAssignmentStatus;
  scope: GeoAssignmentScope;
  requestedReason?: string;
  approvedByUid?: string | null;
  approvedAt?: string | null;
  revokedByUid?: string | null;
  revokedAt?: string | null;
  revocationReason?: string | null;
  createdAt: string;
  updatedAt: string;
}

/** Separated user profile record (NO role arrays or payment status stored here) */
export interface SeparatedUserProfile {
  uid: string;
  name: string;
  email: string; // Mirrored from identity anchor (read-only on profile patch)
  photoURL: string | null;
  phone: string | null;
  bio: string | null;
  designation: string | null;
  preferredLanguage: string;
  updatedAt: string;
}

/** Separated identity status record (mirrors Firebase Auth anchor) */
export interface UserIdentityRecord {
  uid: string;
  email: string;
  emailVerified: boolean;
  accountStatus: UserStatus;
  claimVersion: number;
  legacyPrimaryRole: UserRole;
  createdAt: string;
  suspendedReason?: string | null;
  suspendedByUid?: string | null;
  suspendedAt?: string | null;
}

/** Immutable audit log entry for every administrative authorization action */
export interface AuthAuditLogEntry {
  id: string;
  actorUid: string;
  actorRoles: MultiRoleKey[];
  action:
    | 'user_registered'
    | 'legacy_user_synced'
    | 'role_requested'
    | 'role_approved'
    | 'role_revoked'
    | 'role_rejected'
    | 'account_suspended'
    | 'account_reactivated'
    | 'unauthorized_attempt'
    | 'profile_updated';
  targetUid: string;
  roleKey?: MultiRoleKey;
  scopeSummary?: string;
  reason?: string;
  claimVersionAfter?: number;
  timestamp: string;
}

/** Compact Firebase Custom Claims payload (stays well below Firebase's 1000-byte cap) */
export interface CompactCustomClaims {
  r: string[]; // Short 2-char role codes (e.g. ['pu', 'fl', 'fp'])
  s: 'a' | 'i' | 's'; // active | inactive | suspended
  v: number; // Monotonic claimVersion for token refresh checks
}

/** Safe bidirectional mapping from legacy UserRole -> initial MultiRoleKey */
export function mapLegacyRoleToMultiRole(legacyRole: UserRole): MultiRoleKey {
  switch (legacyRole) {
    case 'super_admin':
    case 'admin':
      return 'national_admin';
    case 'editor':
      return 'editor';
    case 'correspondent':
    case 'reporter':
      return 'reporter';
    default:
      return 'public_user';
  }
}

/** Highest-privilege legacy role for backward compatibility with existing UI routes */
export function deriveLegacyRoleFromMultiRoles(roles: MultiRoleKey[]): UserRole {
  if (roles.length === 0) return 'user';
  const legacyOrder: Record<UserRole, number> = {
    user: 10,
    reporter: 30,
    correspondent: 40,
    editor: 60,
    admin: 80,
    super_admin: 100,
  };
  let best: UserRole = 'user';
  for (const key of roles) {
    const def = MULTI_ROLE_DEFINITIONS[key];
    if (def && legacyOrder[def.legacyRoleMapping] > legacyOrder[best]) {
      best = def.legacyRoleMapping;
    }
  }
  return best;
}
