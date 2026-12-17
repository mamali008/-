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
  browserLocalPersistence,
  browserSessionPersistence,
  onAuthStateChanged,
  setPersistence,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../firebase';
import {
  PROFILE_CONSTRAINTS,
  type LoginEvent,
  type UserProfile,
} from '../types/auth';

interface AuthContextValue {
  authReady: boolean;
  user: User | null;
  profile: UserProfile | null;
  profileLoading: boolean;
  loginHistory: LoginEvent[];
  historyLoading: boolean;
  signingIn: boolean;
  authError: string | null;
  clearAuthError: () => void;
  signInWithGoogle: (rememberSession: boolean) => Promise<void>;
  signOutUser: () => Promise<void>;
  updateUserProfile: (updates: { displayName: string; bio: string }) => Promise<void>;
  updateSessionPreference: (rememberSession: boolean) => Promise<void>;
  refreshLoginHistory: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function sanitizeString(value: string | null | undefined, maxLength: number): string {
  if (!value) return '';
  return value.trim().slice(0, maxLength);
}

function getDeviceLabel(): string {
  if (typeof navigator === 'undefined') return 'مرورگر وب';
  const ua = navigator.userAgent;
  let browser = 'مرورگر وب';
  if (ua.includes('Edg/')) browser = 'Microsoft Edge';
  else if (ua.includes('Chrome/') && !ua.includes('Edg/')) browser = 'Google Chrome';
  else if (ua.includes('Firefox/')) browser = 'Mozilla Firefox';
  else if (ua.includes('Safari/') && !ua.includes('Chrome/')) browser = 'Apple Safari';

  let os = '';
  if (ua.includes('Windows')) os = 'Windows';
  else if (ua.includes('Mac OS X')) os = 'macOS';
  else if (ua.includes('Android')) os = 'Android';
  else if (ua.includes('iPhone') || ua.includes('iPad')) os = 'iOS';
  else if (ua.includes('Linux')) os = 'Linux';

  const label = os ? `${browser} · ${os}` : browser;
  return label.slice(0, PROFILE_CONSTRAINTS.DEVICE_LABEL_MAX);
}

function mapFirebaseAuthError(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code: unknown }).code)
      : '';

  switch (code) {
    case 'auth/popup-closed-by-user':
      return 'پنجره ورود گوگل قبل از تکمیل بسته شد. لطفاً دوباره تلاش کنید.';
    case 'auth/cancelled-popup-request':
      return 'درخواست ورود قبلی لغو شد. لطفاً یک‌بار دیگر دکمه ورود را بزنید.';
    case 'auth/popup-blocked':
      return 'مرورگر پنجره بازشو (Popup) را مسدود کرده است. لطفاً اجازه باز شدن پنجره را بدهید.';
    case 'auth/network-request-failed':
      return 'ارتباط اینترنتی برقرار نشد. اتصال شبکه خود را بررسی کنید و دوباره تلاش کنید.';
    case 'auth/unauthorized-domain':
      return 'این دامنه در تنظیمات احراز هویت Firebase مجاز نشده است.';
    case 'auth/user-disabled':
      return 'این حساب کاربری غیرفعال شده است.';
    default:
      return 'ورود با حساب گوگل انجام نشد. لطفاً چند لحظه دیگر دوباره تلاش کنید.';
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [loginHistory, setLoginHistory] = useState<LoginEvent[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const pendingLoginPreferenceRef = useRef<boolean | null>(null);

  const clearAuthError = useCallback(() => {
    setAuthError(null);
  }, []);

  const loadLoginHistory = useCallback(async (uid: string) => {
    setHistoryLoading(true);
    const path = `users/${uid}/loginHistory`;
    try {
      const q = query(
        collection(db, 'users', uid, 'loginHistory'),
        where('uid', '==', uid),
        limit(20),
      );
      const snapshot = await getDocs(q);
      const items: LoginEvent[] = snapshot.docs.map((docSnap) => {
        const data = docSnap.data();
        return {
          id: docSnap.id,
          uid: String(data.uid ?? uid),
          provider: String(data.provider ?? 'google.com'),
          deviceLabel: String(data.deviceLabel ?? 'مرورگر وب'),
          createdAt: data.createdAt ?? null,
        };
      });
      items.sort((a, b) => {
        const timeA = a.createdAt?.toMillis() ?? 0;
        const timeB = b.createdAt?.toMillis() ?? 0;
        return timeB - timeA;
      });
      setLoginHistory(items.slice(0, 10));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
    } finally {
      setHistoryLoading(false);
    }
  }, []);

  const syncUserProfile = useCallback(
    async (firebaseUser: User, explicitRememberSession: boolean | null) => {
      const uid = firebaseUser.uid;
      if (!PROFILE_CONSTRAINTS.ID_PATTERN.test(uid)) {
        return;
      }

      setProfileLoading(true);
      const userPath = `users/${uid}`;
      const userRef = doc(db, 'users', uid);

      try {
        const snap = await getDoc(userRef);
        const safeDisplayName =
          sanitizeString(firebaseUser.displayName, PROFILE_CONSTRAINTS.DISPLAY_NAME_MAX) ||
          'کاربر گرامی';
        const safeEmail = sanitizeString(firebaseUser.email, PROFILE_CONSTRAINTS.EMAIL_MAX);
        const safePhotoURL = sanitizeString(
          firebaseUser.photoURL,
          PROFILE_CONSTRAINTS.PHOTO_URL_MAX,
        );

        if (!snap.exists()) {
          if (!safeEmail || !firebaseUser.emailVerified) {
            return;
          }
          const rememberValue = explicitRememberSession ?? true;
          await setDoc(userRef, {
            uid,
            displayName: safeDisplayName,
            email: safeEmail,
            photoURL: safePhotoURL,
            bio: '',
            rememberSession: rememberValue,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } else if (explicitRememberSession !== null) {
          await updateDoc(userRef, {
            photoURL: safePhotoURL,
            rememberSession: explicitRememberSession,
            updatedAt: serverTimestamp(),
          });
        }

        if (explicitRememberSession !== null) {
          const eventId = `evt_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
          const eventPath = `users/${uid}/loginHistory/${eventId}`;
          const providerId = sanitizeString(
            firebaseUser.providerData[0]?.providerId ?? 'google.com',
            PROFILE_CONSTRAINTS.PROVIDER_MAX,
          );
          try {
            await setDoc(doc(db, 'users', uid, 'loginHistory', eventId), {
              uid,
              provider: providerId || 'google.com',
              deviceLabel: getDeviceLabel(),
              createdAt: serverTimestamp(),
            });
          } catch (eventErr) {
            handleFirestoreError(eventErr, OperationType.CREATE, eventPath);
          }
        }

        const freshSnap = await getDoc(userRef);
        if (freshSnap.exists()) {
          const data = freshSnap.data();
          setProfile({
            uid: String(data.uid ?? uid),
            displayName: String(data.displayName ?? safeDisplayName),
            email: String(data.email ?? safeEmail),
            photoURL: typeof data.photoURL === 'string' ? data.photoURL : '',
            bio: typeof data.bio === 'string' ? data.bio : '',
            rememberSession: Boolean(data.rememberSession),
            createdAt: data.createdAt ?? null,
            updatedAt: data.updatedAt ?? null,
          });
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, userPath);
      } finally {
        setProfileLoading(false);
      }
    },
    [],
  );

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);

      if (!nextUser) {
        setProfile(null);
        setLoginHistory([]);
        setProfileLoading(false);
        return;
      }

      const explicitPref = pendingLoginPreferenceRef.current;
      pendingLoginPreferenceRef.current = null;
      await syncUserProfile(nextUser, explicitPref);
      await loadLoginHistory(nextUser.uid);
    });

    return unsubscribe;
  }, [loadLoginHistory, syncUserProfile]);

  const signInWithGoogle = useCallback(async (rememberSession: boolean) => {
    setAuthError(null);
    setSigningIn(true);
    pendingLoginPreferenceRef.current = rememberSession;

    try {
      await setPersistence(
        auth,
        rememberSession ? browserLocalPersistence : browserSessionPersistence,
      );
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      pendingLoginPreferenceRef.current = null;
      setAuthError(mapFirebaseAuthError(error));
    } finally {
      setSigningIn(false);
    }
  }, []);

  const signOutUser = useCallback(async () => {
    setAuthError(null);
    try {
      await signOut(auth);
    } catch (error) {
      setAuthError(mapFirebaseAuthError(error));
    }
  }, []);

  const updateUserProfile = useCallback(
    async ({ displayName, bio }: { displayName: string; bio: string }) => {
      if (!user) return;
      const safeName = sanitizeString(displayName, PROFILE_CONSTRAINTS.DISPLAY_NAME_MAX);
      if (safeName.length < PROFILE_CONSTRAINTS.DISPLAY_NAME_MIN) {
        throw new Error('نام نمایشی نمی‌تواند خالی باشد.');
      }
      const safeBio = sanitizeString(bio, PROFILE_CONSTRAINTS.BIO_MAX);
      const userPath = `users/${user.uid}`;
      const userRef = doc(db, 'users', user.uid);

      try {
        await updateDoc(userRef, {
          displayName: safeName,
          bio: safeBio,
          updatedAt: serverTimestamp(),
        });
        const snap = await getDoc(userRef);
        if (snap.exists()) {
          const data = snap.data();
          setProfile({
            uid: String(data.uid ?? user.uid),
            displayName: String(data.displayName ?? safeName),
            email: String(data.email ?? user.email ?? ''),
            photoURL: typeof data.photoURL === 'string' ? data.photoURL : '',
            bio: typeof data.bio === 'string' ? data.bio : '',
            rememberSession: Boolean(data.rememberSession),
            createdAt: data.createdAt ?? null,
            updatedAt: data.updatedAt ?? null,
          });
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, userPath);
      }
    },
    [user],
  );

  const updateSessionPreference = useCallback(
    async (rememberSession: boolean) => {
      if (!user) return;
      const userPath = `users/${user.uid}`;
      const userRef = doc(db, 'users', user.uid);

      try {
        await setPersistence(
          auth,
          rememberSession ? browserLocalPersistence : browserSessionPersistence,
        );
        await updateDoc(userRef, {
          rememberSession,
          updatedAt: serverTimestamp(),
        });
        setProfile((prev) => (prev ? { ...prev, rememberSession } : prev));
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, userPath);
      }
    },
    [user],
  );

  const refreshLoginHistory = useCallback(async () => {
    if (!user) return;
    await loadLoginHistory(user.uid);
  }, [loadLoginHistory, user]);

  return (
    <AuthContext.Provider
      value={{
        authReady,
        user,
        profile,
        profileLoading,
        loginHistory,
        historyLoading,
        signingIn,
        authError,
        clearAuthError,
        signInWithGoogle,
        signOutUser,
        updateUserProfile,
        updateSessionPreference,
        refreshLoginHistory,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
