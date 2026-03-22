export const PASSWORD_RESET_PATH = '/reset-password';

export const SIGNUP_PASSWORD_PATTERN =
  '(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[^A-Za-z0-9]).{8,}';

export const SIGNUP_PASSWORD_REGEX = new RegExp(`^${SIGNUP_PASSWORD_PATTERN}$`);

export const SIGNUP_PASSWORD_REQUIREMENTS =
  'Password must be at least 8 characters and include lowercase and uppercase letters, a digit and a symbol.';

export function buildPasswordResetRedirectUrl(
  origin: string = window.location.origin,
) {
  return new URL(PASSWORD_RESET_PATH, origin).toString();
}
