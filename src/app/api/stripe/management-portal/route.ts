import { backendFetch } from '@/lib/backendProxy';
import { logger } from '@/lib/logger';
import { createClient } from '@/lib/supabase/server';

const STRIPE_MANAGEMENT_PORTAL_BACKEND_PATH = '/stripe/management-portal';

export async function POST() {
  const baseUrl = process.env.API_BASE_URL;
  if (!baseUrl) {
    logger.error('Stripe management portal API route missing API_BASE_URL');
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

    const upstreamUrl = `${baseUrl.replace(/\/$/, '')}${STRIPE_MANAGEMENT_PORTAL_BACKEND_PATH}`;
    const response = await backendFetch(upstreamUrl, {
      method: 'POST',
      headers: {
        authorization: `Bearer ${session.access_token}`,
        'content-type': 'application/json',
      },
      body: '{}',
      cache: 'no-store',
    });

    const text = await response.text();
    return new Response(text, {
      status: response.status,
      headers: {
        'content-type':
          response.headers.get('content-type') ?? 'application/json',
      },
    });
  } catch (error) {
    logger.error('Stripe management portal API proxy failed', error);
    return new Response(
      JSON.stringify({ error: 'Stripe management portal proxy failed' }),
      {
        status: 500,
        headers: { 'content-type': 'application/json' },
      },
    );
  }
}
