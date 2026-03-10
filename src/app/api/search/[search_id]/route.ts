import { logger } from '@/lib/logger';
import { createClient } from '@/lib/supabase/server';

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ search_id: string }> },
) {
  const { search_id } = await params;

  if (!search_id) {
    return new Response(JSON.stringify({ error: 'search_id is required' }), {
      status: 400,
      headers: { 'content-type': 'application/json' },
    });
  }

  const baseUrl = process.env.API_BASE_URL;
  if (!baseUrl) {
    logger.error('Search detail API route missing API_BASE_URL', { search_id });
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
    const upstreamUrl = `${baseUrl.replace(/\/$/, '')}/search/${search_id}`;

    const res = await fetch(upstreamUrl, {
      method: 'GET',
      headers: {
        ...(session?.access_token && {
          authorization: `Bearer ${session.access_token}`,
        }),
      },
    });

    if (!res.ok) {
      logger.error('Search detail upstream request failed', {
        status: res.status,
        search_id,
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
    logger.error('Search detail API proxy failed', { search_id, error });
    return new Response(
      JSON.stringify({ error: 'Search detail proxy failed' }),
      {
        status: 500,
        headers: { 'content-type': 'application/json' },
      },
    );
  }
}
