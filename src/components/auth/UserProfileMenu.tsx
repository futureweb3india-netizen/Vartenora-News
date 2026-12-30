import React, { useState, useRef, useEffect } from 'react';
import {
  User,
  LogIn,
  LogOut,
  CheckCircle,
  AlertCircle,
  Mail,
  ChevronDown,
  ShieldCheck,
  Loader2,
  LayoutDashboard,
  Settings,
  PenTool,
  Layers
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useUserProfile } from '../../hooks/useUserProfile';
import { ROLE_LABELS, STATUS_LABELS, UserRole } from '../../types/user';

interface UserProfileMenuProps {
  onOpenAuth: (mode?: 'login' | 'register', role?: UserRole) => void;
  onNavigate?: (view: string, payload?: any) => void;
}

export const UserProfileMenu: React.FC<UserProfileMenuProps> = ({ onOpenAuth, onNavigate }) => {
  const { currentUser, loading, isAuthenticated, logout, resendVerificationEmail, refreshUser } = useAuth();
  const { profile } = useUserProfile();
  const [menuOpen, setMenuOpen] = useState(false);
  const [loginMenuOpen, setLoginMenuOpen] = useState(false);
  const [resendStatus, setResendStatus] = useState<string | null>(null);
  const [isResending, setIsResending] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const loginMenuRef = useRef<HTMLDivElement>(null);

  // Close dropdowns on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
      if (loginMenuRef.current && !loginMenuRef.current.contains(event.target as Node)) {
        setLoginMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Prevent UI flashing while Firebase determines authentication state
  if (loading) {
    return (
      <div className="flex items-center gap-1 text-[11px] font-semibold text-slate-400 px-2 py-1">
        <Loader2 className="h-3 w-3 animate-spin text-slate-400" />
        <span className="hidden sm:inline">सत्यापन...</span>
      </div>
    );
  }

  // If user is not authenticated, show Unified Login Button with dropdown selection
  if (!isAuthenticated || !currentUser) {
    return (
      <div className="relative flex items-center gap-1.5" ref={loginMenuRef}>
        <div className="inline-flex rounded-lg border border-slate-300 bg-white shadow-2xs">
          <button
            type="button"
            onClick={() => onOpenAuth('login')}
            className="inline-flex items-center gap-1.5 rounded-l-lg bg-slate-100 hover:bg-slate-200 px-3 py-1 text-xs font-bold text-slate-800 transition-colors cursor-pointer"
            title="लॉगिन करें"
          >
            <LogIn className="h-3.5 w-3.5 text-red-600" />
            <span>लॉगिन</span>
          </button>
          <button
            type="button"
            onClick={() => setLoginMenuOpen(!loginMenuOpen)}
            className="border-l border-slate-200 px-1.5 py-1 text-slate-600 hover:bg-slate-100 hover:text-red-600 transition-colors cursor-pointer rounded-r-lg"
            title="क्या लॉगिन करना है? विकल्प चुनें"
            aria-label="Toggle Login Role Options"
          >
            <ChevronDown className={`h-3.5 w-3.5 transition-transform ${loginMenuOpen ? 'rotate-180 text-red-600' : ''}`} />
          </button>
        </div>

        <button
          type="button"
          onClick={() => onOpenAuth('register')}
          className="hidden sm:inline-flex items-center gap-1 rounded-lg bg-red-600 hover:bg-red-700 px-2.5 py-1 text-xs font-bold text-white transition-colors cursor-pointer shadow-2xs"
        >
          <span>साइन अप</span>
        </button>

        {/* Unified Login Role Dropdown: क्या लॉगिन करना है? */}
        {loginMenuOpen && (
          <div className="absolute right-0 top-full mt-2 w-72 rounded-2xl border border-slate-200 bg-white p-2.5 shadow-2xl z-50 animate-in fade-in zoom-in-95 text-slate-800">
            <div className="px-2 py-1.5 border-b border-slate-100 mb-1.5">
              <p className="font-bold text-xs text-slate-900 flex items-center gap-1.5">
                <span className="text-red-600">❖</span>
                <span>क्या लॉगिन करना है? चुनें:</span>
              </p>
              <p className="text-[10px] text-slate-500">
                सीधे प्रवेश के लिए अपना पद अथवा खाता चुनें:
              </p>
            </div>

            <div className="space-y-1">
              <button
                type="button"
                onClick={() => {
                  setLoginMenuOpen(false);
                  onOpenAuth('login', 'user');
                }}
                className="w-full flex items-center justify-between p-2 rounded-xl text-left hover:bg-slate-50 border border-transparent hover:border-slate-200 transition-colors cursor-pointer group"
              >
                <div className="flex items-center gap-2">
                  <span className="text-base">👤</span>
                  <div>
                    <p className="text-xs font-bold text-slate-900 group-hover:text-red-600">पाठक (User Panel)</p>
                    <p className="text-[10px] text-slate-500">बुकमार्क, टिप्पणियाँ व वाचन</p>
                  </div>
                </div>
                <span className="text-[10px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full font-semibold">
                  पाठक
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setLoginMenuOpen(false);
                  onOpenAuth('login', 'editor');
                }}
                className="w-full flex items-center justify-between p-2 rounded-xl text-left hover:bg-purple-50 border border-transparent hover:border-purple-200 transition-colors cursor-pointer group"
              >
                <div className="flex items-center gap-2">
                  <span className="text-base">✍️</span>
                  <div>
                    <p className="text-xs font-bold text-purple-950 group-hover:text-purple-700">मुख्य संपादक (Editorial)</p>
                    <p className="text-[10px] text-slate-500">समीक्षा, फैक्ट-चेक व अप्रूवल</p>
                  </div>
                </div>
                <span className="text-[10px] bg-purple-100 text-purple-800 px-2 py-0.5 rounded-full font-semibold">
                  संपादक
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setLoginMenuOpen(false);
                  onOpenAuth('login', 'admin');
                }}
                className="w-full flex items-center justify-between p-2 rounded-xl text-left hover:bg-red-50 border border-transparent hover:border-red-200 transition-colors cursor-pointer group"
              >
                <div className="flex items-center gap-2">
                  <span className="text-base">🛡️</span>
                  <div>
                    <p className="text-xs font-bold text-red-950 group-hover:text-red-700">व्यवस्थापक (Admin Console)</p>
                    <p className="text-[10px] text-slate-500">स्टाफ, श्रेणी व विज्ञापन</p>
                  </div>
                </div>
                <span className="text-[10px] bg-red-100 text-red-800 px-2 py-0.5 rounded-full font-semibold">
                  एडमिन
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setLoginMenuOpen(false);
                  onOpenAuth('login', 'super_admin');
                }}
                className="w-full flex items-center justify-between p-2 rounded-xl text-left hover:bg-amber-50 border border-transparent hover:border-amber-200 transition-colors cursor-pointer group"
              >
                <div className="flex items-center gap-2">
                  <span className="text-base">👑</span>
                  <div>
                    <p className="text-xs font-bold text-amber-950 group-hover:text-amber-700">प्रधान निदेशक (Super Admin)</p>
                    <p className="text-[10px] text-slate-500">मास्टर सिस्टम नियंत्रण</p>
                  </div>
                </div>
                <span className="text-[10px] bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full font-semibold">
                  फुल एक्सेस
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setLoginMenuOpen(false);
                  onOpenAuth('login', 'correspondent');
                }}
                className="w-full flex items-center justify-between p-2 rounded-xl text-left hover:bg-blue-50 border border-transparent hover:border-blue-200 transition-colors cursor-pointer group"
              >
                <div className="flex items-center gap-2">
                  <span className="text-base">🎙️</span>
                  <div>
                    <p className="text-xs font-bold text-blue-950 group-hover:text-blue-700">विशेष संवाददाता (Bureau)</p>
                    <p className="text-[10px] text-slate-500">स्टेट ब्यूरो व प्राथमिकता रिपोर्ट</p>
                  </div>
                </div>
                <span className="text-[10px] bg-blue-100 text-blue-800 px-2 py-0.5 rounded-full font-semibold">
                  ब्यूरो
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setLoginMenuOpen(false);
                  onOpenAuth('login', 'reporter');
                }}
                className="w-full flex items-center justify-between p-2 rounded-xl text-left hover:bg-sky-50 border border-transparent hover:border-sky-200 transition-colors cursor-pointer group"
              >
                <div className="flex items-center gap-2">
                  <span className="text-base">📹</span>
                  <div>
                    <p className="text-xs font-bold text-sky-950 group-hover:text-sky-700">फील्ड रिपोर्टर (Reporter)</p>
                    <p className="text-[10px] text-slate-500">जिला व तहसील ग्राउंड रिपोर्टिंग</p>
                  </div>
                </div>
                <span className="text-[10px] bg-sky-100 text-sky-800 px-2 py-0.5 rounded-full font-semibold">
                  रिपोर्टर
                </span>
              </button>
            </div>

            <div className="mt-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => {
                  setLoginMenuOpen(false);
                  onOpenAuth('login');
                }}
                className="w-full flex items-center justify-center gap-1.5 py-1.5 rounded-lg bg-slate-900 text-white hover:bg-slate-800 font-bold text-xs transition-colors cursor-pointer"
              >
                <LogIn className="h-3.5 w-3.5 text-red-400" />
                <span>लॉगिन बॉक्स खोलें (Select in Dialog)</span>
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  const handleResend = async () => {
    setIsResending(true);
    setResendStatus(null);
    try {
      await resendVerificationEmail();
      setResendStatus('सत्यापन लिंक भेजा गया!');
      setTimeout(() => setResendStatus(null), 3000);
    } catch (err: any) {
      setResendStatus(err.message || 'भेजने में त्रुटि');
    } finally {
      setIsResending(false);
    }
  };

  const handleLogout = async () => {
    setMenuOpen(false);
    onNavigate?.('home');
    await logout();
  };

  const displayName = profile?.name || currentUser.displayName || currentUser.email?.split('@')[0] || 'पाठक';
  const initial = displayName.charAt(0).toUpperCase();
  const currentRole = profile?.role || 'user';
  const roleInfo = ROLE_LABELS[currentRole] || ROLE_LABELS.user;
  const currentStatus = profile?.status || 'active';
  const statusInfo = STATUS_LABELS[currentStatus] || STATUS_LABELS.active;

  return (
    <div className="relative" ref={menuRef}>
      {/* Trigger Button */}
      <button
        type="button"
        onClick={() => setMenuOpen(!menuOpen)}
        className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white hover:bg-slate-50 py-0.5 pl-1 pr-2.5 text-xs text-slate-800 shadow-2xs transition-colors cursor-pointer"
        aria-expanded={menuOpen}
        aria-haspopup="true"
      >
        {/* Avatar circle */}
        <div className="flex h-5 w-5 items-center justify-center rounded-full bg-red-600 font-bold text-[10px] text-white">
          {initial}
        </div>
        <span className="font-semibold text-[11px] max-w-[80px] sm:max-w-[110px] truncate">
          {displayName}
        </span>
        {currentUser.emailVerified ? (
          <span title="सत्यापित खाता (Verified)" className="inline-flex items-center">
            <CheckCircle className="h-3 w-3 text-emerald-600" />
          </span>
        ) : (
          <span title="असत्यापित ईमेल (Unverified)" className="inline-flex items-center">
            <AlertCircle className="h-3 w-3 text-amber-500" />
          </span>
        )}
        <ChevronDown className={`h-3 w-3 text-slate-400 transition-transform ${menuOpen ? 'rotate-180' : ''}`} />
      </button>

      {/* Dropdown Menu */}
      {menuOpen && (
        <div className="absolute right-0 top-full mt-2 w-72 rounded-xl border border-slate-200 bg-white p-3 shadow-xl z-50 animate-fade-in text-xs">
          {/* User Details Header */}
          <div className="border-b border-slate-100 pb-2.5">
            <div className="flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-red-600 text-sm font-bold text-white shadow-xs">
                {initial}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-bold text-slate-900 truncate text-xs">{displayName}</p>
                <p className="text-[11px] text-slate-500 truncate">{currentUser.email}</p>
                {profile?.phone && (
                  <p className="text-[10px] text-slate-400 truncate">{profile.phone}</p>
                )}
              </div>
            </div>

            <div className="mt-2 flex items-center justify-between gap-1 flex-wrap">
              <span className="inline-flex items-center gap-1 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700">
                <User className="h-2.5 w-2.5 text-slate-500" />
                <span>{roleInfo.hi} ({roleInfo.en})</span>
              </span>

              <div className="flex items-center gap-1.5">
                {currentStatus !== 'active' && (
                  <span className="inline-flex items-center rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                    {statusInfo.hi}
                  </span>
                )}
                {currentUser.emailVerified ? (
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-600">
                    <CheckCircle className="h-3 w-3" />
                    सत्यापित
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-600">
                    <AlertCircle className="h-3 w-3" />
                    असत्यापित
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Email verification reminder inside dropdown if unverified */}
          {!currentUser.emailVerified && (
            <div className="my-2 rounded-lg border border-amber-200 bg-amber-50 p-2 text-[11px] text-amber-900">
              <p className="font-semibold">ईमेल सत्यापन लंबित है।</p>
              <div className="mt-1.5 flex items-center justify-between">
                <button
                  type="button"
                  onClick={handleResend}
                  disabled={isResending}
                  className="text-red-700 font-bold hover:underline cursor-pointer"
                >
                  {isResending ? 'भेजा जा रहा है...' : 'सत्यापन लिंक भेजें'}
                </button>
                <button
                  type="button"
                  onClick={() => refreshUser()}
                  className="text-slate-600 font-semibold hover:text-slate-900 cursor-pointer"
                >
                  जांचें
                </button>
              </div>
              {resendStatus && (
                <p className="mt-1 font-bold text-emerald-700 text-[10px]">{resendStatus}</p>
              )}
            </div>
          )}

          {/* Actions List */}
          <div className="pt-2 space-y-1">
            {onNavigate && (
              <>
                {/* Primary My Dashboard Button */}
                <button
                  type="button"
                  id="user-profile-menu-primary-dashboard"
                  onClick={() => {
                    setMenuOpen(false);
                    if (currentRole === 'super_admin') onNavigate('super-admin');
                    else if (currentRole === 'admin') onNavigate('admin');
                    else if (currentRole === 'editor') onNavigate('editorial-dashboard');
                    else if (currentRole === 'correspondent') onNavigate('correspondent-dashboard');
                    else if (currentRole === 'reporter') onNavigate('reporter-dashboard');
                    else onNavigate('user-dashboard');
                  }}
                  className="w-full flex items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs font-bold bg-slate-900 text-white hover:bg-slate-800 transition-all cursor-pointer shadow-xs"
                >
                  <div className="flex items-center gap-2">
                    <LayoutDashboard className="h-3.5 w-3.5 text-amber-400" />
                    <span>मेरा डैशबोर्ड ({roleInfo.hi})</span>
                  </div>
                  <span className="text-[10px] bg-white/20 px-1.5 py-0.5 rounded text-white">
                    खोलें →
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onNavigate('user-dashboard');
                  }}
                  className="w-full flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs font-medium text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  <LayoutDashboard className="h-3.5 w-3.5 text-slate-500" />
                  <span>पाठक पैनल (User Panel)</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onNavigate('user-profile');
                  }}
                  className="w-full flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs font-medium text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  <User className="h-3.5 w-3.5 text-slate-500" />
                  <span>मेरी प्रोफ़ाइल (Profile)</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onNavigate('user-settings');
                  }}
                  className="w-full flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs font-medium text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  <Settings className="h-3.5 w-3.5 text-slate-500" />
                  <span>खाता सेटिंग्स (Settings)</span>
                </button>

                {/* Role Specific Shortcuts matching requested verification matrix */}
                {profile?.role === 'reporter' && (
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onNavigate('reporter-dashboard');
                    }}
                    className="w-full flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs font-medium text-sky-700 hover:bg-sky-50 transition-colors cursor-pointer"
                  >
                    <PenTool className="h-3.5 w-3.5 text-sky-600" />
                    <span>रिपोर्टर डेस्क (Reporter Access)</span>
                  </button>
                )}

                {profile?.role === 'correspondent' && (
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onNavigate('correspondent-dashboard');
                    }}
                    className="w-full flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs font-medium text-blue-700 hover:bg-blue-50 transition-colors cursor-pointer"
                  >
                    <PenTool className="h-3.5 w-3.5 text-blue-600" />
                    <span>संवाददाता ब्यूरो (Correspondent Access)</span>
                  </button>
                )}

                {(profile?.role === 'editor' || profile?.role === 'admin' || profile?.role === 'super_admin') && (
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onNavigate('editorial-dashboard');
                    }}
                    className="w-full flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs font-medium text-purple-700 hover:bg-purple-50 transition-colors cursor-pointer"
                  >
                    <Layers className="h-3.5 w-3.5 text-purple-600" />
                    <span>संपादकीय समीक्षा (Editorial Access)</span>
                  </button>
                )}

                {(profile?.role === 'admin' || profile?.role === 'super_admin') && (
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onNavigate('admin');
                    }}
                    className="w-full flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs font-medium text-red-700 hover:bg-red-50 transition-colors cursor-pointer"
                  >
                    <ShieldCheck className="h-3.5 w-3.5 text-red-600" />
                    <span>व्यवस्थापक कंसोल (Admin Console)</span>
                  </button>
                )}

                {profile?.role === 'super_admin' && (
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onNavigate('super-admin');
                    }}
                    className="w-full flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs font-semibold text-amber-800 bg-amber-50/70 hover:bg-amber-100 transition-colors cursor-pointer"
                  >
                    <ShieldCheck className="h-3.5 w-3.5 text-amber-600" />
                    <span>सुपर एडमिन कमांड सेंटर (Level 100)</span>
                  </button>
                )}
                <div className="my-1 border-t border-slate-100" />
              </>
            )}

            <button
              type="button"
              onClick={handleLogout}
              className="w-full flex items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-semibold text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>लॉग आउट (Sign Out)</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default UserProfileMenu;
