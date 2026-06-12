'use client';

import type { EmailOtpType } from '@supabase/supabase-js';
import { useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';

const DEFAULT_REDIRECT_PATH = '/';
const FAILED_REDIRECT_PATH = '/?openLogin=1';

function normaliseNextPath(nextPath: string | null) {
  if (!nextPath || !nextPath.startsWith('/')) {
    return DEFAULT_REDIRECT_PATH;
  }

  return nextPath;
}

export default function AuthConfirmPage() {
  useEffect(() => {
    const confirmAuth = async () => {
      const requestUrl = new URL(window.location.href);
      const nextPath = normaliseNextPath(requestUrl.searchParams.get('next'));
      const code = requestUrl.searchParams.get('code');
      const tokenHash = requestUrl.searchParams.get('token_hash');
      const type = requestUrl.searchParams.get('type') as EmailOtpType | null;
      const supabase = createClient();

      if (code) {
        const { error } = await supabase.auth.exchangeCodeForSession(code);
        if (!error) {
          window.location.replace(nextPath);
          return;
        }
      }

      if (tokenHash && type) {
        const { error } = await supabase.auth.verifyOtp({
          type,
          token_hash: tokenHash,
        });

        if (!error) {
          window.location.replace(nextPath);
          return;
        }
      }

      window.location.replace(FAILED_REDIRECT_PATH);
    };

    void confirmAuth();
  }, []);

  return null;
}
