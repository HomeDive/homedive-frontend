import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useExtractFeatures } from '@/hooks/useExtractFeatures';
import { getExtractCache } from '@/lib/cache';

describe('useExtractFeatures', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.restoreAllMocks();
  });

  it('debounces and writes extract cache', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        return {
          ok: true,
          json: async () => ({
            extractedFeatures: { extracted_scaled_features: { schools: 0.8 } },
          }),
        } as Response;
      }),
    );

    const ref = { current: 'good schools' };
    const { result } = renderHook(() => useExtractFeatures(100, ref));

    act(() => {
      result.current.scheduleDebouncedExtract();
    });

    await act(async () => {
      vi.advanceTimersByTime(120);
      await Promise.resolve();
    });

    expect(getExtractCache()?.query).toBe('good schools');
  });
});
