import { accountRequest, accountSessionInvalidEvent, auth } from '@/services/api';
import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { User } from '@/types';
import api from '@/services/api';

interface AuthContextType {
  currentUser: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (user: User) => void;
  logout: () => void;
  updateCurrentUser: (updates: Partial<User>) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;
    let checking = false;
    let lastCheckedAt = 0;

    const endSession = () => {
      localStorage.removeItem('velvii_current_user_id');
      localStorage.removeItem('velvii_current_user');
      localStorage.removeItem('velvii_account_session');
      setCurrentUser(null);
    };

    const refresh = async () => {
      const token = localStorage.getItem('velvii_account_session');
      const userId = localStorage.getItem('velvii_current_user_id');
      if (!active || !token || !userId || userId === 'admin-session' || checking
        || !navigator.onLine || document.hidden || Date.now() - lastCheckedAt < 5 * 60 * 1000) return;
      checking = true;
      try {
        const { accountSession, ...user } = await auth.restoreSession();
        if (!active || localStorage.getItem('velvii_account_session') !== token || user.id !== userId) return;
        localStorage.setItem('velvii_account_session', accountSession);
        localStorage.setItem('velvii_current_user', JSON.stringify(user));
        lastCheckedAt = Date.now();
        setCurrentUser(previous => previous?.id === user.id ? user : previous);
      } catch {
        // The interceptor handles rejected credentials. A network outage leaves the local session intact.
      } finally {
        checking = false;
      }
    };

    try {
      const userId = localStorage.getItem('velvii_current_user_id');
      const saved = localStorage.getItem('velvii_current_user');
      const cached: User | null = saved ? JSON.parse(saved) : null;
      const token = localStorage.getItem('velvii_account_session');
      if (cached?.id === userId && (token || (userId === 'admin-session' && cached.isAdmin))) {
        setCurrentUser(cached);
      } else if (userId || cached || token) {
        endSession();
      }
    } catch {
      endSession();
    } finally {
      setIsLoading(false);
    }

    window.addEventListener(accountSessionInvalidEvent, endSession);
    window.addEventListener('focus', refresh);
    window.addEventListener('online', refresh);
    document.addEventListener('visibilitychange', refresh);
    void refresh();

    return () => {
      active = false;
      window.removeEventListener(accountSessionInvalidEvent, endSession);
      window.removeEventListener('focus', refresh);
      window.removeEventListener('online', refresh);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, []);

  const login = (account: User & { accountSession?: string }) => {
    const { accountSession, ...user } = account;
    if (accountSession) localStorage.setItem('velvii_account_session', accountSession);
    else localStorage.removeItem('velvii_account_session');
    setCurrentUser(user);
    if (user.id) {
      localStorage.setItem('velvii_current_user_id', user.id);
      localStorage.setItem('velvii_current_user', JSON.stringify(user));
    }
  };

  const logout = () => {
    setCurrentUser(null);
    localStorage.removeItem('velvii_current_user_id');
    localStorage.removeItem('velvii_current_user');
    // Clear other local keys if any
    localStorage.removeItem('velvii_saved_accounts');
    localStorage.removeItem('velvii_account_session');
  };

  const updateCurrentUser = async (updates: Partial<User>) => {
    if (currentUser && currentUser.id) {
      const { data } = await api.put<User>(`/users/${currentUser.id}`, updates, accountRequest());
      setCurrentUser(previous => {
        if (previous?.id !== currentUser.id) return previous;
        const updated = { ...previous, ...updates, ...data };
        localStorage.setItem('velvii_current_user', JSON.stringify(updated));
        return updated;
      });
    }
  };

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        isAuthenticated: !!currentUser,
        isLoading,
        login,
        logout,
        updateCurrentUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
