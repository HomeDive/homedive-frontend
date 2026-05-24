import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const errorSpy = vi.fn();
const s3Send = vi.fn();

vi.mock('@aws-sdk/client-s3', () => ({
  GetObjectCommand: vi.fn((input) => ({ input })),
  S3Client: vi.fn(() => ({
    send: s3Send,
  })),
}));

vi.mock('@/lib/logger', () => ({
  logger: {
    info: vi.fn(),
    warn: vi.fn(),
    error: errorSpy,
    debug: vi.fn(),
  },
}));

describe('tiles PMTiles route', () => {
  beforeEach(() => {
    vi.resetModules();
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('PMTILES_S3_BUCKET', 'homedive-data-artefacts');
    vi.stubEnv('PMTILES_S3_KEY', 'tiles/constituencies.pmtiles');
    errorSpy.mockClear();
    s3Send.mockReset();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('reads PMTiles byte ranges from S3', async () => {
    s3Send.mockResolvedValue({
      AcceptRanges: 'bytes',
      Body: {
        transformToWebStream: () =>
          new ReadableStream({
            start(controller) {
              controller.enqueue(new TextEncoder().encode('tile-data'));
              controller.close();
            },
          }),
      },
      ContentLength: 9,
      ContentRange: 'bytes 0-8/100',
    });

    const { GET } = await import('@/app/api/tiles/[...path]/route');
    const response = await GET(
      new Request('http://localhost:3000/api/tiles/constituencies.pmtiles', {
        headers: {
          range: 'bytes=0-8',
        },
      }),
      {
        params: Promise.resolve({
          path: ['constituencies.pmtiles'],
        }),
      },
    );

    expect(s3Send).toHaveBeenCalledWith({
      input: {
        Bucket: 'homedive-data-artefacts',
        Key: 'tiles/constituencies.pmtiles',
        Range: 'bytes=0-8',
      },
    });
    expect(response.status).toBe(206);
    expect(response.headers.get('accept-ranges')).toBe('bytes');
    expect(response.headers.get('content-range')).toBe('bytes 0-8/100');
    expect(response.headers.get('content-type')).toBe(
      'application/vnd.pmtiles',
    );
    expect(await response.text()).toBe('tile-data');
  });

  it('reads the full PMTiles object from S3 when no range is requested', async () => {
    s3Send.mockResolvedValue({
      AcceptRanges: 'bytes',
      Body: {
        transformToWebStream: () =>
          new ReadableStream({
            start(controller) {
              controller.enqueue(new TextEncoder().encode('full-data'));
              controller.close();
            },
          }),
      },
      ContentLength: 9,
    });

    const { GET } = await import('@/app/api/tiles/[...path]/route');
    const response = await GET(
      new Request('http://localhost:3000/api/tiles/constituencies.pmtiles'),
      {
        params: Promise.resolve({
          path: ['constituencies.pmtiles'],
        }),
      },
    );

    expect(s3Send).toHaveBeenCalledWith({
      input: {
        Bucket: 'homedive-data-artefacts',
        Key: 'tiles/constituencies.pmtiles',
      },
    });
    expect(response.status).toBe(200);
    expect(await response.text()).toBe('full-data');
  });

  it('rejects paths other than the PMTiles file', async () => {
    const { GET } = await import('@/app/api/tiles/[...path]/route');
    const response = await GET(
      new Request('http://localhost:3000/api/tiles/other.pmtiles'),
      {
        params: Promise.resolve({
          path: ['other.pmtiles'],
        }),
      },
    );

    expect(response.status).toBe(404);
    expect(s3Send).not.toHaveBeenCalled();
  });
});
