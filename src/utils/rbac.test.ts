import {
  hasRole,
  hasAnyRole,
  canAccess,
  canAccessRoute,
  ROUTE_PERMISSIONS
} from './rbac';
import { UserProfile, UserRole } from '../types/user';

export const runRbacTests = () => {
  const results: { test: string; passed: boolean; details?: string }[] = [];

  const assert = (condition: boolean, testName: string, details?: string) => {
    results.push({ test: testName, passed: condition, details });
    if (!condition) {
      console.error(`FAILED: ${testName}`, details);
    }
  };

  // 1. Test hasRole hierarchy
  assert(hasRole('super_admin', 'admin'), 'super_admin satisfies admin role');
  assert(hasRole('super_admin', 'user'), 'super_admin satisfies user role');
  assert(hasRole('admin', 'editor'), 'admin satisfies editor role');
  assert(hasRole('editor', 'reporter'), 'editor satisfies reporter role');
  assert(hasRole('reporter', 'user'), 'reporter satisfies user role');
  assert(!hasRole('user', 'admin'), 'normal user cannot satisfy admin role');
  assert(!hasRole('reporter', 'editor'), 'reporter cannot satisfy editor role');
  assert(hasRole('editor', 'editor', true), 'exact check passes for matching role');
  assert(!hasRole('admin', 'editor', true), 'exact check rejects hierarchical superior role');

  // 2. Test hasAnyRole
  assert(hasAnyRole('user', ['user', 'reporter']), 'user matches allowed list');
  assert(!hasAnyRole('user', ['admin', 'super_admin']), 'user rejected for admin list');
  assert(hasAnyRole('super_admin', ['admin']), 'super_admin passes any role requirement');

  // 3. Test canAccess with mock profiles
  const activeUserProfile: UserProfile = {
    uid: 'u-1',
    name: 'Reader One',
    email: 'reader@vartenora.com',
    photoURL: null,
    phone: null,
    role: 'user',
    status: 'active',
    emailVerified: true,
    createdAt: 0,
    updatedAt: 0,
  };

  const suspendedProfile: UserProfile = {
    ...activeUserProfile,
    status: 'suspended',
  };

  const inactiveProfile: UserProfile = {
    ...activeUserProfile,
    status: 'inactive',
  };

  const adminProfile: UserProfile = {
    ...activeUserProfile,
    role: 'admin',
  };

  const editorProfile: UserProfile = {
    ...activeUserProfile,
    role: 'editor',
  };

  const reporterProfile: UserProfile = {
    ...activeUserProfile,
    role: 'reporter',
  };

  // Unauthenticated
  const unauthDecision = canAccess(null, ['user']);
  assert(!unauthDecision.allowed && unauthDecision.reason === 'unauthenticated', 'Unauthenticated check denies access');

  // Suspended account
  const suspendedDecision = canAccess(suspendedProfile, ['user']);
  assert(!suspendedDecision.allowed && suspendedDecision.reason === 'suspended', 'Suspended account denies access');

  // Inactive account
  const inactiveDecision = canAccess(inactiveProfile, ['user']);
  assert(!inactiveDecision.allowed && inactiveDecision.reason === 'inactive', 'Inactive account denies access');

  // Standard user trying to access admin
  const userAdminDecision = canAccess(activeUserProfile, ['admin', 'super_admin']);
  assert(!userAdminDecision.allowed && userAdminDecision.reason === 'unauthorized', 'User accessing admin route denied 403');

  // Admin accessing admin
  const adminAdminDecision = canAccess(adminProfile, ['admin', 'super_admin']);
  assert(adminAdminDecision.allowed, 'Admin accessing admin route approved');

  // Reporter accessing reporter
  const reporterDecision = canAccess(reporterProfile, ['reporter', 'correspondent', 'editor', 'admin', 'super_admin']);
  assert(reporterDecision.allowed, 'Reporter accessing reporter route approved');

  // Editor accessing editor
  const editorDecision = canAccess(editorProfile, ['editor', 'admin', 'super_admin']);
  assert(editorDecision.allowed, 'Editor accessing editorial route approved');

  // 4. Test Route Permission Registry
  assert(canAccessRoute('home', null).allowed, 'Public home route allows anonymous access');
  assert(canAccessRoute('category', null).allowed, 'Public category route allows anonymous access');
  assert(canAccessRoute('article', null).allowed, 'Public article route allows anonymous access');
  assert(!canAccessRoute('admin', null).allowed, 'Admin route rejects anonymous access');
  assert(!canAccessRoute('admin', activeUserProfile).allowed, 'Admin route rejects standard user');
  assert(canAccessRoute('admin', adminProfile).allowed, 'Admin route permits admin user');
  assert(canAccessRoute('user-dashboard', activeUserProfile).allowed, 'User dashboard permits standard user');
  assert(!canAccessRoute('editorial-dashboard', activeUserProfile).allowed, 'Editorial dashboard rejects standard user');
  assert(canAccessRoute('editorial-dashboard', editorProfile).allowed, 'Editorial dashboard permits editor');

  // Strict 6-panel authority separation checks
  const correspondentProfile: UserProfile = { ...activeUserProfile, role: 'correspondent' };
  const superAdminProfile: UserProfile = { ...activeUserProfile, role: 'super_admin' };
  assert(canAccessRoute('reporter-dashboard', reporterProfile).allowed, 'Reporter can open reporter-dashboard');
  assert(!canAccessRoute('correspondent-dashboard', reporterProfile).allowed, 'Reporter (L30) blocked from correspondent-dashboard (L40)');
  assert(!canAccessRoute('editorial-dashboard', reporterProfile).allowed, 'Reporter (L30) blocked from editorial-dashboard (L60)');
  assert(canAccessRoute('correspondent-dashboard', correspondentProfile).allowed, 'Correspondent (L40) can open correspondent-dashboard');
  assert(!canAccessRoute('editorial-dashboard', correspondentProfile).allowed, 'Correspondent (L40) blocked from editorial-dashboard (L60)');
  assert(!canAccessRoute('admin', editorProfile).allowed, 'Editor (L60) blocked from admin (L80)');
  assert(canAccessRoute('admin-scoring-rules', adminProfile).allowed, 'Admin (L80) can open admin-scoring-rules');
  assert(!canAccessRoute('super-admin', adminProfile).allowed, 'Admin (L80) blocked from super-admin (L100)');
  assert(canAccessRoute('super-admin', superAdminProfile).allowed, 'Super Admin (L100) can open super-admin');

  const allPassed = results.every((r) => r.passed);
  console.log(`[RBAC Tests] Completed ${results.length} assertions. All passed: ${allPassed}`);
  return { results, allPassed };
};
