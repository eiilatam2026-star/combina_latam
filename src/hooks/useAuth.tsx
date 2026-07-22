import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  isSignInWithEmailLink,
  onAuthStateChanged,
  sendSignInLinkToEmail,
  signInWithEmailLink,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import { auth, googleAuthProvider } from '../lib/firebase';

type UserRole = 'ADMIN' | 'INVESTIGATOR' | null;

interface AuthContextType {
  user: User | null;
  loading: boolean;
  authorized: boolean;
  role: UserRole;
  isAdmin: boolean;
  syncError: string;
  loginWithGoogle: () => Promise<void>;
  sendEmailLoginLink: (email: string) => Promise<void>;
  completeEmailLogin: (email?: string) => Promise<void>;
  isEmailLoginLink: () => boolean;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({} as AuthContextType);
const EMAIL_STORAGE_KEY = 'combina-latam-email-for-sign-in';

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [authorized, setAuthorized] = useState(false);
  const [role, setRole] = useState<UserRole>(null);
  const [syncError, setSyncError] = useState('');

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setLoading(true);
      setUser(firebaseUser);
      setAuthorized(false);
      setRole(null);
      setSyncError('');

      if (!firebaseUser) {
        setLoading(false);
        return;
      }

      try {
        const token = await firebaseUser.getIdToken();
        const response = await fetch('/api/auth/sync', {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
        });
        const payload = await response.json().catch(() => ({}));

        if (!response.ok) {
          throw new Error(payload.error || 'No fue posible validar el acceso.');
        }

        setAuthorized(Boolean(payload.authorized));
        setRole(payload.role === 'ADMIN' ? 'ADMIN' : 'INVESTIGATOR');
      } catch (error: any) {
        console.error('Failed to synchronize user:', error);
        setAuthorized(false);
        setRole(null);
        setSyncError(error?.message || 'No fue posible validar el acceso.');
      } finally {
        setLoading(false);
      }
    });

    return unsubscribe;
  }, []);

  const loginWithGoogle = async () => {
    setSyncError('');
    await signInWithPopup(auth, googleAuthProvider);
  };

  const sendEmailLoginLink = async (email: string) => {
    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail) throw new Error('Ingrese un correo válido.');

    await sendSignInLinkToEmail(auth, normalizedEmail, {
      url: `${window.location.origin}/auth`,
      handleCodeInApp: true,
    });
    window.localStorage.setItem(EMAIL_STORAGE_KEY, normalizedEmail);
  };

  const completeEmailLogin = async (email?: string) => {
    if (!isSignInWithEmailLink(auth, window.location.href)) {
      throw new Error('El enlace de acceso no es válido o ya expiró.');
    }

    const storedEmail = window.localStorage.getItem(EMAIL_STORAGE_KEY) || '';
    const resolvedEmail = (email || storedEmail).trim().toLowerCase();
    if (!resolvedEmail) {
      throw new Error('Confirme el correo al que se envió el enlace.');
    }

    await signInWithEmailLink(auth, resolvedEmail, window.location.href);
    window.localStorage.removeItem(EMAIL_STORAGE_KEY);
    window.history.replaceState({}, document.title, '/auth');
  };

  const logout = async () => {
    await signOut(auth);
    setAuthorized(false);
    setRole(null);
  };

  const value = useMemo<AuthContextType>(
    () => ({
      user,
      loading,
      authorized,
      role,
      isAdmin: role === 'ADMIN',
      syncError,
      loginWithGoogle,
      sendEmailLoginLink,
      completeEmailLogin,
      isEmailLoginLink: () => isSignInWithEmailLink(auth, window.location.href),
      logout,
    }),
    [user, loading, authorized, role, syncError],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
