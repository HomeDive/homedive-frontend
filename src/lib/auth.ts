export const AUTH_CALLBACK_PATH = '/auth/callback';
export const AUTH_CONFIRM_PATH = '/auth/confirm';
export const PASSWORD_RESET_PATH = '/reset-password';

export const SIGNUP_PASSWORD_PATTERN =
  '(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[^A-Za-z0-9]).{8,}';

export const SIGNUP_PASSWORD_REGEX = new RegExp(`^${SIGNUP_PASSWORD_PATTERN}$`);

export const SIGNUP_PASSWORD_REQUIREMENTS =
  'Password must be at least 8 characters and include lowercase and uppercase letters, a digit and a symbol.';

const LOOPBACK_HOSTNAMES = new Set(['0.0.0.0', '127.0.0.1', '::1', '[::1]']);

function normaliseAuthRedirectPath(path: string) {
  return path.startsWith('/') ? path : '/';
}

export function resolveOrigin(request: {
  url: string;
  headers: { get(name: string): string | null };
}) {
  const forwardedHost = request.headers.get('x-forwarded-host');
  const forwardedProto = request.headers.get('x-forwarded-proto') ?? 'https';

  if (forwardedHost) {
    return `${forwardedProto}://${forwardedHost}`;
  }

  return normaliseAuthRedirectOrigin(new URL(request.url).origin);
}

export function normaliseAuthRedirectOrigin(origin: string) {
  const redirectOrigin = new URL(origin);

  if (LOOPBACK_HOSTNAMES.has(redirectOrigin.hostname)) {
    redirectOrigin.hostname = 'localhost';
  }

  return redirectOrigin.origin;
}

function buildAuthRedirectUrl(
  path: string,
  origin: string = window.location.origin,
) {
  return new URL(path, normaliseAuthRedirectOrigin(origin)).toString();
}

export function buildPasswordResetRedirectUrl(
  origin: string = window.location.origin,
) {
  return buildAuthRedirectUrl(PASSWORD_RESET_PATH, origin);
}

export function buildOAuthCallbackRedirectUrl(
  origin: string = window.location.origin,
) {
  return buildAuthRedirectUrl(AUTH_CALLBACK_PATH, origin);
}

export function buildEmailVerificationRedirectUrl(
  origin: string = window.location.origin,
) {
  return buildAuthRedirectUrl(
    normaliseAuthRedirectPath(AUTH_CONFIRM_PATH),
    origin,
  );
}
