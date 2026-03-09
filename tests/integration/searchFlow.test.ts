import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  cacheSearchResult,
  executeSearchRequest,
  getExtractedFeaturesForQuery,
} from '@/lib/searchFlow';
import { getSearchResult } from '@/lib/cache';

describe('searchFlow integration', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    sessionStorage.clear();
  });

  it('de-duplicates in-flight extract requests for same query', async () => {
    let calls = 0;
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        calls += 1;
        return {
          ok: true,
          json: async () => ({ extractedFeatures: { affordability: 'high' } }),
        } as Response;
      }),
    );

    const query = 'good schools';
    const [a, b] = await Promise.all([
      getExtractedFeaturesForQuery(query),
      getExtractedFeaturesForQuery(query),
    ]);

    expect(calls).toBe(1);
    expect(a).toEqual({ affordability: 'high' });
    expect(b).toEqual({ affordability: 'high' });
  });

  it('validates search response and stores cache payload', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        return {
          ok: true,
          json: async () => ({
            searchId: 'search-123',
            resultsSummary: 'summary',
            results: [
              {
                constituencyCode: 'E14001334',
                sampleFeatures: [{ featureKey: 'x', raw: 1, bucket: 'Good' }],
              },
            ],
          }),
        } as Response;
      }),
    );

    const data = await executeSearchRequest('query', {
      extracted_scaled_features: {},
    });
    cacheSearchResult(data, 'query');

    const cached = getSearchResult('search-123');
    expect(cached).not.toBeNull();
    expect(JSON.parse(cached as string).userQuery).toBe('query');
  });
});
