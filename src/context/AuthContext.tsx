import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import type { AccountType, RegionId, UserProfile } from '../data/startups';
import { auth, googleProvider } from '../firebase';
import {
  createUserProfile,
  getUserProfile,
  updateUserProfile,
} from '../services/firestoreService';

const BOOTSTRAP_ADMIN_EMAIL = 'r.alqefari@gmail.com';

export type AuthErrorCode =
  | 'popup-blocked'
  | 'invalid-credential'
  | 'email-already-in-use'
  | 'weak-password'
  | 'invalid-email'
  | 'too-many-requests'
  | 'operation-not-allowed'
  | 'sign-in-failed';

function mapFirebaseAuthError(err: unknown): AuthErrorCode {
  const code = (err as { code?: string })?.code ?? '';
  switch (code) {
    case 'auth/popup-blocked':
      return 'popup-blocked';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'invalid-credential';
    case 'auth/email-already-in-use':
      return 'email-already-in-use';
    case 'auth/weak-password':
      return 'weak-password';
    case 'auth/invalid-email':
      return 'invalid-email';
    case 'auth/too-many-requests':
      return 'too-many-requests';
    case 'auth/operation-not-allowed':
      return 'operation-not-allowed';
    default:
      return 'sign-in-failed';
  }
}

interface RegisterEmailInput {
  email: string;
  password: string;
  displayName: string;
  accountType: AccountType;
  organizationName: string;
  regionId: RegionId;
  contactInfo: string;
}

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  authLoading: boolean;
  profileLoading: boolean;
  isAdmin: boolean;
  needsOnboarding: boolean;
  authError: AuthErrorCode | null;
  signInWithGoogle: () => Promise<boolean>;
  signInWithEmail: (email: string, password: string) => Promise<boolean>;
  registerWithEmail: (input: RegisterEmailInput) => Promise<boolean>;
  resetPasswordEmail: (email: string) => Promise<boolean>;
  signOutUser: () => Promise<void>;
  saveUserProfile: (input: {
    displayName: string;
    accountType: AccountType;
    organizationName: string;
    regionId: RegionId;
    contactInfo: string;
  }) => Promise<void>;
  clearAuthError: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [profileLoading, setProfileLoading] = useState(false);
  const [authError, setAuthError] = useState<AuthErrorCode | null>(null);
  const registeringRef = useRef(false);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      setAuthLoading(false);

      if (!firebaseUser) {
        setProfile(null);
        setProfileLoading(false);
        return;
      }

      if (registeringRef.current) {
        setProfileLoading(true);
        return;
      }

      setProfileLoading(true);
      try {
        const existingProfile = await getUserProfile(firebaseUser.uid);
        if (!registeringRef.current) {
          setProfile((prev) =>
            existingProfile ?? (prev?.uid === firebaseUser.uid ? prev : null)
          );
        }
      } catch (err) {
        console.error('Failed to load user profile:', err);
        if (!registeringRef.current) {
          setProfile((prev) => (prev?.uid === firebaseUser.uid ? prev : null));
        }
      } finally {
        if (!registeringRef.current) {
          setProfileLoading(false);
        }
      }
    });

    return () => unsub();
  }, []);

  const signInWithGoogle = useCallback(async (): Promise<boolean> => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
      return true;
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code ?? '';
      if (
        code === 'auth/popup-closed-by-user' ||
        code === 'auth/cancelled-popup-request'
      ) {
        return false;
      }
      setAuthError(mapFirebaseAuthError(err));
      return false;
    }
  }, []);

  const signInWithEmail = useCallback(
    async (email: string, password: string): Promise<boolean> => {
      setAuthError(null);
      try {
        await signInWithEmailAndPassword(auth, email.trim(), password);
        return true;
      } catch (err: unknown) {
        setAuthError(mapFirebaseAuthError(err));
        return false;
      }
    },
    []
  );

  const registerWithEmail = useCallback(
    async (input: RegisterEmailInput): Promise<boolean> => {
      setAuthError(null);
      registeringRef.current = true;
      setProfileLoading(true);
      try {
        const cred = await createUserWithEmailAndPassword(
          auth,
          input.email.trim(),
          input.password
        );
        const cleanName = input.displayName.trim() || 'User';
        try {
          await updateProfile(cred.user, { displayName: cleanName });
        } catch {
          // Non-blocking: Firestore profile stores authoritative displayName
        }
        const created = await createUserProfile({
          uid: cred.user.uid,
          displayName: cleanName,
          email: cred.user.email || input.email.trim(),
          photoURL: cred.user.photoURL || '',
          accountType: input.accountType,
          organizationName: input.organizationName.trim(),
          regionId: input.regionId,
          contactInfo: input.contactInfo.trim(),
        });
        setProfile(created);
        return true;
      } catch (err: unknown) {
        setAuthError(mapFirebaseAuthError(err));
        return false;
      } finally {
        registeringRef.current = false;
        setProfileLoading(false);
      }
    },
    []
  );

  const resetPasswordEmail = useCallback(
    async (email: string): Promise<boolean> => {
      setAuthError(null);
      try {
        await sendPasswordResetEmail(auth, email.trim());
        return true;
      } catch (err: unknown) {
        setAuthError(mapFirebaseAuthError(err));
        return false;
      }
    },
    []
  );

  const signOutUser = useCallback(async () => {
    setAuthError(null);
    await signOut(auth);
    setProfile(null);
  }, []);

  const saveUserProfile = useCallback(
    async (input: {
      displayName: string;
      accountType: AccountType;
      organizationName: string;
      regionId: RegionId;
      contactInfo: string;
    }) => {
      if (!user) throw new Error('Not authenticated');
      if (!profile) {
        const created = await createUserProfile({
          uid: user.uid,
          displayName: input.displayName || user.displayName || 'User',
          email: user.email || '',
          photoURL: user.photoURL || '',
          accountType: input.accountType,
          organizationName: input.organizationName,
          regionId: input.regionId,
          contactInfo: input.contactInfo,
        });
        setProfile(created);
      } else {
        await updateUserProfile(user.uid, {
          displayName: input.displayName || profile.displayName,
          photoURL: user.photoURL || profile.photoURL,
          accountType: input.accountType,
          organizationName: input.organizationName,
          regionId: input.regionId,
          contactInfo: input.contactInfo,
        });
        setProfile({
          ...profile,
          displayName: input.displayName || profile.displayName,
          accountType: input.accountType,
          organizationName: input.organizationName,
          regionId: input.regionId,
          contactInfo: input.contactInfo,
          updatedAtMs: Date.now(),
        });
      }
    },
    [user, profile]
  );

  const isAdmin = Boolean(
    user &&
      user.emailVerified &&
      user.email?.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL
  );

  const needsOnboarding = Boolean(user && !profileLoading && !profile);

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        authLoading,
        profileLoading,
        isAdmin,
        needsOnboarding,
        authError,
        signInWithGoogle,
        signInWithEmail,
        registerWithEmail,
        resetPasswordEmail,
        signOutUser,
        saveUserProfile,
        clearAuthError: () => setAuthError(null),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
