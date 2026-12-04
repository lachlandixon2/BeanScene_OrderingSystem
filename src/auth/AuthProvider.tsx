import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import { login as loginRequest, logout as logoutRequest } from '../services/api/auth';
import { setApiAccessToken, setApiUnauthorizedHandler } from '../services/api/client';
import { getStaff } from '../services/api/staff';
import { LoginRequest, StaffAccount } from '../types/api';
import { clearSecureSession, getSecureSession, saveSecureSession, SecureSession } from '../storage/secureSession';

interface AuthContextValue {
  staff: StaffAccount | null;
  isRestoring: boolean;
  login: (request: LoginRequest) => Promise<void>;
  logout: () => Promise<void>;
  restoreSession: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function expiresInToMilliseconds(expiresIn: string): number | null {
  const match = /^(\d+)([smhd])$/.exec(expiresIn.trim());
  if (!match) return null;

  const amount = Number(match[1]);
  const unit = match[2];
  const milliseconds = unit === 's'
    ? amount * 1000
    : unit === 'm'
      ? amount * 60 * 1000
      : unit === 'h'
        ? amount * 60 * 60 * 1000
        : amount * 24 * 60 * 60 * 1000;
  return Date.now() + milliseconds;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [staff, setStaff] = useState<StaffAccount | null>(null);
  const [isRestoring, setIsRestoring] = useState(true);

  const clearLocalSession = useCallback(async () => {
    setApiAccessToken(null);
    await clearSecureSession();
    setStaff(null);
  }, []);

  const restoreSession = useCallback(async () => {
    setIsRestoring(true);
    try {
      const session = await getSecureSession();
      if (!session) {
        setApiAccessToken(null);
        setStaff(null);
        return;
      }

      if (session.expiresAt !== null && session.expiresAt <= Date.now()) {
        await clearLocalSession();
        return;
      }

      setApiAccessToken(session.accessToken);
      try {
        const validStaff = await getStaff(session.staff.id);
        const restoredSession: SecureSession = { ...session, staff: validStaff };
        await saveSecureSession(restoredSession);
        setStaff(validStaff);
      } catch {
        await clearLocalSession();
      }
    } finally {
      setIsRestoring(false);
    }
  }, [clearLocalSession]);

  const login = useCallback(async (request: LoginRequest) => {
    const result = await loginRequest(request);
    const expiresAt = expiresInToMilliseconds(result.expiresIn);
    const session: SecureSession = {
      accessToken: result.accessToken,
      tokenType: result.tokenType,
      expiresIn: result.expiresIn,
      expiresAt,
      staff: result.staff,
    };

    await saveSecureSession(session);
    setApiAccessToken(result.accessToken);
    setStaff(result.staff);
  }, []);

  const logout = useCallback(async () => {
    try {
      await logoutRequest();
    } finally {
      await clearLocalSession();
    }
  }, [clearLocalSession]);

  useEffect(() => {
    setApiUnauthorizedHandler(() => {
      void clearLocalSession();
    });
    const restorePromise = Promise.resolve().then(() => restoreSession());

    return () => {
      void restorePromise;
      setApiUnauthorizedHandler(null);
    };
  }, [clearLocalSession, restoreSession]);

  const value = useMemo(
    () => ({ staff, isRestoring, login, logout, restoreSession }),
    [staff, isRestoring, login, logout, restoreSession],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used inside AuthProvider');
  return value;
}
