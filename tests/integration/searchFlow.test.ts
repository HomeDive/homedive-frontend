import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  cacheSearchResult,
  executeSearchRequest,
  getExtractedFeaturesForQuery,
} from '@/lib/searchFlow';
import {
  clearExtractInFlight,
  getExtractInFlight,
  getSearchResult,
  setExtractCache,
} from '@/lib/cache';
import { SEARCH_QUERY_MAX_LENGTH } from '@/lib/constants';
import { SEARCH_QUERY_TOO_LONG_ERROR } from '@/lib/searchQuery';

describe('searchFlow integration', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    sessionStorage.clear();
    setExtractCache('__reset__', {});
    clearExtractInFlight();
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
      extracted_features: [],
    });
    cacheSearchResult(data, 'query');

    const cached = getSearchResult('search-123');
    expect(cached).not.toBeNull();
    expect(JSON.parse(cached as string).userQuery).toBe('query');
  });

  it('rejects extract failures without leaving stale in-flight state', async () => {
    const fetchSpy = vi.fn(async () => {
      return new Response(JSON.stringify({ error: 'Forbidden' }), {
        status: 403,
        headers: { 'content-type': 'application/json' },
      });
    });

    vi.stubGlobal('fetch', fetchSpy);

    await expect(
      getExtractedFeaturesForQuery('forbidden area'),
    ).rejects.toThrow('Forbidden');
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    expect(getExtractInFlight()).toBeNull();
  });

  it('rejects overlong extract queries before calling the API', async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal('fetch', fetchSpy);

    await expect(
      getExtractedFeaturesForQuery('a'.repeat(SEARCH_QUERY_MAX_LENGTH + 1)),
    ).rejects.toThrow(SEARCH_QUERY_TOO_LONG_ERROR);

    expect(fetchSpy).not.toHaveBeenCalled();
    expect(getExtractInFlight()).toBeNull();
  });

  it('rejects overlong search queries before calling the API', async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal('fetch', fetchSpy);

    await expect(
      executeSearchRequest('a'.repeat(SEARCH_QUERY_MAX_LENGTH + 1), {
        extracted_features: [],
      }),
    ).rejects.toThrow(SEARCH_QUERY_TOO_LONG_ERROR);

    expect(fetchSpy).not.toHaveBeenCalled();
  });
});
