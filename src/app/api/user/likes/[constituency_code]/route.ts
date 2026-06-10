import { backendFetch } from '@/lib/backendProxy';
import { logger } from '@/lib/logger';
import { createClient } from '@/lib/supabase/server';

async function proxyLikes(
  constituencyCode: string,
  method: 'PUT' | 'DELETE',
): Promise<Response> {
  const baseUrl = process.env.API_BASE_URL;
  if (!baseUrl) {
    logger.error('User likes mutation API route missing API_BASE_URL', {
      constituencyCode,
      method,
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
    const upstreamUrl = `${baseUrl.replace(/\/$/, '')}/user/likes/${constituencyCode}`;

    const res = await backendFetch(upstreamUrl, {
      method,
      headers: {
        ...(session?.access_token && {
          authorization: `Bearer ${session.access_token}`,
        }),
      },
    });

    if (!res.ok) {
      logger.error('User likes mutation upstream request failed', {
        status: res.status,
        constituencyCode,
        method,
        upstreamUrl,
      });
    }

    const text = await res.text();
    return new Response(res.status === 204 ? null : text, {
      status: res.status,
      headers: {
        'content-type': res.headers.get('content-type') ?? 'application/json',
      },
    });
  } catch (error) {
    logger.error('User likes mutation API proxy failed', {
      constituencyCode,
      method,
      error,
    });
    return new Response(JSON.stringify({ error: 'User likes proxy failed' }), {
      status: 500,
      headers: { 'content-type': 'application/json' },
    });
  }
}

export async function PUT(
  _req: Request,
  { params }: { params: Promise<{ constituency_code: string }> },
) {
  const { constituency_code } = await params;
  return proxyLikes(constituency_code, 'PUT');
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ constituency_code: string }> },
) {
  const { constituency_code } = await params;
  return proxyLikes(constituency_code, 'DELETE');
}
