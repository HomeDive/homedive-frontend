import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const errorSpy = vi.fn();
const getSession = vi.fn();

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

describe('Stripe management portal route', () => {
  beforeEach(() => {
    vi.resetModules();
    vi.stubEnv('API_BASE_URL', 'http://backend:8000');
    vi.stubGlobal('fetch', vi.fn());
    getSession.mockReset();
    errorSpy.mockClear();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it('returns 401 when no Supabase session is available', async () => {
    getSession.mockResolvedValue({ data: { session: null } });

    const { POST } = await import('@/app/api/stripe/management-portal/route');
    const response = await POST();

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ error: 'Authentication required' });
  });

  it('proxies authenticated management portal requests to the backend', async () => {
    getSession.mockResolvedValue({
      data: { session: { access_token: 'token-123' } },
    });
    const fetchSpy = vi.mocked(fetch);
    fetchSpy.mockResolvedValue(
      new Response(
        JSON.stringify({ url: 'https://billing.stripe.test/session/manage' }),
        {
          status: 200,
          headers: { 'content-type': 'application/json' },
        },
      ),
    );

    const { POST } = await import('@/app/api/stripe/management-portal/route');
    const response = await POST();

    expect(fetchSpy).toHaveBeenCalledWith(
      'http://backend:8000/stripe/management-portal',
      expect.objectContaining({
        method: 'POST',
        cache: 'no-store',
        headers: {
          authorization: 'Bearer token-123',
          'content-type': 'application/json',
        },
        body: '{}',
      }),
    );
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      url: 'https://billing.stripe.test/session/manage',
    });
  });
});
