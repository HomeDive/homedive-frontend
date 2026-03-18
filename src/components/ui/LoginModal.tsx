'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { useLoginModal } from '@/contexts/LoginModalContext';
import { useToast } from '@/contexts/ToastContext';
import { createClient } from '@/lib/supabase/client';

type Tab = 'signin' | 'signup';

const SIGNUP_PASSWORD_PATTERN =
  '(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[^A-Za-z0-9]).{8,}';
const SIGNUP_PASSWORD_REGEX = new RegExp(`^${SIGNUP_PASSWORD_PATTERN}$`);
const SIGNUP_PASSWORD_REQUIREMENTS =
  'Password must be at least 8 characters and include lowercase and uppercase letters, a digit and a symbol.';

interface LoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialTab?: Tab;
}

export default function LoginModal({
  isOpen,
  onClose,
  initialTab = 'signin',
}: LoginModalProps) {
  const modalRef = useRef<HTMLDivElement>(null);
  const backdropRef = useRef<HTMLDivElement>(null);
  const errorPulseTimeoutRef = useRef<number | null>(null);
  const errorEnteringTimeoutRef = useRef<number | null>(null);
  const closeTimeoutRef = useRef<number | null>(null);
  const [tab, setTab] = useState<Tab>(initialTab);
  const [isForgotPasswordView, setIsForgotPasswordView] = useState(false);
  const [isResetPasswordView, setIsResetPasswordView] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errorVisible, setErrorVisible] = useState(false);
  const [errorEntering, setErrorEntering] = useState(false);
  const [errorPulse, setErrorPulse] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const [nickname, setNickname] = useState('');
  const [email, setEmail] = useState('');
  const [forgotPasswordMessage, setForgotPasswordMessage] = useState<
    string | null
  >(null);
  const [resetPassword, setResetPassword] = useState('');
  const [resetPasswordConfirmation, setResetPasswordConfirmation] =
    useState('');
  const [hasAcceptedLegal, setHasAcceptedLegal] = useState(false);
  const { signIn, signUp, user } = useAuth();
  const { canClose, forceClose } = useLoginModal();
  const { showSuccessToast } = useToast();
  const pathname = usePathname();
  const supabase = useMemo(() => createClient(), []);
  const prevPathnameRef = useRef(pathname);

  const clearModalTimeouts = () => {
    if (errorPulseTimeoutRef.current !== null) {
      window.clearTimeout(errorPulseTimeoutRef.current);
      errorPulseTimeoutRef.current = null;
    }

    if (errorEnteringTimeoutRef.current !== null) {
      window.clearTimeout(errorEnteringTimeoutRef.current);
      errorEnteringTimeoutRef.current = null;
    }

    if (closeTimeoutRef.current !== null) {
      window.clearTimeout(closeTimeoutRef.current);
      closeTimeoutRef.current = null;
    }
  };

  const showError = (message: string) => {
    if (errorVisible) {
      setErrorPulse(true);
      if (errorPulseTimeoutRef.current !== null) {
        window.clearTimeout(errorPulseTimeoutRef.current);
      }
      errorPulseTimeoutRef.current = window.setTimeout(() => {
        setErrorPulse(false);
        errorPulseTimeoutRef.current = null;
      }, 200);
    } else {
      setErrorVisible(true);
      setErrorEntering(true);
      if (errorEnteringTimeoutRef.current !== null) {
        window.clearTimeout(errorEnteringTimeoutRef.current);
      }
      errorEnteringTimeoutRef.current = window.setTimeout(() => {
        setErrorEntering(false);
        errorEnteringTimeoutRef.current = null;
      }, 200);
    }
    setError(message);
  };

  useEffect(() => {
    return () => {
      clearModalTimeouts();
    };
  }, []);

  useEffect(() => {
    setTab(initialTab);
    setError(null);
    setErrorVisible(false);
    setErrorEntering(false);
    setErrorPulse(false);
    setNickname('');
    setEmail('');
    setForgotPasswordMessage(null);
    setResetPassword('');
    setResetPasswordConfirmation('');
    setHasAcceptedLegal(false);
    setIsForgotPasswordView(false);
    setIsResetPasswordView(false);
  }, [initialTab, isOpen]);

  // Close and reset modal when route changes
  useEffect(() => {
    // Only close if pathname actually changed (not on initial mount)
    if (prevPathnameRef.current !== pathname && isOpen) {
      // Reset modal state
      setTab(initialTab);
      setError(null);
      setSubmitting(false);
      setIsClosing(false);
      setIsForgotPasswordView(false);
      setIsResetPasswordView(false);
      forceClose();
    }
    prevPathnameRef.current = pathname;
  }, [pathname, isOpen, initialTab, forceClose]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    const hashParams = new URLSearchParams(window.location.hash.slice(1));
    const queryParams = new URLSearchParams(window.location.search);
    const hasRecoveryHint =
      hashParams.get('type') === 'recovery' ||
      queryParams.get('type') === 'recovery' ||
      hashParams.has('access_token') ||
      queryParams.has('access_token');
    if (hasRecoveryHint) {
      setIsResetPasswordView(true);
      setIsForgotPasswordView(false);
      setError(null);
      setErrorVisible(false);
      setErrorEntering(false);
      setErrorPulse(false);
      setForgotPasswordMessage(null);
    }
  }, [isOpen]);

  const handleClose = () => {
    // Allow closing if user is logged in (even if canClose was false)
    // or if canClose is true
    if (!canClose && !user) return; // Prevent closing if not allowed and user not logged in
    setIsClosing(true);
    if (closeTimeoutRef.current !== null) {
      window.clearTimeout(closeTimeoutRef.current);
    }
    closeTimeoutRef.current = window.setTimeout(() => {
      setIsClosing(false);
      setError(null);
      setSubmitting(false);
      onClose();
      closeTimeoutRef.current = null;
    }, 150);
  };

  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      // Allow closing with Escape if canClose is true OR user is logged in
      if (e.key === 'Escape' && isOpen && (canClose || user)) handleClose();
    };
    if (isOpen) {
      document.addEventListener('keydown', handleEscape);
      document.body.style.overflow = 'hidden';
    }
    return () => {
      document.removeEventListener('keydown', handleEscape);
      document.body.style.overflow = '';
    };
  }, [isOpen, canClose, user]);

  const handleBackdropClick = (e: React.MouseEvent<HTMLDivElement>) => {
    // Allow closing on backdrop click if canClose is true OR user is logged in
    if (e.target === backdropRef.current && (canClose || user)) handleClose();
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const passwordInput = form.elements.namedItem(
      'password',
    ) as HTMLInputElement;
    const trimmedEmail = email.trim();
    const password = passwordInput.value;
    if (!trimmedEmail || !password) {
      showError('Please enter email and password.');
      return;
    }
    if (tab === 'signup' && !nickname.trim()) {
      showError('Please enter a name!');
      return;
    }
    if (tab === 'signup' && !SIGNUP_PASSWORD_REGEX.test(password)) {
      showError(SIGNUP_PASSWORD_REQUIREMENTS);
      return;
    }
    if (tab === 'signup' && !hasAcceptedLegal) {
      showError('Please accept the Terms and Privacy Policy to continue.');
      return;
    }
    setSubmitting(true);
    const { error: err } =
      tab === 'signin'
        ? await signIn(trimmedEmail, password)
        : await signUp(trimmedEmail, password, nickname);
    setSubmitting(false);
    if (err) {
      showError(err.message);
      return;
    }
    // After successful login, handleClose will allow closing (checks user state)
    setError(null);
    setErrorVisible(false);
    setErrorEntering(false);
    handleClose();
  };

  const handleForgotPasswordSubmit = async (
    e: React.FormEvent<HTMLFormElement>,
  ) => {
    e.preventDefault();
    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      showError('Please enter your email.');
      return;
    }

    setSubmitting(true);
    const { error: resetError } = await supabase.auth.resetPasswordForEmail(
      trimmedEmail,
      {
        redirectTo: window.location.origin,
      },
    );
    setSubmitting(false);

    if (resetError) {
      showError(resetError.message);
      return;
    }

    setError(null);
    setErrorVisible(false);
    setErrorEntering(false);
    setErrorPulse(false);
    setForgotPasswordMessage('Check your email for a password reset link.');
  };

  const handleResetPasswordSubmit = async (
    e: React.FormEvent<HTMLFormElement>,
  ) => {
    e.preventDefault();
    if (!resetPassword || !resetPasswordConfirmation) {
      showError('Please enter and confirm your new password.');
      return;
    }
    if (resetPassword !== resetPasswordConfirmation) {
      showError('Passwords do not match.');
      return;
    }
    if (!SIGNUP_PASSWORD_REGEX.test(resetPassword)) {
      showError(SIGNUP_PASSWORD_REQUIREMENTS);
      return;
    }

    setSubmitting(true);
    const { error: updateError } = await supabase.auth.updateUser({
      password: resetPassword,
    });
    setSubmitting(false);

    if (updateError) {
      showError(updateError.message);
      return;
    }

    showSuccessToast('Password changed successfully');
    await supabase.auth.signOut();
    setIsResetPasswordView(false);
    setIsForgotPasswordView(false);
    setResetPassword('');
    setResetPasswordConfirmation('');
    setError(null);
    setErrorVisible(false);
    setErrorEntering(false);
    setErrorPulse(false);
    setTab('signin');
  };

  if (!isOpen) return null;
  const isSignupAgreementUnchecked = tab === 'signup' && !hasAcceptedLegal;
  const isSubmitDisabled = submitting || isSignupAgreementUnchecked;
  const title = isResetPasswordView
    ? 'Reset your password'
    : isForgotPasswordView
      ? 'Reset your password'
      : tab === 'signin'
        ? 'Sign in to HomeDive'
        : 'Sign up to HomeDive';

  return (
    <div
      ref={backdropRef}
      className={`login-modal-backdrop ${isClosing ? 'closing' : ''}`}
      onClick={handleBackdropClick}
    >
      <div className="login-modal-container">
        <div
          ref={modalRef}
          className={`login-modal ${isClosing ? 'closing' : ''}`}
        >
          <div className="flex-v-12 login-modal-logo">
            <svg
              width="25"
              height="27"
              viewBox="0 0 25 27"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M10.9275 26.4208C11.8346 27.1905 13.1654 27.1905 14.0725 26.4208L24.142 17.877C24.6862 17.4152 25 16.7375 25 16.0237L25 2.43063C25 1.08827 23.9118 7.37211e-05 22.5694 7.37211e-05H17.7083C16.366 7.37211e-05 15.2778 1.08827 15.2778 2.43063L15.2778 7.97347C15.2778 8.16523 15.1223 8.32069 14.9306 8.32069L10.0694 8.32069C9.87768 8.32069 9.72222 8.16523 9.72222 7.97347L9.72222 2.43063C9.72222 1.08827 8.63402 7.37211e-05 7.29167 7.37211e-05H2.43055C1.0882 7.37211e-05 -1.19209e-06 1.08827 -1.19209e-06 2.43063L-1.19209e-06 16.0237C-1.19209e-06 16.7375 0.313763 17.4152 0.858038 17.877L10.9275 26.4208Z"
                fill="#24A890"
              />
            </svg>
            <span className="label-medium neutral-950">{title}</span>
          </div>

          <form
            className="login-modal-form flex-v-32 lhs"
            noValidate
            onSubmit={
              isResetPasswordView
                ? handleResetPasswordSubmit
                : isForgotPasswordView
                  ? handleForgotPasswordSubmit
                  : handleSubmit
            }
          >
            <div className="flex-v-16">
              {tab === 'signup' &&
                !isForgotPasswordView &&
                !isResetPasswordView && (
                  <div className="flex-v-6 lhs">
                    <label
                      htmlFor="login-nickname"
                      className="label-medium neutral-800"
                    >
                      Nickname
                    </label>
                    <input
                      id="login-nickname"
                      name="nickname"
                      type="text"
                      autoComplete="nickname"
                      className="login-modal-input"
                      placeholder="What shall we call you?"
                      value={nickname}
                      onChange={(e) => setNickname(e.target.value)}
                      disabled={submitting}
                    />
                  </div>
                )}
              {isForgotPasswordView && (
                <span className="body-small neutral-600">
                  Enter your account email and we&apos;ll send you a reset link.
                </span>
              )}
              {!isResetPasswordView && (
                <div className="flex-v-6 lhs">
                  <label
                    htmlFor="login-email"
                    className="label-medium neutral-800"
                  >
                    Email
                  </label>
                  <input
                    id="login-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                    className="login-modal-input"
                    placeholder="hen@homedive.com"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (forgotPasswordMessage) {
                        setForgotPasswordMessage(null);
                      }
                    }}
                    disabled={submitting}
                  />
                </div>
              )}
              {isResetPasswordView && (
                <>
                  <div className="flex-v-6 lhs">
                    <label
                      htmlFor="reset-password"
                      className="label-medium neutral-800"
                    >
                      New password
                    </label>
                    <input
                      id="reset-password"
                      name="reset-password"
                      type="password"
                      autoComplete="new-password"
                      required
                      className="login-modal-input"
                      placeholder="••••••••••••"
                      value={resetPassword}
                      onChange={(e) => setResetPassword(e.target.value)}
                      disabled={submitting}
                    />
                    <span className="body-x-small neutral-300">
                      8+ chars: uppercase, lowercase, number, symbol.
                    </span>
                  </div>
                  <div className="flex-v-6 lhs">
                    <label
                      htmlFor="reset-password-confirmation"
                      className="label-medium neutral-800"
                    >
                      Confirm new password
                    </label>
                    <input
                      id="reset-password-confirmation"
                      name="reset-password-confirmation"
                      type="password"
                      autoComplete="new-password"
                      required
                      className="login-modal-input"
                      placeholder="••••••••••••"
                      value={resetPasswordConfirmation}
                      onChange={(e) =>
                        setResetPasswordConfirmation(e.target.value)
                      }
                      disabled={submitting}
                    />
                  </div>
                </>
              )}
              {!isForgotPasswordView && !isResetPasswordView && (
                <div className="flex-v-6 lhs">
                  <label
                    htmlFor="login-password"
                    className="label-medium neutral-800"
                  >
                    Password
                  </label>
                  <input
                    id="login-password"
                    name="password"
                    type="password"
                    autoComplete={
                      tab === 'signin' ? 'current-password' : 'new-password'
                    }
                    required
                    minLength={tab === 'signup' ? 8 : undefined}
                    pattern={
                      tab === 'signup' ? SIGNUP_PASSWORD_PATTERN : undefined
                    }
                    title={
                      tab === 'signup'
                        ? SIGNUP_PASSWORD_REQUIREMENTS
                        : undefined
                    }
                    aria-describedby={
                      tab === 'signup' ? 'signup-password-hint' : undefined
                    }
                    className="login-modal-input"
                    placeholder="••••••••••••"
                    disabled={submitting}
                  />
                  {tab === 'signup' && (
                    <span
                      id="signup-password-hint"
                      className="body-x-small neutral-300"
                    >
                      8+ chars: uppercase, lowercase, number, symbol.
                    </span>
                  )}
                </div>
              )}
              {tab === 'signup' &&
                !isForgotPasswordView &&
                !isResetPasswordView && (
                  <div className="login-signup-agreement-row">
                    <input
                      id="signup-legal-consent"
                      type="checkbox"
                      className="login-signup-agreement-checkbox"
                      checked={hasAcceptedLegal}
                      onChange={(e) => setHasAcceptedLegal(e.target.checked)}
                      disabled={submitting}
                    />
                    <label
                      htmlFor="signup-legal-consent"
                      className="login-signup-agreement-label login-signup-agreement-copy neutral-500"
                    >
                      I agree to the{' '}
                      <a
                        href="/terms"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mail-link"
                      >
                        Terms
                      </a>{' '}
                      &amp;{' '}
                      <a
                        href="/privacy"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mail-link"
                      >
                        Privacy Policy
                      </a>
                      .
                    </label>
                  </div>
                )}
              {tab === 'signin' &&
                !isForgotPasswordView &&
                !isResetPasswordView && (
                  <button
                    type="button"
                    className="forgot-link label-small neutral-400"
                    onClick={() => {
                      setIsForgotPasswordView(true);
                      setError(null);
                      setForgotPasswordMessage(null);
                    }}
                    disabled={submitting}
                  >
                    Forgot password?
                  </button>
                )}
              {isForgotPasswordView && forgotPasswordMessage && (
                <span className="body-small neutral-600">
                  {forgotPasswordMessage}
                </span>
              )}
            </div>
            <div className="flex-v-12 full-width">
              <button
                type="submit"
                className={`login-modal-submit label-medium ${isSignupAgreementUnchecked ? 'is-signup-disabled' : ''}`}
                disabled={isSubmitDisabled}
              >
                <div className="login-submit-glow"></div>
                {submitting
                  ? 'Please wait…'
                  : isResetPasswordView
                    ? 'Reset password'
                    : isForgotPasswordView
                      ? 'Send reset link'
                      : tab === 'signin'
                        ? 'Sign in'
                        : 'Sign up'}
              </button>
              {isResetPasswordView ? (
                <button
                  type="button"
                  className="login-modal-create-account label-medium"
                  onClick={() => {
                    setIsResetPasswordView(false);
                    setResetPassword('');
                    setResetPasswordConfirmation('');
                    setError(null);
                  }}
                >
                  Back to sign in
                </button>
              ) : isForgotPasswordView ? (
                <button
                  type="button"
                  className="login-modal-create-account label-medium"
                  onClick={() => {
                    setIsForgotPasswordView(false);
                    setError(null);
                    setForgotPasswordMessage(null);
                  }}
                >
                  Back to sign in
                </button>
              ) : (
                <button
                  type="button"
                  className="login-modal-create-account label-medium"
                  onClick={() => {
                    setTab(tab === 'signin' ? 'signup' : 'signin');
                    setError(null);
                    setForgotPasswordMessage(null);
                    setHasAcceptedLegal(false);
                  }}
                >
                  {tab === 'signin' ? 'Create an account' : 'I have an account'}
                </button>
              )}
            </div>
          </form>
        </div>
        {error && (
          <div
            className={`login-error-div ${errorEntering ? 'entering' : ''} ${errorPulse ? 'pulse' : ''}`}
          >
            <div className="login-error-content">
              <svg
                width="16"
                height="16"
                viewBox="0 0 16 16"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M1.8335 7.99992C1.8335 4.59416 4.59441 1.83325 8.00016 1.83325C11.4059 1.83325 14.1668 4.59416 14.1668 7.99992C14.1668 11.4057 11.4059 14.1666 8.00016 14.1666C4.59441 14.1666 1.8335 11.4057 1.8335 7.99992Z"
                  fill="#FFF0F3"
                />
                <path
                  d="M8.00017 8.66658L8.00016 5.16659M1.8335 7.99992C1.8335 4.59416 4.59441 1.83325 8.00016 1.83325C11.4059 1.83325 14.1668 4.59416 14.1668 7.99992C14.1668 11.4057 11.4059 14.1666 8.00016 14.1666C4.59441 14.1666 1.8335 11.4057 1.8335 7.99992Z"
                  stroke="#DF1C41"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M7.99951 10.0833C8.32157 10.0833 8.58332 10.3442 8.5835 10.6663C8.5835 10.9884 8.32168 11.2502 7.99951 11.2502C7.67749 11.2501 7.4165 10.9883 7.4165 10.6663C7.41668 10.3444 7.6776 10.0834 7.99951 10.0833Z"
                  fill="#DF1C41"
                  stroke="#DF1C41"
                  strokeWidth="0.5"
                />
              </svg>
              <span className="label-x-small" style={{ color: '#DF1C41' }}>
                {error}
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
