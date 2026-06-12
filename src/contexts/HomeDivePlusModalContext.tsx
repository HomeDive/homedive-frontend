'use client';

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from 'react';

import HomeDivePlusModal from '@/components/ui/HomeDivePlusModal';
import { useAuth } from '@/contexts/AuthContext';
import { useLoginModal } from '@/contexts/LoginModalContext';
import { useToast } from '@/contexts/ToastContext';
import { captureAnalyticsError, captureAnalyticsEvent } from '@/lib/analytics';
import { apiFetch } from '@/lib/api';
import { logger } from '@/lib/logger';

const STRIPE_CHECKOUT_SESSION_API_PATH = '/api/stripe/checkout-session';

type HomeDivePlusModalContextType = {
  openHomeDivePlusModal: () => void;
  closeHomeDivePlusModal: () => void;
  /** Opens Stripe checkout without showing the upsell modal (e.g. footer for admin). */
  redirectToStripeCheckout: () => Promise<void>;
};

const HomeDivePlusModalContext = createContext<
  HomeDivePlusModalContextType | undefined
>(undefined);

export function HomeDivePlusModalProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const { openLogin } = useLoginModal();
  const { showErrorToast } = useToast();
  const { user } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [isOpeningBilling, setIsOpeningBilling] = useState(false);

  const closeHomeDivePlusModal = useCallback(() => setIsOpen(false), []);

  const openHomeDivePlusModal = useCallback(() => setIsOpen(true), []);

  const redirectToStripeCheckout = useCallback(async () => {
    if (!user) {
      captureAnalyticsEvent('checkout_login_prompted');
      openLogin();
      return;
    }

    setIsOpeningBilling(true);

    try {
      const response = await apiFetch(STRIPE_CHECKOUT_SESSION_API_PATH, {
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
  }, [openLogin, showErrorToast, user]);

  const handleModalCheckout = useCallback(async () => {
    captureAnalyticsEvent('checkout_started');
    await redirectToStripeCheckout();
  }, [redirectToStripeCheckout]);

  const value = useMemo(
    () => ({
      openHomeDivePlusModal,
      closeHomeDivePlusModal,
      redirectToStripeCheckout,
    }),
    [openHomeDivePlusModal, closeHomeDivePlusModal, redirectToStripeCheckout],
  );

  return (
    <HomeDivePlusModalContext.Provider value={value}>
      {children}
      <HomeDivePlusModal
        isOpen={isOpen}
        onClose={closeHomeDivePlusModal}
        onCheckout={handleModalCheckout}
        checkoutLoading={isOpeningBilling}
      />
    </HomeDivePlusModalContext.Provider>
  );
}

export function useHomeDivePlusModal() {
  const context = useContext(HomeDivePlusModalContext);
  if (context === undefined) {
    throw new Error(
      'useHomeDivePlusModal must be used within HomeDivePlusModalProvider',
    );
  }
  return context;
}
