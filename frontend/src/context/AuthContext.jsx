import { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { authApi } from '../api/client';
import { setAuthToken } from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const login = useCallback(async (email, password) => {
    const { data } = await authApi.post('/auth/login', { email, password });
    localStorage.setItem('medops_token', data.token);
    setAuthToken(data.token);
    setUser(data.user);
    return data;
  }, []);

  const register = useCallback(async (email, password, name, role) => {
    const { data } = await authApi.post('/auth/register', { email, password, name, role });
    localStorage.setItem('medops_token', data.token);
    setAuthToken(data.token);
    setUser(data.user);
    return data;
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('medops_token');
    setAuthToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    const token = localStorage.getItem('medops_token');
    if (!token) {
      setLoading(false);
      return;
    }
    setAuthToken(token);
    try {
      const payload = JSON.parse(atob(token.split('.')[1] || '{}'));
      setUser({ email: payload.email ?? 'User', name: '', role: 'staff' });
    } catch (_) {
      setUser({ email: 'User', role: 'staff' });
    }
    setLoading(false);
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, isAuthenticated: !!user }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
