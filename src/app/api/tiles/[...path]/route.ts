import { logger } from '@/lib/logger';

export async function GET(
  req: Request,
  { params }: { params: Promise<{ path: string[] }> },
) {
  const { path } = await params;
  const baseUrl = process.env.TILESERVER_INTERNAL_BASE_URL;

  if (!baseUrl) {
    logger.error('Tiles API route missing TILESERVER_INTERNAL_BASE_URL');
    return new Response(
      JSON.stringify({ error: 'TILESERVER_INTERNAL_BASE_URL is not set' }),
      {
        status: 500,
        headers: { 'content-type': 'application/json' },
      },
    );
  }

  if (!path.length) {
    return new Response(JSON.stringify({ error: 'Tile path is required' }), {
      status: 400,
      headers: { 'content-type': 'application/json' },
    });
  }

  const requestUrl = new URL(req.url);
  const upstreamUrl = `${baseUrl.replace(/\/$/, '')}/${path.join('/')}${requestUrl.search}`;
  logger.info('Tiles API request start', {
    path: path.join('/'),
    upstreamUrl,
  });

  try {
    const res = await fetch(upstreamUrl, {
      method: 'GET',
      headers: {
        // Request identity encoding so response bytes are deterministic.
        'accept-encoding': 'identity',
      },
      cache: 'no-store',
    });

    logger.info('Tiles API upstream response', {
      upstreamUrl,
      status: res.status,
      contentType: res.headers.get('content-type'),
      contentEncoding: res.headers.get('content-encoding'),
      contentLength: res.headers.get('content-length'),
    });

    if (!res.ok) {
      logger.warn('Tiles API upstream non-OK response', {
        upstreamUrl,
        status: res.status,
      });
      return new Response(JSON.stringify({ error: 'Tiles upstream failed' }), {
        status: res.status,
        headers: { 'content-type': 'application/json' },
      });
    }

    const body = await res.arrayBuffer();
    logger.info('Tiles API body buffered', {
      upstreamUrl,
      byteLength: body.byteLength,
    });

    const headers = new Headers();
    const contentType =
      res.headers.get('content-type') ?? 'application/x-protobuf';
    headers.set('content-type', contentType);

    const cacheControl = res.headers.get('cache-control');
    if (cacheControl) headers.set('cache-control', cacheControl);
    else headers.set('cache-control', 'no-cache');

    return new Response(body, {
      status: 200,
      headers,
    });
  } catch (error) {
    logger.error('Tiles API proxy failed', { upstreamUrl, error });
    return new Response(JSON.stringify({ error: 'Tiles proxy failed' }), {
      status: 502,
      headers: { 'content-type': 'application/json' },
    });
  }
}
