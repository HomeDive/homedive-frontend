import { logger } from '@/lib/logger';
import { createClient } from '@/lib/supabase/server';

export async function POST(req: Request) {
  const baseUrl = process.env.LLM_BASE_URL;
  if (!baseUrl) {
    logger.error('Summary API route missing LLM_BASE_URL');
    return new Response(JSON.stringify({ error: 'LLM_BASE_URL is not set' }), {
      status: 500,
      headers: { 'content-type': 'application/json' },
    });
  }
  try {
    const supabase = await createClient();
    const {
      data: { session },
    } = await supabase.auth.getSession();
    const upstreamUrl = `${baseUrl.replace(/\/$/, '')}/summary`;
    const body = await req.text();

    const res = await fetch(upstreamUrl, {
      method: 'POST',
      headers: {
        'content-type': req.headers.get('content-type') ?? 'application/json',
        ...(session?.access_token && {
          authorization: `Bearer ${session.access_token}`,
        }),
      },
      body,
    });

    if (!res.ok) {
      logger.error('Summary upstream POST failed', {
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
    logger.error('Summary API POST proxy failed', error);
    return new Response(JSON.stringify({ error: 'Summary proxy failed' }), {
      status: 500,
      headers: { 'content-type': 'application/json' },
    });
  }
}

export async function GET(req: Request) {
  const baseUrl = process.env.LLM_BASE_URL;
  if (!baseUrl) {
    logger.error('Summary GET API route missing LLM_BASE_URL');
    return new Response(JSON.stringify({ error: 'LLM_BASE_URL is not set' }), {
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
    const upstreamUrl = `${baseUrl.replace(/\/$/, '')}/summary${url.search}`;

    const res = await fetch(upstreamUrl, {
      method: 'GET',
      headers: {
        ...(session?.access_token && {
          authorization: `Bearer ${session.access_token}`,
        }),
      },
    });
    if (!res.ok) {
      logger.error('Summary upstream GET failed', {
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
    logger.error('Summary API GET proxy failed', error);
    return new Response(JSON.stringify({ error: 'Summary proxy failed' }), {
      status: 500,
      headers: { 'content-type': 'application/json' },
    });
  }
}
