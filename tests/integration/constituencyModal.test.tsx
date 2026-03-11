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
});
