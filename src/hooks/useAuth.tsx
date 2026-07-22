import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

type AdminSession = {
  email: string;
  role: 'ADMIN';
};

interface AuthContextType {
  user: AdminSession | null;
  loading: boolean;
  authorized: boolean;
  role: 'ADMIN' | null;
  isAdmin: boolean;
  syncError: string;
  loginWithPassword: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshSession: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({} as AuthContextType);

async function parseApiResponse(response: Response): Promise<any> {
  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    throw new Error('La función de autenticación no respondió correctamente en Vercel.');
  }
  return response.json();
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AdminSession | null>(null);
  const [loading, setLoading] = useState(true);
  const [syncError, setSyncError] = useState('');

  const refreshSession = useCallback(async () => {
    setLoading(true);
    setSyncError('');
    try {
      const response = await fetch('/api?action=session', {
        method: 'GET',
        credentials: 'same-origin',
        cache: 'no-store',
      });
      const payload = await parseApiResponse(response);
      if (payload.authenticated) {
        setUser({ email: payload.email, role: 'ADMIN' });
      } else {
        setUser(null);
        if (payload.configurationError) setSyncError(payload.configurationError);
      }
    } catch (error: any) {
      setUser(null);
      setSyncError(error?.message || 'No fue posible validar la sesión administrativa.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshSession();
  }, [refreshSession]);

  const loginWithPassword = async (email: string, password: string) => {
    setSyncError('');
    const response = await fetch('/api?action=login', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    const payload = await parseApiResponse(response);
    if (!response.ok) throw new Error(payload.error || 'No fue posible iniciar sesión.');
    setUser({ email: payload.email, role: 'ADMIN' });
  };

  const logout = async () => {
    await fetch('/api?action=logout', {
      method: 'POST',
      credentials: 'same-origin',
    }).catch(() => undefined);
    setUser(null);
  };

  const value = useMemo<AuthContextType>(
    () => ({
      user,
      loading,
      authorized: Boolean(user),
      role: user?.role || null,
      isAdmin: user?.role === 'ADMIN',
      syncError,
      loginWithPassword,
      logout,
      refreshSession,
    }),
    [user, loading, syncError, refreshSession],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
