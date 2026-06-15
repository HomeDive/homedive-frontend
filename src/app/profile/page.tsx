'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useLoginModal } from '@/contexts/LoginModalContext';
import { useToast } from '@/contexts/ToastContext';
import { captureAnalyticsError, captureAnalyticsEvent } from '@/lib/analytics';
import { apiFetch } from '@/lib/api';
import { logger } from '@/lib/logger';
import { createClient } from '@/lib/supabase/client';

const STRIPE_MANAGEMENT_PORTAL_API_PATH = '/api/stripe/management-portal';
const STRIPE_SUBSCRIPTION_API_PATH = '/api/stripe/subscription';
const STRIPE_CANCEL_RENEWAL_API_PATH =
  '/api/stripe/subscription/cancel-renewal';
const DELETE_PROFILE_API_PATH = '/api/user/profile';

type BillingStatus = {
  userLevel: string;
  status: string | null;
  cancelAtPeriodEnd: boolean | null;
  accessExpiresAt: string | null;
};

export default function ProfilePage() {
  const { user, loading, userLevel, signOut } = useAuth();
  const { openLogin } = useLoginModal();
  const { showErrorToast, showSuccessToast } = useToast();
  const supabase = useMemo(() => createClient(), []);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);
  const [isOpeningManagementPortal, setIsOpeningManagementPortal] =
    useState(false);
  const [billingStatus, setBillingStatus] = useState<BillingStatus | null>(
    null,
  );
  const [isLoadingBillingStatus, setIsLoadingBillingStatus] = useState(false);
  const [isCancellingRenewal, setIsCancellingRenewal] = useState(false);
  const [isDeleteProfileModalOpen, setIsDeleteProfileModalOpen] =
    useState(false);
  const [isDeletingProfile, setIsDeletingProfile] = useState(false);
  const hasCheckedAuthRef = useRef(false);
  const isRedirectingAfterDeleteRef = useRef(false);

  const canManageSubscription = userLevel === 'tier_c' || userLevel === 'admin';
  const hasLinkedSubscription = Boolean(billingStatus?.status);
  const isRenewalScheduledForCancellation =
    billingStatus?.cancelAtPeriodEnd === true;

  useEffect(() => {
    if (
      !loading &&
      !user &&
      !hasCheckedAuthRef.current &&
      !isRedirectingAfterDeleteRef.current
    ) {
      hasCheckedAuthRef.current = true;
      openLogin(false);
    }
  }, [loading, user, openLogin]);

  const loadBillingStatus = useCallback(async () => {
    if (!canManageSubscription) {
      setBillingStatus(null);
      return;
    }

    setIsLoadingBillingStatus(true);
    try {
      const response = await apiFetch(STRIPE_SUBSCRIPTION_API_PATH, {
        method: 'GET',
        cache: 'no-store',
      });

      if (response.status === 401) {
        openLogin();
        return;
      }

      const payload = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(
          payload?.detail ??
            payload?.error ??
            'Stripe subscription request failed',
        );
      }

      setBillingStatus(payload as BillingStatus);
    } catch (error) {
      logger.error('Failed to load Stripe subscription status', error);
      setBillingStatus(null);
    } finally {
      setIsLoadingBillingStatus(false);
    }
  }, [canManageSubscription, openLogin]);

  useEffect(() => {
    void loadBillingStatus();
  }, [loadBillingStatus]);

  const handleManageSubscriptionClick = async () => {
    if (isOpeningManagementPortal) {
      return;
    }

    captureAnalyticsEvent('billing_portal_open_requested');
    setIsOpeningManagementPortal(true);

    try {
      const response = await apiFetch(STRIPE_MANAGEMENT_PORTAL_API_PATH, {
        method: 'POST',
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

      captureAnalyticsEvent('billing_portal_redirected');
      window.location.assign(payload.url);
    } catch (error) {
      captureAnalyticsError('billing_portal_open_failed', error);
      logger.error('Failed to open Stripe management portal', error);
      showErrorToast('Unable to open billing right now');
    } finally {
      setIsOpeningManagementPortal(false);
    }
  };

  const handleCancelRenewalClick = async () => {
    if (isCancellingRenewal || isRenewalScheduledForCancellation) {
      return;
    }

    captureAnalyticsEvent('billing_cancel_renewal_requested');
    setIsCancellingRenewal(true);

    try {
      const response = await apiFetch(STRIPE_CANCEL_RENEWAL_API_PATH, {
        method: 'POST',
      });

      if (response.status === 401) {
        openLogin();
        return;
      }

      const payload = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(
          payload?.detail ??
            payload?.error ??
            'Stripe cancel renewal request failed',
        );
      }

      setBillingStatus(payload as BillingStatus);
      captureAnalyticsEvent('billing_cancel_renewal_confirmed');
      showSuccessToast('Subscription renewal cancelled');
    } catch (error) {
      captureAnalyticsError('billing_cancel_renewal_failed', error);
      logger.error('Failed to cancel Stripe subscription renewal', error);
      showErrorToast('Unable to cancel renewal right now');
    } finally {
      setIsCancellingRenewal(false);
    }
  };

  const closeDeleteProfileModal = useCallback(() => {
    if (isDeletingProfile) {
      return;
    }
    setIsDeleteProfileModalOpen(false);
  }, [isDeletingProfile]);

  const handleDeleteAccountClick = () => {
    setIsDeleteProfileModalOpen(true);
  };

  const handleDeleteProfileConfirm = async () => {
    if (isDeletingProfile) {
      return;
    }

    setIsDeletingProfile(true);

    try {
      const response = await apiFetch(DELETE_PROFILE_API_PATH, {
        method: 'DELETE',
      });

      if (response.status === 401) {
        setIsDeleteProfileModalOpen(false);
        openLogin();
        return;
      }

      const payload = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(
          payload?.detail ??
            payload?.error ??
            'Profile deletion request failed',
        );
      }

      captureAnalyticsEvent('account_deleted', {});
      setIsDeleteProfileModalOpen(false);
      isRedirectingAfterDeleteRef.current = true;
      try {
        await signOut();
      } catch (error) {
        logger.warn('Failed to sign out after profile deletion', error);
      }
      window.location.assign('/');
    } catch (error) {
      logger.error('Failed to delete profile', error);
      showErrorToast(
        error instanceof Error
          ? error.message
          : 'Unable to delete your profile right now',
      );
    } finally {
      setIsDeletingProfile(false);
    }
  };

  useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => {
      if (
        event.key === 'Escape' &&
        isDeleteProfileModalOpen &&
        !isDeletingProfile
      ) {
        closeDeleteProfileModal();
      }
    };

    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [isDeleteProfileModalOpen, isDeletingProfile, closeDeleteProfileModal]);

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

    captureAnalyticsEvent('password_changed', {});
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
  const formattedAccessExpiresAt = billingStatus?.accessExpiresAt
    ? new Intl.DateTimeFormat('en-GB', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      }).format(new Date(billingStatus.accessExpiresAt))
    : null;
  const billingStatusText = isLoadingBillingStatus
    ? 'Loading subscription status...'
    : !hasLinkedSubscription
      ? 'No active subscription found'
      : isRenewalScheduledForCancellation
        ? formattedAccessExpiresAt
          ? `Access ends on ${formattedAccessExpiresAt}`
          : 'Renewal cancelled'
        : formattedAccessExpiresAt
          ? `Renews on ${formattedAccessExpiresAt}`
          : 'Subscription active';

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
                  <div className="flex-v-10 lhs full-width">
                    <p className="body-small neutral-800">
                      {billingStatusText}
                    </p>
                    <button
                      type="button"
                      className="signout-button"
                      onClick={() => {
                        void handleCancelRenewalClick();
                      }}
                      disabled={
                        isCancellingRenewal ||
                        isRenewalScheduledForCancellation ||
                        isLoadingBillingStatus ||
                        !hasLinkedSubscription
                      }
                    >
                      <span className="label-small neutral-950">
                        {isRenewalScheduledForCancellation
                          ? 'Renewal cancelled'
                          : isCancellingRenewal
                            ? 'Cancelling...'
                            : 'Cancel renewal'}
                      </span>
                    </button>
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
                          ? 'Opening...'
                          : 'Manage subscription'}
                      </span>
                    </button>
                  </div>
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
                  className="signout-button profile-delete-button full-width"
                  onClick={handleDeleteAccountClick}
                >
                  <span className="label-small">Delete account</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>
      {isDeleteProfileModalOpen
        ? createPortal(
            <div
              className="profile-delete-modal-backdrop"
              onClick={() => {
                closeDeleteProfileModal();
              }}
            >
              <div
                className="profile-delete-modal"
                role="dialog"
                aria-modal="true"
                aria-labelledby="delete-profile-title"
                aria-describedby="delete-profile-description"
                onClick={(event) => {
                  event.stopPropagation();
                }}
              >
                <div className="flex-v-8 lhs full-width">
                  <h2
                    id="delete-profile-title"
                    className="label-medium neutral-950"
                  >
                    Delete profile?
                  </h2>
                  <p
                    id="delete-profile-description"
                    className="body-small neutral-600"
                  >
                    Are you sure you want to delete your profile? This
                    permanently removes your account and search history.
                  </p>
                </div>
                <div className="profile-delete-modal-actions">
                  <button
                    type="button"
                    className="signout-button"
                    onClick={() => {
                      closeDeleteProfileModal();
                    }}
                    disabled={isDeletingProfile}
                  >
                    <span className="label-small neutral-950">
                      Keep profile
                    </span>
                  </button>
                  <button
                    type="button"
                    className="signout-button profile-delete-button profile-delete-confirm-button"
                    onClick={() => {
                      void handleDeleteProfileConfirm();
                    }}
                    disabled={isDeletingProfile}
                  >
                    <span className="label-small">
                      {isDeletingProfile ? 'Deleting...' : 'Delete profile'}
                    </span>
                  </button>
                </div>
              </div>
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}
