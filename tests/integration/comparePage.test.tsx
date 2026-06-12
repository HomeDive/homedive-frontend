import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import Compare from '@/app/compare/page';
import { ToastProvider } from '@/contexts/ToastContext';
import { ToastManager } from '@/components/ui/ToastManager';

describe('Compare page integration', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('shows HomeDive scores for score-based features and raw values for raw-value features', async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);

      if (url.endsWith('/api/metadata/E14001086')) {
        return {
          ok: true,
          json: async () => ({
            metadata: {
              air_quality: {
                raw: 55,
                bucket: 'Good',
                homediveScore: 64,
              },
              distance_from_airport_km: {
                raw: 2.5,
                bucket: null,
                homediveScore: null,
              },
            },
          }),
        } as Response;
      }

      if (url.endsWith('/api/metadata/E14001310')) {
        return {
          ok: true,
          json: async () => ({
            metadata: {
              air_quality: {
                raw: 24,
                bucket: 'Average',
                homediveScore: 28,
              },
              distance_from_airport_km: {
                raw: 8.2,
                bucket: null,
                homediveScore: null,
              },
            },
          }),
        } as Response;
      }

      throw new Error(`Unexpected fetch: ${url}`);
    });

    vi.stubGlobal('fetch', fetchMock);

    render(
      <ToastProvider>
        <ToastManager />
        <Compare />
      </ToastProvider>,
    );

    fireEvent.change(
      screen.getAllByPlaceholderText('Start typing constituency here...')[0],
      {
        target: { value: 'Bethnal' },
      },
    );

    fireEvent.click(await screen.findByText('Bethnal Green and Stepney'));

    fireEvent.change(
      screen.getAllByPlaceholderText('Start typing constituency here...')[1],
      {
        target: { value: 'Kensington' },
      },
    );

    fireEvent.click(await screen.findByText('Kensington and Bayswater'));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        'http://localhost:8000/api/metadata/E14001086',
        expect.objectContaining({
          credentials: 'include',
          headers: expect.any(Headers),
        }),
      );
      expect(fetchMock).toHaveBeenCalledWith(
        'http://localhost:8000/api/metadata/E14001310',
        expect.objectContaining({
          credentials: 'include',
          headers: expect.any(Headers),
        }),
      );
    });

    expect(await screen.findByText('64')).toBeInTheDocument();
    expect(screen.getByText('28')).toBeInTheDocument();
    expect(screen.getByText('2.5 km')).toBeInTheDocument();
    expect(screen.getByText('8.2 km')).toBeInTheDocument();
    expect(screen.queryByText('55.0')).not.toBeInTheDocument();
    expect(screen.queryByText('24.0')).not.toBeInTheDocument();

    const cleanAirLinks = screen.getAllByRole('link', {
      name: 'Open methodology for Clean Air',
    });
    expect(cleanAirLinks).toHaveLength(2);
    expect(cleanAirLinks[0]).toHaveAttribute(
      'href',
      '/methodology#feature-air-quality',
    );
  });

  it('shows a generic error toast when constituency metadata cannot be loaded', async () => {
    const fetchMock = vi.fn(async () => {
      return {
        ok: false,
        status: 503,
        json: async () => ({}),
      } as Response;
    });

    vi.stubGlobal('fetch', fetchMock);

    render(
      <ToastProvider>
        <ToastManager />
        <Compare />
      </ToastProvider>,
    );

    fireEvent.change(
      screen.getAllByPlaceholderText('Start typing constituency here...')[0],
      {
        target: { value: 'Bethnal' },
      },
    );

    fireEvent.click(await screen.findByText('Bethnal Green and Stepney'));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        'http://localhost:8000/api/metadata/E14001086',
        expect.objectContaining({
          credentials: 'include',
          headers: expect.any(Headers),
        }),
      );
    });

    expect(
      await screen.findByText('Compare metadata request failed'),
    ).toBeInTheDocument();
  });
});
