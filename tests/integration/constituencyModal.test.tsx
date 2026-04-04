import React from 'react';
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import ConstituencyModal from '@/components/ui/ConstituencyModal';
import { ToastProvider } from '@/contexts/ToastContext';
import { ToastManager } from '@/components/ui/ToastManager';

const { mockOpenLogin } = vi.hoisted(() => ({
  mockOpenLogin: vi.fn(),
}));

vi.mock('@/components/ui/ConstituencySaveButton', () => ({
  default: ({
    result,
    onRequireLogin,
  }: {
    result: { displayName: string };
    onRequireLogin?: () => void;
  }) => (
    <button type="button" onClick={() => onRequireLogin?.()}>
      Save {result.displayName}
    </button>
  ),
}));

vi.mock('@/contexts/LoginModalContext', () => ({
  useLoginModal: () => ({
    openLogin: mockOpenLogin,
  }),
}));

const constituency = {
  constituencyName: 'Test and Place',
  constituency_code: 'E14001334',
  displayName: 'Test & Place',
  features: [
    {
      name: 'distance_from_airport_km',
      displayName: 'Airport',
      displayValue: '2.0 km',
      bucket: 'Good',
    },
  ],
};

const constituencyWithRequestedFeature = {
  constituencyName: 'Test and Place',
  constituency_code: 'E14001334',
  displayName: 'Test & Place',
  features: [
    {
      name: 'air_quality',
      displayName: 'Air Quality',
      displayValue: '55.0',
      bucket: 'Good',
      homediveScore: 64,
    },
  ],
};

const constituencyWithPropertyLinks = {
  ...constituency,
  constituencyName: 'Aldershot',
  constituency_code: 'E14001063',
  displayName: 'Aldershot',
};

