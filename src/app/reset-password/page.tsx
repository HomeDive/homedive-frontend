'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import {
  PASSWORD_RESET_PATH,
  SIGNUP_PASSWORD_REGEX,
  SIGNUP_PASSWORD_REQUIREMENTS,
} from '@/lib/auth';
import { createClient } from '@/lib/supabase/client';

const RECOVERY_LINK_TIMEOUT_MS = 2500;

function getPasswordResetCallbackState() {
  const queryParams = new URLSearchParams(window.location.search);
  const hashParams = new URLSearchParams(window.location.hash.slice(1));
  const errorDescription =
    queryParams.get('error_description') || hashParams.get('error_description');
  const hasCallbackParams =
    queryParams.has('code') ||
    hashParams.has('code') ||
    queryParams.has('token_hash') ||
    hashParams.has('token_hash') ||
    queryParams.get('type') === 'recovery' ||
    hashParams.get('type') === 'recovery' ||
    queryParams.has('access_token') ||
    hashParams.has('access_token');

  return {
    errorDescription: errorDescription
      ? decodeURIComponent(errorDescription.replace(/\+/g, ' '))
      : null,
    hasCallbackParams,
  };
}

function HomeDiveMark() {
  return (
    <svg
      width="25"
      height="27"
      viewBox="0 0 25 27"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path
        d="M10.9275 26.4208C11.8346 27.1905 13.1654 27.1905 14.0725 26.4208L24.142 17.877C24.6862 17.4152 25 16.7375 25 16.0237L25 2.43063C25 1.08827 23.9118 7.37211e-05 22.5694 7.37211e-05H17.7083C16.366 7.37211e-05 15.2778 1.08827 15.2778 2.43063L15.2778 7.97347C15.2778 8.16523 15.1223 8.32069 14.9306 8.32069L10.0694 8.32069C9.87768 8.32069 9.72222 8.16523 9.72222 7.97347L9.72222 2.43063C9.72222 1.08827 8.63402 7.37211e-05 7.29167 7.37211e-05H2.43055C1.0882 7.37211e-05 -1.19209e-06 1.08827 -1.19209e-06 2.43063L-1.19209e-06 16.0237C-1.19209e-06 16.7375 0.313763 17.4152 0.858038 17.877L10.9275 26.4208Z"
        fill="#24A890"
      />
    </svg>
  );
}

