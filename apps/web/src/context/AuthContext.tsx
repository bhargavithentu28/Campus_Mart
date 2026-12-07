import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { api } from '../lib/api';
import { AuthModal } from '../features/auth/AuthModal';

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  avatar?: string;
  role: string;
  isAdmin?: boolean;
  isVerified?: boolean;
  collegeId?: string;
  college?: { id?: string; name?: string; code?: string };
  badges?: string[];
  year?: number;
  branch?: string;
  bio?: string;
}

interface AuthContextValue {
  user: AuthUser | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
  isLoading: boolean;
  openAuthModal: (onSuccessCallback?: (user: AuthUser) => void) => void;
  closeAuthModal: () => void;
  setAuthSession: (user: AuthUser, token?: string) => void;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(() => {
    try {
      const saved = localStorage.getItem('campusmart_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState<boolean>(false);
  const [pendingCallback, setPendingCallback] = useState<((u: AuthUser) => void) | null>(null);

  useEffect(() => {
    const token = localStorage.getItem('campusmart_access_token');
    if (!token) {
      setIsLoading(false);
      return;
    }

    api
      .get('/auth/me')
      .then((res) => {
        if (res.data?.user) {
          setUser((prev) => {
            const merged = { ...prev, ...res.data.user };
            localStorage.setItem('campusmart_user', JSON.stringify(merged));
            return merged;
          });
        }
      })
      .catch(() => {
        localStorage.removeItem('campusmart_access_token');
        localStorage.removeItem('campusmart_user');
        setUser(null);
      })
      .finally(() => setIsLoading(false));
  }, []);

  const setAuthSession = useCallback((nextUser: AuthUser, token?: string) => {
    if (token) {
      localStorage.setItem('campusmart_access_token', token);
    }
    localStorage.setItem('campusmart_user', JSON.stringify(nextUser));
    setUser(nextUser);
  }, []);

  const openAuthModal = useCallback((onSuccessCallback?: (u: AuthUser) => void) => {
    if (onSuccessCallback) {
      setPendingCallback(() => onSuccessCallback);
    } else {
      setPendingCallback(null);
    }
    setIsAuthModalOpen(true);
  }, []);

  const closeAuthModal = useCallback(() => {
    setIsAuthModalOpen(false);
    setPendingCallback(null);
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // Clear local session regardless of network
    } finally {
      localStorage.removeItem('campusmart_access_token');
      localStorage.removeItem('campusmart_user');
      setUser(null);
    }
  }, []);

  const isAdmin = Boolean(
    user?.isAdmin ||
      user?.role === 'SUPER_ADMIN' ||
      user?.role === 'COLLEGE_ADMIN' ||
      user?.role === 'MODERATOR'
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user),
        isAdmin,
        isLoading,
        openAuthModal,
        closeAuthModal,
        setAuthSession,
        logout
      }}
    >
      {children}

      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={closeAuthModal}
        onSuccess={(loggedInUser, token) => {
          setAuthSession(loggedInUser, token);
          if (pendingCallback) {
            pendingCallback(loggedInUser);
            setPendingCallback(null);
          }
        }}
      />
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
