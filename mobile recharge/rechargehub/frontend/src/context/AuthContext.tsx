import React, { createContext, useCallback, useContext, useState } from 'react';
import { setAuthToken } from '../services/apiClient';
import { authService, LoginPayload, RegisterPayload } from '../services/authService';
import { Subscriber, UserRole } from '../types';

interface AuthState {
  token: string | null;
  role: UserRole | null;
  subscriber: Subscriber | null;
  adminEmail: string | null;
}

interface AuthContextValue extends AuthState {
  isAuthenticated: boolean;
  loginSubscriber: (payload: LoginPayload) => Promise<void>;
  registerSubscriber: (payload: RegisterPayload) => Promise<void>;
  loginAdmin: (payload: LoginPayload) => Promise<void>;
  setupAdmin: (payload: LoginPayload) => Promise<void>;
  refreshSubscriber: () => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [auth, setAuth] = useState<AuthState>({
    token: null,
    role: null,
    subscriber: null,
    adminEmail: null,
  });

  const loginSubscriber = useCallback(async (payload: LoginPayload) => {
    const res = await authService.login(payload);
    setAuthToken(res.token);
    setAuth({
      token: res.token,
      role: 'SUBSCRIBER',
      subscriber: res.subscriber ?? null,
      adminEmail: null,
    });
  }, []);

  const registerSubscriber = useCallback(async (payload: RegisterPayload) => {
    const res = await authService.register(payload);
    setAuthToken(res.token);
    setAuth({
      token: res.token,
      role: 'SUBSCRIBER',
      subscriber: res.subscriber ?? null,
      adminEmail: null,
    });
  }, []);

  const loginAdmin = useCallback(async (payload: LoginPayload) => {
    const res = await authService.loginAdmin(payload);
    setAuthToken(res.token);
    setAuth({
      token: res.token,
      role: 'ADMIN',
      subscriber: null,
      adminEmail: res.email ?? payload.email,
    });
  }, []);

  const setupAdmin = useCallback(async (payload: LoginPayload) => {
    const res = await authService.setupAdmin(payload);
    setAuthToken(res.token);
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
    setAuthToken(null);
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
