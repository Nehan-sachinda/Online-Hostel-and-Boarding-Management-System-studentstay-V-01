import React, { createContext, useState, useContext, ReactNode, useEffect } from 'react';
import { authAPI, setToken, removeToken } from '../utils/api';
import { User } from '../types';

interface AuthContextType {
  user: User | null;
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
  signup: (email: string, password: string, userData: { full_name: string; phone?: string; role: 'student' | 'parent' | 'manager'; parentEmail?: string }) => Promise<{ success: boolean; error?: string; data?: any }>;
  refreshUser: () => Promise<void>;
  isAuthenticated: boolean;
  loading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  // Check active session on mount
  useEffect(() => {
    checkUser();
  }, []);

  const mapUser = (u: any): User => ({
    id: u._id || u.id,
    name: u.fullName || u.full_name || '',
    email: u.email,
    role: u.role,
    avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${u.fullName || u.full_name || u.email}`,
    phone: u.phone || '',
    university: u.university || '',
    status: u.status,
  });

  const checkUser = async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        setLoading(false);
        return;
      }

      const result = await authAPI.getCurrentUser();
      if (result.success && result.data) {
        setUser(mapUser(result.data.user || result.data));
      } else {
        removeToken();
      }
    } catch (error) {
      console.error('Error checking user:', error);
      removeToken();
    } finally {
      setLoading(false);
    }
  };

  const refreshUser = async (): Promise<void> => {
    try {
      const result = await authAPI.getCurrentUser();
      if (result.success && result.data) {
        setUser(mapUser(result.data.user || result.data));
      }
    } catch (error) {
      console.error('Error refreshing user:', error);
    }
  };

  const login = async (email: string, password: string): Promise<{ success: boolean; error?: string }> => {
    try {
      const result = await authAPI.login(email, password);

      if (!result.success) {
        return { success: false, error: result.error || 'Login failed' };
      }

      setToken(result.data.token);
      setUser(mapUser(result.data.user));
      return { success: true };
    } catch (error: any) {
      console.error('Login error:', error);
      return { success: false, error: error.message || 'Login failed' };
    }
  };

  const signup = async (
    email: string,
    password: string,
    userData: { full_name: string; phone?: string; role: 'student' | 'parent' | 'manager'; parentEmail?: string }
  ): Promise<{ success: boolean; error?: string; data?: any }> => {
    try {
      const result = await authAPI.register({
        email,
        password,
        role: userData.role,
        fullName: userData.full_name,
        phone: userData.phone,
        parentEmail: userData.parentEmail,
      });

      if (!result.success) {
        return { success: false, error: result.error || result.message || 'Signup failed' };
      }

      setToken(result.data.token);
      setUser(mapUser(result.data.user));
      return { success: true, data: result.data };
    } catch (error: any) {
      console.error('Signup error:', error);
      return { success: false, error: error.message || 'Signup failed' };
    }
  };

  const logout = async () => {
    removeToken();
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, signup, refreshUser, isAuthenticated: !!user, loading }}>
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
