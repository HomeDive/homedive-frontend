'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { useLoginModal } from '@/contexts/LoginModalContext';
import {
  buildOAuthCallbackRedirectUrl,
  buildPasswordResetRedirectUrl,
  SIGNUP_PASSWORD_PATTERN,
  SIGNUP_PASSWORD_REGEX,
  SIGNUP_PASSWORD_REQUIREMENTS,
} from '@/lib/auth';
import { createClient } from '@/lib/supabase/client';
import { captureAnalyticsEvent } from '@/lib/analytics';

type Tab = 'signin' | 'signup';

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
  type SignupSuccessPhase = 'idle' | 'exiting' | 'checkEmail';
  const [signupSuccessPhase, setSignupSuccessPhase] =
    useState<SignupSuccessPhase>('idle');
  const [checkEmailEnterVisible, setCheckEmailEnterVisible] = useState(false);
  const [hasAcceptedLegal, setHasAcceptedLegal] = useState(false);
  const { signIn, signUp, user } = useAuth();
  const { canClose, forceClose, searchLimitNotifVisible } = useLoginModal();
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
    setSignupSuccessPhase('idle');
    setCheckEmailEnterVisible(false);
    setHasAcceptedLegal(false);
    setIsForgotPasswordView(false);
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
      setSignupSuccessPhase('idle');
      setCheckEmailEnterVisible(false);
      forceClose();
    }
    prevPathnameRef.current = pathname;
  }, [pathname, isOpen, initialTab, forceClose]);

  const handleClose = () => {
    // Allow closing if user is logged in (even if canClose was false)
    // or if canClose is true
    if (!canClose && !user) return; // Prevent closing if not allowed and user not logged in

    if (signupSuccessPhase === 'checkEmail') {
      if (closeTimeoutRef.current !== null) {
        window.clearTimeout(closeTimeoutRef.current);
        closeTimeoutRef.current = null;
      }
      setError(null);
      setSubmitting(false);
      onClose();
      return;
    }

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
    const { error: err, requiresEmailVerification } =
      tab === 'signin'
        ? await signIn(trimmedEmail, password)
        : await signUp(trimmedEmail, password, nickname);
    setSubmitting(false);
    if (err) {
      showError(err.message);
      return;
    }

    if (tab === 'signup' && requiresEmailVerification) {
      captureAnalyticsEvent('user_signup_verification_sent', {
        method: 'email',
      });
      setError(null);
      setErrorVisible(false);
      setErrorEntering(false);
      setErrorPulse(false);
      setForgotPasswordMessage(null);
      setSignupSuccessPhase('exiting');
      return;
    }

    if (tab === 'signin') {
      captureAnalyticsEvent('user_signed_in', { method: 'email' });
    } else {
      captureAnalyticsEvent('user_signed_up', { method: 'email' });
    }
    setError(null);
    setErrorVisible(false);
    setErrorEntering(false);
    setErrorPulse(false);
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
        redirectTo: buildPasswordResetRedirectUrl(),
      },
    );
    setSubmitting(false);

    if (resetError) {
      showError(resetError.message);
      return;
    }

    captureAnalyticsEvent('password_reset_requested', {});
    setError(null);
    setErrorVisible(false);
    setErrorEntering(false);
    setErrorPulse(false);
    setForgotPasswordMessage('Check your email for a password reset link.');
  };

  useEffect(() => {
    if (signupSuccessPhase !== 'exiting') {
      return;
    }
    const showCheckEmailModal = window.setTimeout(() => {
      setSignupSuccessPhase('checkEmail');
    }, 500);
    return () => window.clearTimeout(showCheckEmailModal);
  }, [signupSuccessPhase]);

  useEffect(() => {
    if (signupSuccessPhase !== 'checkEmail') {
      setCheckEmailEnterVisible(false);
      return;
    }
    const id = window.setTimeout(() => {
      setCheckEmailEnterVisible(true);
    }, 0);
    return () => window.clearTimeout(id);
  }, [signupSuccessPhase]);

  const handleGoogleSignIn = async () => {
    captureAnalyticsEvent('user_signed_in_with_google', { tab });
    setSubmitting(true);
    const { error: oauthError } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: buildOAuthCallbackRedirectUrl(),
      },
    });
    setSubmitting(false);

    if (oauthError) {
      showError(oauthError.message);
    }
  };

  if (!isOpen) return null;
  const isSignupAgreementUnchecked = tab === 'signup' && !hasAcceptedLegal;
  const isSubmitDisabled = submitting || isSignupAgreementUnchecked;
  const title = isForgotPasswordView
    ? 'Reset your password'
    : tab === 'signin'
      ? 'Sign in to HomeDive'
      : 'Sign up to HomeDive';

  return (
    <div
      ref={backdropRef}
      className={`login-modal-backdrop ${isClosing ? 'closing' : ''} ${
        signupSuccessPhase === 'checkEmail'
          ? 'login-modal-backdrop--check-email'
          : ''
      }`}
      onClick={handleBackdropClick}
    >
      <div className="login-modal-container">
        {signupSuccessPhase !== 'checkEmail' && (
          <div
            ref={modalRef}
            className={`login-modal ${isClosing ? 'closing' : ''} ${
              signupSuccessPhase === 'exiting'
                ? 'login-modal--verification-exit'
                : ''
            }`}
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
                isForgotPasswordView ? handleForgotPasswordSubmit : handleSubmit
              }
            >
              <div className="flex-v-16 full-width">
                {!isForgotPasswordView ? (
                  <div className="flex-v-12 full-width">
                    <button
                      type="button"
                      className="login-modal-google-button label-medium"
                      onClick={() => {
                        void handleGoogleSignIn();
                      }}
                      disabled={submitting}
                    >
                      <svg
                        width="24"
                        height="24"
                        viewBox="0 0 24 24"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg"
                        aria-hidden="true"
                      >
                        <path
                          d="M22.56 12.25C22.56 11.47 22.49 10.72 22.36 10H12V14.26H17.92C17.66 15.63 16.88 16.79 15.71 17.57V20.34H19.28C21.36 18.42 22.56 15.6 22.56 12.25Z"
                          fill="#4285F4"
                        />
                        <path
                          d="M11.9999 23.0001C14.9699 23.0001 17.4599 22.0201 19.2799 20.3401L15.7099 17.5701C14.7299 18.2301 13.4799 18.6301 11.9999 18.6301C9.13993 18.6301 6.70993 16.7001 5.83993 14.1001H2.17993V16.9401C3.98993 20.5301 7.69993 23.0001 11.9999 23.0001Z"
                          fill="#34A853"
                        />
                        <path
                          d="M5.84 14.0898C5.62 13.4298 5.49 12.7298 5.49 11.9998C5.49 11.2698 5.62 10.5698 5.84 9.90982V7.06982H2.18C1.43 8.54982 1 10.2198 1 11.9998C1 13.7798 1.43 15.4498 2.18 16.9298L5.03 14.7098L5.84 14.0898Z"
                          fill="#FBBC05"
                        />
                        <path
                          d="M11.9999 5.38C13.6199 5.38 15.0599 5.94 16.2099 7.02L19.3599 3.87C17.4499 2.09 14.9699 1 11.9999 1C7.69993 1 3.98993 3.47 2.17993 7.07L5.83993 9.91C6.70993 7.31 9.13993 5.38 11.9999 5.38Z"
                          fill="#EA4335"
                        />
                      </svg>
                      <span className="label-medium">
                        {tab === 'signin'
                          ? 'Sign in with Google'
                          : 'Sign up with Google'}
                      </span>
                    </button>
                    <div className="flex-h-12 full-width">
                      <svg
                        width="100%"
                        height="1"
                        viewBox="0 0 100 1"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg"
                        className="full-width"
                        aria-hidden="true"
                      >
                        <line
                          x1="0"
                          y1="0.5"
                          x2="100"
                          y2="0.5"
                          stroke="#E7E7E7"
                        />
                      </svg>
                      <span className="body-small neutral-400">or</span>
                      <svg
                        width="100%"
                        height="1"
                        viewBox="0 0 100 1"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg"
                        className="full-width"
                        aria-hidden="true"
                      >
                        <line
                          x1="0"
                          y1="0.5"
                          x2="100"
                          y2="0.5"
                          stroke="#E7E7E7"
                        />
                      </svg>
                    </div>
                  </div>
                ) : null}
                <div className="flex-v-16">
                  {tab === 'signup' && !isForgotPasswordView && (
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
                        onChange={(e) => {
                          setNickname(e.target.value);
                        }}
                        disabled={submitting}
                      />
                    </div>
                  )}
                  {isForgotPasswordView && (
                    <span className="body-small neutral-600">
                      Enter your account email and we&apos;ll send you a reset
                      link.
                    </span>
                  )}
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
                  {!isForgotPasswordView && (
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
                  {tab === 'signup' && !isForgotPasswordView && (
                    <div className="login-signup-agreement-row">
                      <input
                        id="signup-legal-consent"
                        type="checkbox"
                        className="login-signup-agreement-checkbox"
                        checked={hasAcceptedLegal}
                        onChange={(e) => {
                          setHasAcceptedLegal(e.target.checked);
                        }}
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
                  {tab === 'signin' && !isForgotPasswordView && (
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
                    : isForgotPasswordView
                      ? 'Send reset link'
                      : tab === 'signin'
                        ? 'Sign in'
                        : 'Sign up'}
                </button>
                {isForgotPasswordView ? (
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
                    {tab === 'signin'
                      ? 'Create an account'
                      : 'I have an account'}
                  </button>
                )}
              </div>
            </form>
          </div>
        )}
        {signupSuccessPhase === 'checkEmail' && (
          <div
            className={`check-email-modal ${
              checkEmailEnterVisible ? 'check-email-modal--visible' : ''
            }`}
            role="dialog"
            aria-labelledby="check-email-modal-title"
            aria-modal="true"
          >
            <p
              id="check-email-modal-title"
              className="label-large neutral-950 check-email-modal-title"
            >
              Thank you for creating a HomeDive account!
            </p>
            <p className="body-medium neutral-600 check-email-modal-body">
              Please check your email to verify your account.
            </p>
          </div>
        )}
        {searchLimitNotifVisible && signupSuccessPhase === 'idle' ? (
          <div className="search-limit-notif" role="status">
            <p className="label-small neutral-600">
              HomeDiver, you&apos;ve reached your search limit.
            </p>
            <p className="label-small neutral-600">
              Sign up <span className="brand-500">for free</span> to unlock more
              searches!
            </p>
          </div>
        ) : null}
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
