import { describe, expect, it } from 'vitest';
import {
  buildEmailVerificationRedirectUrl,
  buildOAuthCallbackRedirectUrl,
  buildPasswordResetRedirectUrl,
} from '@/lib/auth';

describe('auth redirect helpers', () => {
  it('normalises loopback verification redirects to localhost', () => {
    expect(buildEmailVerificationRedirectUrl('http://0.0.0.0:3000')).toBe(
      'http://localhost:3000/auth/confirm',
    );
  });

  it('normalises loopback password reset redirects to localhost', () => {
    expect(buildPasswordResetRedirectUrl('http://0.0.0.0:3000')).toBe(
      'http://localhost:3000/reset-password',
    );
  });

  it('normalises loopback OAuth callback redirects to localhost', () => {
    expect(buildOAuthCallbackRedirectUrl('http://0.0.0.0:3000')).toBe(
      'http://localhost:3000/auth/callback',
    );
  });
});
