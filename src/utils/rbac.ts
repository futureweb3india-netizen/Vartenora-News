import { UserProfile, UserRole, UserStatus, ROLE_LABELS } from '../types/user';

export type AccessDeniedReason =
  | 'unauthenticated'
  | 'unauthorized'
  | 'inactive'
  | 'suspended'
  | 'missing_profile';

export interface AccessDecision {
  allowed: boolean;
  reason?: AccessDeniedReason;
  message?: string;
  requiredRoles?: UserRole[];
}

/**
 * Numeric weight hierarchy for roles.
 * Higher number = higher administrative clearance.
 */
export const ROLE_HIERARCHY: Record<UserRole, number> = {
  super_admin: 100,
  admin: 80,
  editor: 60,
  correspondent: 40,
  reporter: 30,
  user: 10,
};

/**
 * Checks if a user's role satisfies a required target role.
 * By default uses role hierarchy (e.g. admin satisfies editor),
 * or strict equality if exact = true.
 */
export const hasRole = (
  userRole: UserRole | undefined | null,
  targetRole: UserRole,
  exact: boolean = false
): boolean => {
  if (!userRole) return false;
  if (userRole === 'super_admin') return true; // Super admin has universal clearance
  if (exact) return userRole === targetRole;

  return (ROLE_HIERARCHY[userRole] ?? 0) >= (ROLE_HIERARCHY[targetRole] ?? 0);
};

/**
 * Checks if a user has any of the specified roles.
 * Super Admin always returns true.
 */
export const hasAnyRole = (
  userRole: UserRole | undefined | null,
  allowedRoles: UserRole[]
): boolean => {
  if (!userRole) return false;
  if (userRole === 'super_admin') return true;
  if (!allowedRoles || allowedRoles.length === 0) return true;

  // Direct match or hierarchical match
  return allowedRoles.some((role) => userRole === role || hasRole(userRole, role));
};

/**
 * Evaluates whether a user with given profile and status can access a resource.
 * Enforces account status checks (suspended / inactive) and role clearance.
 */
export const canAccess = (
  profile: UserProfile | null | undefined,
  allowedRoles?: UserRole[]
): AccessDecision => {
  // 1. Authentication check
  if (!profile) {
    return {
      allowed: false,
      reason: 'unauthenticated',
      message: 'इस पृष्ठ को देखने के लिए कृपया पहले लॉगिन करें। (Authentication required)',
      requiredRoles: allowedRoles,
    };
  }

  // 2. Account Status checks
  if (profile.status === 'suspended') {
    return {
      allowed: false,
      reason: 'suspended',
      message: 'आपका खाता निलंबित (Suspended) है। नियमों के उल्लंघन या व्यवस्थापक समीक्षा के कारण आपकी पहुँच सीमित है।',
      requiredRoles: allowedRoles,
    };
  }

  if (profile.status === 'inactive') {
    return {
      allowed: false,
      reason: 'inactive',
      message: 'आपका खाता वर्तमान में निष्क्रिय (Inactive) है। खाता पुनः सक्रिय करने के लिए कृपया संपर्क करें।',
      requiredRoles: allowedRoles,
    };
  }

  // 3. Super Admin bypass
  if (profile.role === 'super_admin') {
    return { allowed: true };
  }

  // 4. Role Authorization check
  if (allowedRoles && allowedRoles.length > 0) {
    const isAuthorized = hasAnyRole(profile.role, allowedRoles);
    if (!isAuthorized) {
      const roleNames = allowedRoles
        .map((r) => ROLE_LABELS[r]?.hi || r)
        .join(', ');
      return {
        allowed: false,
        reason: 'unauthorized',
        message: `इस पृष्ठ तक पहुँचने के लिए आवश्यक अधिकार नहीं हैं। आवश्यक पद: ${roleNames}`,
        requiredRoles: allowedRoles,
      };
    }
  }

  return { allowed: true };
};

