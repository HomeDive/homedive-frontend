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

describe('User profile delete route', () => {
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

    const { DELETE } = await import('@/app/api/user/profile/route');
    const response = await DELETE();

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ error: 'Authentication required' });
  });

  it('proxies authenticated delete requests to the backend', async () => {
    getSession.mockResolvedValue({
      data: { session: { access_token: 'token-123' } },
    });
    const fetchSpy = vi.mocked(fetch);
    fetchSpy.mockResolvedValue(
      new Response(null, {
        status: 204,
      }),
    );

    const { DELETE } = await import('@/app/api/user/profile/route');
    const response = await DELETE();

    expect(fetchSpy).toHaveBeenCalledWith(
      'http://backend:8000/user/profile',
      expect.objectContaining({
        method: 'DELETE',
        cache: 'no-store',
        headers: {
          authorization: 'Bearer token-123',
        },
      }),
    );
    expect(response.status).toBe(204);
  });
});
