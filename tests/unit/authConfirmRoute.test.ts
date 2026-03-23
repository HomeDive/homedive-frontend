import { describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

const { mockCreateClient, mockExchangeCodeForSession, mockVerifyOtp } =
  vi.hoisted(() => ({
    mockCreateClient: vi.fn(),
    mockExchangeCodeForSession: vi.fn(),
    mockVerifyOtp: vi.fn(),
  }));

vi.mock('@/lib/supabase/server', () => ({
  createClient: mockCreateClient,
}));

import { GET } from '@/app/auth/confirm/route';

describe('auth confirm route', () => {
  it('normalises loopback redirects to localhost after code exchange', async () => {
    mockExchangeCodeForSession.mockResolvedValue({ error: null });
    mockVerifyOtp.mockResolvedValue({ error: null });
    mockCreateClient.mockResolvedValue({
      auth: {
        exchangeCodeForSession: mockExchangeCodeForSession,
        verifyOtp: mockVerifyOtp,
      },
    });

    const response = await GET(
      new NextRequest('http://0.0.0.0:3000/auth/confirm?code=test-code'),
    );

    expect(response.headers.get('location')).toBe('http://localhost:3000/');
  });
});
