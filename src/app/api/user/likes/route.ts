import { backendFetch } from '@/lib/backendProxy';
import { logger } from '@/lib/logger';
import { createClient } from '@/lib/supabase/server';

export async function GET() {
  const baseUrl = process.env.API_BASE_URL;
  if (!baseUrl) {
    logger.error('User likes API route missing API_BASE_URL');
    return new Response(JSON.stringify({ error: 'API_BASE_URL is not set' }), {
      status: 500,
      headers: { 'content-type': 'application/json' },
    });
  }
  try {
    const supabase = await createClient();
    const {
      data: { session },
    } = await supabase.auth.getSession();
    const upstreamUrl = `${baseUrl.replace(/\/$/, '')}/user/likes`;

    const res = await backendFetch(upstreamUrl, {
      method: 'GET',
      headers: {
        ...(session?.access_token && {
          authorization: `Bearer ${session.access_token}`,
        }),
      },
    });

    if (!res.ok) {
      logger.error('User likes upstream request failed', {
        status: res.status,
        upstreamUrl,
      });
    }

    const text = await res.text();
    return new Response(text, {
      status: res.status,
      headers: {
        'content-type': res.headers.get('content-type') ?? 'application/json',
      },
    });
  } catch (error) {
    logger.error('User likes API proxy failed', error);
    return new Response(JSON.stringify({ error: 'User likes proxy failed' }), {
      status: 500,
      headers: { 'content-type': 'application/json' },
    });
  }
}
