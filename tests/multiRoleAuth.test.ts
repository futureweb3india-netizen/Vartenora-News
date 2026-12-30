/**
 * Comprehensive Multi-Role Authorization Test Suite
 *
 * Covers all required test scenarios:
 *  1. Existing user login (UID & role preservation)
 *  2. New user registration (public_user only, no duplicate accounts)
 *  3. Multiple role assignment on a single UID
 *  4. Unauthorized role escalation & disallowed profile field edits
 *  5. Suspended user access lockout & reactivation
 *  6. Regional access restrictions (state/district/block/village/ward containment)
 *  7. Admin access restrictions, self-suspension guard, audit logging & revocation
 *  8. Firebase Custom Claims compact budget (< 900 bytes) & claimVersion refresh signal
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  approveRoleAssignment,
  buildCompactCustomClaims,
  createEmptyMultiRoleStore,
  getActiveRoles,
  hasPermission,
  MAX_CUSTOM_CLAIMS_BYTES,
  queryAuthAuditLogs,
  requestAdditionalRole,
  revokeRoleAssignment,
  setAccountStatus,
  syncOrRegisterUser,
  updateOwnProfile,
} from '../server/authorizationEngine';
import { ALL_MULTI_ROLE_KEYS } from '../src/types/multiRole';

const seedBaseStore = () => {
  const store = createEmptyMultiRoleStore();
  // Existing National Administrator (legacy super_admin UID preserved)
  syncOrRegisterUser(store, {
    uid: 'uid_nat_admin',
    email: 'admin@vartenora.test',
    name: 'National Admin',
    emailVerified: true,
    isExistingLegacyUser: true,
    legacyRoleHint: 'super_admin',
  });
  // Existing MP State Team member
  syncOrRegisterUser(store, {
    uid: 'uid_state_mp',
    email: 'mp.state@vartenora.test',
    name: 'MP State Lead',
    emailVerified: true,
    isExistingLegacyUser: true,
    legacyRoleHint: 'user',
  });
  approveRoleAssignment(store, 'uid_nat_admin', 'uid_state_mp', 'state_team', {
    geoLevel: 'state',
    countryId: 'IN',
    stateId: 'madhya_pradesh',
  });
  // Existing Bhopal District Team member
  syncOrRegisterUser(store, {
    uid: 'uid_dist_bpl',
    email: 'bpl.dist@vartenora.test',
    name: 'Bhopal District Lead',
    emailVerified: true,
    isExistingLegacyUser: true,
    legacyRoleHint: 'user',
  });
  approveRoleAssignment(store, 'uid_state_mp', 'uid_dist_bpl', 'district_team', {
    geoLevel: 'district',
    countryId: 'IN',
    stateId: 'madhya_pradesh',
    districtId: 'bhopal',
  });
  return store;
};

test('1. Existing user login preserves UID, status, and existing roles without creating duplicates', () => {
  const store = seedBaseStore();
  const initialIdentityCount = Object.keys(store.identities).length;

  const login1 = syncOrRegisterUser(store, {
    uid: 'uid_nat_admin',
    email: 'admin@vartenora.test',
    emailVerified: true,
  });
  assert.equal(login1.isNew, false);
  assert.equal(login1.identity.uid, 'uid_nat_admin');
  assert.ok(login1.roles.includes('national_admin'));
  assert.equal(Object.keys(store.identities).length, initialIdentityCount);
});

test('2. New user registration always starts with public_user only (ignores legacy hints)', () => {
  const store = seedBaseStore();
  const reg = syncOrRegisterUser(store, {
    uid: 'uid_new_reader',
    email: 'newuser@vartenora.test',
    name: 'New Citizen',
    isExistingLegacyUser: false,
    legacyRoleHint: 'super_admin', // Attempted spoof MUST be ignored!
  });
  assert.equal(reg.isNew, true);
  assert.deepEqual(reg.roles, ['public_user']);
  assert.equal(hasPermission(store, 'uid_new_reader', 'roles:approve_privileged'), false);
});

test('3. Multiple role assignment works cleanly on ONE single Firebase UID', () => {
  const store = seedBaseStore();
  syncOrRegisterUser(store, {
    uid: 'uid_multi_1',
    email: 'ramesh@vartenora.test',
    name: 'Ramesh Kumar',
  });

  // Same UID requests Farmer, Freelancer, and Village Opportunity Partner
  const r1 = requestAdditionalRole(store, 'uid_multi_1', 'farmer_producer', {
    geoLevel: 'village_ward',
    countryId: 'IN',
    stateId: 'madhya_pradesh',
    districtId: 'bhopal',
    blockId: 'berasia',
    villageId: 'ratibad',
  }, 'Registered organic vegetable farmer');
  assert.equal(r1.status, 'pending');

  requestAdditionalRole(store, 'uid_multi_1', 'freelancer', { geoLevel: 'national', countryId: 'IN' });
  requestAdditionalRole(store, 'uid_multi_1', 'village_opportunity_partner', {
    geoLevel: 'village_ward',
    countryId: 'IN',
    stateId: 'madhya_pradesh',
    districtId: 'bhopal',
    blockId: 'berasia',
    villageId: 'ratibad',
  });

  // Before approval, permissions are NOT granted
  assert.equal(hasPermission(store, 'uid_multi_1', 'farmer:manage_own'), false);
  assert.equal(hasPermission(store, 'uid_multi_1', 'work:apply'), false);

  // Authorized approvals on the exact same UID (State Team cannot grant national-scoped role!)
  assert.throws(() => approveRoleAssignment(store, 'uid_state_mp', 'uid_multi_1', 'freelancer'), /FORBIDDEN/);
  approveRoleAssignment(store, 'uid_dist_bpl', 'uid_multi_1', 'farmer_producer');
  approveRoleAssignment(store, 'uid_nat_admin', 'uid_multi_1', 'freelancer');
  approveRoleAssignment(store, 'uid_dist_bpl', 'uid_multi_1', 'village_opportunity_partner');

  const roles = getActiveRoles(store, 'uid_multi_1');
  assert.ok(roles.includes('public_user'));
  assert.ok(roles.includes('farmer_producer'));
  assert.ok(roles.includes('freelancer'));
  assert.ok(roles.includes('village_opportunity_partner'));
  assert.equal(Object.keys(store.identities).filter((u) => u === 'uid_multi_1').length, 1);

  assert.equal(hasPermission(store, 'uid_multi_1', 'farmer:manage_own'), true);
  assert.equal(hasPermission(store, 'uid_multi_1', 'work:apply'), true);
  assert.equal(hasPermission(store, 'uid_multi_1', 'partner:serve_local_requests'), true);
});

test('4. Unauthorized role escalation & protected profile field tampering are strictly blocked', () => {
  const store = seedBaseStore();
  syncOrRegisterUser(store, { uid: 'uid_alice', email: 'alice@vartenora.test', name: 'Alice' });

  // Cannot self-request non-requestable privileged roles
  assert.throws(() => requestAdditionalRole(store, 'uid_alice', 'national_admin'), /FORBIDDEN_ROLE_REQUEST/);
  assert.throws(() => requestAdditionalRole(store, 'uid_alice', 'finance_operator'), /FORBIDDEN_ROLE_REQUEST/);
  assert.throws(() => requestAdditionalRole(store, 'uid_alice', 'editor'), /FORBIDDEN_ROLE_REQUEST/);

  // Cannot self-approve own role
  assert.throws(() => approveRoleAssignment(store, 'uid_alice', 'uid_alice', 'reporter'), /FORBIDDEN/);

  // District team CANNOT grant privileged roles (national_admin, finance_operator, editor, state_team)
  assert.throws(() => approveRoleAssignment(store, 'uid_dist_bpl', 'uid_alice', 'national_admin'), /FORBIDDEN/);
  assert.throws(() => approveRoleAssignment(store, 'uid_dist_bpl', 'uid_alice', 'finance_operator'), /FORBIDDEN/);
  assert.throws(() => approveRoleAssignment(store, 'uid_dist_bpl', 'uid_alice', 'editor'), /FORBIDDEN/);
  assert.throws(() => approveRoleAssignment(store, 'uid_dist_bpl', 'uid_alice', 'state_team'), /FORBIDDEN/);

  // Disallowed profile field edits are blocked (role, status, email, kycTier, uid)
  assert.throws(() => updateOwnProfile(store, 'uid_alice', { role: 'super_admin' }), /FORBIDDEN_FIELD/);
  assert.throws(() => updateOwnProfile(store, 'uid_alice', { accountStatus: 'active' }), /FORBIDDEN_FIELD/);
  assert.throws(() => updateOwnProfile(store, 'uid_alice', { email: 'hacked@example.com' }), /FORBIDDEN_FIELD/);

  // Permitted profile fields succeed
  const updated = updateOwnProfile(store, 'uid_alice', { name: 'Alice Sharma', bio: 'Verified citizen' });
  assert.equal(updated.name, 'Alice Sharma');
});

test('5. Suspended user loses all active permissions and cannot edit profile or request roles', () => {
  const store = seedBaseStore();
  syncOrRegisterUser(store, { uid: 'uid_rep_1', email: 'rep1@vartenora.test', name: 'Reporter One' });
  approveRoleAssignment(store, 'uid_dist_bpl', 'uid_rep_1', 'reporter', {
    geoLevel: 'district',
    countryId: 'IN',
    stateId: 'madhya_pradesh',
    districtId: 'bhopal',
  });
  assert.equal(hasPermission(store, 'uid_rep_1', 'news:submit_draft'), true);

  // Suspend user via State Team (in MP scope)
  setAccountStatus(store, 'uid_state_mp', 'uid_rep_1', 'suspended', 'Policy violation review');
  assert.deepEqual(getActiveRoles(store, 'uid_rep_1'), []);
  assert.equal(hasPermission(store, 'uid_rep_1', 'news:submit_draft'), false);
  assert.throws(() => updateOwnProfile(store, 'uid_rep_1', { name: 'Blocked Edit' }), /FORBIDDEN_SUSPENDED/);
  assert.throws(() => requestAdditionalRole(store, 'uid_rep_1', 'freelancer'), /FORBIDDEN_SUSPENDED/);

  // Reactivation restores UID and approved roles without duplication
  setAccountStatus(store, 'uid_state_mp', 'uid_rep_1', 'active', 'Review cleared');
  assert.ok(getActiveRoles(store, 'uid_rep_1').includes('reporter'));
  assert.equal(hasPermission(store, 'uid_rep_1', 'news:submit_draft'), true);
});

test('6. Regional access restrictions block cross-state and cross-district operations', () => {
  const store = seedBaseStore();
  syncOrRegisterUser(store, { uid: 'uid_up_user', email: 'up@vartenora.test', name: 'UP Member' });

  // MP State Team CANNOT approve role in Uttar Pradesh
  assert.throws(
    () =>
      approveRoleAssignment(store, 'uid_state_mp', 'uid_up_user', 'reporter', {
        geoLevel: 'district',
        countryId: 'IN',
        stateId: 'uttar_pradesh',
        districtId: 'lucknow',
      }),
    /FORBIDDEN/
  );

  // Bhopal District Team CANNOT approve role in Indore district (same state, wrong district)
  assert.throws(
    () =>
      approveRoleAssignment(store, 'uid_dist_bpl', 'uid_up_user', 'reporter', {
        geoLevel: 'district',
        countryId: 'IN',
        stateId: 'madhya_pradesh',
        districtId: 'indore',
      }),
    /FORBIDDEN/
  );

  // Regional permission check enforces exact scope
  assert.equal(
    hasPermission(store, 'uid_dist_bpl', 'directory:approve_region', {
      geoLevel: 'district',
      countryId: 'IN',
      stateId: 'madhya_pradesh',
      districtId: 'bhopal',
    }),
    true
  );
  assert.equal(
    hasPermission(store, 'uid_dist_bpl', 'directory:approve_region', {
      geoLevel: 'district',
      countryId: 'IN',
      stateId: 'madhya_pradesh',
      districtId: 'indore',
    }),
    false
  );
});

test('7. Admin access restrictions, role revocation, self-suspension guard, and immutable audit trail', () => {
  const store = seedBaseStore();
  syncOrRegisterUser(store, { uid: 'uid_worker', email: 'worker@vartenora.test', name: 'Worker' });
  approveRoleAssignment(store, 'uid_nat_admin', 'uid_worker', 'finance_operator');

  // Cannot self-suspend
  assert.throws(() => setAccountStatus(store, 'uid_nat_admin', 'uid_nat_admin', 'suspended', 'oops'), /FORBIDDEN/);
  // State team cannot suspend National Admin
  assert.throws(() => setAccountStatus(store, 'uid_state_mp', 'uid_nat_admin', 'suspended', 'coup'), /FORBIDDEN/);

  // Regular user cannot read audit logs
  assert.throws(() => queryAuthAuditLogs(store, 'uid_worker'), /FORBIDDEN/);

  // National Admin revokes finance_operator; claimVersion increments and audit log records action
  const beforeVer = store.identities['uid_worker'].claimVersion;
  const rev = revokeRoleAssignment(store, 'uid_nat_admin', 'uid_worker', 'finance_operator', 'Role rotation');
  assert.equal(rev.assignment.status, 'revoked');
  assert.equal(rev.claimVersion, beforeVer + 1);
  assert.equal(hasPermission(store, 'uid_worker', 'finance:review_payouts'), false);

  const logs = queryAuthAuditLogs(store, 'uid_nat_admin');
  assert.ok(logs.some((l) => l.action === 'role_revoked' && l.targetUid === 'uid_worker'));
  assert.ok(logs.some((l) => l.action === 'unauthorized_attempt'));
});

test('8. Compact Custom Claims stay well below 900 bytes even with ALL 17 roles assigned', () => {
  const store = seedBaseStore();
  syncOrRegisterUser(store, { uid: 'uid_all_roles', email: 'all@vartenora.test', name: 'All Roles Test' });
  for (const roleKey of ALL_MULTI_ROLE_KEYS) {
    if (roleKey === 'public_user') continue;
    approveRoleAssignment(store, 'uid_nat_admin', 'uid_all_roles', roleKey, {
      geoLevel: 'national',
      countryId: 'IN',
    });
  }
  const built = buildCompactCustomClaims(store, 'uid_all_roles');
  assert.equal(built.withinLimit, true);
  assert.ok(built.byteLength < MAX_CUSTOM_CLAIMS_BYTES, `Expected < 900B, got ${built.byteLength}B`);
  assert.equal(built.claims.r.length, 17);
  assert.equal('email' in (built.claims as unknown as Record<string, unknown>), false);
  assert.equal('phone' in (built.claims as unknown as Record<string, unknown>), false);
});
