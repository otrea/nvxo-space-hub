import React, { createContext, useContext, ReactNode } from 'react';
import { useAuth } from './useAuth';
import type { User } from '@supabase/supabase-js';
import type { Profile, AppRole } from '@/data/mockData';

interface AuthContextType {
  user: User | null;
  profile: Profile | null;
  appRole: AppRole;
  loading: boolean;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const auth = useAuth();
  return <AuthContext.Provider value={auth}>{children}</AuthContext.Provider>;
}

export function useCurrentUser() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useCurrentUser must be inside AuthProvider');
  return ctx;
}
