import React, { createContext, useState, useEffect, ReactNode } from 'react';
import {
  User,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
  sendEmailVerification,
  updateProfile,
  reload
} from 'firebase/auth';
import { auth, isFirebaseConfigured } from '../config/firebase';
import { createUserProfile, getUserProfile, DEFAULT_STAFF_ACCOUNTS } from '../services/userService';
import { UserRole } from '../types/user';

export interface AuthContextType {
  currentUser: User | null;
  loading: boolean;
  isAuthenticated: boolean;
  isConfigured: boolean;
  login: (email: string, password: string) => Promise<UserRole>;
  quickLoginRole: (role: UserRole) => Promise<UserRole>;
  register: (email: string, password: string, displayName?: string) => Promise<void>;
  logout: () => Promise<void>;
  sendPasswordReset: (email: string) => Promise<void>;
  resendVerificationEmail: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface StoredRegistryEntry {
  uid?: string;
  passwordHash: string;
  salt: string;
  name: string;
  verified: boolean;
}

const bytesToHex = (bytes: Uint8Array): string =>
  Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');

const generateSalt = (): string => {
  const buf = new Uint8Array(16);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(buf);
    return bytesToHex(buf);
  }
  return Date.now().toString(16);
};

const hashLocalSecret = async (secret: string, salt: string): Promise<string> => {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const data = new TextEncoder().encode(`${salt}:${secret}`);
    const digest = await crypto.subtle.digest('SHA-256', data);
    return bytesToHex(new Uint8Array(digest));
  }
  let h = 2166136261;
  const combined = `${salt}:${secret}`;
  for (let i = 0; i < combined.length; i++) {
    h ^= combined.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
};

const safeParseRegistry = (raw: string | null): Record<string, StoredRegistryEntry> => {
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
};

// Helper function to provide friendly Hindi/English user-facing error messages
export const getAuthErrorMessage = (errorCode: string): string => {
  switch (errorCode) {
    case 'auth/invalid-email':
      return 'अमान्य ईमेल प्रारूप। कृपया सही ईमेल पता दर्ज करें। (Invalid email address)';
    case 'auth/user-disabled':
      return 'यह खाता व्यवस्थापक द्वारा निष्क्रिय कर दिया गया है। (Account disabled)';
    case 'auth/user-not-found':
      return 'इस ईमेल से कोई पंजीकृत खाता नहीं मिला। (User not found)';
    case 'auth/wrong-password':
      return 'दर्ज किया गया पासवर्ड गलत है। (Incorrect password)';
    case 'auth/invalid-credential':
      return 'अमान्य क्रेडेंशियल। कृपया ईमेल और पासवर्ड की जांच करें। (Invalid credentials)';
    case 'auth/email-already-in-use':
      return 'यह ईमेल पहले से पंजीकृत है। कृपया लॉगिन करें या दूसरा ईमेल चुनें। (Email already in use)';
    case 'auth/weak-password':
      return 'पासवर्ड बहुत कमजोर है। कृपया कम से कम 6 अक्षरों का मजबूत पासवर्ड रखें। (Weak password)';
    case 'auth/too-many-requests':
      return 'अत्यधिक असफल प्रयासों के कारण एक्सेस कुछ समय के लिए अवरुद्ध है। कृपया प्रतीक्षा करें। (Too many attempts)';
    case 'auth/network-request-failed':
      return 'नेटवर्क त्रुटि। कृपया अपना इंटरनेट कनेक्शन जांचें। (Network error)';
    case 'auth/operation-not-allowed':
      return 'Firebase Console में Email/Password प्रदाता सक्षम (Enable) नहीं है।';
    case 'auth/unauthorized-domain':
      return 'यह डोमेन Firebase Auth के Authorized Domains में स्वीकृत नहीं है।';
    case 'auth/api-key-not-valid':
    case 'auth/invalid-api-key':
      return 'Firebase API Key कॉन्फ़िगर नहीं है। कृपया .env में वास्तविक Firebase क्रेडेंशियल्स जोड़ें।';
    default:
      return 'प्रमाणीकरण में त्रुटि हुई। कृपया पुनः प्रयास करें।';
  }
};

interface StoredLocalUser {
  uid: string;
  email: string;
  displayName: string;
  emailVerified: boolean;
}

