import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import ProfilePage from '@/app/profile/page';

const mocks = vi.hoisted(() => ({
  assign: vi.fn(),
  openLogin: vi.fn(),
  showErrorToast: vi.fn(),
  showSuccessToast: vi.fn(),
  signOut: vi.fn(),
  signInWithPassword: vi.fn(),
  updateUser: vi.fn(),
}));

let authState = {
  user: {
    email: 'jack@example.com',
    user_metadata: { full_name: 'Jack' },
  },
  loading: false,
  userLevel: 'tier_b' as const,
  signOut: mocks.signOut,
};

vi.mock('@/contexts/AuthContext', () => ({
  useAuth: () => authState,
}));

vi.mock('@/contexts/LoginModalContext', () => ({
  useLoginModal: () => ({
    openLogin: mocks.openLogin,
  }),
}));

vi.mock('@/contexts/ToastContext', () => ({
  useToast: () => ({
    showErrorToast: mocks.showErrorToast,
    showSuccessToast: mocks.showSuccessToast,
  }),
}));

vi.mock('@/lib/logger', () => ({
  logger: {
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
    debug: vi.fn(),
  },
}));

vi.mock('@/lib/supabase/client', () => ({
  createClient: () => ({
    auth: {
      signInWithPassword: mocks.signInWithPassword,
      updateUser: mocks.updateUser,
      getSession: vi.fn().mockResolvedValue({
        data: { session: { access_token: 'access-token' } },
      }),
    },
  }),
}));

describe('ProfilePage', () => {
  const originalLocation = window.location;

  beforeEach(() => {
    authState = {
      user: {
        email: 'jack@example.com',
        user_metadata: { full_name: 'Jack' },
      },
      loading: false,
      userLevel: 'tier_b',
      signOut: mocks.signOut,
    };
    mocks.assign.mockReset();
    mocks.openLogin.mockReset();
    mocks.showErrorToast.mockReset();
    mocks.showSuccessToast.mockReset();
    mocks.signOut.mockReset();
    mocks.signInWithPassword.mockReset();
    mocks.updateUser.mockReset();
    vi.stubGlobal('fetch', vi.fn());
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: {
        ...originalLocation,
        assign: mocks.assign,
      },
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: originalLocation,
    });
  });

  it('does not open the login modal during the delete-profile redirect', async () => {
    vi.mocked(fetch).mockResolvedValue(
      new Response(null, {
        status: 204,
      }),
    );
    mocks.signOut.mockImplementation(async () => {
      authState = {
        ...authState,
        user: null,
      };
    });

    render(<ProfilePage />);

    fireEvent.click(screen.getByRole('button', { name: 'Delete account' }));
    fireEvent.click(screen.getByRole('button', { name: 'Delete profile' }));

    await waitFor(() => {
      expect(fetch).toHaveBeenCalledWith(
        expect.stringContaining('/api/user/profile'),
        expect.objectContaining({
          method: 'DELETE',
          headers: expect.any(Headers),
          credentials: 'include',
        }),
      );
    });
    await waitFor(() => {
      expect(mocks.signOut).toHaveBeenCalledTimes(1);
    });
    await waitFor(() => {
      expect(screen.queryByText('Profile settings')).not.toBeInTheDocument();
    });

    expect(mocks.assign).toHaveBeenCalledWith('/');
    expect(mocks.openLogin).not.toHaveBeenCalled();
  });

  it('cancels subscription renewal from the profile page', async () => {
    authState = {
      ...authState,
      userLevel: 'tier_c',
    };
    vi.mocked(fetch)
      .mockResolvedValueOnce(
        Response.json({
          userLevel: 'tier_c',
          status: 'active',
          cancelAtPeriodEnd: false,
          accessExpiresAt: '2026-03-14T13:00:00+00:00',
        }),
      )
      .mockResolvedValueOnce(
        Response.json({
          userLevel: 'tier_c',
          status: 'active',
          cancelAtPeriodEnd: true,
          accessExpiresAt: '2026-03-14T13:00:00+00:00',
        }),
      );

    render(<ProfilePage />);

    await screen.findByText('Renews on 14 Mar 2026');
    fireEvent.click(screen.getByRole('button', { name: 'Cancel renewal' }));

    await waitFor(() => {
      expect(fetch).toHaveBeenCalledWith(
        expect.stringContaining('/api/stripe/subscription/cancel-renewal'),
        expect.objectContaining({
          method: 'POST',
          headers: expect.any(Headers),
          credentials: 'include',
        }),
      );
    });
    await screen.findByText('Access ends on 14 Mar 2026');

    expect(mocks.showSuccessToast).toHaveBeenCalledWith(
      'Subscription renewal cancelled',
    );
  });
});
