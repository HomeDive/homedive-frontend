import { getMockExtractFeatures } from '@/app/api/search/mock';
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
    const extractedFeatures = getMockExtractFeatures(userQuery);
    return new Response(JSON.stringify({ extractedFeatures }), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    });
  }

  const baseUrl = process.env.API_BASE_URL;
  if (!baseUrl) {
    logger.error('Extract-features API route missing API_BASE_URL');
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
    const upstreamUrl = `${baseUrl.replace(/\/$/, '')}/extract-features`;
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
      logger.error('Extract-features upstream request failed', {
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
    logger.error('Extract-features API proxy failed', error);
    return new Response(
      JSON.stringify({ error: 'Extract-features proxy failed' }),
      {
        status: 500,
        headers: { 'content-type': 'application/json' },
      },
    );
  }
}
