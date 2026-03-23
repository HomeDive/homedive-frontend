import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

export async function GET(request: NextRequest) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get('code');
  const appOrigin =
    process.env.NODE_ENV === 'development'
      ? 'http://localhost:3000'
      : 'https://homedive.co';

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
          cookiesToSet: { name: string; value: string; options?: object }[],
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
