export const ANONYMOUS_GUEST_ID_HEADER = 'x-homedive-guest-id';
export const SEARCH_TIER_HEADER = 'x-homedive-user-tier';
export const SEARCH_LIMIT_HEADER = 'x-homedive-search-limit';
export const SEARCH_REMAINING_HEADER = 'x-homedive-search-remaining';
export const LOGIN_REQUIRED_HEADER = 'x-homedive-login-required';
export const TIER_A_GUEST_COOKIE_NAME = 'hd_tier_a_guest';

const TIER_A_ALLOWANCE_STORAGE_KEY = 'hd_tier_a_allowance';

export type TierAAllowanceState = {
  searchLimit: number | null;
  searchRemaining: number | null;
  loginRequired: boolean;
  updatedAt: string | null;
};

function canUseLocalStorage(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.localStorage !== 'undefined' &&
    typeof window.localStorage.getItem === 'function'
  );
}

function readTierAAllowanceState(): TierAAllowanceState | null {
  if (!canUseLocalStorage()) {
    return null;
  }

  const raw = window.localStorage.getItem(TIER_A_ALLOWANCE_STORAGE_KEY);
  if (!raw) {
    return null;
  }

  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') {
      return null;
    }

    return {
      searchLimit:
        typeof parsed.searchLimit === 'number' &&
        Number.isFinite(parsed.searchLimit)
          ? parsed.searchLimit
          : null,
      searchRemaining:
        typeof parsed.searchRemaining === 'number' &&
        Number.isFinite(parsed.searchRemaining)
          ? parsed.searchRemaining
          : null,
      loginRequired: parsed.loginRequired === true,
      updatedAt:
        typeof parsed.updatedAt === 'string' && parsed.updatedAt.trim()
          ? parsed.updatedAt
          : null,
    };
  } catch {
    return null;
  }
}

function writeTierAAllowanceState(nextState: TierAAllowanceState): void {
  if (!canUseLocalStorage()) {
    return;
  }

  window.localStorage.setItem(
    TIER_A_ALLOWANCE_STORAGE_KEY,
    JSON.stringify(nextState),
  );
}

type HeaderReader = Pick<Headers, 'get'>;

function parseHeaderNumber(
  headers: HeaderReader,
  headerName: string,
): number | null {
  const rawValue = headers.get(headerName);
  if (rawValue === null) {
    return null;
  }

  const parsedValue = Number.parseInt(rawValue, 10);
  return Number.isFinite(parsedValue) ? parsedValue : null;
}

export function getTierAAllowanceState(): TierAAllowanceState | null {
  return readTierAAllowanceState();
}

export function isTierALoginRequired(): boolean {
  const allowanceState = readTierAAllowanceState();
  return allowanceState?.loginRequired === true;
}

export function markTierALoginRequired(searchLimit?: number | null): void {
  const currentAllowanceState = readTierAAllowanceState();
  writeTierAAllowanceState({
    searchLimit: searchLimit ?? currentAllowanceState?.searchLimit ?? null,
    searchRemaining: 0,
    loginRequired: true,
    updatedAt: new Date().toISOString(),
  });
}

export function syncTierAAllowanceFromHeaders(
  headers?: HeaderReader | null,
): void {
  if (!headers || typeof headers.get !== 'function') {
    return;
  }

  const tier = headers.get(SEARCH_TIER_HEADER);
  const loginRequired = headers.get(LOGIN_REQUIRED_HEADER) === '1';

  if (tier !== 'tier_a' && !loginRequired) {
    return;
  }

  const currentAllowanceState = readTierAAllowanceState();
  const searchLimit = parseHeaderNumber(headers, SEARCH_LIMIT_HEADER);
  const searchRemaining = parseHeaderNumber(headers, SEARCH_REMAINING_HEADER);

  writeTierAAllowanceState({
    searchLimit: searchLimit ?? currentAllowanceState?.searchLimit ?? null,
    searchRemaining:
      searchRemaining ?? currentAllowanceState?.searchRemaining ?? null,
    loginRequired:
      loginRequired ||
      currentAllowanceState?.loginRequired === true ||
      searchRemaining === 0,
    updatedAt: new Date().toISOString(),
  });
}
