import React, { createContext, useContext, useState, useEffect } from 'react';
import api, { setAccessToken } from '../services/api';

interface User {
  id: string;
  email: string;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string) => Promise<void>;
  loginOAuth: (provider: string, token: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(localStorage.getItem('token'));
  const [loading, setLoading] = useState(true);

  const decodeTokenAndSetUser = (accessToken: string) => {
    try {
      setAccessToken(accessToken);
      const payload = JSON.parse(atob(accessToken.split('.')[1]));
      setUser({
        id: payload.sub,
        email: payload.email,
      });
      setToken(accessToken);
    } catch (err) {
      console.error('Failed to parse token:', err);
      logout();
    }
  };

  useEffect(() => {
    const savedToken = localStorage.getItem('token');
    if (savedToken) {
      decodeTokenAndSetUser(savedToken);
    }
    setLoading(false);
  }, []);

  const login = async (email: string, password: string) => {
    setLoading(true);
    try {
      const res = await api.post<{ accessToken: string }>('/auth/login', { email, password });
      const accessToken = res.data.accessToken;
      decodeTokenAndSetUser(accessToken);
    } catch (err) {
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const register = async (email: string, password: string) => {
    setLoading(true);
    try {
      const res = await api.post<{ accessToken: string }>('/auth/register', { email, password });
      const accessToken = res.data.accessToken;
      decodeTokenAndSetUser(accessToken);
    } catch (err) {
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const loginOAuth = async (provider: string, oauthToken: string) => {
    setLoading(true);
    try {
      const res = await api.post<{ accessToken: string }>('/auth/oauth', { provider, token: oauthToken });
      const accessToken = res.data.accessToken;
      decodeTokenAndSetUser(accessToken);
    } catch (err) {
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    setAccessToken(null);
    setLoading(false);
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, login, register, loginOAuth, logout }}>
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