/**
 * Permission Registry for all named routes in the application.
 */
export const ROUTE_PERMISSIONS: Record<string, UserRole[] | 'public'> = {
  // Public pages
  home: 'public',
  category: 'public',
  state: 'public',
  district: 'public',
  taluka: 'public',
  article: 'public',
  search: 'public',
  videos: 'public',
  photos: 'public',
  gallery: 'public',
  trending: 'public',
  markets: 'public',
  legal: 'public',
  entrepreneur: 'public',
  classifieds: 'public',
  leaderboards: 'public',
  rewards: 'public',
  'civic-issues': 'public',
  shubhkamna: 'public',
  'local-jobs': 'public',
  ecosystem: 'public',
  marketplace: 'public',
  'future-with-us': 'public',

  // Authenticated user pages
  'user-dashboard': ['user', 'reporter', 'correspondent', 'editor', 'admin', 'super_admin'],
  'user-profile': ['user', 'reporter', 'correspondent', 'editor', 'admin', 'super_admin'],
  'user-settings': ['user', 'reporter', 'correspondent', 'editor', 'admin', 'super_admin'],

  // Field Reporter pages
  'reporter-dashboard': ['reporter', 'correspondent', 'editor', 'admin', 'super_admin'],
  'reporter-submit': ['reporter', 'correspondent', 'editor', 'admin', 'super_admin'],
  'reporter-news': ['reporter', 'correspondent', 'editor', 'admin', 'super_admin'],
  'reporter-id': ['reporter', 'correspondent', 'editor', 'admin', 'super_admin'],

  // Correspondent / Bureau pages (Level 40+ only — Level 30 Reporter cannot enter)
  'correspondent-dashboard': ['correspondent', 'editor', 'admin', 'super_admin'],
  'assigned-news': ['correspondent', 'editor', 'admin', 'super_admin'],
  'submit-news': ['correspondent', 'editor', 'admin', 'super_admin'],
  'my-news': ['correspondent', 'editor', 'admin', 'super_admin'],

  // Editor & AI Newsroom pages
  'ai-newsroom': ['reporter', 'correspondent', 'editor', 'admin', 'super_admin'],
  'editorial-dashboard': ['editor', 'admin', 'super_admin'],
  'pending-news': ['editor', 'admin', 'super_admin'],
  'review-news': ['editor', 'admin', 'super_admin'],

  // Admin pages
  admin: ['admin', 'super_admin'],
  'admin-dashboard': ['admin', 'super_admin'],
  'admin-users': ['admin', 'super_admin'],
  'admin-categories': ['admin', 'super_admin'],
  'admin-locations': ['admin', 'super_admin'],
  'admin-news': ['admin', 'super_admin'],
  'admin-media': ['admin', 'super_admin'],
  'admin-ads': ['admin', 'super_admin'],
  'admin-scoring-rules': ['admin', 'super_admin'],
  'admin-trust-score': ['admin', 'super_admin'],
  'admin-rewards': ['admin', 'super_admin'],
  'admin-settings': ['admin', 'super_admin'],
  'super-admin': ['super_admin'],
};

/**
 * Validates access to a specific route key based on ROUTE_PERMISSIONS.
 */
export const canAccessRoute = (
  route: string,
  profile: UserProfile | null | undefined
): AccessDecision => {
  const perm = ROUTE_PERMISSIONS[route];
  if (!perm || perm === 'public') {
    return { allowed: true };
  }
  return canAccess(profile, perm);
};

/**
 * Returns the designated dashboard route for a given user role.
 */
export const getDashboardRouteForRole = (role?: UserRole | null): string => {
  if (role === 'super_admin') return 'super-admin';
  if (role === 'admin') return 'admin';
  if (role === 'editor') return 'editorial-dashboard';
  if (role === 'correspondent') return 'correspondent-dashboard';
  if (role === 'reporter') return 'reporter-dashboard';
  return 'user-dashboard';
};

