import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import Nav from '@/components/ui/Nav';
import { PASSWORD_RESET_PATH } from '@/lib/auth';

const mocks = vi.hoisted(() => ({
  openLogin: vi.fn(),
  closeLogin: vi.fn(),
  signOut: vi.fn(),
  showErrorToast: vi.fn(),
  showSuccessToast: vi.fn(),
  loggerError: vi.fn(),
  signInWithPassword: vi.fn(),
  updateUser: vi.fn(),
}));

let pathnameState = '/';
let authState = {
  user: {
    email: 'jack@example.com',
    user_metadata: { full_name: 'Jack' },
  },
  userLevel: 'tier_b' as 'tier_b' | 'tier_c' | 'admin',
  signOut: mocks.signOut,
};

vi.mock('next/navigation', () => ({
  usePathname: () => pathnameState,
}));

vi.mock('next/image', () => ({
  default: ({
    priority,
    alt = '',
    ...props
  }: React.ImgHTMLAttributes<HTMLImageElement> & { priority?: boolean }) => {
    void priority;
    return <img alt={alt} {...props} />;
  },
}));

vi.mock('next/link', () => ({
  default: ({
    children,
    href,
    ...props
  }: React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

vi.mock('@/contexts/AuthContext', () => ({
  useAuth: () => authState,
}));

vi.mock('@/contexts/LoginModalContext', () => ({
  useLoginModal: () => ({
    isLoginOpen: false,
    openLogin: mocks.openLogin,
    closeLogin: mocks.closeLogin,
  }),
}));

vi.mock('@/contexts/SavedItemsContext', () => ({
  useSavedItems: () => ({
    savedItems: new Set(['a', 'b']),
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
    error: mocks.loggerError,
    debug: vi.fn(),
  },
}));

vi.mock('@/components/ui/LoginModal', () => ({
  default: () => null,
}));

vi.mock('@/lib/supabase/client', () => ({
  createClient: () => ({
    auth: {
      signInWithPassword: mocks.signInWithPassword,
      updateUser: mocks.updateUser,
    },
  }),
}));

describe('Nav', () => {
  beforeEach(() => {
    pathnameState = '/';
    window.history.pushState({}, '', '/');
    authState = {
      user: {
        email: 'jack@example.com',
        user_metadata: { full_name: 'Jack' },
      },
      userLevel: 'tier_b',
      signOut: mocks.signOut,
    };
    mocks.openLogin.mockReset();
    mocks.closeLogin.mockReset();
    mocks.signOut.mockReset();
    mocks.showErrorToast.mockReset();
    mocks.showSuccessToast.mockReset();
    mocks.loggerError.mockReset();
    mocks.signInWithPassword.mockReset();
    mocks.updateUser.mockReset();
    mocks.signInWithPassword.mockResolvedValue({ error: null });
    mocks.updateUser.mockResolvedValue({ error: null });
    vi.stubGlobal('fetch', vi.fn());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('shows Manage Subscription for tier c users', async () => {
    authState.userLevel = 'tier_c';
    const { container } = render(<Nav />);

    fireEvent.click(
      container.querySelector('.user-profile-block') as HTMLElement,
    );

    expect(
      await screen.findByRole('button', { name: 'Manage Subscription' }),
    ).toBeInTheDocument();
  });

  it('does not show Manage Subscription for tier b users', async () => {
    const { container } = render(<Nav />);

    fireEvent.click(
      container.querySelector('.user-profile-block') as HTMLElement,
    );

    await waitFor(() => {
      expect(
        screen.queryByRole('button', { name: 'Manage Subscription' }),
      ).not.toBeInTheDocument();
    });
  });

  it('does not open the login modal on the dedicated reset-password page', async () => {
    pathnameState = PASSWORD_RESET_PATH;
    authState.user = null;
    window.history.pushState({}, '', `${PASSWORD_RESET_PATH}?type=recovery`);

    render(<Nav />);

    await waitFor(() => {
      expect(mocks.openLogin).not.toHaveBeenCalled();
    });
  });

  it('redirects legacy recovery links to the dedicated reset-password page', async () => {
    authState.user = null;
    window.history.pushState({}, '', '/?type=recovery');

    const originalLocation = window.location;
    const replaceSpy = vi.fn();
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: {
        ...originalLocation,
        replace: replaceSpy,
      },
    });

    render(<Nav />);

    await waitFor(() => {
      expect(replaceSpy).toHaveBeenCalledWith(
        `${PASSWORD_RESET_PATH}?type=recovery`,
      );
    });

    Object.defineProperty(window, 'location', {
      configurable: true,
      value: originalLocation,
    });
  });

  it('opens the Stripe management portal for admin users', async () => {
    authState.userLevel = 'admin';
    const originalLocation = window.location;
    const assignSpy = vi.fn();
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: {
        ...originalLocation,
        assign: assignSpy,
      },
    });
    const fetchSpy = vi.mocked(fetch);
    fetchSpy.mockResolvedValue(
      new Response(
        JSON.stringify({
          url: 'https://billing.stripe.test/session/manage',
        }),
        {
          status: 200,
          headers: { 'content-type': 'application/json' },
        },
      ),
    );

    const { container } = render(<Nav />);

    fireEvent.click(
      container.querySelector('.user-profile-block') as HTMLElement,
    );
    fireEvent.click(
      await screen.findByRole('button', { name: 'Manage Subscription' }),
    );

    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledWith('/api/stripe/management-portal', {
        method: 'POST',
        credentials: 'include',
      });
    });
    expect(assignSpy).toHaveBeenCalledWith(
      'https://billing.stripe.test/session/manage',
    );
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: originalLocation,
    });
  });

  it('closes the profile modal when signing out', async () => {
    const { container } = render(<Nav />);

    fireEvent.click(
      container.querySelector('.user-profile-block') as HTMLElement,
    );

    expect(
      await screen.findByRole('button', { name: 'Sign out' }),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Sign out' }));

    await waitFor(() => {
      expect(
        screen.queryByRole('button', { name: 'Sign out' }),
      ).not.toBeInTheDocument();
    });
    expect(mocks.signOut).toHaveBeenCalledTimes(1);
  });

  it('updates password from the profile modal', async () => {
    const { container } = render(<Nav />);

    fireEvent.click(
      container.querySelector('.user-profile-block') as HTMLElement,
    );

    fireEvent.click(
      await screen.findByRole('button', {
        name: 'Change password',
      }),
    );
    fireEvent.change(screen.getByLabelText('Current password'), {
      target: { value: 'CurrentPassword1!' },
    });
    fireEvent.change(screen.getByLabelText('New password'), {
      target: { value: 'NewPassword1!' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Update password' }));

    await waitFor(() => {
      expect(mocks.signInWithPassword).toHaveBeenCalledWith({
        email: 'jack@example.com',
        password: 'CurrentPassword1!',
      });
      expect(mocks.updateUser).toHaveBeenCalledWith({
        password: 'NewPassword1!',
      });
    });

    expect(mocks.showSuccessToast).toHaveBeenCalledWith(
      'Password changed successfully',
    );
    expect(screen.queryByLabelText('Current password')).not.toBeInTheDocument();
  });

  it('shows an error toast when current password is incorrect', async () => {
    mocks.signInWithPassword.mockResolvedValueOnce({
      error: { message: 'failure' },
    });
    const { container } = render(<Nav />);

    fireEvent.click(
      container.querySelector('.user-profile-block') as HTMLElement,
    );
    fireEvent.click(
      await screen.findByRole('button', {
        name: 'Change password',
      }),
    );
    fireEvent.change(screen.getByLabelText('Current password'), {
      target: { value: 'wrong-password' },
    });
    fireEvent.change(screen.getByLabelText('New password'), {
      target: { value: 'NewPassword1!' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Update password' }));

    await waitFor(() => {
      expect(mocks.showErrorToast).toHaveBeenCalledWith(
        'Current password is incorrect',
      );
    });
    expect(
      screen.getByRole('button', {
        name: 'Update password',
      }),
    ).toBeInTheDocument();
  });

  it('opens a confirmation modal before deleting a profile', async () => {
    const { container } = render(<Nav />);

    fireEvent.click(
      container.querySelector('.user-profile-block') as HTMLElement,
    );
    fireEvent.click(
      await screen.findByRole('button', { name: 'Delete profile' }),
    );

    expect(
      await screen.findByRole('dialog', { name: 'Delete profile?' }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        'Are you sure you want to delete your profile? This permanently removes your account and search history.',
      ),
    ).toBeInTheDocument();
  });

  it('deletes the profile after confirmation', async () => {
    const originalLocation = window.location;
    const assignSpy = vi.fn();
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: {
        ...originalLocation,
        assign: assignSpy,
      },
    });
    const fetchSpy = vi.mocked(fetch);
    fetchSpy.mockResolvedValue(
      new Response(null, {
        status: 204,
      }),
    );

    const { container } = render(<Nav />);

    fireEvent.click(
      container.querySelector('.user-profile-block') as HTMLElement,
    );
    fireEvent.click(
      await screen.findByRole('button', { name: 'Delete profile' }),
    );
    fireEvent.click(
      await screen.findByRole('button', { name: 'Delete profile' }),
    );

    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledWith('/api/user/profile', {
        method: 'DELETE',
        credentials: 'include',
      });
    });
    expect(mocks.signOut).toHaveBeenCalledTimes(1);
    expect(assignSpy).toHaveBeenCalledWith('/');

    Object.defineProperty(window, 'location', {
      configurable: true,
      value: originalLocation,
    });
  });

  it('shows a toast when profile deletion fails', async () => {
    const fetchSpy = vi.mocked(fetch);
    fetchSpy.mockResolvedValue(
      new Response(
        JSON.stringify({
          detail: 'Cancel your subscription before deleting your profile',
        }),
        {
          status: 409,
          headers: { 'content-type': 'application/json' },
        },
      ),
    );

    const { container } = render(<Nav />);

    fireEvent.click(
      container.querySelector('.user-profile-block') as HTMLElement,
    );
    fireEvent.click(
      await screen.findByRole('button', { name: 'Delete profile' }),
    );
    fireEvent.click(
      await screen.findByRole('button', { name: 'Delete profile' }),
    );

    await waitFor(() => {
      expect(mocks.showErrorToast).toHaveBeenCalledWith(
        'Cancel your subscription before deleting your profile',
      );
    });
    expect(mocks.signOut).not.toHaveBeenCalled();
  });
});
