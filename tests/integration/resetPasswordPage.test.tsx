import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import ResetPasswordPage from '@/app/reset-password/page';

const {
  mockReplace,
  mockUseAuth,
  mockUpdateUser,
  mockSupabaseSignOut,
  mockShowSuccessToast,
} = vi.hoisted(() => ({
  mockReplace: vi.fn(),
  mockUseAuth: vi.fn(),
  mockUpdateUser: vi.fn(),
  mockSupabaseSignOut: vi.fn(),
  mockShowSuccessToast: vi.fn(),
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    replace: mockReplace,
  }),
}));

vi.mock('@/contexts/AuthContext', () => ({
  useAuth: () => mockUseAuth(),
}));

vi.mock('@/contexts/ToastContext', () => ({
  useToast: () => ({
    showSuccessToast: mockShowSuccessToast,
  }),
}));

vi.mock('@/lib/supabase/client', () => ({
  createClient: () => ({
    auth: {
      updateUser: mockUpdateUser,
      signOut: mockSupabaseSignOut,
    },
  }),
}));

describe('ResetPasswordPage integration', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.history.pushState({}, '', '/reset-password');
    mockUpdateUser.mockResolvedValue({ error: null });
    mockSupabaseSignOut.mockResolvedValue({ error: null });
    mockUseAuth.mockReturnValue({
      loading: false,
      session: { access_token: 'recovery-token' },
      isPasswordRecovery: true,
      clearPasswordRecovery: vi.fn(),
    });
  });

  it('updates the password after Supabase enters recovery mode', async () => {
    const clearPasswordRecovery = vi.fn();
    mockUseAuth.mockReturnValue({
      loading: false,
      session: { access_token: 'recovery-token' },
      isPasswordRecovery: true,
      clearPasswordRecovery,
    });

    render(<ResetPasswordPage />);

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
      expect(clearPasswordRecovery).toHaveBeenCalled();
      expect(mockShowSuccessToast).toHaveBeenCalledWith(
        'Password changed successfully',
      );
      expect(mockSupabaseSignOut).toHaveBeenCalled();
    });

    expect(
      await screen.findByText(
        'Your password has been updated. Sign in with your new password to carry on.',
      ),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Back to sign in' }));
    expect(mockReplace).toHaveBeenCalledWith('/?openLogin=1');
  });

  it('shows a waiting state while the recovery callback is being processed', async () => {
    window.history.pushState({}, '', '/reset-password?code=test-code');
    mockUseAuth.mockReturnValue({
      loading: false,
      session: null,
      isPasswordRecovery: false,
      clearPasswordRecovery: vi.fn(),
    });

    render(<ResetPasswordPage />);

    expect(
      await screen.findByText('Checking your reset link…'),
    ).toBeInTheDocument();
  });

  it('accepts a recovery session even if the PASSWORD_RECOVERY event was missed', async () => {
    window.history.pushState({}, '', '/reset-password?code=test-code');
    mockUseAuth.mockReturnValue({
      loading: false,
      session: { access_token: 'recovery-token' },
      isPasswordRecovery: false,
      clearPasswordRecovery: vi.fn(),
    });

    render(<ResetPasswordPage />);

    expect(await screen.findByLabelText('New password')).toBeInTheDocument();
  });
});