export default function ResetPasswordPage() {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const { loading, session, isPasswordRecovery, clearPasswordRecovery } =
    useAuth();
  const { showSuccessToast } = useToast();
  const [password, setPassword] = useState('');
  const [passwordConfirmation, setPasswordConfirmation] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [isComplete, setIsComplete] = useState(false);
  const [hasCallbackParams, setHasCallbackParams] = useState(false);
  const [callbackError, setCallbackError] = useState<string | null>(null);
  const [hasRecoveryTimedOut, setHasRecoveryTimedOut] = useState(false);

  useEffect(() => {
    const { errorDescription, hasCallbackParams: nextHasCallbackParams } =
      getPasswordResetCallbackState();
    setCallbackError(errorDescription);
    setHasCallbackParams(nextHasCallbackParams);
  }, []);

  const hasValidRecoverySession =
    !!session?.access_token && hasCallbackParams && !callbackError;

  useEffect(() => {
    if (!callbackError && !isPasswordRecovery && !hasValidRecoverySession) {
      return;
    }

    if (window.location.search || window.location.hash) {
      window.history.replaceState({}, '', PASSWORD_RESET_PATH);
    }
  }, [callbackError, hasValidRecoverySession, isPasswordRecovery]);

  useEffect(() => {
    if (
      !hasCallbackParams ||
      isPasswordRecovery ||
      hasValidRecoverySession ||
      callbackError
    ) {
      setHasRecoveryTimedOut(false);
      return;
    }

    const timeout = window.setTimeout(() => {
      setHasRecoveryTimedOut(true);
    }, RECOVERY_LINK_TIMEOUT_MS);

    return () => {
      window.clearTimeout(timeout);
    };
  }, [
    callbackError,
    hasCallbackParams,
    hasValidRecoverySession,
    isPasswordRecovery,
  ]);

  const goToSignIn = () => {
    clearPasswordRecovery();
    router.replace('/?openLogin=1');
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!password || !passwordConfirmation) {
      setError('Please enter and confirm your new password.');
      return;
    }

    if (password !== passwordConfirmation) {
      setError('Passwords do not match.');
      return;
    }

    if (!SIGNUP_PASSWORD_REGEX.test(password)) {
      setError(SIGNUP_PASSWORD_REQUIREMENTS);
      return;
    }

    setSubmitting(true);
    setError(null);

    const { error: updateError } = await supabase.auth.updateUser({
      password,
    });

    if (updateError) {
      setSubmitting(false);
      setError(updateError.message);
      return;
    }

    clearPasswordRecovery();
    showSuccessToast('Password changed successfully');
    await supabase.auth.signOut();

    setSubmitting(false);
    setIsComplete(true);
    setPassword('');
    setPasswordConfirmation('');
  };

  const isCheckingRecoveryLink =
    loading ||
    (hasCallbackParams &&
      !isPasswordRecovery &&
      !hasValidRecoverySession &&
      !callbackError &&
      !hasRecoveryTimedOut);

  const isInvalidRecoveryLink =
    !isCheckingRecoveryLink &&
    !isPasswordRecovery &&
    !hasValidRecoverySession &&
    !isComplete;

  return (
    <div className="password-reset-page">
      <div className="login-modal password-reset-card">
        <div className="flex-v-12 login-modal-logo">
          <HomeDiveMark />
          <span className="label-medium neutral-950">
            {isComplete ? 'Password updated' : 'Reset your password'}
          </span>
        </div>

        {isComplete ? (
          <div className="login-modal-form flex-v-32 lhs full-width">
            <p className="body-small neutral-600 password-reset-status">
              Your password has been updated. Sign in with your new password to
              carry on.
            </p>
            <button
              type="button"
              className="login-modal-submit label-medium"
              onClick={goToSignIn}
            >
              Back to sign in
            </button>
          </div>
        ) : isCheckingRecoveryLink ? (
          <div className="login-modal-form flex-v-32 lhs full-width">
            <p className="body-small neutral-600 password-reset-status">
              Checking your reset link…
            </p>
          </div>
        ) : isInvalidRecoveryLink ? (
          <div className="login-modal-form flex-v-32 lhs full-width">
            <p className="body-small neutral-600 password-reset-status">
              {callbackError ??
                (hasCallbackParams
                  ? 'This password reset link is invalid or has expired. Request a new one from the sign in form.'
                  : 'Open this page from the password reset link in your email.')}
            </p>
            <button
              type="button"
              className="login-modal-submit label-medium"
              onClick={goToSignIn}
            >
              Back to sign in
            </button>
          </div>
        ) : (
          <form
            className="login-modal-form flex-v-32 lhs"
            noValidate
            onSubmit={handleSubmit}
          >
            <div className="flex-v-16">
              <span className="body-small neutral-600 password-reset-status">
                Choose a new password for your account.
              </span>
              <div className="flex-v-6 lhs">
                <label
                  htmlFor="password-reset-password"
                  className="label-medium neutral-800"
                >
                  New password
                </label>
                <input
                  id="password-reset-password"
                  name="password-reset-password"
                  type="password"
                  autoComplete="new-password"
                  required
                  className="login-modal-input"
                  placeholder="••••••••••••"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  disabled={submitting}
                />
                <span className="body-x-small neutral-300">
                  8+ chars: uppercase, lowercase, number, symbol.
                </span>
              </div>
              <div className="flex-v-6 lhs">
                <label
                  htmlFor="password-reset-confirmation"
                  className="label-medium neutral-800"
                >
                  Confirm new password
                </label>
                <input
                  id="password-reset-confirmation"
                  name="password-reset-confirmation"
                  type="password"
                  autoComplete="new-password"
                  required
                  className="login-modal-input"
                  placeholder="••••••••••••"
                  value={passwordConfirmation}
                  onChange={(event) =>
                    setPasswordConfirmation(event.target.value)
                  }
                  disabled={submitting}
                />
              </div>
            </div>
            <div className="flex-v-12 full-width">
              <button
                type="submit"
                className="login-modal-submit label-medium"
                disabled={submitting}
              >
                <div className="login-submit-glow"></div>
                {submitting ? 'Please wait…' : 'Reset password'}
              </button>
              <button
                type="button"
                className="login-modal-create-account label-medium"
                onClick={goToSignIn}
              >
                Back to sign in
              </button>
            </div>
          </form>
        )}
      </div>

      {error && (
        <div className="login-error-div password-reset-error">
          <div className="login-error-content">
            <svg
              width="16"
              height="16"
              viewBox="0 0 16 16"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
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
  );
}
