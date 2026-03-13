import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import ConstituencyModal from '@/components/ui/ConstituencyModal';
import { ToastProvider } from '@/contexts/ToastContext';
import { ToastManager } from '@/components/ui/ToastManager';

vi.mock('@/components/ui/ConstituencySaveButton', () => ({
  default: ({ result }: { result: { displayName: string } }) => (
    <button type="button">Save {result.displayName}</button>
  ),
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
      name: 'air_quality%',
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
  });

  it('loads metadata and renders value', async () => {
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
    expect(
      screen.getByRole('link', {
        name: 'Open methodology for Nearest Airport',
      }),
    ).toHaveAttribute('href', '/methodology#feature-distance-from-airport-km');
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

  it('shows homedive score for scored features', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        return {
          ok: true,
          json: async () => ({
            metadata: {
              constituency_code: 'E14001334',
              'air_quality%': {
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
