import { getMockSearchResponse } from './mock';
import { createClient } from '@/lib/supabase/server';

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
    return new Response(JSON.stringify({ error: 'API_BASE_URL is not set' }), {
      status: 500,
      headers: { 'content-type': 'application/json' },
    });
  }

  const supabase = await createClient();
  const {
    data: { session },
  } = await supabase.auth.getSession();
  const upstreamUrl = `${baseUrl.replace(/\/$/, '')}/search`;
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

  const text = await res.text();
  return new Response(text, {
    status: res.status,
    headers: {
      'content-type': res.headers.get('content-type') ?? 'application/json',
    },
  });
}

export async function GET(req: Request) {
  // Optional GET passthrough for quick testing: forwards query string
  const baseUrl = process.env.API_BASE_URL;
  if (!baseUrl) {
    return new Response(JSON.stringify({ error: 'API_BASE_URL is not set' }), {
      status: 500,
      headers: { 'content-type': 'application/json' },
    });
  }

  const supabase = await createClient();
  const {
    data: { session },
  } = await supabase.auth.getSession();
  const url = new URL(req.url);
  const upstreamUrl = `${baseUrl.replace(/\/$/, '')}/search${url.search}`;

  const res = await fetch(upstreamUrl, {
    method: 'GET',
    headers: {
      ...(session?.access_token && {
        authorization: `Bearer ${session.access_token}`,
      }),
    },
  });
  const text = await res.text();
  return new Response(text, {
    status: res.status,
    headers: {
      'content-type': res.headers.get('content-type') ?? 'application/json',
    },
  });
}
