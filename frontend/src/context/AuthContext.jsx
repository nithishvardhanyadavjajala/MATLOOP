import React, { createContext, useContext, useEffect, useState } from 'react';
import { authService } from '../services/authService';
import { clearAuthStorage } from '../services/api';
import i18n from '../i18n';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const raw = localStorage.getItem('matloop_user') || localStorage.getItem('reloop_user');
    return raw ? JSON.parse(raw) : null;
  });
  const [token, setToken] = useState(
    () => localStorage.getItem('matloop_token') || localStorage.getItem('reloop_token')
  );
  const [loading, setLoading] = useState(
    Boolean(localStorage.getItem('matloop_token') || localStorage.getItem('reloop_token'))
  );

  useEffect(() => {
    if (!token) {
      setLoading(false);
      return;
    }
    authService
      .me()
      .then((profile) => {
        setUser(profile);
        localStorage.setItem('matloop_user', JSON.stringify(profile));
        if (profile.preferredLanguage && ['en', 'te', 'hi'].includes(profile.preferredLanguage)) {
          const currentLang = localStorage.getItem('matloop_lang');
          if (!currentLang) {
            i18n.changeLanguage(profile.preferredLanguage);
            localStorage.setItem('matloop_lang', profile.preferredLanguage);
          }
        }
      })
      .catch(() => {
        logoutLocal();
      })
      .finally(() => setLoading(false));
  }, [token]);

  const loginSuccess = (authData) => {
    localStorage.setItem('matloop_token', authData.token);
    if (authData.refreshToken) {
      localStorage.setItem('matloop_refresh_token', authData.refreshToken);
    }
    localStorage.setItem('matloop_user', JSON.stringify(authData.user));
    setToken(authData.token);
    setUser(authData.user);
  };

  const switchWorkspace = async (workspace) => {
    const authData = await authService.switchWorkspace(workspace);
    loginSuccess(authData);
    return authData;
  };

  const refreshUser = (updatedUser) => {
    localStorage.setItem('matloop_user', JSON.stringify(updatedUser));
    setUser(updatedUser);
  };

  const logoutLocal = () => {
    clearAuthStorage();
    setToken(null);
    setUser(null);
  };

  const logout = async () => {
    const rt = localStorage.getItem('matloop_refresh_token');
    try {
      if (token) {
        await authService.logout(rt);
      }
    } catch {
      // Clear local session regardless of server reachability
    } finally {
      logoutLocal();
    }
  };

  const dashboardPath = user
    ? user.role === 'SUPPLIER'
      ? '/dashboard/supplier'
      : user.role === 'BUYER'
      ? '/dashboard/buyer'
      : '/verifier/workspace'
    : '/login';

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        loginSuccess,
        switchWorkspace,
        refreshUser,
        logout,
        dashboardPath,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
