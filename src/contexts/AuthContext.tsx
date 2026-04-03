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
import { identifyAnalyticsUser, resetAnalyticsUser } from '@/lib/analytics';
import { buildEmailVerificationRedirectUrl } from '@/lib/auth';
import { logger } from '@/lib/logger';
import { createClient } from '@/lib/supabase/client';

type UserLevel = 'tier_a' | 'tier_b' | 'tier_c' | 'admin';
type AuthActionResult = {
  error: AuthError | null;
  requiresEmailVerification: boolean;
};
const PASSWORD_RECOVERY_STORAGE_KEY = 'hd_password_recovery';

type AuthContextType = {
  user: User | null;
  session: Session | null;
  userLevel: UserLevel | null;
  loading: boolean;
  isPasswordRecovery: boolean;
  signIn: (email: string, password: string) => Promise<AuthActionResult>;
  signUp: (
    email: string,
    password: string,
    nickname?: string,
  ) => Promise<AuthActionResult>;
  clearPasswordRecovery: () => void;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [userLevel, setUserLevel] = useState<UserLevel | null>(null);
  const [loading, setLoading] = useState(true);
  const [isPasswordRecovery, setIsPasswordRecovery] = useState(false);
  const supabase = useMemo(() => createClient(), []);

  const syncPasswordRecoveryState = useCallback((nextState: boolean) => {
    setIsPasswordRecovery(nextState);
    try {
      if (nextState) {
        window.sessionStorage.setItem(PASSWORD_RECOVERY_STORAGE_KEY, '1');
        return;
      }
      window.sessionStorage.removeItem(PASSWORD_RECOVERY_STORAGE_KEY);
    } catch {}
  }, []);

  useEffect(() => {
    try {
      setIsPasswordRecovery(
        window.sessionStorage.getItem(PASSWORD_RECOVERY_STORAGE_KEY) === '1',
      );
    } catch {}
  }, []);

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
          payload?.userLevel === 'tier_a' ||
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
        syncPasswordRecoveryState(false);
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
    } = supabase.auth.onAuthStateChange((event, s) => {
      setSession(s);
      setUser(s?.user ?? null);
      if (event === 'PASSWORD_RECOVERY') {
        syncPasswordRecoveryState(true);
      } else if (event === 'SIGNED_OUT') {
        syncPasswordRecoveryState(false);
      }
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
  }, [supabase, syncPasswordRecoveryState]);

  useEffect(() => {
    if (!user) {
      resetAnalyticsUser();
      return;
    }

    identifyAnalyticsUser({
      id: user.id,
      fullName:
        typeof user.user_metadata?.full_name === 'string'
          ? user.user_metadata.full_name
          : null,
      userLevel,
    });
  }, [user, userLevel]);

  const signIn = useCallback(
    async (email: string, password: string) => {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      return { error, requiresEmailVerification: false };
    },
    [supabase],
  );

  const signUp = useCallback(
    async (email: string, password: string, nickname?: string) => {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: buildEmailVerificationRedirectUrl(),
          data: { full_name: nickname?.trim() ?? '' },
        },
      });
      return {
        error,
        requiresEmailVerification: !error && data.session === null,
      };
    },
    [supabase],
  );

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
  }, [supabase]);

  const clearPasswordRecovery = useCallback(() => {
    syncPasswordRecoveryState(false);
  }, [syncPasswordRecoveryState]);

  const value = useMemo(
    () => ({
      user,
      session,
      userLevel,
      loading,
      isPasswordRecovery,
      signIn,
      signUp,
      clearPasswordRecovery,
      signOut,
    }),
    [
      user,
      session,
      userLevel,
      loading,
      isPasswordRecovery,
      signIn,
      signUp,
      clearPasswordRecovery,
      signOut,
    ],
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
