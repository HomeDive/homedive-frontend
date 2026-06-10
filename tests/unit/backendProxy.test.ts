import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const sign = vi.fn();

vi.mock('@aws-sdk/credential-provider-node', () => ({
  defaultProvider: vi.fn(() => vi.fn()),
}));

vi.mock('@smithy/signature-v4', () => ({
  SignatureV4: vi.fn().mockImplementation(() => ({
    sign,
  })),
}));

describe('backendFetch', () => {
  beforeEach(() => {
    vi.resetModules();
    vi.stubGlobal('fetch', vi.fn());
    sign.mockReset();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('does not sign non-Lambda backend requests', async () => {
    const fetchSpy = vi.mocked(fetch);
    fetchSpy.mockResolvedValue(new Response('{}'));
    const { backendFetch } = await import('@/lib/backendProxy');

    await backendFetch('http://backend:8000/search', {
      method: 'POST',
      headers: { authorization: 'Bearer token' },
      body: '{}',
    });

    expect(sign).not.toHaveBeenCalled();
    expect(fetchSpy).toHaveBeenCalledWith('http://backend:8000/search', {
      method: 'POST',
      headers: { authorization: 'Bearer token' },
      body: '{}',
    });
  });

  it('signs Lambda Function URL requests', async () => {
    const fetchSpy = vi.mocked(fetch);
    fetchSpy.mockResolvedValue(new Response('{}'));
    sign.mockResolvedValue({
      headers: {
        authorization: 'AWS4-HMAC-SHA256 signed',
        'x-amz-date': '20260610T000000Z',
      },
    });
    const { backendFetch } = await import('@/lib/backendProxy');

    await backendFetch('https://abc123.lambda-url.us-east-1.on.aws/search', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-forwarded-for': '203.0.113.10',
        'x-homedive-anonymous-guest-id': 'guest-id',
      },
      body: '{}',
    });

    expect(sign).toHaveBeenCalledOnce();
    expect(sign).toHaveBeenCalledWith(
      expect.objectContaining({
        headers: {
          host: 'abc123.lambda-url.us-east-1.on.aws',
          'content-type': 'application/json',
          'x-homedive-anonymous-guest-id': 'guest-id',
        },
      }),
    );
    expect(fetchSpy).toHaveBeenCalledWith(
      'https://abc123.lambda-url.us-east-1.on.aws/search',
      expect.objectContaining({
        method: 'POST',
        headers: {
          authorization: 'AWS4-HMAC-SHA256 signed',
          'x-amz-date': '20260610T000000Z',
        },
        body: '{}',
      }),
    );
  });
});
