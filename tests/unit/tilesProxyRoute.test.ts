import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const errorSpy = vi.fn();

vi.mock('@/lib/logger', () => ({
  logger: {
    info: vi.fn(),
    warn: vi.fn(),
    error: errorSpy,
    debug: vi.fn(),
  },
}));

describe('tiles proxy route', () => {
  beforeEach(() => {
    vi.resetModules();
    vi.stubEnv('TILESERVER_INTERNAL_BASE_URL', 'http://localhost:8080');
    vi.stubGlobal('fetch', vi.fn());
    errorSpy.mockClear();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it('proxies tile requests through the internal tileserver URL', async () => {
    const fetchSpy = vi.mocked(fetch);
    fetchSpy.mockResolvedValue(
      new Response('tile-data', {
        status: 200,
        headers: {
          'cache-control': 'public, max-age=60',
          'content-type': 'application/x-protobuf',
          etag: '"tile-etag"',
        },
      }),
    );

    const { GET } = await import('@/app/api/tiles/[...path]/route');
    const response = await GET(
      new Request(
        'http://localhost:3000/api/tiles/data/constituencies/1/2/3.pbf?foo=bar',
        {
          headers: {
            'if-none-match': '"browser-etag"',
          },
        },
      ),
      {
        params: Promise.resolve({
          path: ['data', 'constituencies', '1', '2', '3.pbf'],
        }),
      },
    );

    expect(fetchSpy).toHaveBeenCalledWith(
      'http://localhost:8080/data/constituencies/1/2/3.pbf?foo=bar',
      expect.objectContaining({
        method: 'GET',
        cache: 'no-store',
        headers: {
          'if-none-match': '"browser-etag"',
        },
      }),
    );
    expect(await response.text()).toBe('tile-data');
    expect(response.headers.get('content-type')).toBe('application/x-protobuf');
  });
});
