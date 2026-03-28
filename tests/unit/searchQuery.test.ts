import { describe, expect, it } from 'vitest';

import { SEARCH_QUERY_MAX_LENGTH } from '@/lib/constants';
import {
  canSubmitSearchQuery,
  SEARCH_QUERY_TOO_LONG_ERROR,
  clampSearchQuery,
  isSearchQueryTooLong,
  normaliseSearchQuery,
} from '@/lib/searchQuery';

describe('searchQuery', () => {
  it('clamps overlong values to the shared frontend limit', () => {
    expect(
      clampSearchQuery('a'.repeat(SEARCH_QUERY_MAX_LENGTH + 25)),
    ).toHaveLength(SEARCH_QUERY_MAX_LENGTH);
  });

  it('normalises surrounding whitespace for valid queries', () => {
    expect(normaliseSearchQuery('  good schools nearby  ')).toBe(
      'good schools nearby',
    );
  });

  it('rejects queries over the shared frontend limit', () => {
    expect(() =>
      normaliseSearchQuery('a'.repeat(SEARCH_QUERY_MAX_LENGTH + 1)),
    ).toThrow(SEARCH_QUERY_TOO_LONG_ERROR);
  });

  it('flags overlong input as too long', () => {
    expect(isSearchQueryTooLong('a'.repeat(SEARCH_QUERY_MAX_LENGTH + 1))).toBe(
      true,
    );
  });

  it('treats overlong input as not submittable', () => {
    expect(canSubmitSearchQuery('a'.repeat(SEARCH_QUERY_MAX_LENGTH + 1))).toBe(
      false,
    );
  });
});
