import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  clearExtractInFlight,
  clearPendingSearchQuery,
  getExtractCache,
  getExtractInFlight,
  getIntroAnimationSeen,
  getPendingSearchQuery,
  getSearchResult,
  setExtractCache,
  setExtractInFlight,
  setIntroAnimationSeen,
  setPendingSearchQuery,
  setSearchResult,
} from '@/lib/cache';

describe('cache', () => {
  beforeEach(() => {
    if (
      typeof sessionStorage !== 'undefined' &&
      typeof sessionStorage.clear === 'function'
    ) {
      sessionStorage.clear();
    }
    if (
      typeof localStorage !== 'undefined' &&
      typeof localStorage.clear === 'function'
    ) {
      localStorage.clear();
    }
    clearExtractInFlight();
  });

  it('stores and retrieves session keys', () => {
    setSearchResult('abc', { userQuery: 'query' });
    expect(JSON.parse(getSearchResult('abc') as string).userQuery).toBe(
      'query',
    );
    setPendingSearchQuery('hello');
    expect(getPendingSearchQuery()).toBe('hello');
    clearPendingSearchQuery();
    expect(getPendingSearchQuery()).toBeNull();
  });

  it('stores in-memory extract cache and in-flight promise', async () => {
    setExtractCache('q', { x: 1 });
    expect(getExtractCache()).toEqual({
      query: 'q',
      extractedFeatures: { x: 1 },
    });
    const promise = Promise.resolve({ extractedFeatures: { y: 2 } });
    setExtractInFlight('q', promise);
    expect(getExtractInFlight()?.query).toBe('q');
    await expect(getExtractInFlight()?.promise).resolves.toEqual({
      extractedFeatures: { y: 2 },
    });
  });

  it('handles missing window for intro flag calls', () => {
    const originalWindow = globalThis.window;
    vi.stubGlobal('window', undefined);
    expect(getIntroAnimationSeen()).toBe(false);
    expect(() => setIntroAnimationSeen()).not.toThrow();
    vi.unstubAllGlobals();
    vi.stubGlobal('window', originalWindow);
  });
});
