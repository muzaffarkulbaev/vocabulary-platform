import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode
} from 'react';
import { useQueryClient } from '@tanstack/react-query';
import type { AuthResponse, Permission, User } from '../../api/types';
import { authApi } from '../../api/client/endpoints';
import { configureAuthCallbacks, refreshOnce } from '../../api/client/apiClient';
import { setAccessToken } from '../../api/client/tokenStore';

type AuthStatus = 'loading' | 'authenticated' | 'guest' | 'expired';

interface AuthContextValue {
  status: AuthStatus;
  user: User | null;
  accessToken: string | null;
  bootstrap: () => Promise<void>;
  applyAuth: (auth: AuthResponse) => void;
  logout: () => Promise<void>;
  logoutAll: () => Promise<void>;
  hasPermission: (permission: Permission) => boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<AuthStatus>('loading');
  const [user, setUser] = useState<User | null>(null);
  const [accessToken, setLocalAccessToken] = useState<string | null>(null);

  const clearAuth = useCallback(
    (nextStatus: AuthStatus = 'guest') => {
      setAccessToken(null);
      setLocalAccessToken(null);
      setUser(null);
      setStatus(nextStatus);
      queryClient.clear();
    },
    [queryClient]
  );

  const applyAuth = useCallback((auth: AuthResponse) => {
    setAccessToken(auth.accessToken);
    setLocalAccessToken(auth.accessToken);
    setUser(auth.user);
    setStatus('authenticated');
  }, []);

  const bootstrap = useCallback(async () => {
    setStatus('loading');
    const refreshed = await refreshOnce();
    if (!refreshed) {
      clearAuth('guest');
      return;
    }
    try {
      const current = await authApi.me();
      applyAuth({
        ...refreshed,
        user: { ...current, permissions: current.permissions ?? refreshed.user.permissions }
      });
    } catch {
      clearAuth('expired');
    }
  }, [applyAuth, clearAuth]);

  useEffect(() => {
    configureAuthCallbacks({
      onAuthLost: () => clearAuth('expired'),
      onTokenRefreshed: applyAuth
    });
    void bootstrap();
  }, [applyAuth, bootstrap, clearAuth]);

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } finally {
      clearAuth('guest');
    }
  }, [clearAuth]);

  const logoutAll = useCallback(async () => {
    try {
      await authApi.logoutAll();
    } finally {
      clearAuth('guest');
    }
  }, [clearAuth]);

  const value = useMemo<AuthContextValue>(
    () => ({
      status,
      user,
      accessToken,
      bootstrap,
      applyAuth,
      logout,
      logoutAll,
      hasPermission: (permission) => Boolean(user?.permissions?.includes(permission))
    }),
    [accessToken, applyAuth, bootstrap, logout, logoutAll, status, user]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return value;
}
