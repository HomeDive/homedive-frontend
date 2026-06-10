import { backendFetch } from '@/lib/backendProxy';
import { logger } from '@/lib/logger';
import { createClient } from '@/lib/supabase/server';

const USER_PROFILE_BACKEND_PATH = '/user/profile';

export async function DELETE() {
  const baseUrl = process.env.API_BASE_URL;
  if (!baseUrl) {
    logger.error('User profile delete API route missing API_BASE_URL');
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

    if (!session?.access_token) {
      return new Response(
        JSON.stringify({ error: 'Authentication required' }),
        {
          status: 401,
          headers: { 'content-type': 'application/json' },
        },
      );
    }

    const upstreamUrl = `${baseUrl.replace(/\/$/, '')}${USER_PROFILE_BACKEND_PATH}`;
    const response = await backendFetch(upstreamUrl, {
      method: 'DELETE',
      headers: {
        authorization: `Bearer ${session.access_token}`,
      },
      cache: 'no-store',
    });

    const text = await response.text();
    return new Response(response.status === 204 ? null : text, {
      status: response.status,
      headers: {
        'content-type':
          response.headers.get('content-type') ?? 'application/json',
      },
    });
  } catch (error) {
    logger.error('User profile delete API proxy failed', error);
    return new Response(
      JSON.stringify({ error: 'User profile delete proxy failed' }),
      {
        status: 500,
        headers: { 'content-type': 'application/json' },
      },
    );
  }
}
