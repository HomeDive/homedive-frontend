import { getMockMetadata } from '@/app/api/search/mock';
import { backendFetch } from '@/lib/backendProxy';
import { logger } from '@/lib/logger';
import { createClient } from '@/lib/supabase/server';

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ constituency_code: string }> },
) {
  const { constituency_code } = await params;

  if (process.env.ENABLE_MOCK_SEARCH === 'true') {
    const mock = getMockMetadata(constituency_code);
    if (mock) {
      return new Response(JSON.stringify(mock), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    }
    return new Response(
      JSON.stringify({
        error: 'Mock metadata not available for this constituency',
      }),
      { status: 404, headers: { 'content-type': 'application/json' } },
    );
  }

  const baseUrl = process.env.API_BASE_URL;
  if (!baseUrl) {
    logger.error('Metadata API route missing API_BASE_URL', {
      constituency_code,
    });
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
    const upstreamUrl = `${baseUrl.replace(/\/$/, '')}/metadata/${constituency_code}`;

    const res = await backendFetch(upstreamUrl, {
      method: 'GET',
      headers: {
        ...(session?.access_token && {
          authorization: `Bearer ${session.access_token}`,
        }),
      },
      next: { revalidate: 3600 },
    });

    if (!res.ok) {
      logger.error('Metadata upstream request failed', {
        status: res.status,
        constituency_code,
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
    logger.error('Metadata API proxy failed', { constituency_code, error });
    return new Response(JSON.stringify({ error: 'Metadata proxy failed' }), {
      status: 500,
      headers: { 'content-type': 'application/json' },
    });
  }
}
