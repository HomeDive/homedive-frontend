import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import Footer from '@/components/ui/Footer';
import { HomeDivePlusModalProvider } from '@/contexts/HomeDivePlusModalContext';

const mocks = vi.hoisted(() => ({
  openLogin: vi.fn(),
  showErrorToast: vi.fn(),
  loggerError: vi.fn(),
}));

let authState = {
  user: null as { id: string } | null,
  userLevel: null as 'tier_a' | 'tier_b' | 'tier_c' | 'admin' | null,
  loading: false,
};

vi.mock('@/contexts/AuthContext', () => ({
  useAuth: () => authState,
}));

vi.mock('@/contexts/LoginModalContext', () => ({
  useLoginModal: () => ({
    openLogin: mocks.openLogin,
  }),
}));

vi.mock('@/contexts/ToastContext', () => ({
  useToast: () => ({
    showErrorToast: mocks.showErrorToast,
  }),
}));

vi.mock('@/lib/logger', () => ({
  logger: {
    info: vi.fn(),
    warn: vi.fn(),
    error: mocks.loggerError,
    debug: vi.fn(),
  },
}));

vi.mock('@/lib/analytics', () => ({
  captureAnalyticsEvent: vi.fn(),
  captureAnalyticsError: vi.fn(),
}));

function renderFooter() {
  return render(
    <HomeDivePlusModalProvider>
      <Footer />
    </HomeDivePlusModalProvider>,
  );
}

describe('Footer', () => {
  beforeEach(() => {
    authState = { user: null, userLevel: null, loading: false };
    mocks.openLogin.mockReset();
    mocks.showErrorToast.mockReset();
    mocks.loggerError.mockReset();
    vi.stubGlobal('fetch', vi.fn());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('opens the login modal when HomeDive+ is clicked by a signed-out user', () => {
    renderFooter();

    fireEvent.click(screen.getByRole('button', { name: 'HomeDive' }));

    expect(mocks.openLogin).toHaveBeenCalledTimes(1);
  });

  it('opens the HomeDive+ upsell modal for tier A users; checkout runs from the modal CTA', async () => {
    authState = { user: { id: 'user-1' }, userLevel: 'tier_a', loading: false };
    const originalLocation = window.location;
    const assignSpy = vi.fn();
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: {
        ...originalLocation,
        assign: assignSpy,
      },
    });
    const fetchSpy = vi.mocked(fetch);
    fetchSpy.mockResolvedValue(
      new Response(
        JSON.stringify({
          url: 'https://billing.stripe.test/session/manage',
        }),
        {
          status: 200,
          headers: { 'content-type': 'application/json' },
        },
      ),
    );

    renderFooter();

    fireEvent.click(screen.getByRole('button', { name: 'HomeDive' }));

    expect(
      await screen.findByRole('heading', { name: 'Explore without limits' }),
    ).toBeInTheDocument();

    expect(fetchSpy).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Get HomeDive' }));

    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledWith(
        'http://localhost:8000/api/stripe/checkout-session',
        {
          method: 'POST',
          headers: expect.any(Headers),
          credentials: 'include',
        },
      );
    });
    expect(assignSpy).toHaveBeenCalledWith(
      'https://billing.stripe.test/session/manage',
    );
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: originalLocation,
    });
  });

  it('shows an error toast when the billing session request fails', async () => {
    authState = { user: { id: 'user-1' }, userLevel: 'tier_a', loading: false };
    const fetchSpy = vi.mocked(fetch);
    fetchSpy.mockResolvedValue(
      new Response(JSON.stringify({ error: 'bad request' }), {
        status: 500,
        headers: { 'content-type': 'application/json' },
      }),
    );

    renderFooter();

    fireEvent.click(screen.getByRole('button', { name: 'HomeDive' }));
    fireEvent.click(
      await screen.findByRole('button', { name: 'Get HomeDive' }),
    );

    await waitFor(() => {
      expect(mocks.showErrorToast).toHaveBeenCalledWith(
        'Unable to open billing right now',
      );
    });
  });

  it('hides HomeDive+ for tier c users', () => {
    authState = { user: { id: 'user-1' }, userLevel: 'tier_c', loading: false };

    renderFooter();

    expect(
      screen.queryByRole('button', { name: 'HomeDive' }),
    ).not.toBeInTheDocument();
  });
});
