import React, { createContext, useContext, useEffect, useState } from 'react';
import { authService } from '../services/authService';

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
      })
      .catch(() => {
        logout();
      })
      .finally(() => setLoading(false));
  }, [token]);

  const loginSuccess = (authData) => {
    localStorage.setItem('matloop_token', authData.token);
    localStorage.setItem('matloop_user', JSON.stringify(authData.user));
    setToken(authData.token);
    setUser(authData.user);
  };

  const refreshUser = (updatedUser) => {
    localStorage.setItem('matloop_user', JSON.stringify(updatedUser));
    setUser(updatedUser);
  };

  const logout = () => {
    localStorage.removeItem('matloop_token');
    localStorage.removeItem('matloop_user');
    localStorage.removeItem('reloop_token');
    localStorage.removeItem('reloop_user');
    setToken(null);
    setUser(null);
  };

  const dashboardPath = user
    ? user.role === 'SUPPLIER'
      ? '/dashboard/supplier'
      : user.role === 'BUYER'
      ? '/dashboard/buyer'
      : '/dashboard/verifier'
    : '/login';

  return (
    <AuthContext.Provider
      value={{ user, token, loading, loginSuccess, refreshUser, logout, dashboardPath }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
