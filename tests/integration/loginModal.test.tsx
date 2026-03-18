import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import LoginModal from '@/components/ui/LoginModal';

const {
  mockSignIn,
  mockSignUp,
  mockForceClose,
  mockUseAuth,
  mockUseLoginModal,
  mockResetPasswordForEmail,
  mockUpdateUser,
  mockSupabaseSignOut,
  mockShowSuccessToast,
} = vi.hoisted(() => ({
  mockSignIn: vi.fn(),
  mockSignUp: vi.fn(),
  mockForceClose: vi.fn(),
  mockUseAuth: vi.fn(),
  mockUseLoginModal: vi.fn(),
  mockResetPasswordForEmail: vi.fn(),
  mockUpdateUser: vi.fn(),
  mockSupabaseSignOut: vi.fn(),
  mockShowSuccessToast: vi.fn(),
}));

vi.mock('next/navigation', () => ({
  usePathname: () => '/',
}));

vi.mock('@/contexts/AuthContext', () => ({
  useAuth: () => mockUseAuth(),
}));

vi.mock('@/contexts/LoginModalContext', () => ({
  useLoginModal: () => mockUseLoginModal(),
}));

vi.mock('@/contexts/ToastContext', () => ({
  useToast: () => ({
    showSuccessToast: mockShowSuccessToast,
  }),
}));

vi.mock('@/lib/supabase/client', () => ({
  createClient: () => ({
    auth: {
      resetPasswordForEmail: mockResetPasswordForEmail,
      updateUser: mockUpdateUser,
      signOut: mockSupabaseSignOut,
    },
  }),
}));

describe('LoginModal integration', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockSignIn.mockResolvedValue({ error: null });
    mockSignUp.mockResolvedValue({ error: null });
    mockResetPasswordForEmail.mockResolvedValue({ error: null });
    mockUpdateUser.mockResolvedValue({ error: null });
    mockSupabaseSignOut.mockResolvedValue({ error: null });
    mockShowSuccessToast.mockReset();
    window.location.hash = '';
    mockUseAuth.mockReturnValue({
      signIn: mockSignIn,
      signUp: mockSignUp,
      user: null,
    });
    mockUseLoginModal.mockReturnValue({
      canClose: true,
      forceClose: mockForceClose,
    });
  });

  it('blocks signup when the password does not meet the policy', async () => {
    render(<LoginModal isOpen onClose={() => undefined} initialTab="signup" />);

    fireEvent.change(screen.getByLabelText('Nickname'), {
      target: { value: 'Jack' },
    });
    fireEvent.change(screen.getByLabelText('Email'), {
      target: { value: 'jack@example.com' },
    });
    fireEvent.change(screen.getByLabelText('Password'), {
      target: { value: 'password' },
    });
    fireEvent.click(
      screen.getByLabelText(
        'I agree to the Terms & Privacy Policy.',
      ) as HTMLInputElement,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Sign up' }));

    expect(
      await screen.findByText(
        'Password must be at least 8 characters and include lowercase and uppercase letters, a digit and a symbol.',
      ),
    ).toBeInTheDocument();
    expect(mockSignUp).not.toHaveBeenCalled();
  });

  it('blocks signup when the password is missing lowercase letters', async () => {
    render(<LoginModal isOpen onClose={() => undefined} initialTab="signup" />);

    fireEvent.change(screen.getByLabelText('Nickname'), {
      target: { value: 'Jack' },
    });
    fireEvent.change(screen.getByLabelText('Email'), {
      target: { value: 'jack@example.com' },
    });
    fireEvent.change(screen.getByLabelText('Password'), {
      target: { value: 'PASSWORD1!' },
    });
    fireEvent.click(
      screen.getByLabelText(
        'I agree to the Terms & Privacy Policy.',
      ) as HTMLInputElement,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Sign up' }));

    expect(
      await screen.findByText(
        'Password must be at least 8 characters and include lowercase and uppercase letters, a digit and a symbol.',
      ),
    ).toBeInTheDocument();
    expect(mockSignUp).not.toHaveBeenCalled();
  });

  it('allows signup when the password meets the policy', async () => {
    render(<LoginModal isOpen onClose={() => undefined} initialTab="signup" />);

    fireEvent.change(screen.getByLabelText('Nickname'), {
      target: { value: 'Jack' },
    });
    fireEvent.change(screen.getByLabelText('Email'), {
      target: { value: 'jack@example.com' },
    });
    fireEvent.change(screen.getByLabelText('Password'), {
      target: { value: 'Password1!' },
    });
    fireEvent.click(
      screen.getByLabelText(
        'I agree to the Terms & Privacy Policy.',
      ) as HTMLInputElement,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Sign up' }));

    await waitFor(() => {
      expect(mockSignUp).toHaveBeenCalledWith(
        'jack@example.com',
        'Password1!',
        'Jack',
      );
    });
  });

  it('does not enforce the signup policy on sign in', async () => {
    render(<LoginModal isOpen onClose={() => undefined} initialTab="signin" />);

    fireEvent.change(screen.getByLabelText('Email'), {
      target: { value: 'jack@example.com' },
    });
    fireEvent.change(screen.getByLabelText('Password'), {
      target: { value: 'password' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));

    await waitFor(() => {
      expect(mockSignIn).toHaveBeenCalledWith('jack@example.com', 'password');
    });
    expect(
      screen.queryByText(
        'Password must be at least 8 characters and include lowercase and uppercase letters, a digit and a symbol.',
      ),
    ).not.toBeInTheDocument();
  });

  it('requests a password reset email from the sign in tab', async () => {
    render(<LoginModal isOpen onClose={() => undefined} initialTab="signin" />);

    fireEvent.click(screen.getByRole('button', { name: 'Forgot password?' }));
    fireEvent.change(screen.getByLabelText('Email'), {
      target: { value: 'jack@example.com' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Send reset link' }));

    await waitFor(() => {
      expect(mockResetPasswordForEmail).toHaveBeenCalledWith(
        'jack@example.com',
        {
          redirectTo: window.location.origin,
        },
      );
    });
    expect(
      screen.getByText('Check your email for a password reset link.'),
    ).toBeInTheDocument();
  });

  it('shows an error when forgot password is clicked without an email', async () => {
    render(<LoginModal isOpen onClose={() => undefined} initialTab="signin" />);

    fireEvent.click(screen.getByRole('button', { name: 'Forgot password?' }));
    fireEvent.click(screen.getByRole('button', { name: 'Send reset link' }));

    expect(
      await screen.findByText('Please enter your email.'),
    ).toBeInTheDocument();
    expect(mockResetPasswordForEmail).not.toHaveBeenCalled();
  });

  it('resets password from a recovery link and returns to sign in', async () => {
    window.location.hash = '#type=recovery&access_token=test-token';
    render(<LoginModal isOpen onClose={() => undefined} initialTab="signin" />);

    expect(await screen.findByText('Reset your password')).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('New password'), {
      target: { value: 'Password1!' },
    });
    fireEvent.change(screen.getByLabelText('Confirm new password'), {
      target: { value: 'Password1!' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Reset password' }));

    await waitFor(() => {
      expect(mockUpdateUser).toHaveBeenCalledWith({
        password: 'Password1!',
      });
      expect(mockShowSuccessToast).toHaveBeenCalledWith(
        'Password changed successfully',
      );
      expect(mockSupabaseSignOut).toHaveBeenCalled();
    });
    expect(screen.getByText('Sign in to HomeDive')).toBeInTheDocument();
  });
});