describe('ConstituencyModal integration', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    mockOpenLogin.mockReset();
  });

  it('shows explainer guidance until a feature is selected', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        return {
          ok: true,
          json: async () => ({
            metadata: {
              constituency_code: 'E14001334',
              'med_house_price_24£': 550000,
            },
          }),
        } as Response;
      }),
    );

    render(
      <ToastProvider>
        <ToastManager />
        <ConstituencyModal
          isOpen
          onClose={() => undefined}
          constituency={constituency}
        />
      </ToastProvider>,
    );

    expect(
      screen.getByRole('button', { name: 'Save Test & Place' }),
    ).toBeInTheDocument();
    expect(await screen.findByText('£550,000')).toBeInTheDocument();
    expect(screen.getByLabelText('Feature explainer')).toHaveTextContent(
      'Click on a score to learn more about it.',
    );

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Show explainer for Nearest Airport',
      }),
    );

    expect(
      screen.queryByText('Click on a score to learn more about it.'),
    ).not.toBeInTheDocument();
    expect(
      within(screen.getByLabelText('Feature explainer')).getByText(
        'Nearest Airport',
      ),
    ).toBeInTheDocument();
    expect(
      within(screen.getByLabelText('Feature explainer')).getByText('Distance'),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Displayed as a raw distance in kilometres\./),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', {
        name: 'Open methodology for Nearest Airport',
      }),
    ).toHaveAttribute('href', '/methodology#feature-distance-from-airport-km');
  });

  it('closes before opening login when save requires authentication', async () => {
    vi.useFakeTimers();
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        return {
          ok: true,
          json: async () => ({
            metadata: {
              constituency_code: 'E14001334',
              'med_house_price_24£': 550000,
            },
          }),
        } as Response;
      }),
    );
    const onClose = vi.fn();

    render(
      <ToastProvider>
        <ToastManager />
        <ConstituencyModal
          isOpen
          onClose={onClose}
          constituency={constituency}
        />
      </ToastProvider>,
    );

    await act(async () => {
      fireEvent.click(
        screen.getByRole('button', { name: 'Save Test & Place' }),
      );
    });

    expect(onClose).not.toHaveBeenCalled();
    expect(mockOpenLogin).not.toHaveBeenCalled();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(149);
    });

    expect(onClose).not.toHaveBeenCalled();
    expect(mockOpenLogin).not.toHaveBeenCalled();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1);
    });

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(mockOpenLogin).toHaveBeenCalledTimes(1);
    expect(onClose.mock.invocationCallOrder[0]).toBeLessThan(
      mockOpenLogin.mock.invocationCallOrder[0],
    );

    vi.useRealTimers();
  });

  it('shows generic toast when metadata api fails', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        return {
          ok: false,
          status: 500,
          json: async () => ({}),
        } as Response;
      }),
    );

    render(
      <ToastProvider>
        <ToastManager />
        <ConstituencyModal
          isOpen
          onClose={() => undefined}
          constituency={constituency}
        />
      </ToastProvider>,
    );

    await waitFor(() => {
      expect(
        screen.getByText('Unable to load constituency details'),
      ).toBeInTheDocument();
    });
  });

  it('shows HomeDive Score explainer copy for scored features', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        return {
          ok: true,
          json: async () => ({
            metadata: {
              constituency_code: 'E14001334',
              air_quality: {
                raw: 55,
                bucket: 'Good',
                homediveScore: 64,
              },
            },
          }),
        } as Response;
      }),
    );

    render(
      <ToastProvider>
        <ToastManager />
        <ConstituencyModal
          isOpen
          onClose={() => undefined}
          constituency={constituencyWithRequestedFeature}
        />
      </ToastProvider>,
    );

    expect(await screen.findByText('64')).toBeInTheDocument();
    expect(screen.queryByText('55.0')).not.toBeInTheDocument();

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Show explainer for Clean Air',
      }),
    );

    expect(screen.getByText('HomeDive Score')).toBeInTheDocument();
    expect(
      screen.getByText(/Displayed as a HomeDive score from 1 to 99\./),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Open methodology for Clean Air' }),
    ).toHaveAttribute('href', '/methodology#feature-air-quality');
  });

  it('uses the feature label in the house price explainer', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        return {
          ok: true,
          json: async () => ({
            metadata: {
              constituency_code: 'E14001334',
              'med_house_price_24£': 550000,
            },
          }),
        } as Response;
      }),
    );

    render(
      <ToastProvider>
        <ToastManager />
        <ConstituencyModal
          isOpen
          onClose={() => undefined}
          constituency={constituency}
        />
      </ToastProvider>,
    );

    expect(await screen.findByText('£550,000')).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Show explainer for House Price',
      }),
    );

    expect(
      within(screen.getByLabelText('Feature explainer')).getByText(
        'House Price',
      ),
    ).toBeInTheDocument();
    expect(
      within(screen.getByLabelText('Feature explainer')).getByText('Price'),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Displayed as a raw price in pounds\./),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Open methodology for House Price' }),
    ).toHaveAttribute('href', '/methodology#feature-med-house-price-24');
  });

  it('shows a distance badge for the nearest hospital explainer', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        return {
          ok: true,
          json: async () => ({
            metadata: {
              constituency_code: 'E14001334',
              distance_from_hospital_km: 4.2,
            },
          }),
        } as Response;
      }),
    );

    render(
      <ToastProvider>
        <ToastManager />
        <ConstituencyModal
          isOpen
          onClose={() => undefined}
          constituency={constituency}
        />
      </ToastProvider>,
    );

    expect(await screen.findByText('4.2 km')).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Show explainer for Nearest Hospital',
      }),
    );

    expect(
      within(screen.getByLabelText('Feature explainer')).getByText(
        'Nearest Hospital',
      ),
    ).toBeInTheDocument();
    expect(
      within(screen.getByLabelText('Feature explainer')).getByText('Distance'),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Displayed as a raw distance in kilometres\./),
    ).toBeInTheDocument();
  });

  it('scrolls the modal explainer into view when a feature is selected', async () => {
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      writable: true,
      value: vi.fn().mockImplementation((query: string) => ({
        matches: query === '(prefers-reduced-motion: reduce)',
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    });

    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        return {
          ok: true,
          json: async () => ({
            metadata: {
              constituency_code: 'E14001334',
              'med_house_price_24£': 550000,
            },
          }),
        } as Response;
      }),
    );

    render(
      <ToastProvider>
        <ToastManager />
        <ConstituencyModal
          isOpen
          onClose={() => undefined}
          constituency={constituency}
        />
      </ToastProvider>,
    );

    await screen.findByText('£550,000');

    const modalElement = document.querySelector(
      '.constituency-modal',
    ) as HTMLDivElement;
    const explainerElement = screen.getByLabelText(
      'Feature explainer',
    ) as HTMLDivElement;

    Object.defineProperty(modalElement, 'clientHeight', {
      configurable: true,
      value: 320,
    });
    Object.defineProperty(modalElement, 'scrollHeight', {
      configurable: true,
      value: 1200,
    });

    let scrollTop = 0;
    Object.defineProperty(modalElement, 'scrollTop', {
      configurable: true,
      get: () => scrollTop,
      set: (value: number) => {
        scrollTop = value;
      },
    });

    Object.defineProperty(explainerElement, 'offsetTop', {
      configurable: true,
      value: 920,
    });

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Show explainer for Nearest Airport',
      }),
    );

    await waitFor(() => {
      expect(scrollTop).toBe(880);
    });
  });

  it('renders Rightmove, Zoopla and OnTheMarket links when mapped urls exist', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        return {
          ok: true,
          json: async () => ({
            metadata: {
              constituency_code: 'E14001063',
              'med_house_price_24£': 550000,
            },
          }),
        } as Response;
      }),
    );

    render(
      <ToastProvider>
        <ToastManager />
        <ConstituencyModal
          isOpen
          onClose={() => undefined}
          constituency={constituencyWithPropertyLinks}
        />
      </ToastProvider>,
    );

    expect(
      await screen.findByRole('link', {
        name: 'View homes for sale on Rightmove for Aldershot',
      }),
    ).toHaveAttribute(
      'href',
      'https://www.rightmove.co.uk/property-for-sale/find.html?locationIdentifier=REGION%5E22',
    );
    expect(
      screen.getByRole('link', {
        name: 'View homes for sale on Zoopla for Aldershot',
      }),
    ).toHaveAttribute(
      'href',
      'https://www.zoopla.co.uk/for-sale/property/aldershot/?q=Aldershot%2C%20Hampshire&search_source=for-sale',
    );
    expect(
      screen.getByRole('link', {
        name: 'View homes for sale on OnTheMarket for Aldershot',
      }),
    ).toHaveAttribute(
      'href',
      'https://www.onthemarket.com/for-sale/property/aldershot/',
    );
  });
});