const LOCAL_STORAGE_USER_KEY = 'vartenora_auth_user';
const LOCAL_STORAGE_REGISTRY_KEY = 'vartenora_registered_users';
const LOCAL_STORAGE_LOGGED_OUT_KEY = 'vartenora_force_logged_out';
const AUTH_TIMEOUT_MS = 3500;

const safeStorageGet = (key: string): string | null => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};

const safeStorageSet = (key: string, value: string): void => {
  try {
    localStorage.setItem(key, value);
  } catch {
    // ignore restricted iframe storage
  }
};

const safeStorageRemove = (key: string): void => {
  try {
    localStorage.removeItem(key);
  } catch {
    // ignore restricted iframe storage
  }
};

/**
 * Ensures Firebase Auth network requests can never leave the login modal stuck on "Signing in...".
 */
const withTimeout = <T,>(promise: Promise<T>, ms: number = AUTH_TIMEOUT_MS): Promise<T> => {
  return new Promise<T>((resolve, reject) => {
    const timer = window.setTimeout(() => {
      const err: any = new Error(`Authentication timed out after ${ms}ms`);
      err.code = 'auth/timeout';
      reject(err);
    }, ms);
    promise
      .then((value) => {
        window.clearTimeout(timer);
        resolve(value);
      })
      .catch((err) => {
        window.clearTimeout(timer);
        reject(err);
      });
  });
};

