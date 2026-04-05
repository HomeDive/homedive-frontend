import { beforeEach, describe, expect, it, vi } from 'vitest';

import { executeSearchRequest, HomeDivePlusOfferError } from '@/lib/searchFlow';
import { SEARCH_TIER_HEADER } from '@/lib/tierA';

describe('searchFlow paywall (tier A/B quota)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('throws HomeDivePlusOfferError when search returns 403 with tier_b', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        return new Response(JSON.stringify({ detail: 'limit reached' }), {
          status: 403,
          headers: {
            'content-type': 'application/json',
            [SEARCH_TIER_HEADER]: 'tier_b',
          },
        });
      }),
    );

    await expect(
      executeSearchRequest('near parks', { extracted_features: [] }),
    ).rejects.toBeInstanceOf(HomeDivePlusOfferError);
  });

  it('throws HomeDivePlusOfferError when search returns 403 with tier_a (logged-in quota)', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        return new Response(JSON.stringify({ detail: 'upgrade' }), {
          status: 403,
          headers: {
            'content-type': 'application/json',
            [SEARCH_TIER_HEADER]: 'tier_a',
          },
        });
      }),
    );

    await expect(
      executeSearchRequest('q', { extracted_features: [] }),
    ).rejects.toThrow(HomeDivePlusOfferError);
  });
});
