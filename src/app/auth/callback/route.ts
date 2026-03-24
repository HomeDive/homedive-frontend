import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import { normaliseAuthRedirectOrigin } from '@/lib/auth';

export async function GET(request: NextRequest) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get('code');
  const appOrigin = normaliseAuthRedirectOrigin(requestUrl.origin);

  const redirectWithError = (message: string) => {
    const url = new URL('/', appOrigin);
    url.searchParams.set('error', message);
    return NextResponse.redirect(url);
  };

  if (!code) {
    return redirectWithError('oauth_missing_code');
  }

  const response = NextResponse.redirect(new URL('/', appOrigin));

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(
          cookiesToSet: Array<{
            name: string;
            value: string;
            options?: Parameters<typeof response.cookies.set>[2];
          }>,
        ) {
          cookiesToSet.forEach(({ name, value, options }) => {
            response.cookies.set(name, value, options);
          });
        },
      },
    },
  );

  const { error } = await supabase.auth.exchangeCodeForSession(code);

  if (error) {
    return redirectWithError(error.message);
  }

  return response;
}
