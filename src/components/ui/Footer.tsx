'use client';

import Link from 'next/link';
import { useState } from 'react';

import { useAuth } from '@/contexts/AuthContext';
import { useLoginModal } from '@/contexts/LoginModalContext';
import { useToast } from '@/contexts/ToastContext';
import { captureAnalyticsError, captureAnalyticsEvent } from '@/lib/analytics';
import { logger } from '@/lib/logger';

const STRIPE_CHECKOUT_SESSION_API_PATH = '/api/stripe/checkout-session';

export default function Footer() {
  const { user, userLevel, loading } = useAuth();
  const { openLogin } = useLoginModal();
  const { showErrorToast } = useToast();
  const [isOpeningBilling, setIsOpeningBilling] = useState(false);
  const showHomeDivePlus = userLevel !== 'tier_c';

  const handleHomeDivePlusClick = async () => {
    if (loading || isOpeningBilling) {
      return;
    }

    if (!user) {
      captureAnalyticsEvent('checkout_login_prompted');
      openLogin();
      return;
    }

    captureAnalyticsEvent('checkout_started');
    setIsOpeningBilling(true);

    try {
      const response = await fetch(STRIPE_CHECKOUT_SESSION_API_PATH, {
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
            'Stripe checkout session request failed',
        );
      }

      captureAnalyticsEvent('checkout_redirected');
      window.location.assign(payload.url);
    } catch (error) {
      captureAnalyticsError('checkout_failed', error);
      logger.error('Failed to open Stripe billing session', error);
      showErrorToast('Unable to open billing right now');
    } finally {
      setIsOpeningBilling(false);
    }
  };

  return (
    <footer className="footer">
      <div className="footer-container">
        <div className="footer-copyright body-small">
          © {new Date().getFullYear()}, HomeDive Inc.
        </div>
        <div className="footer-centre-wrap">
          {showHomeDivePlus ? (
            <>
              <button
                type="button"
                className="footer-link"
                onClick={handleHomeDivePlusClick}
                disabled={loading || isOpeningBilling}
              >
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 18 18"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    d="M8.15108 16.5174C8.64091 16.933 9.35958 16.933 9.8494 16.5174L15.2869 11.9038C15.5808 11.6544 15.7502 11.2884 15.7502 10.903L15.7502 3.56269C15.7502 2.83782 15.1626 2.25019 14.4377 2.25019H11.8127C11.0879 2.25019 10.5002 2.83782 10.5002 3.56269L10.5002 6.55583C10.5002 6.65938 10.4163 6.74333 10.3127 6.74333L7.68774 6.74333C7.58419 6.74333 7.50024 6.65938 7.50024 6.55583V3.56269C7.50024 2.83782 6.91262 2.25019 6.18774 2.25019H3.56274C2.83787 2.25019 2.25024 2.83782 2.25024 3.56269L2.25024 10.903C2.25024 11.2884 2.41967 11.6544 2.71358 11.9038L8.15108 16.5174Z"
                    fill="#24A890"
                  />
                </svg>
                <div className="footer-plus-flex">
                  <span className="label-small neutral-950">HomeDive</span>
                  <svg
                    width="8"
                    height="8"
                    viewBox="0 0 8 8"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      d="M4.00008 0.666504V3.99984M4.00008 3.99984V7.33317M4.00008 3.99984H0.666748M4.00008 3.99984H7.33341"
                      stroke="#24A890"
                      strokeWidth="1.33333"
                      strokeLinecap="round"
                    />
                  </svg>
                </div>
              </button>
              <div className="footer-divider"></div>
            </>
          ) : null}
          <div className="footer-centre-links-flex">
            <Link href="/methodology" className="footer-link">
              <svg
                width="18"
                height="18"
                viewBox="0 0 18 18"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  fillRule="evenodd"
                  clipRule="evenodd"
                  d="M1.5 4.3125C1.5 3.17342 2.42342 2.25 3.5625 2.25H14.4375C15.5766 2.25 16.5 3.17342 16.5 4.3125V12.1875C16.5 13.3266 15.5766 14.25 14.4375 14.25H11.9957L12.5408 16.158C12.6262 16.4567 12.4532 16.768 12.1545 16.8533C11.8558 16.9387 11.5445 16.7657 11.4592 16.467L10.8257 14.25H7.1743L6.54085 16.467C6.45551 16.7657 6.14418 16.9387 5.84547 16.8533C5.54676 16.768 5.3738 16.4567 5.45915 16.158L6.00428 14.25H3.5625C2.42342 14.25 1.5 13.3266 1.5 12.1875V4.3125ZM6.375 9.5625C6.375 9.25185 6.12316 9 5.8125 9C5.50184 9 5.25 9.25185 5.25 9.5625V10.6875C5.25 10.9982 5.50184 11.25 5.8125 11.25C6.12316 11.25 6.375 10.9982 6.375 10.6875V9.5625ZM9 5.25C9.31065 5.25 9.5625 5.50184 9.5625 5.8125V10.6875C9.5625 10.9982 9.31065 11.25 9 11.25C8.68935 11.25 8.4375 10.9982 8.4375 10.6875V5.8125C8.4375 5.50184 8.68935 5.25 9 5.25ZM12.75 8.0625C12.75 7.75185 12.4982 7.5 12.1875 7.5C11.8768 7.5 11.625 7.75185 11.625 8.0625V10.6875C11.625 10.9982 11.8768 11.25 12.1875 11.25C12.4982 11.25 12.75 10.9982 12.75 10.6875V8.0625Z"
                  fill="#24A890"
                />
              </svg>
              <span className="label-small neutral-950">Methodology</span>
            </Link>
            <Link href="/our-story" className="footer-link">
              <svg
                width="18"
                height="18"
                viewBox="0 0 18 18"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  fillRule="evenodd"
                  clipRule="evenodd"
                  d="M4.3125 2.25C3.17342 2.25 2.25 3.17342 2.25 4.3125V12.1875C2.25 13.3266 3.17342 14.25 4.3125 14.25H6.48887C6.53291 14.25 6.57556 14.2655 6.60931 14.2938L8.15812 15.5921C8.64367 15.9991 9.3507 16.0011 9.83858 15.5969L11.4123 14.2931C11.446 14.2652 11.4883 14.25 11.5319 14.25H13.6875C14.8266 14.25 15.75 13.3266 15.75 12.1875V4.3125C15.75 3.17342 14.8266 2.25 13.6875 2.25H4.3125ZM8.99955 10.7101C9.20273 10.7101 11.438 9.5586 11.438 8.00062C11.438 6.91689 10.7606 6.375 10.0833 6.375C9.4059 6.375 8.99955 6.78142 8.99955 6.78142C8.99955 6.78142 8.59313 6.375 7.91573 6.375C7.23839 6.375 6.56104 6.91689 6.56104 8.00062C6.56104 9.5586 8.7963 10.7101 8.99955 10.7101Z"
                  fill="#24A890"
                />
              </svg>
              <span className="label-small neutral-950">Our Story</span>
            </Link>
          </div>
        </div>
        <div className="footer-flex">
          <Link href="/terms" className="footer-link body-small">
            Terms & Conditions
          </Link>
          <div className="footer-dot"></div>
          <Link href="/privacy" className="footer-link body-small">
            Privacy Policy
          </Link>
        </div>
      </div>
    </footer>
  );
}
