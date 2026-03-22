'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useLoginModal } from '@/contexts/LoginModalContext';
import { useToast } from '@/contexts/ToastContext';
import { logger } from '@/lib/logger';
import { createClient } from '@/lib/supabase/client';

const STRIPE_MANAGEMENT_PORTAL_API_PATH = '/api/stripe/management-portal';

export default function ProfilePage() {
  const { user, loading, userLevel } = useAuth();
  const { openLogin } = useLoginModal();
  const { showErrorToast, showSuccessToast } = useToast();
  const supabase = useMemo(() => createClient(), []);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);
  const [isOpeningManagementPortal, setIsOpeningManagementPortal] =
    useState(false);
  const hasCheckedAuthRef = useRef(false);

  const canManageSubscription = userLevel === 'tier_c' || userLevel === 'admin';

  useEffect(() => {
    if (!loading && !user && !hasCheckedAuthRef.current) {
      hasCheckedAuthRef.current = true;
      openLogin(false);
    }
  }, [loading, user, openLogin]);

  const handleManageSubscriptionClick = async () => {
    if (isOpeningManagementPortal) {
      return;
    }

    setIsOpeningManagementPortal(true);

    try {
      const response = await fetch(STRIPE_MANAGEMENT_PORTAL_API_PATH, {
        method: 'POST',
        credentials: 'include',
      });

      if (response.status === 401) {
        openLogin();
        return;
      }

      const payload = await response.json().catch(() => null);

      if (!response.ok || !payload?.url) {
        throw new Error(
          payload?.error ??
            payload?.detail ??
            'Stripe management portal request failed',
        );
      }

      window.location.assign(payload.url);
    } catch (error) {
      logger.error('Failed to open Stripe management portal', error);
      showErrorToast('Unable to open billing right now');
    } finally {
      setIsOpeningManagementPortal(false);
    }
  };

  const handleChangePasswordSubmit = async (
    e: React.FormEvent<HTMLFormElement>,
  ) => {
    e.preventDefault();
    if (!user?.email || isUpdatingPassword) {
      return;
    }
    if (!currentPassword || !newPassword || !confirmNewPassword) {
      showErrorToast('Fill in all password fields');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      showErrorToast('New password and confirmation do not match');
      return;
    }

    setIsUpdatingPassword(true);
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: user.email,
      password: currentPassword,
    });
    if (signInError) {
      setIsUpdatingPassword(false);
      showErrorToast('Current password is incorrect');
      return;
    }

    const { error: updateError } = await supabase.auth.updateUser({
      password: newPassword,
    });
    setIsUpdatingPassword(false);
    if (updateError) {
      showErrorToast('Unable to update password');
      return;
    }

    setCurrentPassword('');
    setNewPassword('');
    setConfirmNewPassword('');
    showSuccessToast('Password changed successfully');
  };

  if (loading || !user) {
    return null;
  }

  const displayName =
    user.user_metadata?.full_name || user.user_metadata?.nickname || '—';

  return (
    <div className="page-wrapper is-fade-in">
      <section className="section is-hero">
        <div className="container padding-bottom-120">
          <div className="profile-page-shell lhs">
            <div className="flex-v-12 lhs full-width">
              <h1 className="display-medium neutral-950">Profile settings</h1>
              <p className="body-medium neutral-600">
                Manage your account, subscription, and security.
              </p>
            </div>

            <div className="flex-v-24 lhs full-width">
              <div className="profile-modal full-width flex-v-16 lhs">
                <div className="label-medium neutral-950">Account details</div>
                <div className="flex-v-10 lhs full-width">
                  <div className="flex-v-4 lhs full-width">
                    <span className="label-small neutral-800">Name</span>
                    <span className="body-small neutral-800">
                      {displayName}
                    </span>
                  </div>
                  <div className="flex-v-4 lhs full-width">
                    <span className="label-small neutral-800">Email</span>
                    <span className="body-small neutral-800">
                      {user.email ?? '—'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="profile-modal full-width flex-v-16 lhs">
                <div className="label-medium neutral-950">Change password</div>
                <form
                  className="flex-v-10 full-width lhs"
                  onSubmit={(e) => {
                    void handleChangePasswordSubmit(e);
                  }}
                >
                  <div className="flex-v-6 lhs full-width">
                    <label
                      htmlFor="profile-page-current-password"
                      className="label-small neutral-800"
                    >
                      Current password
                    </label>
                    <input
                      id="profile-page-current-password"
                      type="password"
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      className="profile-password-input"
                      autoComplete="current-password"
                      disabled={isUpdatingPassword}
                    />
                  </div>
                  <div className="flex-v-6 lhs full-width">
                    <label
                      htmlFor="profile-page-new-password"
                      className="label-small neutral-800"
                    >
                      New password
                    </label>
                    <input
                      id="profile-page-new-password"
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="profile-password-input"
                      autoComplete="new-password"
                      disabled={isUpdatingPassword}
                    />
                  </div>
                  <div className="flex-v-6 lhs full-width">
                    <label
                      htmlFor="profile-page-confirm-password"
                      className="label-small neutral-800"
                    >
                      Confirm new password
                    </label>
                    <input
                      id="profile-page-confirm-password"
                      type="password"
                      value={confirmNewPassword}
                      onChange={(e) => setConfirmNewPassword(e.target.value)}
                      className="profile-password-input"
                      autoComplete="new-password"
                      disabled={isUpdatingPassword}
                    />
                  </div>
                  <button
                    type="submit"
                    className="signout-button"
                    disabled={isUpdatingPassword}
                  >
                    <span className="label-small neutral-950">
                      {isUpdatingPassword
                        ? 'Updating password...'
                        : 'Update password'}
                    </span>
                  </button>
                </form>
              </div>

              <div className="profile-modal full-width flex-v-16 lhs">
                <div className="label-medium neutral-950">
                  Manage subscription
                </div>
                {canManageSubscription ? (
                  <button
                    type="button"
                    className="signout-button"
                    onClick={() => {
                      void handleManageSubscriptionClick();
                    }}
                    disabled={isOpeningManagementPortal}
                  >
                    <span className="label-small neutral-950">
                      {isOpeningManagementPortal
                        ? 'Opening…'
                        : 'Manage subscription'}
                    </span>
                  </button>
                ) : (
                  <p className="body-small neutral-800">
                    Billing and subscription management are available on paid
                    plans.
                  </p>
                )}
              </div>

              <div className="profile-danger-zone full-width flex-v-16 lhs">
                <div className="label-medium neutral-950">Danger zone</div>
                <p className="body-small neutral-800">
                  Permanently delete your account and data. This action cannot
                  be undone.
                </p>
                <button
                  type="button"
                  className="profile-danger-delete-button"
                  disabled
                  aria-disabled="true"
                >
                  <span className="label-small neutral-950">
                    Delete account
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
