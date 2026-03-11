import { logger } from '@/lib/logger';

const PROXY_HEADERS = [
  'cache-control',
  'content-type',
  'etag',
  'expires',
  'last-modified',
  'vary',
];

export const dynamic = 'force-dynamic';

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
  const joinedPath = path.join('/');
  const upstreamUrl = `${baseUrl.replace(/\/$/, '')}/${joinedPath}${requestUrl.search}`;

  try {
    const res = await fetch(upstreamUrl, {
      method: 'GET',
      cache: 'no-store',
      headers: {
        ...(req.headers.get('if-none-match') && {
          'if-none-match': req.headers.get('if-none-match') as string,
        }),
        ...(req.headers.get('if-modified-since') && {
          'if-modified-since': req.headers.get('if-modified-since') as string,
        }),
      },
    });

    const headers = new Headers();
    for (const header of PROXY_HEADERS) {
      const value = res.headers.get(header);
      if (value) {
        headers.set(header, value);
      }
    }

    return new Response(res.body, {
      status: res.status,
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
