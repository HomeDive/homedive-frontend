import React from 'react';
import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider, useAuth } from '@/contexts/AuthContext';
import { buildEmailVerificationRedirectUrl } from '@/lib/auth';

const {
  mockGetSession,
  mockOnAuthStateChange,
  mockSignInWithPassword,
  mockSignOut,
  mockSignUp,
  mockUnsubscribe,
} = vi.hoisted(() => ({
  mockGetSession: vi.fn(),
  mockOnAuthStateChange: vi.fn(),
  mockSignInWithPassword: vi.fn(),
  mockSignOut: vi.fn(),
  mockSignUp: vi.fn(),
  mockUnsubscribe: vi.fn(),
}));

vi.mock('@/lib/supabase/client', () => ({
  createClient: () => ({
    auth: {
      getSession: mockGetSession,
      onAuthStateChange: mockOnAuthStateChange,
      signInWithPassword: mockSignInWithPassword,
      signOut: mockSignOut,
      signUp: mockSignUp,
    },
  }),
}));

const wrapper = ({ children }: { children: React.ReactNode }) => (
  <AuthProvider>{children}</AuthProvider>
);

describe('AuthContext', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetSession.mockResolvedValue({ data: { session: null } });
    mockOnAuthStateChange.mockReturnValue({
      data: {
        subscription: {
          unsubscribe: mockUnsubscribe,
        },
      },
    });
    mockSignInWithPassword.mockResolvedValue({ error: null });
    mockSignOut.mockResolvedValue(undefined);
    mockSignUp.mockResolvedValue({ data: { session: null }, error: null });
    window.history.pushState({}, '', '/search/123?openLogin=1#signup');
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('uses the current site callback for email verification links', async () => {
    const { result } = renderHook(() => useAuth(), { wrapper });

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    let signUpResult: Awaited<ReturnType<typeof result.current.signUp>> | null =
      null;

    await act(async () => {
      signUpResult = await result.current.signUp(
        'jack@example.com',
        'Password1!',
        'Jack',
      );
    });

    expect(mockSignUp).toHaveBeenCalledWith({
      email: 'jack@example.com',
      password: 'Password1!',
      options: {
        emailRedirectTo: buildEmailVerificationRedirectUrl(),
        data: { full_name: 'Jack' },
      },
    });
    expect(signUpResult).toEqual({
      error: null,
      requiresEmailVerification: true,
    });
  });

  it('accepts tier a as a valid authenticated user level', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(
        async () =>
          new Response(JSON.stringify({ userLevel: 'tier_a' }), {
            status: 200,
            headers: { 'content-type': 'application/json' },
          }),
      ),
    );
    mockGetSession.mockResolvedValue({
      data: {
        session: {
          access_token: 'token-123',
          user: {
            id: 'user-1',
          },
        },
      },
    });

    const { result } = renderHook(() => useAuth(), { wrapper });

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });
    await waitFor(() => {
      expect(result.current.userLevel).toBe('tier_a');
    });
  });

  it('clears loading for a signed-in user even when the tier request never settles', async () => {
    // A hanging tier fetch must not keep auth-gated controls (e.g. the footer
    // HomeDive+ button) disabled with a spinning cursor.
    vi.stubGlobal(
      'fetch',
      vi.fn(() => new Promise<Response>(() => {})),
    );
    mockGetSession.mockResolvedValue({
      data: {
        session: {
          access_token: 'token-123',
          user: {
            id: 'user-1',
          },
        },
      },
    });

    const { result } = renderHook(() => useAuth(), { wrapper });

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });
    expect(result.current.user).not.toBeNull();
  });
});
