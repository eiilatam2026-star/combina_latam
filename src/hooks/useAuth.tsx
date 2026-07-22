import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  type User,
} from 'firebase/auth';
import { auth } from '../lib/firebase';

type UserRole = 'ADMIN' | null;

interface AuthContextType {
  user: User | null;
  loading: boolean;
  authorized: boolean;
  role: UserRole;
  isAdmin: boolean;
  syncError: string;
  loginWithPassword: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({} as AuthContextType);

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
        setRole(payload.role === 'ADMIN' ? 'ADMIN' : null);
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

  const loginWithPassword = async (email: string, password: string) => {
    setSyncError('');
    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail || !password) {
      throw new Error('Ingrese el correo y la contraseña de administración.');
    }
    await signInWithEmailAndPassword(auth, normalizedEmail, password);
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
      loginWithPassword,
      logout,
    }),
    [user, loading, authorized, role, syncError],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
