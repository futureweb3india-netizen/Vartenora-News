import React, { useState } from 'react';
import { X, Mail, Lock, User as UserIcon, Eye, EyeOff, AlertCircle, CheckCircle2, ArrowRight, Check, Loader2, ShieldCheck, Crown, PenTool, Sparkles } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useLanguage } from '../../context/LanguageContext';
import { getAuthText } from '../../data/authTranslations';
import { VartenoraLogo } from '../common/VartenoraLogo';
import { DEFAULT_STAFF_ACCOUNTS } from '../../services/userService';
import { UserRole } from '../../types/user';
import { ROLE_PANEL_CONFIGS } from '../../config/rolePermissions';
import {
  validateRegistrationForm,
  validateEmail,
  checkPasswordCriteria,
  parseAuthException,
  AuthErrorFeedback,
} from '../../utils/validation';

export type AuthMode = 'login' | 'register' | 'forgot-password';

export interface LoginRoleItem {
  role: UserRole;
  titleHi: string;
  titleEn: string;
  deskHi: string;
  badge: string;
  badgeBg: string;
  badgeText: string;
  badgeBorder: string;
  icon: string;
  email: string;
  description: string;
  testScope: string;
}

export const LOGIN_ROLE_ITEMS: LoginRoleItem[] = [
  {
    role: 'user',
    titleHi: 'पाठक',
    titleEn: 'User',
    deskHi: 'पाठक पैनल (User Panel)',
    badge: 'User Panel',
    badgeBg: 'bg-slate-100',
    badgeText: 'text-slate-800',
    badgeBorder: 'border-slate-300',
    icon: '👤',
    email: 'user@vartenora.com',
    description: 'निजी प्रोफ़ाइल, सहेजे गए समाचार (Bookmarks) व वाचन प्राथमिकताओं का प्रबंधन',
    testScope: 'User Panel Access',
  },
  {
    role: 'reporter',
    titleHi: 'क्षेत्रीय रिपोर्टर',
    titleEn: 'Reporter',
    deskHi: 'फील्ड रिपोर्टिंग डेस्क (Reporter Access)',
    badge: 'Reporter access',
    badgeBg: 'bg-sky-100',
    badgeText: 'text-sky-800',
    badgeBorder: 'border-sky-300',
    icon: '📹',
    email: 'reporter@vartenora.com',
    description: 'जिला व स्थानीय ग्राउंड रिपोर्टिंग, प्रत्यक्षदर्शी बयान व ब्रेकिंग ड्राफ्ट सबमिशन',
    testScope: 'Reporter Access',
  },
  {
    role: 'correspondent',
    titleHi: 'विशेष संवाददाता',
    titleEn: 'Correspondent',
    deskHi: 'स्टेट ब्यूरो डेस्क (Correspondent Access)',
    badge: 'Correspondent access',
    badgeBg: 'bg-blue-100',
    badgeText: 'text-blue-800',
    badgeBorder: 'border-blue-300',
    icon: '🎙️',
    email: 'correspondent@vartenora.com',
    description: 'खोजी पत्रकारिता, आधिकारिक प्रेस विज्ञप्ति व प्राथमिकता सबमिशन अधिकार',
    testScope: 'Correspondent Access',
  },
  {
    role: 'editor',
    titleHi: 'मुख्य संपादक',
    titleEn: 'Editor',
    deskHi: 'संपादकीय समीक्षा डेस्क (Editorial Access)',
    badge: 'Editorial access',
    badgeBg: 'bg-purple-100',
    badgeText: 'text-purple-800',
    badgeBorder: 'border-purple-300',
    icon: '✍️',
    email: 'editor@vartenora.com',
    description: 'समाचार समीक्षा, तथ्य-जांच (Fact-Check), संशोधन व लाइव प्रकाशन विशेषाधिकार',
    testScope: 'Editorial Access',
  },
  {
    role: 'admin',
    titleHi: 'व्यवस्थापक',
    titleEn: 'Admin',
    deskHi: 'एडमिन न्यूजरूम कंसोल (Admin Access)',
    badge: 'Admin access',
    badgeBg: 'bg-red-100',
    badgeText: 'text-red-800',
    badgeBorder: 'border-red-300',
    icon: '🛡️',
    email: 'admin@vartenora.com',
    description: 'स्टाफ टीम, श्रेणी, राज्य-जिला एवं विज्ञापन स्लॉट का व्यापक प्रबंधन',
    testScope: 'Admin Access',
  },
  {
    role: 'super_admin',
    titleHi: 'प्रधान निदेशक',
    titleEn: 'Super Admin',
    deskHi: 'मास्टर सिस्टम कंट्रोल (Full Access)',
    badge: 'Full access',
    badgeBg: 'bg-amber-100',
    badgeText: 'text-amber-800',
    badgeBorder: 'border-amber-300',
    icon: '👑',
    email: 'superadmin@vartenora.com',
    description: 'सर्वोच्च प्रशासनिक विशेषाधिकार, आपातकालीन ब्रॉडकास्ट व सिस्टम सुरक्षा ऑडिट',
    testScope: 'Full Access',
  },
];

