import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { setAuthToken } from '../services/apiClient';
import { authService, LoginPayload, RegisterPayload } from '../services/authService';
import { Subscriber, UserRole } from '../types';

const TOKEN_STORAGE_KEY = 'rechargehub_auth_token';

interface AuthState {
  token: string | null;
  role: UserRole | null;
  subscriber: Subscriber | null;
  adminEmail: string | null;
}

interface AuthContextValue extends AuthState {
  isAuthenticated: boolean;
  initializing: boolean;
  loginSubscriber: (payload: LoginPayload) => Promise<void>;
  registerSubscriber: (payload: RegisterPayload) => Promise<void>;
  loginAdmin: (payload: LoginPayload) => Promise<void>;
  setupAdmin: (payload: LoginPayload) => Promise<void>;
  refreshSubscriber: () => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function persistToken(token: string | null) {
  setAuthToken(token);
  try {
    if (token) {
      sessionStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      sessionStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors in restricted environments
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [auth, setAuth] = useState<AuthState>({
    token: null,
    role: null,
    subscriber: null,
    adminEmail: null,
  });
  const [initializing, setInitializing] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      let savedToken: string | null = null;
      try {
        savedToken = sessionStorage.getItem(TOKEN_STORAGE_KEY);
      } catch {
        savedToken = null;
      }

      if (!savedToken) {
        if (active) setInitializing(false);
        return;
      }

      setAuthToken(savedToken);
      try {
        const me = await authService.me();
        if (!active) return;
        if (me.role === 'ADMIN') {
          setAuth({
            token: savedToken,
            role: 'ADMIN',
            subscriber: null,
            adminEmail: me.email ?? null,
          });
        } else if (me.role === 'SUBSCRIBER' && me.subscriber) {
          setAuth({
            token: savedToken,
            role: 'SUBSCRIBER',
            subscriber: me.subscriber,
            adminEmail: null,
          });
        } else {
          persistToken(null);
        }
      } catch {
        persistToken(null);
      } finally {
        if (active) setInitializing(false);
      }
    })();

    return () => {
      active = false;
    };
  }, []);

  const loginSubscriber = useCallback(async (payload: LoginPayload) => {
    const res = await authService.login(payload);
    persistToken(res.token);
    setAuth({
      token: res.token,
      role: 'SUBSCRIBER',
      subscriber: res.subscriber ?? null,
      adminEmail: null,
    });
  }, []);

  const registerSubscriber = useCallback(async (payload: RegisterPayload) => {
    const res = await authService.register(payload);
    persistToken(res.token);
    setAuth({
      token: res.token,
      role: 'SUBSCRIBER',
      subscriber: res.subscriber ?? null,
      adminEmail: null,
    });
  }, []);

  const loginAdmin = useCallback(async (payload: LoginPayload) => {
    const res = await authService.loginAdmin(payload);
    persistToken(res.token);
    setAuth({
      token: res.token,
      role: 'ADMIN',
      subscriber: null,
      adminEmail: res.email ?? payload.email,
    });
  }, []);

  const setupAdmin = useCallback(async (payload: LoginPayload) => {
    const res = await authService.setupAdmin(payload);
    persistToken(res.token);
    setAuth({
      token: res.token,
      role: 'ADMIN',
      subscriber: null,
      adminEmail: res.email ?? payload.email,
    });
  }, []);

  const refreshSubscriber = useCallback(async () => {
    if (!auth.token) return;
    const me = await authService.me();
    if (me.role === 'SUBSCRIBER' && me.subscriber) {
      setAuth((prev) => ({ ...prev, subscriber: me.subscriber ?? null }));
    }
  }, [auth.token]);

  const logout = useCallback(() => {
    persistToken(null);
    setAuth({
      token: null,
      role: null,
      subscriber: null,
      adminEmail: null,
    });
  }, []);

  return (
    <AuthContext.Provider
      value={{
        ...auth,
        isAuthenticated: Boolean(auth.token),
        initializing,
        loginSubscriber,
        registerSubscriber,
        loginAdmin,
        setupAdmin,
        refreshSubscriber,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
