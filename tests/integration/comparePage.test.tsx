import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import Compare from '@/app/compare/page';
import { ToastProvider } from '@/contexts/ToastContext';
import { ToastManager } from '@/components/ui/ToastManager';

describe('Compare page integration', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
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
      expect(fetchMock).toHaveBeenCalledWith('/api/metadata/E14001086');
    });

    expect(
      await screen.findByText('Compare metadata request failed'),
    ).toBeInTheDocument();
  });
});