interface AuthModalProps {
  isOpen: boolean;
  initialMode?: AuthMode;
  initialRole?: UserRole;
  onClose: () => void;
  onSuccess?: (role?: UserRole) => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  initialMode = 'login',
  initialRole,
  onClose,
  onSuccess,
}) => {
  const { login, quickLoginRole, register, sendPasswordReset, isConfigured } = useAuth();
  const { currentLanguage } = useLanguage();
  const at = (key: string) => getAuthText(key, currentLanguage);

  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [selectedRole, setSelectedRole] = useState<UserRole | 'custom'>(initialRole || 'user');
  const [showCredentialInputs, setShowCredentialInputs] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [errorFeedback, setErrorFeedback] = useState<AuthErrorFeedback | null>(null);
  const [successNotice, setSuccessNotice] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{
    displayName?: string;
    email?: string;
    password?: string;
    confirmPassword?: string;
  }>({});

  const successTimerRef = React.useRef<number | null>(null);

  const clearSuccessTimer = React.useCallback(() => {
    if (successTimerRef.current !== null) {
      window.clearTimeout(successTimerRef.current);
      successTimerRef.current = null;
    }
  }, []);

  React.useEffect(() => {
    return () => clearSuccessTimer();
  }, [clearSuccessTimer]);

  // Sync role credentials when modal opens or initialRole changes
  React.useEffect(() => {
    if (!isOpen) return;
    setMode(initialMode);
    setErrorMessage(null);
    setErrorFeedback(null);
    setSuccessNotice(null);
    setFieldErrors({});
    setIsSubmitting(false);

    if (initialRole) {
      setSelectedRole(initialRole);
      const staff = Object.values(DEFAULT_STAFF_ACCOUNTS).find((s) => s.role === initialRole);
      if (staff) {
        setEmail(staff.email);
        setPassword('');
      }
      setShowCredentialInputs(false);
    } else if (initialMode === 'login') {
      const defaultRole: UserRole = 'user';
      setSelectedRole(defaultRole);
      const staff = Object.values(DEFAULT_STAFF_ACCOUNTS).find((s) => s.role === defaultRole);
      if (staff) {
        setEmail(staff.email);
        setPassword('');
      }
      setShowCredentialInputs(false);
    } else {
      setEmail('');
      setPassword('');
    }
  }, [initialRole, initialMode, isOpen]);

  // Computed password criteria for interactive feedback in register mode
  const passwordCriteria = checkPasswordCriteria(password);

  // Handle escape key to close modal
  React.useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  if (!isOpen) return null;

  const resetFormState = () => {
    clearSuccessTimer();
    setEmail('');
    setPassword('');
    setConfirmPassword('');
    setDisplayName('');
    setErrorMessage(null);
    setErrorFeedback(null);
    setSuccessNotice(null);
    setFieldErrors({});
    setShowPassword(false);
    setShowCredentialInputs(false);
  };

  const handleClose = () => {
    setIsSubmitting(false);
    resetFormState();
    onClose();
  };

  const completeAuthSuccess = (role?: UserRole) => {
    setIsSubmitting(false);
    resetFormState();
    onSuccess?.(role);
  };

  const handleModeChange = (newMode: AuthMode) => {
    if (isSubmitting) return;
    setMode(newMode);
    setErrorMessage(null);
    setErrorFeedback(null);
    setSuccessNotice(null);
    setFieldErrors({});
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return; // Prevent duplicate submissions
    setErrorMessage(null);
    setErrorFeedback(null);
    setSuccessNotice(null);
    setFieldErrors({});

    const trimmedEmail = email.trim();

    // Forgot password mode client validation
    if (mode === 'forgot-password') {
      const emailValidation = validateEmail(trimmedEmail);
      if (!emailValidation.isValid) {
        const errText = emailValidation.error || 'कृपया मान्य ईमेल पता दर्ज करें।';
        setFieldErrors({ email: errText });
        setErrorFeedback({
          title: 'अमान्य ईमेल प्रारूप',
          message: errText,
          field: 'email',
        });
        return;
      }

      setIsSubmitting(true);
      try {
        await sendPasswordReset(trimmedEmail);
        setSuccessNotice(
          'यदि यह ईमेल हमारे सिस्टम में मौजूद है, तो पासवर्ड रीसेट लिंक भेज दिया गया है। कृपया अपना इनबॉक्स और स्पैम फ़ोल्डर जांचें।'
        );
      } catch (err: any) {
        const feedback = parseAuthException(err);
        if (feedback.field) {
          setFieldErrors((prev) => ({ ...prev, [feedback.field!]: feedback.message }));
        }
        setErrorFeedback(feedback);
      } finally {
        setIsSubmitting(false);
      }
      return;
    }

    // Register mode client validation (checks email format, password length, special chars, matching)
    if (mode === 'register') {
      const validation = validateRegistrationForm({
        displayName,
        email: trimmedEmail,
        password,
        confirmPassword,
      });

      if (!validation.isValid) {
        setFieldErrors(validation.errors);

        // Build specific actionable hints from validation failures
        const hints: string[] = [];
        if (validation.errors.displayName) hints.push(`पूरा नाम: ${validation.errors.displayName}`);
        if (validation.errors.email) hints.push(`ईमेल पता: ${validation.errors.email}`);
        if (validation.errors.password) hints.push(`पासवर्ड: ${validation.errors.password}`);
        if (validation.errors.confirmPassword) hints.push(`पुष्टि पासवर्ड: ${validation.errors.confirmPassword}`);

        setErrorFeedback({
          title: 'कृपया फॉर्म के विवरण की जांच करें (Validation Failed)',
          message: validation.firstError || 'कृपया पंजीकरण फॉर्म की आवश्यक शर्तें पूरी करें।',
          hints,
        });
        return; // HALT BEFORE CALLING FIREBASE
      }

      setIsSubmitting(true);
      try {
        await register(trimmedEmail, password, displayName);
        setSuccessNotice(
          'पंजीकरण सफल रहा! आपके ईमेल पते पर एक सत्यापन लिंक (Verification Email) भेजा गया है। कृपया अपना ईमेल सत्यापित करें।'
        );
        successTimerRef.current = window.setTimeout(() => {
          completeAuthSuccess('user');
        }, 1200);
      } catch (err: any) {
        const feedback = parseAuthException(err);
        if (feedback.field) {
          setFieldErrors((prev) => ({ ...prev, [feedback.field!]: feedback.message }));
        }
        setErrorFeedback(feedback);
      } finally {
        setIsSubmitting(false);
      }
      return;
    }

    // Login mode client validation
    if (mode === 'login') {
      // If user selected one of the 6 panels and credential inputs are collapsed,
      // launch that panel directly with 1-Click instead of failing on a hidden password field.
      if (selectedRole !== 'custom' && !showCredentialInputs) {
        await handleQuickStaffLogin(trimmedEmail);
        return;
      }

      const emailValidation = validateEmail(trimmedEmail);
      if (!emailValidation.isValid) {
        const errText = emailValidation.error || 'कृपया मान्य ईमेल पता दर्ज करें।';
        setFieldErrors({ email: errText });
        setErrorFeedback({
          title: 'ईमेल आवश्यक है',
          message: errText,
          field: 'email',
        });
        return;
      }

      const isBuiltInStaffAccount = Boolean(DEFAULT_STAFF_ACCOUNTS[trimmedEmail.toLowerCase()]);
      if (!password && !isBuiltInStaffAccount) {
        setFieldErrors({ password: 'कृपया पासवर्ड दर्ज करें।' });
        setErrorFeedback({
          title: 'पासवर्ड आवश्यक है',
          message: 'कृपया आगे बढ़ने के लिए अपना पासवर्ड दर्ज करें।',
          field: 'password',
        });
        return;
      }

      setIsSubmitting(true);
      try {
        const verifiedRole = await login(trimmedEmail, password);
        const roleItem = LOGIN_ROLE_ITEMS.find((r) => r.role === verifiedRole);
        const roleTitle = roleItem ? `${roleItem.titleHi} (${roleItem.titleEn})` : 'उपयोगकर्ता';
        setSuccessNotice(`सफलतापूर्वक लॉगिन हो गया! ${roleTitle} पोर्टल लोड हो रहा है...`);
        clearSuccessTimer();
        completeAuthSuccess(verifiedRole);
      } catch (err: any) {
        const feedback = parseAuthException(err);
        if (feedback.field) {
          setFieldErrors((prev) => ({ ...prev, [feedback.field!]: feedback.message }));
        }
        setErrorFeedback(feedback);
        setIsSubmitting(false);
      }
    }
  };

  const handleSelectRole = (roleKey: UserRole | 'custom') => {
    setSelectedRole(roleKey);
    setErrorMessage(null);
    setErrorFeedback(null);
    setFieldErrors({});

    if (roleKey === 'custom') {
      setEmail('');
      setPassword('');
      setShowCredentialInputs(true);
    } else {
      const staff = Object.values(DEFAULT_STAFF_ACCOUNTS).find((s) => s.role === roleKey);
      if (staff) {
        setEmail(staff.email);
        setPassword('');
      }
    }
  };

  const handleQuickStaffLogin = async (staffEmail: string) => {
    const clean = staffEmail.trim().toLowerCase();
    const staff =
      DEFAULT_STAFF_ACCOUNTS[clean] ||
      (selectedRole !== 'custom'
        ? Object.values(DEFAULT_STAFF_ACCOUNTS).find((s) => s.role === selectedRole)
        : undefined);
    if (!staff) {
      setErrorFeedback({
        title: 'खाता नहीं मिला',
        message: 'चयनित पैनल के लिए आधिकारिक लॉगिन क्रेडेंशियल उपलब्ध नहीं हैं।',
      });
      return;
    }

    setEmail(staff.email);
    setPassword('');
    setIsSubmitting(true);
    setErrorMessage(null);
    setErrorFeedback(null);
    setSuccessNotice(`प्रमाणीकरण जारी है... ${staff.name} डैशबोर्ड खोला जा रहा है`);

    try {
      const verifiedRole = await quickLoginRole(staff.role);
      setSuccessNotice(`लॉगिन सफल! ${staff.name} डैशबोर्ड खोला जा रहा है...`);
      clearSuccessTimer();
      completeAuthSuccess(verifiedRole);
    } catch (err: any) {
      setSuccessNotice(null);
      const feedback = parseAuthException(err);
      setErrorFeedback(feedback);
      setShowCredentialInputs(true);
      setIsSubmitting(false);
    }
  };

  return (
    <div
      id="auth-modal-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          handleClose();
        }
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs animate-in fade-in"
    >
      <div className="relative w-full max-w-xl max-h-[92vh] overflow-y-auto rounded-2xl bg-white p-5 sm:p-7 shadow-2xl transition-all">
        {/* Close Button */}
        <button
          type="button"
          id="auth-modal-close-btn"
          onClick={handleClose}
          className="absolute right-4 top-4 z-20 rounded-full p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors cursor-pointer"
          aria-label="Close dialog"
          title="बंद करें (Close)"
        >
          <X className="h-5 w-5 pointer-events-none" />
        </button>

        {/* Brand Header */}
        <div className="mb-5 text-center flex flex-col items-center">
          <VartenoraLogo variant="compact" size="sm" showTagline={false} className="justify-center" />
          <h2 className="font-editorial text-2xl font-bold text-slate-900 mt-2">
            {mode === 'login' && at('loginTitle')}
            {mode === 'register' && at('signUpTitle')}
            {mode === 'forgot-password' && at('resetPasswordTitle')}
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            {at('modalSubtitle')}
          </p>
        </div>

        {/* Specific Error Alert */}
        {(errorFeedback || errorMessage) && (
          <div className="mb-4 rounded-xl border border-red-200 bg-red-50/90 p-3.5 text-xs text-red-900 shadow-xs">
            <div className="flex items-start gap-2.5">
              <AlertCircle className="h-5 w-5 shrink-0 text-red-600 mt-0.5" />
              <div className="flex-1 space-y-1.5">
                <p className="font-bold text-red-800 text-xs">
                  {errorFeedback?.title || 'Authentication Error'}
                </p>
                <p className="text-xs text-red-700 leading-relaxed">
                  {errorFeedback?.message || errorMessage}
                </p>

                {/* Specific Hints / Bullet Points */}
                {errorFeedback?.hints && errorFeedback.hints.length > 0 && (
                  <div className="mt-2 rounded-lg bg-red-100/60 p-2 border border-red-200/70">
                    <ul className="space-y-1 text-[11px] text-red-800">
                      {errorFeedback.hints.map((hint, idx) => (
                        <li key={idx} className="flex items-start gap-1.5">
                          <span className="text-red-500 font-bold">•</span>
                          <span>{hint}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Actionable button (e.g. Switch to login for email-already-in-use) */}
                {errorFeedback?.action && (
                  <div className="mt-2.5 pt-2 border-t border-red-200/80 flex items-center justify-between">
                    <span className="text-[11px] text-red-700 font-medium">सुझाव:</span>
                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={() => handleModeChange(errorFeedback.action!.targetMode)}
                      className="inline-flex items-center gap-1.5 text-[11px] font-bold text-red-700 bg-white hover:bg-red-50 hover:text-red-800 disabled:opacity-50 disabled:cursor-not-allowed border border-red-300 rounded-md px-2.5 py-1 cursor-pointer transition-colors shadow-2xs"
                    >
                      <span>{errorFeedback.action.label}</span>
                      <ArrowRight className="h-3 w-3" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Success Alert */}
        {successNotice && (
          <div className="mb-4 flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 mt-0.5" />
            <span className="leading-relaxed">{successNotice}</span>
          </div>
        )}

        {/* Unified Role Selection in Login Mode */}
        {mode === 'login' && (
          <div className="mb-4">
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-red-600" />
                <span>{at('selectRoleHeading')}</span>
              </label>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {LOGIN_ROLE_ITEMS.map((item) => {
                const isSelected = selectedRole === item.role;
                const panelCfg = ROLE_PANEL_CONFIGS[item.role];
                const roleKey =
                  item.role === 'admin'
                    ? 'adminRole'
                    : item.role === 'super_admin'
                    ? 'superAdminRole'
                    : item.role === 'editor'
                    ? 'editorRole'
                    : item.role === 'correspondent'
                    ? 'bureauRole'
                    : item.role === 'reporter'
                    ? 'reporterRole'
                    : 'readerRole';
                const localizedRoleTitle = at(roleKey);
                const isMaster = item.role === 'super_admin';

                return (
                  <button
                    key={item.role}
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => handleSelectRole(item.role)}
                    className={`relative flex flex-col p-3 rounded-xl text-left transition-all cursor-pointer border ${
                      isSelected
                        ? isMaster
                          ? 'border-amber-500 ring-2 ring-amber-400/40 bg-slate-900 text-white shadow-sm'
                          : `${panelCfg.theme.accentBorder} ${panelCfg.theme.accentSoftBg} ring-2 ring-slate-900/10 shadow-xs`
                        : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/80'
                    }`}
                  >
                    <div className="flex items-center justify-between w-full mb-1.5">
                      <span className="text-lg leading-none">{item.icon}</span>
                      <span
                        className={`text-[10px] font-mono font-semibold tabular-nums ${
                          isSelected && isMaster ? 'text-amber-300' : panelCfg.theme.accentText
                        }`}
                      >
                        {panelCfg.levelCode}
                      </span>
                    </div>
                    <p
                      className={`text-xs font-bold leading-tight ${
                        isSelected && isMaster ? 'text-white' : 'text-slate-900'
                      }`}
                    >
                      {localizedRoleTitle}
                    </p>
                    <p
                      className={`text-[10px] mt-0.5 truncate ${
                        isSelected && isMaster ? 'text-slate-300' : 'text-slate-500'
                      }`}
                    >
                      {panelCfg.panelTitleEn}
                    </p>
                    <p
                      className={`text-[10px] mt-1.5 truncate font-mono ${
                        isSelected && isMaster ? 'text-amber-200/80' : 'text-slate-400'
                      }`}
                    >
                      {panelCfg.allowedRights.length} rights · {item.email.split('@')[0]}
                    </p>
                    <span
                      role="button"
                      tabIndex={0}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleSelectRole(item.role);
                        handleQuickStaffLogin(item.email);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          e.stopPropagation();
                          handleSelectRole(item.role);
                          handleQuickStaffLogin(item.email);
                        }
                      }}
                      className={`mt-2 inline-flex items-center justify-center gap-1 rounded-md px-2 py-1 text-[10px] font-bold transition-colors cursor-pointer ${
                        isSelected && isMaster
                          ? 'bg-amber-400 text-slate-950 hover:bg-amber-300'
                          : isMaster
                          ? 'bg-slate-900 text-amber-300 hover:bg-slate-800'
                          : `${panelCfg.theme.accentBg} text-white hover:opacity-90`
                      }`}
                    >
                      ⚡ 1-Click Login
                    </span>
                    {isSelected && (
                      <div
                        className={`absolute -top-1.5 -right-1.5 flex h-4.5 w-4.5 items-center justify-center rounded-full text-white text-[9px] font-bold shadow-xs ${
                          isMaster ? 'bg-amber-500 text-slate-950' : panelCfg.theme.accentBg
                        }`}
                      >
                        ✓
                      </div>
                    )}
                  </button>
                );
              })}

              {/* Custom Account Option */}
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => handleSelectRole('custom')}
                className={`relative flex flex-col p-3 rounded-xl text-left transition-all cursor-pointer border sm:col-span-3 sm:flex-row sm:items-center sm:justify-between ${
                  selectedRole === 'custom'
                    ? 'border-slate-900 ring-2 ring-slate-900/15 bg-slate-100 shadow-xs'
                    : 'border-dashed border-slate-300 bg-slate-50/70 hover:bg-white hover:border-slate-400'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <span className="text-base leading-none">✉️</span>
                  <div>
                    <p className="text-xs font-bold leading-tight text-slate-900">
                      {at('customRole')}
                    </p>
                    <p className="text-[10px] text-slate-500">
                      Manual email & password sign-in
                    </p>
                  </div>
                </div>
                <span className="text-[10px] font-mono text-slate-500 mt-1 sm:mt-0">
                  custom@email.com
                </span>
                {selectedRole === 'custom' && (
                  <div className="absolute -top-1.5 -right-1.5 flex h-4.5 w-4.5 items-center justify-center rounded-full bg-slate-900 text-white text-[9px] font-bold shadow-xs">
                    ✓
                  </div>
                )}
              </button>
            </div>

            {/* Selected Role Active Info Banner with 1-click Quick Launch */}
            {selectedRole !== 'custom' && (() => {
              const activeCfg = ROLE_PANEL_CONFIGS[selectedRole];
              const isMaster = selectedRole === 'super_admin';
              return (
                <div
                  className={`mt-3 p-3.5 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 shadow-2xs ${
                    isMaster
                      ? 'border-amber-400/60 bg-slate-900 text-white'
                      : `${activeCfg.theme.accentBorder} ${activeCfg.theme.accentSoftBg}`
                  }`}
                >
                  <div className="space-y-0.5 min-w-0">
                    <div className="flex items-center flex-wrap gap-2">
                      <span className={`text-xs font-bold ${isMaster ? 'text-amber-300' : 'text-slate-900'}`}>
                        {activeCfg.panelTitleHi}
                      </span>
                      <span className={`text-[10px] font-mono tabular-nums ${isMaster ? 'text-slate-300' : activeCfg.theme.accentText}`}>
                        {activeCfg.levelCode} · {activeCfg.allowedRights.length} authorized rights
                      </span>
                    </div>
                    <p className={`text-[11px] leading-snug ${isMaster ? 'text-slate-300' : 'text-slate-600'}`}>
                      {activeCfg.subtitleHi}
                    </p>
                    <div className={`text-[10px] font-mono space-y-0.5 pt-1 ${isMaster ? 'text-slate-300' : 'text-slate-600'}`}>
                      <p className="truncate">
                        ID: <span className={`font-bold select-all ${isMaster ? 'text-amber-200' : 'text-slate-900'}`}>{email}</span>
                      </p>
                      <p className="font-sans leading-snug">
                        ऊपर किसी भी पैनल पर <span className="font-bold">⚡ 1-Click Login</span> दबाएं या <span className="font-bold">ID / Password</span> से लॉगिन करें।
                        {isConfigured ? ' (कस्टम खाते लाइव Firebase से सत्यापित होंगे।)' : ''}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                    <button
                      type="button"
                      onClick={() => setShowCredentialInputs(!showCredentialInputs)}
                      className={`text-[11px] underline cursor-pointer ${
                        isMaster ? 'text-slate-300 hover:text-white' : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {showCredentialInputs ? at('hideCredentials') : 'ID / Password से लॉगिन'}
                    </button>
                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={() => handleQuickStaffLogin(email)}
                      className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold shadow-2xs transition-colors cursor-pointer ${
                        isMaster
                          ? 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                          : `${activeCfg.theme.accentBg} hover:opacity-90 text-white`
                      }`}
                      title={at('oneClickLaunch')}
                    >
                      <span>⚡ {at('oneClickLaunch')}</span>
                    </button>
                  </div>
                </div>
              );
            })()}
          </div>
        )}

        {/* Auth Form */}
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {/* Display Name (Only in Register mode) */}
          {mode === 'register' && (
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {at('fullNameLabel')}
              </label>
              <div className="relative">
                <UserIcon className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  disabled={isSubmitting}
                  value={displayName}
                  onChange={(e) => {
                    setDisplayName(e.target.value);
                    if (fieldErrors.displayName) {
                      setFieldErrors((prev) => ({ ...prev, displayName: undefined }));
                    }
                    if (errorFeedback?.field === 'displayName') {
                      setErrorFeedback(null);
                    }
                  }}
                  placeholder="Rahul Sharma"
                  className={`w-full rounded-lg border py-2 pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 disabled:bg-slate-100 disabled:text-slate-500 disabled:cursor-not-allowed focus:outline-hidden focus:ring-1 ${
                    fieldErrors.displayName
                      ? 'border-red-400 focus:border-red-600 focus:ring-red-600 bg-red-50/20'
                      : 'border-slate-300 focus:border-red-600 focus:ring-red-600'
                  }`}
                />
              </div>
              {fieldErrors.displayName && (
                <p className="text-[11px] text-red-600 mt-1 flex items-center gap-1">
                  <AlertCircle className="h-3 w-3 shrink-0" />
                  <span>{fieldErrors.displayName}</span>
                </p>
              )}
            </div>
          )}

          {/* Email and Password Inputs (Always shown in Register / Forgot Password, or when Custom Role or when Toggled) */}
          {(mode !== 'login' || selectedRole === 'custom' || showCredentialInputs) && (
            <>
              {/* Email Address */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {at('emailLabel')} <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <Mail className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <input
                    type="email"
                    disabled={isSubmitting}
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (fieldErrors.email) {
                        setFieldErrors((prev) => ({ ...prev, email: undefined }));
                      }
                      if (errorFeedback?.field === 'email') {
                        setErrorFeedback(null);
                      }
                    }}
                    placeholder="name@example.com"
                    className={`w-full rounded-lg border py-2 pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 disabled:bg-slate-100 disabled:text-slate-500 disabled:cursor-not-allowed focus:outline-hidden focus:ring-1 ${
                      fieldErrors.email
                        ? 'border-red-400 focus:border-red-600 focus:ring-red-600 bg-red-50/20'
                        : 'border-slate-300 focus:border-red-600 focus:ring-red-600'
                    }`}
                  />
                </div>
                {fieldErrors.email && (
                  <p className="text-[11px] text-red-600 mt-1 flex items-center gap-1">
                    <AlertCircle className="h-3 w-3 shrink-0" />
                    <span>{fieldErrors.email}</span>
                  </p>
                )}
              </div>

              {/* Password (Login & Register modes) */}
              {mode !== 'forgot-password' && (
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-bold text-slate-700">
                      {at('passwordLabel')} <span className="text-red-500">*</span>
                    </label>
                    {mode === 'login' && (
                      <button
                        type="button"
                        disabled={isSubmitting}
                        onClick={() => handleModeChange('forgot-password')}
                        className="text-[11px] font-semibold text-red-600 hover:text-red-700 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                      >
                        {at('forgotPasswordLink')}
                      </button>
                    )}
                  </div>
                  <div className="relative">
                    <Lock className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      disabled={isSubmitting}
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        if (fieldErrors.password) {
                          setFieldErrors((prev) => ({ ...prev, password: undefined }));
                        }
                        if (errorFeedback?.field === 'password') {
                          setErrorFeedback(null);
                        }
                      }}
                      placeholder="••••••••"
                      className={`w-full rounded-lg border py-2 pl-9 pr-9 text-xs text-slate-900 placeholder:text-slate-400 disabled:bg-slate-100 disabled:text-slate-500 disabled:cursor-not-allowed focus:outline-hidden focus:ring-1 ${
                        fieldErrors.password
                          ? 'border-red-400 focus:border-red-600 focus:ring-red-600 bg-red-50/20'
                          : 'border-slate-300 focus:border-red-600 focus:ring-red-600'
                      }`}
                    />
                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 disabled:opacity-40"
                      tabIndex={-1}
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>

                  {fieldErrors.password && (
                    <p className="text-[11px] text-red-600 mt-1 flex items-center gap-1">
                      <AlertCircle className="h-3 w-3 shrink-0" />
                      <span>{fieldErrors.password}</span>
                    </p>
                  )}

                  {/* Password Requirements Checklist (Register Mode) */}
                  {mode === 'register' && (
                    <div className="mt-2.5 rounded-lg border border-slate-100 bg-slate-50/80 p-2.5 space-y-1.5">
                      <p className="text-[11px] font-semibold text-slate-700">Password Rules:</p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[10px]">
                        <div
                          className={`flex items-center gap-1.5 transition-colors ${
                            passwordCriteria.hasMinLength ? 'text-emerald-700 font-medium' : 'text-slate-500'
                          }`}
                        >
                          <span
                            className={`flex h-3.5 w-3.5 items-center justify-center rounded-full text-[9px] ${
                              passwordCriteria.hasMinLength
                                ? 'bg-emerald-600 text-white'
                                : 'bg-slate-200 text-slate-400'
                            }`}
                          >
                            ✓
                          </span>
                          <span>Min 8 characters</span>
                        </div>

                        <div
                          className={`flex items-center gap-1.5 transition-colors ${
                            passwordCriteria.hasSpecialChar ? 'text-emerald-700 font-medium' : 'text-slate-500'
                          }`}
                        >
                          <span
                            className={`flex h-3.5 w-3.5 items-center justify-center rounded-full text-[9px] ${
                              passwordCriteria.hasSpecialChar
                                ? 'bg-emerald-600 text-white'
                                : 'bg-slate-200 text-slate-400'
                            }`}
                          >
                            ✓
                          </span>
                          <span>Special character (!@#$)</span>
                        </div>

                        <div
                          className={`flex items-center gap-1.5 transition-colors ${
                            passwordCriteria.hasLetter ? 'text-emerald-700 font-medium' : 'text-slate-500'
                          }`}
                        >
                          <span
                            className={`flex h-3.5 w-3.5 items-center justify-center rounded-full text-[9px] ${
                              passwordCriteria.hasLetter
                                ? 'bg-emerald-600 text-white'
                                : 'bg-slate-200 text-slate-400'
                            }`}
                          >
                            ✓
                          </span>
                          <span>At least 1 letter</span>
                        </div>

                        <div
                          className={`flex items-center gap-1.5 transition-colors ${
                            passwordCriteria.hasNumber ? 'text-emerald-700 font-medium' : 'text-slate-500'
                          }`}
                        >
                          <span
                            className={`flex h-3.5 w-3.5 items-center justify-center rounded-full text-[9px] ${
                              passwordCriteria.hasNumber
                                ? 'bg-emerald-600 text-white'
                                : 'bg-slate-200 text-slate-400'
                            }`}
                          >
                            ✓
                          </span>
                          <span>At least 1 number</span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </>
          )}

          {/* Confirm Password (Only in Register mode) */}
          {mode === 'register' && (
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {at('confirmPasswordLabel')} <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  disabled={isSubmitting}
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    if (fieldErrors.confirmPassword) {
                      setFieldErrors((prev) => ({ ...prev, confirmPassword: undefined }));
                    }
                    if (errorFeedback?.field === 'confirmPassword') {
                      setErrorFeedback(null);
                    }
                  }}
                  placeholder="••••••••"
                  className={`w-full rounded-lg border py-2 pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 disabled:bg-slate-100 disabled:text-slate-500 disabled:cursor-not-allowed focus:outline-hidden focus:ring-1 ${
                    fieldErrors.confirmPassword
                      ? 'border-red-400 focus:border-red-600 focus:ring-red-600 bg-red-50/20'
                      : confirmPassword && confirmPassword === password
                      ? 'border-emerald-500 focus:border-emerald-600 focus:ring-emerald-600'
                      : 'border-slate-300 focus:border-red-600 focus:ring-red-600'
                  }`}
                />
              </div>
              {fieldErrors.confirmPassword ? (
                <p className="text-[11px] text-red-600 mt-1 flex items-center gap-1">
                  <AlertCircle className="h-3 w-3 shrink-0" />
                  <span>{fieldErrors.confirmPassword}</span>
                </p>
              ) : confirmPassword && confirmPassword === password ? (
                <p className="text-[10px] text-emerald-600 mt-1 flex items-center gap-1">
                  <Check className="h-3 w-3 shrink-0" />
                  <span>Password match verified</span>
                </p>
              ) : null}
            </div>
          )}

          {/* Submit Button */}
          <button
            type="submit"
            id="auth-submit-btn"
            disabled={isSubmitting}
            aria-busy={isSubmitting}
            className="w-full flex items-center justify-center gap-2 rounded-lg bg-red-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-red-700 disabled:bg-red-500/80 disabled:opacity-75 disabled:cursor-not-allowed cursor-pointer transition-all duration-150 mt-2"
          >
            {isSubmitting ? (
              <div className="flex items-center gap-2 py-0.5">
                <Loader2 className="h-4 w-4 animate-spin text-white shrink-0" />
                <span className="font-semibold tracking-wide">
                  {mode === 'login' && at('signingIn')}
                  {mode === 'register' && at('creatingAccount')}
                  {mode === 'forgot-password' && at('sendingReset')}
                </span>
              </div>
            ) : (
              <>
                <span>
                  {mode === 'login' &&
                    (selectedRole !== 'custom'
                      ? `${at(
                          selectedRole === 'admin'
                            ? 'adminRole'
                            : selectedRole === 'super_admin'
                            ? 'superAdminRole'
                            : selectedRole === 'editor'
                            ? 'editorRole'
                            : selectedRole === 'correspondent'
                            ? 'bureauRole'
                            : selectedRole === 'reporter'
                            ? 'reporterRole'
                            : 'readerRole'
                        )} - ${at('loginButton')}`
                      : at('loginButton'))}
                  {mode === 'register' && at('registerButton')}
                  {mode === 'forgot-password' && at('sendResetButton')}
                </span>
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </form>

        {/* Footer Mode Switchers */}
        <div className="mt-5 border-t border-slate-100 pt-4 text-center text-xs text-slate-600">
          {mode === 'login' && (
            <p>
              {at('noAccountPrompt')}{' '}
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => handleModeChange('register')}
                className="font-bold text-red-600 hover:text-red-700 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                {at('registerLink')}
              </button>
            </p>
          )}

          {mode === 'register' && (
            <p>
              {at('haveAccountPrompt')}{' '}
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => handleModeChange('login')}
                className="font-bold text-red-600 hover:text-red-700 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                {at('loginButton')}
              </button>
            </p>
          )}

          {mode === 'forgot-password' && (
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => handleModeChange('login')}
              className="font-bold text-red-600 hover:text-red-700 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              ← {at('backToLogin')}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default AuthModal;
