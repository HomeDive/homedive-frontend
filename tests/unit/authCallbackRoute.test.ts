import { describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

const { mockCreateServerClient, mockExchangeCodeForSession } = vi.hoisted(
  () => ({
    mockCreateServerClient: vi.fn(),
    mockExchangeCodeForSession: vi.fn(),
  }),
);

vi.mock('@supabase/ssr', () => ({
  createServerClient: mockCreateServerClient,
}));

import { GET } from '@/app/auth/callback/route';

describe('auth callback route', () => {
  it('redirects back to the request origin instead of a hard-coded production domain', async () => {
    mockExchangeCodeForSession.mockResolvedValue({ error: null });
    mockCreateServerClient.mockReturnValue({
      auth: {
        exchangeCodeForSession: mockExchangeCodeForSession,
      },
    });

    const response = await GET(
      new NextRequest(
        'https://preview.homedive.co/auth/callback?code=test-code',
      ),
    );

    expect(response.headers.get('location')).toBe(
      'https://preview.homedive.co/',
    );
  });
});
