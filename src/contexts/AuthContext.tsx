'use client';

import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  useMemo,
} from 'react';
import type { User, Session, AuthError } from '@supabase/supabase-js';
import { logger } from '@/lib/logger';
import { createClient } from '@/lib/supabase/client';

type UserLevel = 'tier_b' | 'tier_c' | 'admin';

type AuthContextType = {
  user: User | null;
  session: Session | null;
  userLevel: UserLevel | null;
  loading: boolean;
  signIn: (
    email: string,
    password: string,
  ) => Promise<{ error: AuthError | null }>;
  signUp: (
    email: string,
    password: string,
    nickname?: string,
  ) => Promise<{ error: AuthError | null }>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [userLevel, setUserLevel] = useState<UserLevel | null>(null);
  const [loading, setLoading] = useState(true);
  const supabase = useMemo(() => createClient(), []);

  useEffect(() => {
    let isActive = true;

    const loadUserTier = async (accessToken: string) => {
      try {
        const response = await fetch('/api/user/tier', {
          method: 'GET',
          headers: {
            authorization: `Bearer ${accessToken}`,
          },
          credentials: 'include',
          cache: 'no-store',
        });
        if (!isActive) {
          return;
        }
        if (!response.ok) {
          setUserLevel(null);
          return;
        }
        const payload = await response.json();
        if (!isActive) {
          return;
        }
        if (
          payload?.userLevel === 'tier_b' ||
          payload?.userLevel === 'tier_c' ||
          payload?.userLevel === 'admin'
        ) {
          setUserLevel(payload.userLevel);
          return;
        }
        setUserLevel(null);
      } catch (error) {
        if (isActive) {
          logger.warn('Failed to load user tier', error);
          setUserLevel(null);
        }
      }
    };

    supabase.auth.getSession().then(async ({ data: { session: s } }) => {
      if (!isActive) {
        return;
      }
      setSession(s);
      setUser(s?.user ?? null);
      if (!s?.access_token) {
        setUserLevel(null);
        setLoading(false);
        return;
      }
      await loadUserTier(s.access_token);
      if (isActive) {
        setLoading(false);
      }
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(s);
      setUser(s?.user ?? null);
      if (!s?.access_token) {
        setUserLevel(null);
        return;
      }
      void loadUserTier(s.access_token);
    });

    return () => {
      isActive = false;
      subscription.unsubscribe();
    };
  }, [supabase]);

  const signIn = useCallback(
    async (email: string, password: string) => {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      return { error };
    },
    [supabase],
  );

  const signUp = useCallback(
    async (email: string, password: string, nickname?: string) => {
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: window.location.origin,
          data: { full_name: nickname?.trim() ?? '' },
        },
      });
      return { error };
    },
    [supabase],
  );

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
  }, [supabase]);

  const value = useMemo(
    () => ({ user, session, userLevel, loading, signIn, signUp, signOut }),
    [user, session, userLevel, loading, signIn, signUp, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
