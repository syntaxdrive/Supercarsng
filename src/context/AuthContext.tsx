import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  User,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import {
  ADMIN_EMAIL,
  OperationType,
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  isFirebaseConfigured,
} from '../lib/firebase';
import type { UserProfile } from '../types/supercars';

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  authBusy: boolean;
  authError: string | null;
  clearAuthError: () => void;
  isAdmin: boolean;
  isConfigured: boolean;
  savedListingIds: string[];
  signInWithGoogle: () => Promise<User | null>;
  signOutUser: () => Promise<void>;
  toggleSaveListing: (listingId: string) => Promise<boolean>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function formatAuthError(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code)
      : '';
  const hostname = typeof window !== 'undefined' ? window.location.hostname : 'this domain';

  switch (code) {
    case 'auth/popup-blocked':
      return 'Sign-in popup was blocked by your browser. Please allow popups for this site and try again.';
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return 'Google sign-in popup was closed before finishing. Click Sign in again to complete login.';
    case 'auth/unauthorized-domain':
      return `Domain "${hostname}" is not authorized in Firebase Authentication. Add it under Authentication → Settings → Authorized domains.`;
    case 'auth/operation-not-allowed':
    case 'auth/configuration-not-found':
      return 'Google Sign-In is not enabled for this Firebase project. Enable Google under Authentication → Sign-in method.';
    case 'auth/invalid-api-key':
    case 'auth/api-key-not-valid.-please-pass-a-valid-api-key.':
    case 'auth/app-not-authorized':
      return 'The Firebase API key or App ID does not match an active Firebase Authentication configuration. Check your Firebase Web App credentials.';
    case 'auth/network-request-failed':
      return 'Network error while contacting Google Authentication. Check your connection and retry.';
    default:
      return error instanceof Error
        ? error.message
        : 'Unable to complete Google Sign-In. Please try again.';
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [savedListingIds, setSavedListingIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    if (!auth || !db) {
      setLoading(false);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (!firebaseUser) {
        setProfile(null);
        setIsAdmin(false);
        setSavedListingIds([]);
        setLoading(false);
        return;
      }

      setAuthError(null);

      const isBootstrappedAdmin =
        Boolean(firebaseUser.emailVerified) &&
        firebaseUser.email?.toLowerCase() === ADMIN_EMAIL;

      let adminDocExists = false;
      try {
        const adminSnap = await getDoc(doc(db, 'admins', firebaseUser.uid));
        adminDocExists = adminSnap.exists();
      } catch {
        adminDocExists = false;
      }

      setIsAdmin(isBootstrappedAdmin || adminDocExists);

      try {
        const profileRef = doc(db, 'profiles', firebaseUser.uid);
        const snap = await getDoc(profileRef);
        if (snap.exists()) {
          setProfile(snap.data() as UserProfile);
        } else if (firebaseUser.emailVerified) {
          const newProfile: UserProfile = {
            uid: firebaseUser.uid,
            fullName: (firebaseUser.displayName || 'Supercars.ng Member').slice(0, 120),
            email: (firebaseUser.email || '').slice(0, 180),
            avatarUrl: (firebaseUser.photoURL || '').slice(0, 500),
            role: 'customer',
            status: 'active',
          };
          await setDoc(profileRef, {
            ...newProfile,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          setProfile(newProfile);
        }
      } catch (error) {
        console.warn('Profile sync warning:', error);
      } finally {
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!user || !db) {
      setSavedListingIds([]);
      return;
    }

    const savedQuery = query(
      collection(db, 'saved_listings'),
      where('profileId', '==', user.uid)
    );

    const unsubscribe = onSnapshot(
      savedQuery,
      (snapshot) => {
        const ids = snapshot.docs.map((d) => String(d.data().listingId));
        setSavedListingIds(ids);
      },
      (error) => {
        console.error('Saved listings listener warning:', error);
      }
    );

    return () => unsubscribe();
  }, [user]);

  const clearAuthError = () => setAuthError(null);

  const signInWithGoogle = async (): Promise<User | null> => {
    if (!auth) {
      const msg = 'Firebase authentication is not configured yet.';
      setAuthError(msg);
      return null;
    }
    setAuthError(null);
    setAuthBusy(true);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      return result.user;
    } catch (error) {
      const msg = formatAuthError(error);
      console.warn('Google sign-in notice:', msg, error);
      setAuthError(msg);
      return null;
    } finally {
      setAuthBusy(false);
    }
  };

  const signOutUser = async (): Promise<void> => {
    if (!auth) return;
    setAuthError(null);
    await signOut(auth);
  };

  const toggleSaveListing = async (listingId: string): Promise<boolean> => {
    if (!auth || !db) return false;
    let activeUser = user;
    if (!activeUser) {
      activeUser = await signInWithGoogle();
      if (!activeUser) return false;
    }
    const savedId = `${activeUser.uid}_${listingId}`;
    const docRef = doc(db, 'saved_listings', savedId);
    const isCurrentlySaved = savedListingIds.includes(listingId);

    try {
      if (isCurrentlySaved) {
        await deleteDoc(docRef);
        return false;
      } else {
        await setDoc(docRef, {
          id: savedId,
          profileId: activeUser.uid,
          listingId,
          createdAt: serverTimestamp(),
        });
        return true;
      }
    } catch (error) {
      try {
        handleFirestoreError(
          error,
          isCurrentlySaved ? OperationType.DELETE : OperationType.CREATE,
          `saved_listings/${savedId}`
        );
      } catch {
        setAuthError('Unable to update saved vehicles right now. Please try again.');
        return isCurrentlySaved;
      }
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        loading,
        authBusy,
        authError,
        clearAuthError,
        isAdmin,
        isConfigured: isFirebaseConfigured,
        savedListingIds,
        signInWithGoogle,
        signOutUser,
        toggleSaveListing,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
