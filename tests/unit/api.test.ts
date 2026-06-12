import { afterEach, describe, expect, it, vi } from 'vitest';

const getSession = vi.fn();

vi.mock('@/lib/supabase/client', () => ({
  createClient: () => ({
    auth: {
      getSession,
    },
  }),
}));

describe('apiFetch', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
    vi.resetModules();
  });

  it('adds the Supabase bearer token and includes credentials', async () => {
    getSession.mockResolvedValue({
      data: { session: { access_token: 'access-token' } },
    });
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(new Response('{}'));
    const { apiFetch } = await import('@/lib/api');

    await apiFetch('/api/user/tier', { method: 'GET' });

    expect(fetchSpy).toHaveBeenCalledWith(
      'http://localhost:8000/api/user/tier',
      {
        method: 'GET',
        headers: expect.any(Headers),
        credentials: 'include',
      },
    );
    const headers = fetchSpy.mock.calls[0]?.[1]?.headers as Headers;
    expect(headers.get('authorization')).toBe('Bearer access-token');
  });

  it('uses NEXT_PUBLIC_API_BASE_URL when configured', async () => {
    vi.stubEnv('NEXT_PUBLIC_API_BASE_URL', 'http://localhost:8000');
    getSession.mockResolvedValue({ data: { session: null } });
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(new Response('{}'));
    const { apiFetch } = await import('@/lib/api');

    await apiFetch('/api/healthz');

    expect(fetchSpy).toHaveBeenCalledWith('http://localhost:8000/api/healthz', {
      headers: expect.any(Headers),
      credentials: 'include',
    });
  });
});
