import React, { createContext, useState, useEffect, useCallback } from 'react';
import api from '../services/api';

export const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [token, setToken] = useState(
    () => localStorage.getItem('accessToken') || localStorage.getItem('token') || ''
  );
  const [loading, setLoading] = useState(true);

  const normalizeUser = (rawUser) => {
    if (!rawUser || typeof rawUser !== 'object') return null;
    return {
      ...rawUser,
      role: String(rawUser.role || 'BUYER').trim().toUpperCase(),
    };
  };

  const persistSession = (rawUserData, rawToken) => {
    const normalized = normalizeUser(rawUserData);
    const cleanToken =
      rawToken && typeof rawToken === 'string' && rawToken.split('.').length === 3
        ? rawToken.replace(/^"|"$/g, '').trim()
        : '';

    if (cleanToken) {
      localStorage.setItem('accessToken', cleanToken);
      localStorage.setItem('token', cleanToken);
      setToken(cleanToken);
    }

    if (normalized) {
      localStorage.setItem('user', JSON.stringify(normalized));
      setUser(normalized);
    }

    return normalized;
  };

  const syncProfile = useCallback(async () => {
    const storedToken = localStorage.getItem('accessToken') || localStorage.getItem('token');
    if (!storedToken || storedToken.split('.').length !== 3) {
      localStorage.removeItem('accessToken');
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      setToken('');
      setUser(null);
      setLoading(false);
      return;
    }

    try {
      const res = await api.get('/auth/me');
      const userData = res?.data?.user || res?.data?.data || res?.user || res?.data || res;
      if (userData && typeof userData === 'object' && (userData._id || userData.id || userData.email)) {
        persistSession(userData, storedToken);
      }
    } catch {
      localStorage.removeItem('accessToken');
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      setToken('');
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    syncProfile();
  }, [syncProfile]);

  /**
   * Supports both login formats:
   * 1) login(email, password) -> Calls the API and saves the user and JWT
   * 2) login(userObject, jwtToken) -> Saves the provided session directly
   */
  const login = async (arg1, arg2) => {
    // Case 1: login(email, password)
    if (typeof arg1 === 'string' && typeof arg2 === 'string') {
      const res = await api.post('/auth/login', {
        email: arg1.trim(),
        password: arg2,
      });

      const payload = res?.data || res;
      const extractedUser = payload?.user || payload?.data?.user || payload?.data;
      const extractedToken =
        payload?.accessToken ||
        payload?.token ||
        payload?.data?.accessToken ||
        payload?.data?.token;

      if (!extractedUser || !extractedToken) {
        throw new Error('Invalid login response from server.');
      }

      return persistSession(extractedUser, extractedToken);
    }

    // Case 2: login(userData, accessToken)
    return persistSession(arg1, arg2);
  };

  const logout = () => {
    localStorage.removeItem('accessToken');
    localStorage.removeItem('token');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('user');
    setToken('');
    setUser(null);
  };

  const updateUser = (updatedFields) => {
    setUser((prev) => {
      const next = normalizeUser({ ...(prev || {}), ...updatedFields });
      localStorage.setItem('user', JSON.stringify(next));
      return next;
    });
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAuthenticated: Boolean(user && token && token.split('.').length === 3),
        login,
        logout,
        updateUser,
        syncProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export default AuthContext;