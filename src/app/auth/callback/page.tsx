'use client';

import { useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';

function redirectWithError(message: string) {
  const url = new URL('/', window.location.origin);
  url.searchParams.set('error', message);
  window.location.replace(url.toString());
}

export default function AuthCallbackPage() {
  useEffect(() => {
    const exchangeCode = async () => {
      const url = new URL(window.location.href);
      const code = url.searchParams.get('code');

      if (!code) {
        redirectWithError('oauth_missing_code');
        return;
      }

      const supabase = createClient();
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      if (error) {
        redirectWithError(error.message);
        return;
      }

      window.location.replace('/');
    };

    void exchangeCode();
  }, []);

  return null;
}
