import React, { useEffect, useRef } from 'react';
import {
  Shield,
  ShieldAlert,
  Lock,
  UserX,
  AlertTriangle,
  Loader2,
  ArrowLeft,
  Home,
  LogIn,
  UserCheck
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useUserProfile } from '../../hooks/useUserProfile';
import { UserRole, ROLE_LABELS, STATUS_LABELS } from '../../types/user';
import { canAccess, hasAnyRole } from '../../utils/rbac';

export interface ProtectedRouteProps {
  children: React.ReactNode;
  allowedRoles?: UserRole[];
  pageTitle?: string;
  onRequireLogin?: () => void;
  onBackToHome?: () => void;
  onNavigate?: (view: string, payload?: any) => void;
}

/**
 * High-security Route Protection component.
 * Validates authentication status, account activity, and RBAC clearance before rendering protected UI.
 * Prevents unauthorized flashing and strictly denies unprivileged access.
 */
export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  children,
  allowedRoles,
  pageTitle = 'सुरक्षित अनुभाग',
  onRequireLogin,
  onBackToHome,
  onNavigate,
}) => {
  const { currentUser, loading: authLoading, isAuthenticated } = useAuth();
  const { profile, loading: profileLoading, error: profileError } = useUserProfile();
  const promptedRef = useRef(false);

  // Reset prompted state when pageTitle changes or user logs in
  useEffect(() => {
    promptedRef.current = false;
  }, [pageTitle, isAuthenticated]);

  // If unauthenticated, trigger login callback once if provided (do not loop on re-renders)
  useEffect(() => {
    if (!authLoading && !isAuthenticated && onRequireLogin && !promptedRef.current) {
      promptedRef.current = true;
      onRequireLogin();
    }
  }, [authLoading, isAuthenticated]);

  // 1. Loading State: Do NOT expose privileged UI while authenticating or loading profile
  if (authLoading || (isAuthenticated && profileLoading)) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-20">
        <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white p-12 text-center shadow-xs">
          <div className="relative mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-red-50 text-red-600">
            <Shield className="h-7 w-7 animate-pulse text-red-600" />
            <div className="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full bg-white shadow-xs">
              <Loader2 className="h-4 w-4 animate-spin text-red-600" />
            </div>
          </div>
          <h3 className="text-base font-bold text-slate-900">सुरक्षा सत्यापन जारी है</h3>
          <p className="mt-1 text-xs text-slate-500 max-w-sm">
            आपके खाते के विशेषाधिकार और सुरक्षा अनुमतियों की पुष्टि की जा रही है...
          </p>
        </div>
      </div>
    );
  }

  // 2. Unauthenticated State: Redirect / Prompt to Login
  if (!isAuthenticated || !currentUser) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16">
        <div className="rounded-2xl border border-slate-200 bg-white p-8 sm:p-10 text-center shadow-md">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-red-100 text-red-600">
            <Lock className="h-7 w-7" />
          </div>
          <span className="inline-block rounded-full bg-slate-100 px-3 py-1 text-[11px] font-bold text-slate-600 mb-2">
            सुरक्षा प्रमाणीकरण (Authentication Required)
          </span>
          <h2 className="text-xl font-bold text-slate-900 sm:text-2xl">
            {pageTitle} तक पहुँचने के लिए लॉगिन करें
          </h2>
          <p className="mx-auto mt-2 max-w-md text-xs sm:text-sm text-slate-600 leading-relaxed">
            यह अनुभाग केवल अधिकृत सदस्यों के लिए सुरक्षित है। कृपया अपने पंजीकृत क्रेडेंशियल्स के साथ साइन इन करें।
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            {onRequireLogin && (
              <button
                type="button"
                onClick={onRequireLogin}
                className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-5 py-2.5 text-xs sm:text-sm font-bold text-white shadow-sm hover:bg-red-700 transition-colors cursor-pointer"
              >
                <LogIn className="h-4 w-4" />
                <span>लॉगिन करें (Sign In)</span>
              </button>
            )}
            {onBackToHome && (
              <button
                type="button"
                onClick={onBackToHome}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-xs sm:text-sm font-bold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
              >
                <Home className="h-4 w-4 text-slate-500" />
                <span>मुख्य पृष्ठ पर लौटें</span>
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // 3. Evaluate Access via RBAC helper
  const decision = canAccess(profile, allowedRoles);

  // 4. Suspended Account State
  if (!decision.allowed && decision.reason === 'suspended') {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16">
        <div className="rounded-2xl border border-red-200 bg-red-50/70 p-8 sm:p-10 text-center shadow-md">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-red-600 text-white shadow-md">
            <UserX className="h-7 w-7" />
          </div>
          <span className="inline-block rounded-full bg-red-200 px-3 py-1 text-[11px] font-bold text-red-900 mb-2">
            अभिगम प्रतिबंधित (Access Restricted)
          </span>
          <h2 className="text-xl font-bold text-red-950 sm:text-2xl">
            खाता निलंबित है (Account Suspended)
          </h2>
          <p className="mx-auto mt-2 max-w-md text-xs sm:text-sm text-red-800 leading-relaxed">
            {decision.message || 'नीति उल्लंघन या सुरक्षा समीक्षा के कारण यह खाता निलंबित किया गया है।'}
          </p>

          <div className="mt-6 flex items-center justify-center gap-3">
            {onBackToHome && (
              <button
                type="button"
                onClick={onBackToHome}
                className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-xs sm:text-sm font-bold text-white hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <Home className="h-4 w-4" />
                <span>मुख्य पृष्ठ पर लौटें</span>
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // 5. Inactive Account State
  if (!decision.allowed && decision.reason === 'inactive') {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16">
        <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-8 sm:p-10 text-center shadow-md">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-amber-500 text-white shadow-md">
            <AlertTriangle className="h-7 w-7" />
          </div>
          <span className="inline-block rounded-full bg-amber-200 px-3 py-1 text-[11px] font-bold text-amber-900 mb-2">
            खाता निष्क्रिय (Account Inactive)
          </span>
          <h2 className="text-xl font-bold text-amber-950 sm:text-2xl">
            आपका खाता निष्क्रिय है
          </h2>
          <p className="mx-auto mt-2 max-w-md text-xs sm:text-sm text-amber-900 leading-relaxed">
            {decision.message || 'यह खाता वर्तमान में सक्रिय नहीं है। अधिक जानकारी के लिए व्यवस्थापक से संपर्क करें।'}
          </p>

          <div className="mt-6 flex items-center justify-center gap-3">
            {onBackToHome && (
              <button
                type="button"
                onClick={onBackToHome}
                className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-xs sm:text-sm font-bold text-white hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <Home className="h-4 w-4" />
                <span>मुख्य पृष्ठ पर लौटें</span>
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // 6. Access Denied (Unauthorized Role Clearance / 403)
  if (!decision.allowed) {
    const userRole = profile?.role || 'user';
    const userRoleLabel = ROLE_LABELS[userRole] || ROLE_LABELS.user;
    const requiredLabels = (allowedRoles || [])
      .map((r) => ROLE_LABELS[r]?.hi || r)
      .join(', ');

    return (
      <div className="mx-auto max-w-2xl px-4 py-16">
        <div className="rounded-2xl border border-slate-200 bg-white p-8 sm:p-10 text-center shadow-md">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-amber-100 text-amber-700 shadow-xs">
            <ShieldAlert className="h-7 w-7" />
          </div>

          <div className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-red-100 px-3 py-1 text-[11px] font-bold text-red-800">
            <span>त्रुटि कोड 403: अनधिकृत पहुँच (Unauthorized)</span>
          </div>

          <h2 className="text-xl font-bold text-slate-900 sm:text-2xl">
            पहुंच अस्वीकृत (Access Denied)
          </h2>

          <p className="mx-auto mt-2 max-w-md text-xs sm:text-sm text-slate-600 leading-relaxed">
            {decision.message || 'आपके पास इस विशेष अनुभाग को देखने अथवा प्रबंधित करने के आवश्यक प्रशासनिक अधिकार नहीं हैं।'}
          </p>

          {/* Role Status Box */}
          <div className="mx-auto mt-5 max-w-md rounded-xl border border-slate-200 bg-slate-50 p-4 text-left text-xs">
            <div className="flex items-center justify-between pb-2 border-b border-slate-200">
              <span className="text-slate-500">आपका वर्तमान पद (Your Role):</span>
              <span className="font-bold text-slate-900">
                {userRoleLabel.hi} ({userRoleLabel.en})
              </span>
            </div>
            {requiredLabels && (
              <div className="flex items-center justify-between pt-2">
                <span className="text-slate-500">आवश्यक पद (Required Roles):</span>
                <span className="font-bold text-red-600 text-right">{requiredLabels}</span>
              </div>
            )}
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            {onBackToHome && (
              <button
                type="button"
                onClick={onBackToHome}
                className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-xs sm:text-sm font-bold text-white hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>मुख्य पृष्ठ पर लौटें</span>
              </button>
            )}

            {/* Smart redirect to user's permitted area */}
            {onNavigate && (
              <button
                type="button"
                onClick={() => {
                  if (profile?.role === 'super_admin') {
                    onNavigate('super-admin');
                  } else if (profile?.role === 'admin') {
                    onNavigate('admin');
                  } else if (profile?.role === 'editor') {
                    onNavigate('editorial-dashboard');
                  } else if (profile?.role === 'correspondent') {
                    onNavigate('correspondent-dashboard');
                  } else if (profile?.role === 'reporter') {
                    onNavigate('reporter-dashboard');
                  } else {
                    onNavigate('user-dashboard');
                  }
                }}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-xs sm:text-sm font-bold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
              >
                <UserCheck className="h-4 w-4 text-emerald-600" />
                <span>अपने डैशबोर्ड पर जाएं</span>
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // 7. Fully Authorized & Cleared -> Render Protected Content
  return <>{children}</>;
};

export default ProtectedRoute;
