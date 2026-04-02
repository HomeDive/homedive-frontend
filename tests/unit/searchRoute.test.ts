import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const errorSpy = vi.fn();
const getSession = vi.fn();
const generatedGuestId = '11111111-1111-1111-1111-111111111111';

vi.mock('@/lib/logger', () => ({
  logger: {
    info: vi.fn(),
    warn: vi.fn(),
    error: errorSpy,
    debug: vi.fn(),
  },
}));

vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn(async () => ({
    auth: {
      getSession,
    },
  })),
}));

describe('search route', () => {
  beforeEach(() => {
    vi.resetModules();
    vi.stubEnv('API_BASE_URL', 'http://backend:8000');
    vi.stubGlobal('fetch', vi.fn());
    vi.stubGlobal('crypto', {
      randomUUID: vi.fn(() => generatedGuestId),
    });
    getSession.mockReset();
    errorSpy.mockClear();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it('issues a guest cookie, forwards the guest id upstream and copies tier a headers back to the client', async () => {
    getSession.mockResolvedValue({ data: { session: null } });
    const fetchSpy = vi.mocked(fetch);
    fetchSpy.mockResolvedValue(
      new Response(
        JSON.stringify({
          searchId: 'search-1',
          resultsSummary: 'Summary',
          results: [
            {
              constituencyCode: 'E14001334',
              sampleFeatures: [
                {
                  featureKey: 'distance_from_airport_km',
                  raw: 1.2,
                  bucket: 'Great',
                },
              ],
            },
          ],
          extractedFeatures: ['distance_from_airport_km'],
        }),
        {
          status: 200,
          headers: {
            'content-type': 'application/json',
            'x-homedive-user-tier': 'tier_a',
            'x-homedive-search-limit': '5',
            'x-homedive-search-remaining': '4',
          },
        },
      ),
    );

    const { POST } = await import('@/app/api/search/route');
    const request = new Request('http://localhost:3000/api/search', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-forwarded-for': '198.51.100.23',
        'user-agent': 'vitest-browser',
        'accept-language': 'en-GB',
      },
      body: JSON.stringify({
        userQuery: 'near airport',
        extractedFeatures: {
          extracted_features: ['distance_from_airport_km'],
        },
      }),
    });

    const response = await POST(request);

    expect(fetchSpy).toHaveBeenCalledWith(
      'http://backend:8000/search',
      expect.objectContaining({
        method: 'POST',
        headers: expect.objectContaining({
          'content-type': 'application/json',
          'x-homedive-guest-id': generatedGuestId,
          'x-forwarded-for': '198.51.100.23',
          'user-agent': 'vitest-browser',
          'accept-language': 'en-GB',
        }),
      }),
    );
    expect(response.headers.get('x-homedive-user-tier')).toBe('tier_a');
    expect(response.headers.get('x-homedive-search-limit')).toBe('5');
    expect(response.headers.get('x-homedive-search-remaining')).toBe('4');
    expect(response.headers.get('set-cookie')).toContain(
      `hd_tier_a_guest=${generatedGuestId}`,
    );
  });
});
