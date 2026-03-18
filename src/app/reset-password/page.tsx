'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
import { createClient } from '@/lib/supabase/client';

const PASSWORD_PATTERN =
  '(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[^A-Za-z0-9]).{8,}';
const PASSWORD_REGEX = new RegExp(`^${PASSWORD_PATTERN}$`);
const PASSWORD_REQUIREMENTS = '8+ chars: uppercase, lowercase, number, symbol.';

export default function ResetPasswordPage() {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);

  const errorPulseTimeoutRef = useRef<number | null>(null);
  const errorEnteringTimeoutRef = useRef<number | null>(null);

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [checkingToken, setCheckingToken] = useState(true);
  const [isRecoveryValid, setIsRecoveryValid] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [errorVisible, setErrorVisible] = useState(false);
  const [errorEntering, setErrorEntering] = useState(false);
  const [errorPulse, setErrorPulse] = useState(false);

  const clearErrorTimeouts = () => {
    if (errorPulseTimeoutRef.current !== null) {
      window.clearTimeout(errorPulseTimeoutRef.current);
      errorPulseTimeoutRef.current = null;
    }

    if (errorEnteringTimeoutRef.current !== null) {
      window.clearTimeout(errorEnteringTimeoutRef.current);
      errorEnteringTimeoutRef.current = null;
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
    return () => clearErrorTimeouts();
  }, []);

  useEffect(() => {
    let isMounted = true;

    const checkRecoverySession = async () => {
      const hashParams = new URLSearchParams(window.location.hash.slice(1));
      const queryParams = new URLSearchParams(window.location.search);
      const hasRecoveryHint =
        hashParams.get('type') === 'recovery' ||
        queryParams.get('type') === 'recovery' ||
        hashParams.has('access_token') ||
        queryParams.has('access_token');

      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!isMounted) {
        return;
      }

      const valid = !!session && (hasRecoveryHint || !!session.user);
      setIsRecoveryValid(valid);
      setCheckingToken(false);

      if (!valid) {
        showError(
          'This reset link is invalid or expired. Please request a new one.',
        );
      }
    };

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!isMounted) {
        return;
      }
      if (event === 'PASSWORD_RECOVERY' || !!session) {
        setIsRecoveryValid(true);
        setCheckingToken(false);
        setError(null);
        setErrorVisible(false);
        setErrorEntering(false);
        setErrorPulse(false);
      }
    });

    void checkRecoverySession();

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, [supabase]);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!isRecoveryValid || submitting) {
      return;
    }

    if (!newPassword || !confirmPassword) {
      showError('Please enter and confirm your new password.');
      return;
    }

    if (newPassword !== confirmPassword) {
      showError('Passwords do not match.');
      return;
    }

    if (!PASSWORD_REGEX.test(newPassword)) {
      showError(PASSWORD_REQUIREMENTS);
      return;
    }

    setSubmitting(true);
    const { error: updateError } = await supabase.auth.updateUser({
      password: newPassword,
    });
    setSubmitting(false);

    if (updateError) {
      showError(updateError.message);
      return;
    }

    setError(null);
    setErrorVisible(false);
    setErrorEntering(false);
    setErrorPulse(false);
    setSuccessMessage('Password updated. Redirecting you back to HomeDive...');
    window.setTimeout(() => {
      void supabase.auth.signOut();
      router.push('/?openLogin=1');
    }, 900);
  };

  return (
    <div className="login-modal-backdrop">
      <div className="login-modal-container">
        <div className="login-modal">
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
            <span className="label-medium neutral-950">
              Reset your password
            </span>
          </div>

          {checkingToken ? (
            <div className="flex-v-12">
              <span className="body-small neutral-600">
                Validating your reset link...
              </span>
            </div>
          ) : isRecoveryValid ? (
            <form
              className="login-modal-form flex-v-32 lhs"
              noValidate
              onSubmit={handleSubmit}
            >
              <div className="flex-v-16">
                <div className="flex-v-6 lhs">
                  <label
                    htmlFor="new-password"
                    className="label-medium neutral-800"
                  >
                    New password
                  </label>
                  <input
                    id="new-password"
                    name="new-password"
                    type="password"
                    autoComplete="new-password"
                    required
                    className="login-modal-input"
                    placeholder="••••••••••••"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    disabled={submitting}
                  />
                  <span className="body-x-small neutral-300">
                    8+ chars: uppercase, lowercase, number, symbol.
                  </span>
                </div>
                <div className="flex-v-6 lhs">
                  <label
                    htmlFor="confirm-password"
                    className="label-medium neutral-800"
                  >
                    Confirm password
                  </label>
                  <input
                    id="confirm-password"
                    name="confirm-password"
                    type="password"
                    autoComplete="new-password"
                    required
                    className="login-modal-input"
                    placeholder="••••••••••••"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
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
                  {submitting ? 'Please wait…' : 'Update password'}
                </button>
              </div>
            </form>
          ) : (
            <div className="flex-v-16">
              <span className="body-small neutral-600 text-center">
                This reset link is invalid or expired. Request a new password
                reset from sign in.
              </span>
            </div>
          )}
        </div>
        {successMessage && (
          <div className="login-error-div">
            <div className="login-error-content">
              <span className="label-x-small neutral-700">
                {successMessage}
              </span>
            </div>
          </div>
        )}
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
