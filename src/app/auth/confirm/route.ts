import type { EmailOtpType } from '@supabase/supabase-js';
import { NextRequest, NextResponse } from 'next/server';
import { normaliseAuthRedirectOrigin } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';

const DEFAULT_REDIRECT_PATH = '/';
const FAILED_REDIRECT_PATH = '/?openLogin=1';

function normaliseNextPath(nextPath: string | null) {
  if (!nextPath || !nextPath.startsWith('/')) {
    return DEFAULT_REDIRECT_PATH;
  }

  return nextPath;
}

export async function GET(request: NextRequest) {
  const requestUrl = new URL(request.url);
  const origin = normaliseAuthRedirectOrigin(requestUrl.origin);
  const nextPath = normaliseNextPath(requestUrl.searchParams.get('next'));
  const code = requestUrl.searchParams.get('code');
  const tokenHash = requestUrl.searchParams.get('token_hash');
  const type = requestUrl.searchParams.get('type') as EmailOtpType | null;

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error) {
      return NextResponse.redirect(new URL(nextPath, origin));
    }
  }

  if (tokenHash && type) {
    const supabase = await createClient();
    const { error } = await supabase.auth.verifyOtp({
      type,
      token_hash: tokenHash,
    });

    if (!error) {
      return NextResponse.redirect(new URL(nextPath, origin));
    }
  }

  return NextResponse.redirect(new URL(FAILED_REDIRECT_PATH, origin));
}
