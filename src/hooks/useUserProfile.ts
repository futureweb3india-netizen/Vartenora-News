import { useState, useEffect, useCallback } from 'react';
import { useAuth } from './useAuth';
import { UserProfile } from '../types/user';
import { getUserProfile, createUserProfile } from '../services/userService';

export interface UseUserProfileResult {
  profile: UserProfile | null;
  loading: boolean;
  error: string | null;
  refreshProfile: () => Promise<void>;
}

/**
 * Custom hook to load and manage the Firestore UserProfile of the authenticated user.
 * Seamlessly handles missing profiles without crashing or interrupting the user experience.
 */
export const useUserProfile = (): UseUserProfileResult => {
  const { currentUser, loading: authLoading } = useAuth();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const fetchProfile = useCallback(async () => {
    if (!currentUser) {
      setProfile(null);
      setLoading(false);
      setError(null);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      let userProfile = await getUserProfile(currentUser.uid);

      // Graceful handling of missing profiles:
      // If a user was authenticated but their Firestore document doesn't exist yet,
      // create a standard reader profile for them so the app remains fully functional.
      if (!userProfile && currentUser.email) {
        userProfile = await createUserProfile({
          uid: currentUser.uid,
          email: currentUser.email,
          name: currentUser.displayName || null,
          photoURL: currentUser.photoURL || null,
          emailVerified: currentUser.emailVerified,
        });
      }

      setProfile(userProfile);
    } catch (err: any) {
      console.warn('Notice loading user profile:', err?.message || err);
      setError('उपयोगकर्ता प्रोफ़ाइल लोड करने में समस्या आई।');
    } finally {
      setLoading(false);
    }
  }, [currentUser]);

  useEffect(() => {
    if (!authLoading) {
      fetchProfile();
    }
  }, [authLoading, fetchProfile]);

  const isProfileStale = Boolean(currentUser && (!profile || profile.uid !== currentUser.uid));

  return {
    profile: isProfileStale ? null : profile,
    loading: authLoading || loading || (Boolean(currentUser) && isProfileStale && !error),
    error,
    refreshProfile: fetchProfile,
  };
};

export default useUserProfile;
