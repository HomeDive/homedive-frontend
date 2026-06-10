import { getMockSearchResponse } from './mock';
import { backendFetch } from '@/lib/backendProxy';
import { logger } from '@/lib/logger';
import { createClient } from '@/lib/supabase/server';
import {
  buildTierAProxyResponse,
  buildTierAUpstreamContext,
} from '@/lib/tierAProxy';

export async function POST(req: Request) {
  const useMockData = process.env.ENABLE_MOCK_SEARCH === 'true';

  if (useMockData) {
    const body = await req.json().catch(() => ({}));
    const userQuery = typeof body?.userQuery === 'string' ? body.userQuery : '';
    const response = getMockSearchResponse(userQuery);
    await new Promise((resolve) => setTimeout(resolve, 500));
    return new Response(JSON.stringify(response), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    });
  }

  const baseUrl = process.env.API_BASE_URL;
  if (!baseUrl) {
    logger.error('Search API route missing API_BASE_URL');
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
    const upstreamUrl = `${baseUrl.replace(/\/$/, '')}/search`;
    const body = await req.text();
    const { upstreamHeaders, issuedGuestId } = buildTierAUpstreamContext(req, {
      issueGuestCookie: !session?.access_token,
    });

    const res = await backendFetch(upstreamUrl, {
      method: 'POST',
      headers: {
        'content-type': req.headers.get('content-type') ?? 'application/json',
        ...upstreamHeaders,
        ...(session?.access_token && {
          authorization: `Bearer ${session.access_token}`,
        }),
      },
      body,
    });

    if (!res.ok) {
      logger.error('Search upstream request failed', {
        status: res.status,
        upstreamUrl,
      });
    }

    const text = await res.text();
    return buildTierAProxyResponse(text, {
      status: res.status,
      upstreamHeaders: res.headers,
      defaultContentType: 'application/json',
      issuedGuestId,
    });
  } catch (error) {
    logger.error('Search API proxy failed', error);
    return new Response(JSON.stringify({ error: 'Search proxy failed' }), {
      status: 500,
      headers: { 'content-type': 'application/json' },
    });
  }
}

export async function GET(req: Request) {
  // Optional GET passthrough for quick testing: forwards query string
  const baseUrl = process.env.API_BASE_URL;
  if (!baseUrl) {
    logger.error('Search GET API route missing API_BASE_URL');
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
    const url = new URL(req.url);
    const upstreamUrl = `${baseUrl.replace(/\/$/, '')}/search${url.search}`;
    const { upstreamHeaders, issuedGuestId } = buildTierAUpstreamContext(req, {
      issueGuestCookie: !session?.access_token,
    });

    const res = await backendFetch(upstreamUrl, {
      method: 'GET',
      headers: {
        ...upstreamHeaders,
        ...(session?.access_token && {
          authorization: `Bearer ${session.access_token}`,
        }),
      },
    });
    if (!res.ok) {
      logger.error('Search GET upstream request failed', {
        status: res.status,
        upstreamUrl,
      });
    }
    const text = await res.text();
    return buildTierAProxyResponse(text, {
      status: res.status,
      upstreamHeaders: res.headers,
      defaultContentType: 'application/json',
      issuedGuestId,
    });
  } catch (error) {
    logger.error('Search GET API proxy failed', error);
    return new Response(JSON.stringify({ error: 'Search proxy failed' }), {
      status: 500,
      headers: { 'content-type': 'application/json' },
    });
  }
}
