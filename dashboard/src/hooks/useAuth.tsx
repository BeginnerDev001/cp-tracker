// ============================================================
// WHY THIS FILE EXISTS — AUTHENTICATION STATE CUSTOM HOOK & PROVIDER
//
// Establishes a React Context wrapper around the user token in localStorage,
// managing core user profile access and expose login/register/logout utility hooks.
//
// EXTENSION SYNC:
// The dashboard is the single source of truth for authentication. After every
// login or logout, we also write/clear the JWT inside chrome.storage.local so
// the Chrome extension can authenticate backend requests without maintaining its
// own separate login form.
// ============================================================

import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, AuthResponse } from '../types/auth.types';

interface AuthContextType {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  loginUser: (authData: AuthResponse) => void;
  registerUser: (authData: AuthResponse) => void;
  logoutUser: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Read stored credentials from LocalStorage during startup
  useEffect(() => {
    try {
      const storedToken = localStorage.getItem('jwt_token');
      const storedUser = localStorage.getItem('user_data');

      if (storedToken && storedUser) {
        setToken(storedToken);
        setUser(JSON.parse(storedUser));
      }
    } catch (e) {
      console.error('[AuthProvider] Failed to parse stored user data', e);
      localStorage.removeItem('jwt_token');
      localStorage.removeItem('user_data');
    } finally {
      setIsLoading(false);
    }
  }, []);

  /**
   * Attempts to write the token to chrome.storage.local so the extension can
   * read it. Silently ignores if the extension API is unavailable.
   */
  const syncTokenToExtension = (token: string | null) => {
    try {
      if (typeof chrome !== 'undefined' && chrome.storage?.local) {
        if (token) {
          chrome.storage.local.set({ token });
        } else {
          chrome.storage.local.remove('token');
        }
      }
    } catch (e) {
      // chrome API not available (e.g., running in a non-extension browser context)
    }
  };

  const loginUser = (authData: AuthResponse) => {
    const { token, user } = authData.data;
    localStorage.setItem('jwt_token', token);
    localStorage.setItem('user_data', JSON.stringify(user));
    setToken(token);
    setUser(user);
    syncTokenToExtension(token);
  };

  const registerUser = (authData: AuthResponse) => {
    const { token, user } = authData.data;
    localStorage.setItem('jwt_token', token);
    localStorage.setItem('user_data', JSON.stringify(user));
    setToken(token);
    setUser(user);
    syncTokenToExtension(token);
  };

  const logoutUser = () => {
    localStorage.removeItem('jwt_token');
    localStorage.removeItem('user_data');
    setToken(null);
    setUser(null);
    syncTokenToExtension(null);
  };

  const value: AuthContextType = {
    user,
    token,
    isAuthenticated: !!token,
    isLoading,
    loginUser,
    registerUser,
    logoutUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be consumed inside an AuthProvider wrapper.');
  }
  return context;
};
