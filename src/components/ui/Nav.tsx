'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { createPortal } from 'react-dom';
import { pillWidths } from '../../lib/constants';
import { useAuth } from '@/contexts/AuthContext';
import { useLoginModal } from '@/contexts/LoginModalContext';
import { useSavedItems } from '@/contexts/SavedItemsContext';
import { useToast } from '@/contexts/ToastContext';
import { PASSWORD_RESET_PATH } from '@/lib/auth';
import { logger } from '@/lib/logger';
import { createClient } from '@/lib/supabase/client';
import LoginModal from './LoginModal';

const STRIPE_MANAGEMENT_PORTAL_API_PATH = '/api/stripe/management-portal';
const DELETE_PROFILE_API_PATH = '/api/user/profile';

export default function Nav() {
  const pillWrapperRef = useRef<HTMLDivElement>(null);
  const backgroundPillRef = useRef<HTMLDivElement>(null);
  const profileModalRef = useRef<HTMLDivElement>(null);
  const profileBlockRef = useRef<HTMLDivElement>(null);
  const profileModalCloseTimeoutRef = useRef<number | null>(null);
  const pathname = usePathname();
  const { user, userLevel, signOut } = useAuth();
  const { isLoginOpen, openLogin, closeLogin } = useLoginModal();
  const { savedItems } = useSavedItems();
  const { showErrorToast, showSuccessToast } = useToast();
  const supabase = useMemo(() => createClient(), []);
  const isSignedIn = !!user;
  const canManageSubscription = userLevel === 'tier_c' || userLevel === 'admin';
  const [initialModalTab, setInitialModalTab] = useState<'signin' | 'signup'>(
    'signin',
  );
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [isProfileModalClosing, setIsProfileModalClosing] = useState(false);
  const [isOpeningManagementPortal, setIsOpeningManagementPortal] =
    useState(false);
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [isDeleteProfileModalOpen, setIsDeleteProfileModalOpen] =
    useState(false);
  const [isDeletingProfile, setIsDeletingProfile] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);
  const [profileModalPosition, setProfileModalPosition] = useState<{
    top: number;
    left: number;
  } | null>(null);

  const handleCopyInvitationLink = async () => {
    try {
      const name =
        user?.user_metadata?.full_name || user?.user_metadata?.nickname;
      const message = name
        ? `${name} is inviting you to HomeDive! Visit homedive.co to sign up, for free.`
        : `You've been invited to HomeDive! Visit homedive.co to sign up, for free.`;
      await navigator.clipboard.writeText(message);
      setLinkCopied(true);
      setTimeout(() => setLinkCopied(false), 2000);
    } catch (err) {
      logger.warn('Failed to copy invitation link', err);
      showErrorToast('Could not copy invitation link');
    }
  };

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
        closeProfileModal();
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

  const clearProfileModalCloseTimeout = () => {
    if (profileModalCloseTimeoutRef.current !== null) {
      window.clearTimeout(profileModalCloseTimeoutRef.current);
      profileModalCloseTimeoutRef.current = null;
    }
  };

  const closeProfileModalImmediately = () => {
    clearProfileModalCloseTimeout();
    setIsProfileModalOpen(false);
    setIsProfileModalClosing(false);
    setProfileModalPosition(null);
    setIsChangingPassword(false);
    setCurrentPassword('');
    setNewPassword('');
    setIsUpdatingPassword(false);
  };

  const closeProfileModal = () => {
    clearProfileModalCloseTimeout();
    setIsProfileModalClosing(true);
    profileModalCloseTimeoutRef.current = window.setTimeout(() => {
      closeProfileModalImmediately();
    }, 150);
  };

  const handleSignOut = async () => {
    closeProfileModalImmediately();
    await signOut();
  };

  const closeDeleteProfileModal = () => {
    if (isDeletingProfile) {
      return;
    }
    setIsDeleteProfileModalOpen(false);
  };

  const handleDeleteProfileClick = () => {
    closeProfileModalImmediately();
    setIsDeleteProfileModalOpen(true);
  };

  const handleDeleteProfileConfirm = async () => {
    if (isDeletingProfile) {
      return;
    }

    setIsDeletingProfile(true);

    try {
      const response = await fetch(DELETE_PROFILE_API_PATH, {
        method: 'DELETE',
        credentials: 'include',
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

      setIsDeleteProfileModalOpen(false);
      closeProfileModalImmediately();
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

  const handleChangePasswordSubmit = async (
    e: React.FormEvent<HTMLFormElement>,
  ) => {
    e.preventDefault();
    if (!user?.email || isUpdatingPassword) {
      return;
    }
    if (!currentPassword || !newPassword) {
      showErrorToast('Enter your current and new password');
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
    setIsChangingPassword(false);
    showSuccessToast('Password changed successfully');
  };

  // Define the main navigation routes
  const mainRoutes = ['/', '/saved', '/history', '/compare'];

  // Only highlight the primary navigation routes
  const getActiveRoute = () => {
    if (mainRoutes.includes(pathname)) {
      return pathname;
    }
    return null;
  };

  const activeRoute = getActiveRoute();

  useEffect(() => {
    const wrapper = pillWrapperRef.current;
    const backgroundPill = backgroundPillRef.current;
    if (!wrapper || !backgroundPill) return;

    // Set the active pill based on current route
    const allPills = wrapper.querySelectorAll('.nav-pill');
    allPills.forEach((pill) => {
      pill.classList.remove('active');
      if (pill.getAttribute('href') === activeRoute) {
        pill.classList.add('active');
      }
    });

    const setActivePosition = () => {
      const activePill = wrapper.querySelector(
        '.nav-pill.active',
      ) as HTMLElement;
      if (activePill) {
        const { left } = activePill.getBoundingClientRect();
        const wrapperLeft = wrapper.getBoundingClientRect().left;
        const pillText =
          activePill.querySelector('.label-medium')?.textContent || '';
        const designWidth =
          pillWidths[pillText as keyof typeof pillWidths] ||
          activePill.getBoundingClientRect().width;
        const pillPosition = left - wrapperLeft;

        backgroundPill.style.width = `${designWidth}px`;
        backgroundPill.style.transform = `translateX(${pillPosition}px)`;
        backgroundPill.style.opacity = '1';
      } else {
        backgroundPill.style.opacity = '0';
      }
    };

    // Set initial position after a brief delay to ensure DOM is ready
    setTimeout(setActivePosition, 0);

    const handlePillHover = (e: Event) => {
      const pill = e.currentTarget as HTMLElement;
      const { left } = pill.getBoundingClientRect();
      const wrapperLeft = wrapper.getBoundingClientRect().left;
      const pillText = pill.querySelector('.label-medium')?.textContent || '';
      const designWidth =
        pillWidths[pillText as keyof typeof pillWidths] ||
        pill.getBoundingClientRect().width;
      const pillPosition = left - wrapperLeft;
      backgroundPill.style.width = `${designWidth}px`;
      backgroundPill.style.transform = `translateX(${pillPosition}px)`;
      backgroundPill.style.opacity = '1';
    };

    const handlePillLeave = (e: Event) => {
      const relatedTarget = (e as MouseEvent).relatedTarget as Element;
      if (!relatedTarget?.closest('.nav-pill')) {
        setActivePosition();
      }
    };

    const pills = wrapper.querySelectorAll('.nav-pill');
    pills.forEach((pill) => {
      pill.addEventListener('mouseenter', handlePillHover);
      pill.addEventListener('mouseleave', handlePillLeave);
    });

    return () => {
      pills.forEach((pill) => {
        pill.removeEventListener('mouseenter', handlePillHover);
        pill.removeEventListener('mouseleave', handlePillLeave);
      });
    };
  }, [activeRoute]);

  useEffect(() => {
    if (pathname === PASSWORD_RESET_PATH) {
      return;
    }
    const hashParams = new URLSearchParams(window.location.hash.slice(1));
    const queryParams = new URLSearchParams(window.location.search);
    const hasRecoveryHint =
      hashParams.get('type') === 'recovery' ||
      queryParams.get('type') === 'recovery' ||
      hashParams.has('code') ||
      queryParams.has('code') ||
      hashParams.has('access_token') ||
      queryParams.has('access_token');
    if (hasRecoveryHint) {
      window.location.replace(
        `${PASSWORD_RESET_PATH}${window.location.search}${window.location.hash}`,
      );
    }
  }, [pathname]);

  useEffect(() => {
    const handleOpenSignupModal = () => {
      setInitialModalTab('signup');
      openLogin();
    };

    window.addEventListener(
      'homedive:open-signup-modal',
      handleOpenSignupModal,
    );
    return () => {
      window.removeEventListener(
        'homedive:open-signup-modal',
        handleOpenSignupModal,
      );
    };
  }, [openLogin]);

  useEffect(() => {
    if (!isSignedIn) {
      if (profileModalCloseTimeoutRef.current !== null) {
        window.clearTimeout(profileModalCloseTimeoutRef.current);
        profileModalCloseTimeoutRef.current = null;
      }
      setIsProfileModalOpen(false);
      setIsProfileModalClosing(false);
      setProfileModalPosition(null);
      setIsChangingPassword(false);
      setIsDeleteProfileModalOpen(false);
      setIsDeletingProfile(false);
      setCurrentPassword('');
      setNewPassword('');
      setIsUpdatingPassword(false);
    }
  }, [isSignedIn]);

  useEffect(() => {
    return () => {
      if (profileModalCloseTimeoutRef.current !== null) {
        window.clearTimeout(profileModalCloseTimeoutRef.current);
        profileModalCloseTimeoutRef.current = null;
      }
    };
  }, []);

  // Close profile modal when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        isProfileModalOpen &&
        !isProfileModalClosing &&
        profileModalRef.current &&
        profileBlockRef.current &&
        !profileModalRef.current.contains(event.target as Node) &&
        !profileBlockRef.current.contains(event.target as Node)
      ) {
        closeProfileModal();
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isProfileModalOpen, isProfileModalClosing]);

  // Close profile modal on Escape key
  useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => {
      if (
        event.key === 'Escape' &&
        isProfileModalOpen &&
        !isProfileModalClosing
      ) {
        closeProfileModal();
      }
    };

    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [isProfileModalOpen, isProfileModalClosing]);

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
  }, [isDeleteProfileModalOpen, isDeletingProfile]);

  useEffect(() => {
    if (!isProfileModalOpen) {
      setProfileModalPosition(null);
      return;
    }

    const updateProfileModalPosition = () => {
      const profileBlock = profileBlockRef.current;
      if (!profileBlock) {
        return;
      }

      const { bottom, right } = profileBlock.getBoundingClientRect();
      setProfileModalPosition({
        top: bottom + 6,
        left: right,
      });
    };

    updateProfileModalPosition();
    window.addEventListener('resize', updateProfileModalPosition);
    window.addEventListener('scroll', updateProfileModalPosition, true);

    return () => {
      window.removeEventListener('resize', updateProfileModalPosition);
      window.removeEventListener('scroll', updateProfileModalPosition, true);
    };
  }, [isProfileModalOpen]);

  const profileModal =
    isProfileModalOpen && profileModalPosition
      ? createPortal(
          <div
            className="profile-modal-anchor"
            style={{
              top: `${profileModalPosition.top}px`,
              left: `${profileModalPosition.left}px`,
            }}
          >
            <div
              ref={profileModalRef}
              className={`profile-modal ${isProfileModalClosing ? 'is-closing' : ''}`}
            >
              <div className="flex-v-10 lhs full-width">
                <div className="profile-modal-header">
                  <svg
                    width="32"
                    height="32"
                    viewBox="0 0 32 32"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      d="M14.4904 29.3639C15.3612 30.1028 16.6388 30.1028 17.5096 29.3639L27.1763 21.1619C27.6988 20.7186 28 20.068 28 19.3827L28 6.33336C28 5.0447 26.9553 4.00003 25.6667 4.00003H21C19.7113 4.00003 18.6667 5.0447 18.6667 6.33336L18.6667 11.6545C18.6667 11.8386 18.5174 11.9878 18.3333 11.9878H13.6667C13.4826 11.9878 13.3333 11.8386 13.3333 11.6545L13.3333 6.33336C13.3333 5.0447 12.2887 4.00003 11 4.00003H6.33333C5.04467 4.00003 4 5.0447 4 6.33336L4 19.3827C4 20.068 4.30121 20.7186 4.82371 21.1619L14.4904 29.3639Z"
                      fill="#24A890"
                    />
                  </svg>
                  <Link href="/saved" className="saved-counter">
                    <span className="label-small brand-0">
                      {savedItems.size} saved
                    </span>
                  </Link>
                </div>
                <div className="flex-v-2 lhs">
                  <span className="label-medium neutral-800">
                    {user?.user_metadata?.full_name ||
                      user?.user_metadata?.nickname ||
                      ''}
                  </span>
                  <span className="body-small neutral-600">
                    {user?.email ?? ''}
                  </span>
                </div>
              </div>
              <div className="flex-v-12 full-width">
                {canManageSubscription ? (
                  <button
                    type="button"
                    className="signout-button"
                    onClick={handleManageSubscriptionClick}
                    disabled={isOpeningManagementPortal}
                  >
                    <span className="label-small neutral-950">
                      Manage Subscription
                    </span>
                  </button>
                ) : null}
                <button
                  type="button"
                  className="invitation-link"
                  onClick={handleCopyInvitationLink}
                >
                  <span
                    className={`invitation-link-text label-small neutral-0 ${linkCopied ? 'hidden' : ''}`}
                  >
                    Invitation Link
                  </span>
                  <span
                    className={`invitation-link-text invitation-link-copied label-small neutral-0 ${linkCopied ? 'visible' : ''}`}
                  >
                    Copied!
                  </span>
                </button>
                {isChangingPassword ? (
                  <form
                    className="flex-v-10 full-width lhs"
                    onSubmit={(e) => {
                      void handleChangePasswordSubmit(e);
                    }}
                  >
                    <div className="flex-v-6 lhs full-width">
                      <label
                        htmlFor="profile-current-password"
                        className="label-small neutral-800"
                      >
                        Current password
                      </label>
                      <input
                        id="profile-current-password"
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
                        htmlFor="profile-new-password"
                        className="label-small neutral-800"
                      >
                        New password
                      </label>
                      <input
                        id="profile-new-password"
                        type="password"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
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
                    <button
                      type="button"
                      className="signout-button"
                      onClick={() => {
                        setIsChangingPassword(false);
                        setCurrentPassword('');
                        setNewPassword('');
                        setIsUpdatingPassword(false);
                      }}
                    >
                      <span className="label-small neutral-950">Cancel</span>
                    </button>
                  </form>
                ) : (
                  <button
                    type="button"
                    className="signout-button"
                    onClick={() => {
                      setIsChangingPassword(true);
                    }}
                  >
                    <span className="label-small neutral-950">
                      Change password
                    </span>
                  </button>
                )}
                <button
                  type="button"
                  className="signout-button"
                  onClick={() => {
                    void handleSignOut();
                  }}
                >
                  <span className="label-small neutral-950">Sign out</span>
                </button>
                <button
                  type="button"
                  className="signout-button profile-delete-button"
                  onClick={handleDeleteProfileClick}
                >
                  <span className="label-small">Delete profile</span>
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )
      : null;

  const deleteProfileModal = isDeleteProfileModalOpen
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
                Are you sure you want to delete your profile? This permanently
                removes your account and search history.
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
                <span className="label-small neutral-950">Keep profile</span>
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
    : null;

  return (
    <nav className="nav">
      <div className="nav-container">
        <div className="nav-pill-wrapper" ref={pillWrapperRef}>
          <Link
            href="/"
            className="nav-pill"
            onClick={() =>
              window.dispatchEvent(
                new CustomEvent('homedive:close-persona-modal'),
              )
            }
          >
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              className="nav-icon"
            >
              <path
                d="M20.25 20.25L16.1265 16.1265M16.1265 16.1265C17.4385 14.8145 18.25 13.002 18.25 11C18.25 6.99594 15.0041 3.75 11 3.75C6.99594 3.75 3.75 6.99594 3.75 11C3.75 15.0041 6.99594 18.25 11 18.25C13.002 18.25 14.8145 17.4385 16.1265 16.1265Z"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <span className="label-medium">Search</span>
          </Link>
          <Link href="/saved" className="nav-pill">
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              className="nav-icon"
            >
              <path
                d="M12 5.57193C18.3331 -0.86765 29.1898 11.0916 12 20.75C-5.18982 11.0916 5.66687 -0.867651 12 5.57193Z"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinejoin="round"
              />
            </svg>
            <span className="label-medium">Saved</span>
          </Link>
          <Link href="/history" className="nav-pill">
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              className="nav-icon"
            >
              <path
                d="M3.875 12.5C3.875 14.2059 4.38085 15.8734 5.32857 17.2918C6.2763 18.7102 7.62334 19.8157 9.19936 20.4685C10.7754 21.1213 12.5096 21.2921 14.1827 20.9593C15.8557 20.6265 17.3926 19.805 18.5988 18.5988C19.805 17.3926 20.6265 15.8557 20.9593 14.1827C21.2921 12.5096 21.1213 10.7754 20.4685 9.19936C19.8157 7.62334 18.7102 6.2763 17.2918 5.32857C15.8734 4.38085 14.2059 3.875 12.5 3.875C10.0888 3.88407 7.77443 4.82492 6.04083 6.50083L3.875 8.66667"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M3.875 3.875V8.66667H8.66667"
                stroke="currentColor"
                strokeWidth="1.4375"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M12.5 7.70837V12.5L16.3333 14.4167"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <span className="label-medium">History</span>
          </Link>
          <Link href="/compare" className="nav-pill">
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              className="nav-icon"
            >
              <path
                d="M11.9999 16.25V20.25M11.9999 16.25H6.03623C5.38639 16.25 4.77705 15.9343 4.4023 15.4034L2.81406 13.1534C2.32598 12.4619 2.32598 11.5381 2.81406 10.8466L4.4023 8.59663C4.77705 8.06573 5.38639 7.75 6.03623 7.75H10.9999C11.5522 7.75 11.9999 8.19772 11.9999 8.75V16.25ZM12.9999 3.75H17.9636C18.6135 3.75 19.2228 4.06573 19.5975 4.59663L21.1858 6.84663C21.6739 7.53809 21.6739 8.46191 21.1858 9.15337L19.5975 11.4034C19.2228 11.9343 18.6135 12.25 17.9636 12.25H12.9999C12.4476 12.25 11.9999 11.8023 11.9999 11.25V4.75C11.9999 4.19772 12.4476 3.75 12.9999 3.75Z"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <span className="label-medium">Compare</span>
          </Link>
          <div className="background-pill" ref={backgroundPillRef} />
        </div>
        <div className="nav-flex">
          <Link
            href="/"
            className="nav-logo-link"
            onClick={() =>
              window.dispatchEvent(
                new CustomEvent('homedive:close-persona-modal'),
              )
            }
          >
            <Image
              src="/logo/wordmark.svg"
              alt="HomeDive"
              width={160.44}
              height={40}
              className="nav-logo-img"
              priority
            />
          </Link>
          <div className="flex-h-12">
            {!isSignedIn ? (
              <>
                <button
                  type="button"
                  className="auth-button signin-button label-medium"
                  onClick={() => {
                    setInitialModalTab('signin');
                    openLogin();
                  }}
                >
                  Log in
                </button>
                <button
                  type="button"
                  className="auth-button signup-button label-medium"
                  onClick={() => {
                    setInitialModalTab('signup');
                    openLogin();
                  }}
                >
                  <div className="sign-up-glow"></div>
                  Sign up
                </button>
              </>
            ) : (
              <div className="user-section">
                <div
                  ref={profileBlockRef}
                  className="user-profile-block"
                  onClick={() => {
                    if (isProfileModalOpen && !isProfileModalClosing) {
                      closeProfileModal();
                    } else if (!isProfileModalOpen) {
                      const profileBlock = profileBlockRef.current;
                      if (profileBlock) {
                        const { bottom, right } =
                          profileBlock.getBoundingClientRect();
                        setProfileModalPosition({
                          top: bottom + 6,
                          left: right,
                        });
                      }
                      setIsProfileModalOpen(true);
                    }
                  }}
                >
                  <svg
                    width="36"
                    height="36"
                    viewBox="0 0 36 36"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      fillRule="evenodd"
                      clipRule="evenodd"
                      d="M18 0C8.05888 0 0 8.05888 0 18C0 23.2146 2.21745 27.9114 5.76085 31.1987C8.97253 34.1783 13.2735 36 18 36C22.7265 36 27.0275 34.1783 30.2391 31.1987C33.7825 27.9114 36 23.2146 36 18C36 8.05888 27.9411 0 18 0ZM7.15689 28.7943C9.53854 25.5131 13.3401 23.4 18 23.4C22.6599 23.4 26.4615 25.5131 28.8431 28.7943C26.0724 31.5774 22.2374 33.3 18 33.3C13.7626 33.3 9.92755 31.5774 7.15689 28.7943ZM23.4 14.4C23.4 17.3823 20.9823 19.8 18 19.8C15.0177 19.8 12.6 17.3823 12.6 14.4C12.6 11.4177 15.0177 9 18 9C20.9823 9 23.4 11.4177 23.4 14.4Z"
                      fill="url(#paint0_linear_388_1026)"
                    />
                    <defs>
                      <linearGradient
                        id="paint0_linear_388_1026"
                        x1="18"
                        y1="0"
                        x2="18"
                        y2="36"
                        gradientUnits="userSpaceOnUse"
                      >
                        <stop stopColor="#40C4AA" />
                        <stop offset="1" stopColor="#24A890" />
                      </linearGradient>
                    </defs>
                  </svg>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
      {profileModal}
      {deleteProfileModal}
      <LoginModal
        isOpen={isLoginOpen}
        onClose={closeLogin}
        initialTab={initialModalTab}
      />
    </nav>
  );
}
