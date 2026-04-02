import { beforeEach, describe, expect, it } from 'vitest';

import {
  getTierAAllowanceState,
  isTierALoginRequired,
  LOGIN_REQUIRED_HEADER,
  markTierALoginRequired,
  SEARCH_LIMIT_HEADER,
  SEARCH_REMAINING_HEADER,
  SEARCH_TIER_HEADER,
  syncTierAAllowanceFromHeaders,
} from '@/lib/tierA';

describe('tierA', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('stores the latest tier a allowance from response headers', () => {
    const headers = new Headers({
      [SEARCH_TIER_HEADER]: 'tier_a',
      [SEARCH_LIMIT_HEADER]: '5',
      [SEARCH_REMAINING_HEADER]: '4',
    });

    syncTierAAllowanceFromHeaders(headers);

    expect(getTierAAllowanceState()).toMatchObject({
      searchLimit: 5,
      searchRemaining: 4,
      loginRequired: false,
    });
    expect(isTierALoginRequired()).toBe(false);
  });

  it('marks login as required once tier a is exhausted', () => {
    markTierALoginRequired(5);

    expect(isTierALoginRequired()).toBe(true);
    expect(getTierAAllowanceState()).toMatchObject({
      searchLimit: 5,
      searchRemaining: 0,
      loginRequired: true,
    });

    const headers = new Headers({
      [SEARCH_TIER_HEADER]: 'tier_a',
      [SEARCH_LIMIT_HEADER]: '5',
      [SEARCH_REMAINING_HEADER]: '0',
      [LOGIN_REQUIRED_HEADER]: '1',
    });

    syncTierAAllowanceFromHeaders(headers);

    expect(isTierALoginRequired()).toBe(true);
  });
});
