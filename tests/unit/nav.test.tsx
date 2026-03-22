import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import Nav from '@/components/ui/Nav';
import { PASSWORD_RESET_PATH } from '@/lib/auth';

const mocks = vi.hoisted(() => ({
  openLogin: vi.fn(),
  closeLogin: vi.fn(),
  signOut: vi.fn(),
}));

let pathnameState = '/';
let authState = {
  user: {
    email: 'jack@example.com',
    user_metadata: { full_name: 'Jack' },
  },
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
    showErrorToast: vi.fn(),
    showSuccessToast: vi.fn(),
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

vi.mock('@/components/ui/LoginModal', () => ({
  default: () => null,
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
      signOut: mocks.signOut,
    };
    mocks.openLogin.mockReset();
    mocks.closeLogin.mockReset();
    mocks.signOut.mockReset();
    vi.stubGlobal('fetch', vi.fn());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('links to profile settings from the user dropdown', async () => {
    const { container } = render(<Nav />);

    fireEvent.click(
      container.querySelector('.user-profile-block') as HTMLElement,
    );

    expect(
      await screen.findByRole('link', { name: 'Profile Settings' }),
    ).toHaveAttribute('href', '/profile');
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
});
