import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchProfile = useCallback(async () => {
    const session = api.session;
    try {
      const profile = await api.getProfile();
      if (api.isCurrentSession(session)) setUser(profile);
    } catch {
      if (api.ownsStoredTokens(session)) api.clearTokens();
      if (!api.accessToken) setUser(null);
    }
  }, []);

  useEffect(() => {
    const handleStorage = () => {
      if (api.accessToken && !api.isCurrentSession(api.session)) {
        api.clearTokens();
        setUser(null);
      }
    };
    window.addEventListener('storage', handleStorage);
    if (api.accessToken) {
      fetchProfile().finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
    return () => window.removeEventListener('storage', handleStorage);
  }, [fetchProfile]);

  const login = useCallback(async (username, password) => {
    await api.login(username, password);
    await fetchProfile();
  }, [fetchProfile]);

  const register = useCallback(async (data) => {
    const result = await api.register(data);
    setUser(result.profile);
    return result;
  }, []);

  const logout = useCallback(() => {
    api.logout();
    setUser(null);
  }, []);

  const refreshProfile = fetchProfile;

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, refreshProfile }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
}