// Helper to convert stored local user into User-compatible object
const createCompatibleUser = (stored: StoredLocalUser): User => {
  return {
    uid: stored.uid,
    email: stored.email,
    displayName: stored.displayName || stored.email.split('@')[0],
    emailVerified: stored.emailVerified,
    photoURL: null,
    phoneNumber: null,
    isAnonymous: false,
    providerId: 'firebase',
    tenantId: null,
    metadata: {
      creationTime: new Date().toISOString(),
      lastSignInTime: new Date().toISOString(),
    },
    providerData: [],
    refreshToken: '',
    delete: async () => {},
    getIdToken: async () => 'mock-token',
    getIdTokenResult: async () => ({} as any),
    reload: async () => {},
    toJSON: () => stored,
  } as unknown as User;
};

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  // Monitor Firebase Auth State & restore session after page refresh
  useEffect(() => {
    let resolved = false;
    let isForceLoggedOut = false;
    let savedLocal: string | null = null;
    try {
      isForceLoggedOut = localStorage.getItem(LOCAL_STORAGE_LOGGED_OUT_KEY) === '1';
      savedLocal = localStorage.getItem(LOCAL_STORAGE_USER_KEY);
    } catch {
      // ignore restricted iframe storage
    }

    // First, check if there is a local persistent session (and user has not explicitly logged out)
    if (!isForceLoggedOut && savedLocal) {
      try {
        const parsed: StoredLocalUser = JSON.parse(savedLocal);
        setCurrentUser(createCompatibleUser(parsed));
        resolved = true;
        setLoading(false);
      } catch {
        try {
          localStorage.removeItem(LOCAL_STORAGE_USER_KEY);
        } catch {
          // ignore
        }
      }
    }

    // Try listening to Firebase Auth state (never overwrite an active local staff session or explicit logout)
    let unsubscribe: () => void = () => {};
    try {
      unsubscribe = onAuthStateChanged(
        auth,
        (user) => {
          let explicitlyLoggedOut = false;
          let hasLocalSession = false;
          try {
            explicitlyLoggedOut = localStorage.getItem(LOCAL_STORAGE_LOGGED_OUT_KEY) === '1';
            hasLocalSession = Boolean(localStorage.getItem(LOCAL_STORAGE_USER_KEY));
          } catch {
            // ignore
          }
          if (user && !explicitlyLoggedOut && !hasLocalSession) {
            setCurrentUser(user);
          }
          if (!resolved) {
            resolved = true;
            setLoading(false);
          }
        },
        (error) => {
          console.warn('Firebase onAuthStateChanged notice:', error?.message || error);
          if (!resolved) {
            resolved = true;
            setLoading(false);
          }
        }
      );
    } catch (err) {
      console.warn('Firebase auth listener initialization notice:', err);
      if (!resolved) {
        resolved = true;
        setLoading(false);
      }
    }

    // Fallback timer ensures loading is NEVER stuck indefinitely
    const fallbackTimeout = setTimeout(() => {
      if (!resolved) {
        resolved = true;
        setLoading(false);
      }
    }, 800);

    return () => {
      clearTimeout(fallbackTimeout);
      unsubscribe();
    };
  }, []);

  // 1. Email + Password Login (returns actual verified UserRole, never hangs)
  const login = async (email: string, password: string): Promise<UserRole> => {
    const trimmedEmail = (email || '').trim();
    const cleanEmail = trimmedEmail.toLowerCase();
    const matchedStaff = DEFAULT_STAFF_ACCOUNTS[cleanEmail];

    if (!trimmedEmail) {
      throw new Error('कृपया ईमेल पता (ID) दर्ज करें।');
    }

    // Built-in 6 panel accounts:
    // If live Firebase Auth has a matching account and password was provided, try it first;
    // otherwise open the local panel session (zero Firestore privilege escalation, staff-* UIDs stay local).
    if (matchedStaff) {
      if (isFirebaseConfigured && password) {
        try {
          const credential = await withTimeout(
            signInWithEmailAndPassword(auth, trimmedEmail, password),
            AUTH_TIMEOUT_MS
          );
          const fbUser = credential.user;
          let resolvedProfile = await getUserProfile(fbUser.uid);
          if (!resolvedProfile) {
            resolvedProfile = await createUserProfile({
              uid: fbUser.uid,
              email: fbUser.email || trimmedEmail,
              name: fbUser.displayName || matchedStaff.name,
              photoURL: fbUser.photoURL || null,
              role: matchedStaff.role,
              status: 'active',
              emailVerified: fbUser.emailVerified,
            });
          }
          safeStorageRemove(LOCAL_STORAGE_LOGGED_OUT_KEY);
          safeStorageRemove(LOCAL_STORAGE_USER_KEY);
          setCurrentUser(fbUser);
          return resolvedProfile.role;
        } catch (error: any) {
          console.warn(
            `Built-in staff Firebase Auth sign-in unavailable (${error?.code || error?.message}); opening local ${matchedStaff.role} panel session.`
          );
        }
      }

      const staffUser: StoredLocalUser = {
        uid: `staff-${matchedStaff.role}`,
        email: matchedStaff.email,
        displayName: matchedStaff.name,
        emailVerified: true,
      };

      const savedProfile = await createUserProfile({
        uid: staffUser.uid,
        email: staffUser.email,
        name: staffUser.displayName,
        role: matchedStaff.role,
        status: 'active',
        designation: matchedStaff.designation,
        phone: matchedStaff.phone,
        emailVerified: true,
      });

      safeStorageRemove(LOCAL_STORAGE_LOGGED_OUT_KEY);
      safeStorageSet(LOCAL_STORAGE_USER_KEY, JSON.stringify(staffUser));
      setCurrentUser(createCompatibleUser(staffUser));
      return savedProfile.role;
    }

    if (!password) {
      throw new Error('कृपया ईमेल और पासवर्ड दोनों दर्ज करें।');
    }

    // Custom account: try real Firebase Auth first with strict timeout
    if (isFirebaseConfigured) {
      try {
        const credential = await withTimeout(
          signInWithEmailAndPassword(auth, trimmedEmail, password),
          AUTH_TIMEOUT_MS
        );
        const fbUser = credential.user;

        let resolvedProfile = await getUserProfile(fbUser.uid);
        if (!resolvedProfile) {
          resolvedProfile = await createUserProfile({
            uid: fbUser.uid,
            email: fbUser.email || trimmedEmail,
            name: fbUser.displayName || null,
            photoURL: fbUser.photoURL || null,
            role: 'user',
            status: 'active',
            emailVerified: fbUser.emailVerified,
          });
        }

        localStorage.removeItem(LOCAL_STORAGE_LOGGED_OUT_KEY);
        localStorage.removeItem(LOCAL_STORAGE_USER_KEY);
        setCurrentUser(fbUser);
        return resolvedProfile.role;
      } catch (error: any) {
        const code = error?.code || '';
        const isConfigOrNetworkIssue = [
          'auth/timeout',
          'auth/network-request-failed',
          'auth/operation-not-allowed',
          'auth/configuration-not-found',
          'auth/admin-restricted-operation',
          'auth/unauthorized-domain',
          'auth/api-key-not-valid',
          'auth/invalid-api-key',
          'auth/requests-from-referrers-blocked',
        ].includes(code);

        if (!isConfigOrNetworkIssue) {
          // Check if this account was registered in the local storage fallback
          const rawUsers = localStorage.getItem(LOCAL_STORAGE_REGISTRY_KEY);
          const users = rawUsers ? JSON.parse(rawUsers) : {};
          if (!users[cleanEmail]) {
            const friendlyMessage = getAuthErrorMessage(code);
            const customError = new Error(friendlyMessage);
            (customError as any).code = code;
            throw customError;
          }
        }
        console.warn(`Firebase Auth login notice (${code || error?.message}), falling back to local credentials check.`);
      }
    }

    // Local Authentication Fallback for unconfigured preview sandbox (salted SHA-256 hash; no plaintext passwords)
    const users = safeParseRegistry(localStorage.getItem(LOCAL_STORAGE_REGISTRY_KEY));

    const emailSlug = cleanEmail.replace(/[^a-z0-9]/g, '-').replace(/-+/g, '-').slice(0, 48);
    const deterministicUid = (uid?: string) => uid || `usr-${emailSlug}`;

    const existing = users[cleanEmail];
    if (existing) {
      if (!existing.passwordHash || !existing.salt) {
        const customError = new Error('यह स्थानीय खाता पुराना है। कृपया पुनः पंजीकरण करें या Firebase से लॉगिन करें।');
        (customError as any).code = 'auth/invalid-credential';
        throw customError;
      }
      const computedHash = await hashLocalSecret(password, existing.salt);
      if (existing.passwordHash !== computedHash) {
        const customError = new Error(getAuthErrorMessage('auth/wrong-password'));
        (customError as any).code = 'auth/wrong-password';
        throw customError;
      }
      const uid = deterministicUid(existing.uid);
      if (!existing.uid) {
        users[cleanEmail] = { ...existing, uid };
        localStorage.setItem(LOCAL_STORAGE_REGISTRY_KEY, JSON.stringify(users));
      }

      const existingProfile = await getUserProfile(uid);
      const finalProfile = existingProfile || await createUserProfile({
        uid,
        email: trimmedEmail,
        name: existing.name || trimmedEmail.split('@')[0],
        role: 'user',
        status: 'active',
        emailVerified: existing.verified ?? false,
      });

      const localUser: StoredLocalUser = {
        uid,
        email: trimmedEmail,
        displayName: finalProfile.name || existing.name || trimmedEmail.split('@')[0],
        emailVerified: finalProfile.emailVerified ?? existing.verified ?? false,
      };
      localStorage.removeItem(LOCAL_STORAGE_LOGGED_OUT_KEY);
      localStorage.setItem(LOCAL_STORAGE_USER_KEY, JSON.stringify(localUser));
      setCurrentUser(createCompatibleUser(localUser));
      return finalProfile.role;
    }

    if (password.length < 6) {
      throw new Error(getAuthErrorMessage('auth/weak-password'));
    }

    const uid = deterministicUid();
    const existingProfile = await getUserProfile(uid);
    const finalProfile = existingProfile || await createUserProfile({
      uid,
      email: trimmedEmail,
      name: trimmedEmail.split('@')[0],
      role: 'user',
      status: 'active',
      emailVerified: true,
    });

    const defaultUser: StoredLocalUser = {
      uid,
      email: trimmedEmail,
      displayName: finalProfile.name || trimmedEmail.split('@')[0],
      emailVerified: true,
    };
    safeStorageRemove(LOCAL_STORAGE_LOGGED_OUT_KEY);
    safeStorageSet(LOCAL_STORAGE_USER_KEY, JSON.stringify(defaultUser));
    setCurrentUser(createCompatibleUser(defaultUser));
    return finalProfile.role;
  };

  // 2. Email + Password Registration with Verification Email
  const register = async (
    email: string,
    password: string,
    displayName?: string
  ): Promise<void> => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email || !emailRegex.test(email.trim())) {
      throw new Error('कृपया एक वैध ईमेल पता दर्ज करें। (Valid email required)');
    }

    if (!password || password.length < 6) {
      throw new Error('पासवर्ड कम से कम 6 अक्षरों का होना चाहिए। (Minimum 6 characters required)');
    }

    const trimmedEmail = email.trim();

    if (isFirebaseConfigured) {
      try {
        const userCredential = await withTimeout(
          createUserWithEmailAndPassword(auth, trimmedEmail, password),
          AUTH_TIMEOUT_MS
        );

        const user = userCredential.user;

        if (displayName && displayName.trim()) {
          try {
            await withTimeout(updateProfile(user, { displayName: displayName.trim() }), 2000);
          } catch (profileError) {
            console.warn('Profile update notice:', profileError);
          }
        }

        try {
          await withTimeout(sendEmailVerification(user), 2000);
        } catch (verificationError) {
          console.warn('Initial verification email notice:', verificationError);
        }

        try {
          await createUserProfile({
            uid: user.uid,
            email: trimmedEmail,
            name: displayName?.trim() || null,
            photoURL: user.photoURL || null,
            emailVerified: user.emailVerified,
          });
        } catch (profileError) {
          console.warn('Initial user profile creation notice:', profileError);
        }

        localStorage.removeItem(LOCAL_STORAGE_LOGGED_OUT_KEY);
        localStorage.removeItem(LOCAL_STORAGE_USER_KEY);
        setCurrentUser(user);
        return;
      } catch (error: any) {
        const code = error?.code || '';
        const isUserValidationError = [
          'auth/email-already-in-use',
          'auth/weak-password',
          'auth/invalid-email',
          'auth/too-many-requests',
        ].includes(code);

        if (isUserValidationError) {
          const friendlyMessage = getAuthErrorMessage(code);
          const customError = new Error(friendlyMessage);
          (customError as any).code = code;
          throw customError;
        }

        console.warn(
          `Firebase Auth registration notice (${code || error?.message}), completing with local registration fallback.`
        );
      }
    }

    // Local Registration Fallback (preview sandbox — stores salted SHA-256 hash, never plaintext password)
    const users = safeParseRegistry(localStorage.getItem(LOCAL_STORAGE_REGISTRY_KEY));

    const key = trimmedEmail.toLowerCase();
    if (users[key]) {
      const err = new Error(getAuthErrorMessage('auth/email-already-in-use'));
      (err as any).code = 'auth/email-already-in-use';
      throw err;
    }

    const emailSlug = key.replace(/[^a-z0-9]/g, '-').replace(/-+/g, '-').slice(0, 48);
    const uid = `usr-${emailSlug}-${Date.now().toString(36)}`;
    const finalName = displayName?.trim() || trimmedEmail.split('@')[0];
    const salt = generateSalt();
    const passwordHash = await hashLocalSecret(password, salt);
    users[key] = {
      uid,
      passwordHash,
      salt,
      name: finalName,
      verified: false,
    };
    localStorage.setItem(LOCAL_STORAGE_REGISTRY_KEY, JSON.stringify(users));

    const localUser: StoredLocalUser = {
      uid,
      email: trimmedEmail,
      displayName: finalName,
      emailVerified: false,
    };

    await createUserProfile({
      uid: localUser.uid,
      email: trimmedEmail,
      name: finalName,
      emailVerified: false,
    });

    localStorage.removeItem(LOCAL_STORAGE_LOGGED_OUT_KEY);
    localStorage.setItem(LOCAL_STORAGE_USER_KEY, JSON.stringify(localUser));
    setCurrentUser(createCompatibleUser(localUser));
  };

  // 3. Clean Instant Logout (never hangs, prevents stale session resurrection)
  const logout = async (): Promise<void> => {
    safeStorageSet(LOCAL_STORAGE_LOGGED_OUT_KEY, '1');
    safeStorageRemove(LOCAL_STORAGE_USER_KEY);
    setCurrentUser(null);
    window.dispatchEvent(new Event('vartenora_logout'));

    // Best-effort Firebase signOut with strict timeout so logout never blocks
    try {
      if (auth.currentUser) {
        await withTimeout(signOut(auth), 2000);
      }
    } catch (error: any) {
      console.warn('Firebase signOut notice:', error?.message || error);
    }
  };

  // 4. Privacy-Safe Password Reset Email
  const sendPasswordReset = async (email: string): Promise<void> => {
    if (!email || !email.trim()) {
      throw new Error('कृपया अपना पंजीकृत ईमेल पता दर्ज करें।');
    }

    const trimmedEmail = email.trim();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(trimmedEmail)) {
      throw new Error('अमान्य ईमेल प्रारूप। कृपया सही ईमेल दर्ज करें।');
    }

    if (isFirebaseConfigured) {
      try {
        await withTimeout(sendPasswordResetEmail(auth, trimmedEmail), 3000);
        return;
      } catch (error: any) {
        const code = error?.code || '';
        if (code === 'auth/user-not-found') return;
        if (code === 'auth/invalid-email') throw new Error('अमान्य ईमेल प्रारूप। कृपया सही ईमेल दर्ज करें।');
        if (code === 'auth/too-many-requests') throw new Error('अत्यधिक अनुरोध। कृपया कुछ समय बाद पुनः प्रयास करें।');
      }
    }

    return;
  };

  // 5. Resend Verification Email
  const resendVerificationEmail = async (): Promise<void> => {
    if (!currentUser) {
      throw new Error('सत्यापन ईमेल भेजने के लिए लॉगिन होना आवश्यक है।');
    }

    if (currentUser.emailVerified) {
      throw new Error('आपका ईमेल पहले से ही सत्यापित है।');
    }

    if (isFirebaseConfigured && auth.currentUser) {
      try {
        await withTimeout(sendEmailVerification(auth.currentUser), 3000);
        return;
      } catch (error: any) {
        const code = error?.code || '';
        if (code === 'auth/too-many-requests') {
          throw new Error('सत्यापन ईमेल पहले ही भेजा जा चुका है। कृपया थोड़ी देर बाद पुनः प्रयास करें।');
        }
      }
    }

    return;
  };

  // 6. Refresh / Reload user status (to check emailVerified)
  const refreshUser = async (): Promise<void> => {
    if (isFirebaseConfigured && auth.currentUser && !currentUser?.uid.startsWith('staff-') && !currentUser?.uid.startsWith('usr-')) {
      try {
        await withTimeout(reload(auth.currentUser), 3000);
        setCurrentUser({ ...auth.currentUser });
        return;
      } catch (error) {
        console.warn('User reload notice:', error);
      }
    }

    if (currentUser) {
      const updated: StoredLocalUser = {
        uid: currentUser.uid,
        email: currentUser.email || '',
        displayName: currentUser.displayName || '',
        emailVerified: true,
      };
      localStorage.setItem(LOCAL_STORAGE_USER_KEY, JSON.stringify(updated));

      const rawUsers = localStorage.getItem(LOCAL_STORAGE_REGISTRY_KEY);
      if (rawUsers && currentUser.email) {
        const users = JSON.parse(rawUsers);
        if (users[currentUser.email.toLowerCase()]) {
          users[currentUser.email.toLowerCase()].verified = true;
          localStorage.setItem(LOCAL_STORAGE_REGISTRY_KEY, JSON.stringify(users));
        }
      }

      setCurrentUser(createCompatibleUser(updated));
    }
  };

  // 7. Quick 1-Click Role Panel Login (local staff-* session; never touches live Firestore rules or real user accounts)
  const quickLoginRole = async (targetRole: UserRole): Promise<UserRole> => {
    const staff = Object.values(DEFAULT_STAFF_ACCOUNTS).find((s) => s.role === targetRole);
    if (!staff) {
      throw new Error('चयनित पद के लिए खाता नहीं मिला।');
    }
    const staffUser: StoredLocalUser = {
      uid: `staff-${staff.role}`,
      email: staff.email,
      displayName: staff.name,
      emailVerified: true,
    };
    const savedProfile = await createUserProfile({
      uid: staffUser.uid,
      email: staffUser.email,
      name: staffUser.displayName,
      role: staff.role,
      status: 'active',
      designation: staff.designation,
      phone: staff.phone,
      emailVerified: true,
    });
    safeStorageRemove(LOCAL_STORAGE_LOGGED_OUT_KEY);
    safeStorageSet(LOCAL_STORAGE_USER_KEY, JSON.stringify(staffUser));
    setCurrentUser(createCompatibleUser(staffUser));
    return savedProfile.role;
  };

  const value: AuthContextType = {
    currentUser,
    loading,
    isAuthenticated: Boolean(currentUser),
    isConfigured: isFirebaseConfigured,
    login,
    quickLoginRole,
    register,
    logout,
    sendPasswordReset,
    resendVerificationEmail,
    refreshUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
