import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  serverTimestamp,
  Timestamp,
  collection,
  getDocs
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../config/firebase';
import {
  UserProfile,
  CreateUserProfileInput,
  UpdateUserProfileInput,
  UserRole,
  UserStatus,
} from '../types/user';

const USERS_COLLECTION = 'users';
const LOCAL_PROFILES_KEY = 'vartenora_cached_user_profiles';
const FIRESTORE_TIMEOUT_MS = 2500;

/**
 * Prevents Firestore SDK offline/blocked network calls from hanging promises forever.
 */
const withTimeout = <T,>(promise: Promise<T>, ms: number = FIRESTORE_TIMEOUT_MS): Promise<T> => {
  return new Promise<T>((resolve, reject) => {
    const timer = window.setTimeout(() => {
      reject(new Error(`Firestore request timed out after ${ms}ms`));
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

export interface StaffAccountDef {
  email: string;
  role: UserRole;
  name: string;
  designation: string;
  phone: string;
}

export type UserProfileData = UserProfile;

export const DEFAULT_STAFF_ACCOUNTS: Record<string, StaffAccountDef> = {
  'superadmin@vartenora.com': {
    email: 'superadmin@vartenora.com',
    role: 'super_admin',
    name: 'प्रधान निदेशक (Super Admin)',
    designation: 'मुख्य नियंत्रण एवं प्रणाली निदेशक (Chief Director)',
    phone: '+91 98765 00001',
  },
  'admin@vartenora.com': {
    email: 'admin@vartenora.com',
    role: 'admin',
    name: 'न्यूजरूम व्यवस्थापक (Admin)',
    designation: 'न्यूजरूम ऑपरेशन्स हेड (Newsroom Operations Head)',
    phone: '+91 98765 00002',
  },
  'editor@vartenora.com': {
    email: 'editor@vartenora.com',
    role: 'editor',
    name: 'मुख्य संपादक (Chief Editor)',
    designation: 'संपादकीय प्रमुख व फैक्ट-चेक लीड (Editorial Lead)',
    phone: '+91 98765 00003',
  },
  'correspondent@vartenora.com': {
    email: 'correspondent@vartenora.com',
    role: 'correspondent',
    name: 'वरिष्ठ विशेष संवाददाता (Senior Bureau)',
    designation: 'राज्य ब्यूरो प्रमुख (State Bureau Head)',
    phone: '+91 98765 00004',
  },
  'reporter@vartenora.com': {
    email: 'reporter@vartenora.com',
    role: 'reporter',
    name: 'क्षेत्रीय संवाददाता (Field Reporter)',
    designation: 'जिला संवाददाता (District Reporter, Bhopal)',
    phone: '+91 98765 00005',
  },
  'user@vartenora.com': {
    email: 'user@vartenora.com',
    role: 'user',
    name: 'सक्रिय पाठक सदस्य (Active Reader)',
    designation: 'प्रीमियम डिजिटल पाठक (Digital Reader)',
    phone: '+91 98765 00006',
  },
};

// Seed default staff accounts into local profiles if not present
const seedDefaultStaffProfiles = (): void => {
  try {
    const raw = localStorage.getItem(LOCAL_PROFILES_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    const existing: Record<string, any> =
      parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
    let updated = false;

    Object.values(DEFAULT_STAFF_ACCOUNTS).forEach((staff) => {
      // Look for profile with matching email
      const found = Object.values(existing).find(
        (p: any) => p?.email?.toLowerCase() === staff.email.toLowerCase()
      );
      if (!found) {
        const uid = `staff-${staff.role}`;
        existing[uid] = {
          uid,
          name: staff.name,
          email: staff.email,
          photoURL: null,
          phone: staff.phone,
          role: staff.role,
          status: 'active',
          emailVerified: true,
          designation: staff.designation,
          createdAt: new Date('2025-01-01').toISOString(),
          updatedAt: new Date().toISOString(),
        };
        updated = true;
      }
    });

    if (updated) {
      localStorage.setItem(LOCAL_PROFILES_KEY, JSON.stringify(existing));
    }
  } catch (e) {
    console.warn('Could not seed default staff profiles:', e);
  }
};

const memoryProfiles: Record<string, UserProfile> = {};

// Local storage helpers for seamless offline/preview testing and caching
export const getLocalProfiles = (): Record<string, UserProfile> => {
  try {
    seedDefaultStaffProfiles();
    const raw = localStorage.getItem(LOCAL_PROFILES_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    const stored = parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
    return { ...stored, ...memoryProfiles };
  } catch {
    return { ...memoryProfiles };
  }
};

export const saveLocalProfile = (profile: UserProfile): void => {
  memoryProfiles[profile.uid] = profile;
  try {
    const raw = localStorage.getItem(LOCAL_PROFILES_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    const profiles = parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
    profiles[profile.uid] = profile;
    localStorage.setItem(LOCAL_PROFILES_KEY, JSON.stringify(profiles));
  } catch (e) {
    console.warn('Could not cache user profile locally:', e);
  }
};

/**
 * Creates a user profile locally first for zero-latency login, then syncs to Firestore
 * with a strict timeout (or background fire-and-forget for built-in staff UIDs).
 */
export const createUserProfile = async (
  input: CreateUserProfileInput
): Promise<UserProfile> => {
  const { uid, email, name, photoURL = null, phone = null, emailVerified = false } = input;

  if (!uid || !email) {
    throw new Error('User ID and email are required to create a user profile.');
  }

  const cleanEmail = email.trim().toLowerCase();
  const matchedStaff = DEFAULT_STAFF_ACCOUNTS[cleanEmail];

  const defaultRole: UserRole = input.role || matchedStaff?.role || 'user';
  const defaultStatus: UserStatus = input.status || 'active';
  const resolvedName = (name && name.trim()) || matchedStaff?.name || email.split('@')[0];
  const resolvedPhone = phone || matchedStaff?.phone || null;
  const resolvedDesignation = input.designation || matchedStaff?.designation || null;
  const nowIso = new Date().toISOString();

  // Save locally FIRST so login & ProtectedRoute never stall
  const localProfile: UserProfile = {
    uid,
    name: resolvedName,
    email: cleanEmail,
    photoURL: photoURL || null,
    phone: resolvedPhone,
    role: defaultRole,
    status: defaultStatus,
    designation: resolvedDesignation,
    emailVerified: matchedStaff ? true : Boolean(emailVerified),
    createdAt: nowIso,
    updatedAt: nowIso,
  };
  saveLocalProfile(localProfile);

  // Sync to Firestore with timeout (skip blocking for built-in staff/local UIDs)
  const isLocalOnlyUid = uid.startsWith('staff-') || uid.startsWith('usr-');
  if (isFirebaseConfigured && !isLocalOnlyUid) {
    try {
      const userRef = doc(db, USERS_COLLECTION, uid);
      await withTimeout(
        setDoc(
          userRef,
          {
            uid,
            name: resolvedName,
            email: cleanEmail,
            photoURL: photoURL || null,
            phone: resolvedPhone,
            role: defaultRole,
            status: defaultStatus,
            designation: resolvedDesignation,
            emailVerified: localProfile.emailVerified,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          },
          { merge: true }
        )
      );
    } catch (firestoreError: any) {
      console.warn('Firestore createUserProfile notice:', firestoreError?.message || firestoreError);
    }
  }

  return localProfile;
};

/**
 * Retrieves a user profile with instant local lookup for built-in staff/local accounts
 * and a timeout-guarded Firestore read for real Firebase accounts.
 */
export const getUserProfile = async (uid: string): Promise<UserProfile | null> => {
  if (!uid) return null;

  const localProfiles = getLocalProfiles();
  const isLocalOnlyUid = uid.startsWith('staff-') || uid.startsWith('usr-');

  // Instant return for built-in staff or local preview accounts (never hang on Firestore)
  if (isLocalOnlyUid && localProfiles[uid]) {
    return localProfiles[uid];
  }

  // Try fetching from Firestore with strict timeout if configured
  if (isFirebaseConfigured && !isLocalOnlyUid) {
    try {
      const userRef = doc(db, USERS_COLLECTION, uid);
      const snap = await withTimeout(getDoc(userRef));

      if (snap.exists()) {
        const data = snap.data();
        const profile: UserProfile = {
          uid: snap.id,
          name: data.name || data.email?.split('@')[0] || 'User',
          email: data.email || '',
          photoURL: data.photoURL || null,
          phone: data.phone || null,
          role: (data.role as UserRole) || 'user',
          status: (data.status as UserStatus) || 'active',
          designation: data.designation || null,
          emailVerified: Boolean(data.emailVerified),
          createdAt: data.createdAt instanceof Timestamp ? data.createdAt.toDate().toISOString() : data.createdAt || new Date().toISOString(),
          updatedAt: data.updatedAt instanceof Timestamp ? data.updatedAt.toDate().toISOString() : data.updatedAt || new Date().toISOString(),
        };

        saveLocalProfile(profile);
        return profile;
      }
    } catch (firestoreError: any) {
      console.warn('Firestore getUserProfile notice:', firestoreError?.message || firestoreError);
    }
  }

  return localProfiles[uid] || null;
};

/**
 * Updates an existing user profile with allowed safe fields only.
 * Security Invariant: Frontend is strictly prevented from altering 'role' or 'status'.
 */
export const updateUserProfile = async (
  uid: string,
  updates: UpdateUserProfileInput
): Promise<void> => {
  if (!uid) {
    throw new Error('User ID is required to update a user profile.');
  }

  // Whitelist of allowed updates for safe client updates
  const sanitizedUpdates: Record<string, any> = {
    updatedAt: serverTimestamp(),
  };

  if (updates.name !== undefined) sanitizedUpdates.name = updates.name.trim();
  if (updates.photoURL !== undefined) sanitizedUpdates.photoURL = updates.photoURL;
  if (updates.phone !== undefined) sanitizedUpdates.phone = updates.phone;
  if (updates.emailVerified !== undefined) sanitizedUpdates.emailVerified = updates.emailVerified;

  // Explicitly delete any forbidden fields if accidentally passed
  delete (sanitizedUpdates as any).role;
  delete (sanitizedUpdates as any).status;
  delete (sanitizedUpdates as any).uid;
  delete (sanitizedUpdates as any).email;

  if (isFirebaseConfigured && !uid.startsWith('staff-') && !uid.startsWith('usr-')) {
    try {
      const userRef = doc(db, USERS_COLLECTION, uid);
      await withTimeout(updateDoc(userRef, sanitizedUpdates));
    } catch (firestoreError: any) {
      console.warn('Firestore updateUserProfile notice:', firestoreError?.message || firestoreError);
    }
  }

  // Update local cache
  const localProfiles = getLocalProfiles();
  if (localProfiles[uid]) {
    localProfiles[uid] = {
      ...localProfiles[uid],
      ...sanitizedUpdates,
      updatedAt: new Date().toISOString(),
    };
    localStorage.setItem(LOCAL_PROFILES_KEY, JSON.stringify(localProfiles));
  }
};

/**
 * Returns all user profiles from Firestore or local cache.
 * Used by Admin and Super Admin in the User & Role Management console.
 */
export const getAllUserProfiles = async (): Promise<UserProfile[]> => {
  const localMap = getLocalProfiles();
  const list: UserProfile[] = Object.values(localMap);

  if (isFirebaseConfigured) {
    try {
      const snap = await withTimeout(getDocs(collection(db, USERS_COLLECTION)));
      snap.forEach((docSnap) => {
        const data = docSnap.data();
        const existingIdx = list.findIndex((u) => u.uid === docSnap.id);
        const profile: UserProfile = {
          uid: docSnap.id,
          name: data.name || data.email?.split('@')[0] || 'User',
          email: data.email || '',
          photoURL: data.photoURL || null,
          phone: data.phone || null,
          role: (data.role as UserRole) || 'user',
          status: (data.status as UserStatus) || 'active',
          designation: data.designation || null,
          emailVerified: Boolean(data.emailVerified),
          createdAt: data.createdAt instanceof Timestamp ? data.createdAt.toDate().toISOString() : data.createdAt || new Date().toISOString(),
          updatedAt: data.updatedAt instanceof Timestamp ? data.updatedAt.toDate().toISOString() : data.updatedAt || new Date().toISOString(),
        };
        if (existingIdx >= 0) {
          list[existingIdx] = profile;
        } else {
          list.push(profile);
        }
      });
    } catch (err) {
      console.warn('Notice fetching all users from Firestore:', err);
    }
  }

  return list;
};

/**
 * Returns user profiles immediately from local cache.
 */
export const getLocalUserProfilesList = (): UserProfile[] => {
  return Object.values(getLocalProfiles());
};

/**
 * Administrative method to promote, demote, or change a user's role and status.
 * Special right restricted to admin and super_admin.
 */
export const adminUpdateUserRoleAndStatus = async (
  targetUid: string,
  newRoleOrOptions: UserRole | { role?: UserRole; status?: UserStatus },
  newStatus: UserStatus = 'active'
): Promise<void> => {
  if (!targetUid) return;

  const localMap = getLocalProfiles();
  const currentProfile = localMap[targetUid];

  let resolvedRole: UserRole = typeof newRoleOrOptions === 'object' && newRoleOrOptions.role
    ? newRoleOrOptions.role
    : typeof newRoleOrOptions === 'string'
    ? newRoleOrOptions
    : (currentProfile?.role || 'user');

  let resolvedStatus: UserStatus = typeof newRoleOrOptions === 'object' && newRoleOrOptions.status
    ? newRoleOrOptions.status
    : newStatus || (currentProfile?.status || 'active');

  if (isFirebaseConfigured && !targetUid.startsWith('staff-') && !targetUid.startsWith('usr-')) {
    try {
      const userRef = doc(db, USERS_COLLECTION, targetUid);
      const updatePayload: Record<string, any> = {
        updatedAt: serverTimestamp(),
      };
      if (resolvedRole) updatePayload.role = resolvedRole;
      if (resolvedStatus) updatePayload.status = resolvedStatus;

      await withTimeout(updateDoc(userRef, updatePayload));
    } catch (err) {
      console.warn('Notice updating role in Firestore:', err);
    }
  }

  // Update in local cache
  if (localMap[targetUid]) {
    if (resolvedRole) localMap[targetUid].role = resolvedRole;
    if (resolvedStatus) localMap[targetUid].status = resolvedStatus;
    localMap[targetUid].updatedAt = new Date().toISOString();
    localStorage.setItem(LOCAL_PROFILES_KEY, JSON.stringify(localMap));
  }
};

/**
 * Quick role switcher for testing and demoing all dashboards.
 */
export const switchUserRole = (uid: string, newRole: UserRole): UserProfile | null => {
  const localMap = getLocalProfiles();
  if (localMap[uid]) {
    localMap[uid].role = newRole;
    localMap[uid].updatedAt = new Date().toISOString();
    localStorage.setItem(LOCAL_PROFILES_KEY, JSON.stringify(localMap));
    return localMap[uid];
  }
  return null;
};

