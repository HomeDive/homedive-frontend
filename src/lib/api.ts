'use client';

import { createClient } from '@/lib/supabase/client';
import { readOptionalStringEnv } from '@/lib/requiredEnv';

const apiBaseUrl = readOptionalStringEnv(
  'NEXT_PUBLIC_API_BASE_URL',
  process.env.NEXT_PUBLIC_API_BASE_URL,
);

function mergeHeaders(
  headers: HeadersInit | undefined,
  accessToken: string | null,
): Headers {
  const merged = new Headers(headers);
  if (accessToken && !merged.has('authorization')) {
    merged.set('authorization', `Bearer ${accessToken}`);
  }
  return merged;
}

export async function apiFetch(
  path: string,
  init: RequestInit = {},
): Promise<Response> {
  if (!path.startsWith('/api/')) {
    throw new Error(`API path must start with /api/: ${path}`);
  }

  const supabase = createClient();
  const {
    data: { session },
  } = await supabase.auth.getSession();

  const url = apiBaseUrl ? `${apiBaseUrl.replace(/\/$/, '')}${path}` : path;

  return fetch(url, {
    ...init,
    headers: mergeHeaders(init.headers, session?.access_token ?? null),
    credentials: 'include',
  });
}
