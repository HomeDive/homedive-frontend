import {
  getExtractCache,
  setExtractCache,
  getExtractInFlight,
  setExtractInFlight,
  clearExtractInFlight,
  setSearchResult,
} from '@/lib/cache';
import { apiFetch } from '@/lib/api';
import { normaliseSearchQuery } from '@/lib/searchQuery';
import {
  LOGIN_REQUIRED_HEADER,
  markTierALoginRequired,
  SEARCH_LIMIT_HEADER,
  SEARCH_TIER_HEADER,
  syncTierAAllowanceFromHeaders,
} from '@/lib/tierA';

export class TierALoginRequiredError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'TierALoginRequiredError';
  }
}

export function isTierALoginRequiredError(
  error: unknown,
): error is TierALoginRequiredError {
  return error instanceof TierALoginRequiredError;
}

/** Logged-in tier A/B hit search quota; client should show HomeDive+ upsell modal. */
export class HomeDivePlusOfferError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'HomeDivePlusOfferError';
  }
}

export function isHomeDivePlusOfferError(
  error: unknown,
): error is HomeDivePlusOfferError {
  return error instanceof HomeDivePlusOfferError;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

async function getResponsePayload(
  response: Response,
): Promise<Record<string, unknown> | null> {
  const payload = (await response.json().catch(() => null)) as unknown;
  return isRecord(payload) ? payload : null;
}

function getResponseErrorMessage(
  response: Response,
  payload: Record<string, unknown> | null,
  fallback: string,
): string {
  const error =
    typeof payload?.error === 'string'
      ? payload.error
      : typeof payload?.detail === 'string'
        ? payload.detail
        : typeof payload?.message === 'string'
          ? payload.message
          : null;

  if (error && error.trim()) {
    return error;
  }

  return `${fallback}: ${response.status}`;
}

function maybeThrowTierALoginRequired(
  response: Response,
  payload: Record<string, unknown> | null,
  fallback: string,
): void {
  if (response.headers.get(LOGIN_REQUIRED_HEADER) !== '1') {
    return;
  }

  const parsedSearchLimit = Number.parseInt(
    response.headers.get(SEARCH_LIMIT_HEADER) ?? '',
    10,
  );
  markTierALoginRequired(
    Number.isFinite(parsedSearchLimit) ? parsedSearchLimit : null,
  );
  throw new TierALoginRequiredError(
    getResponseErrorMessage(response, payload, fallback),
  );
}

/** Tier A (logged-in) or tier B at search limit: backend returns 403 + tier header, no login-required. */
function maybeThrowHomeDivePlusOffer(
  response: Response,
  payload: Record<string, unknown> | null,
  fallback: string,
): void {
  if (response.status !== 403) {
    return;
  }
  const tier = response.headers.get(SEARCH_TIER_HEADER);
  if (tier !== 'tier_a' && tier !== 'tier_b') {
    return;
  }
  throw new HomeDivePlusOfferError(
    getResponseErrorMessage(response, payload, fallback),
  );
}

export function fetchExtractFeatures(
  query: string,
): Promise<{ extractedFeatures: Record<string, unknown> }> {
  const normalisedQuery = normaliseSearchQuery(query);
  if (!normalisedQuery) {
    throw new Error('Query is empty');
  }

  return apiFetch('/api/extract-features', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ userQuery: normalisedQuery }),
  }).then(async (response) => {
    const payload = await getResponsePayload(response);
    syncTierAAllowanceFromHeaders(response.headers);

    if (!response.ok) {
      maybeThrowTierALoginRequired(
        response,
        payload,
        'Extract features failed',
      );
      maybeThrowHomeDivePlusOffer(response, payload, 'Extract features failed');
      throw new Error(
        getResponseErrorMessage(response, payload, 'Extract features failed'),
      );
    }

    if (!isRecord(payload?.extractedFeatures)) {
      throw new Error('Extract features returned an invalid response');
    }

    return {
      extractedFeatures: payload.extractedFeatures,
    };
  });
}

export async function getExtractedFeaturesForQuery(
  query: string,
): Promise<Record<string, unknown>> {
  const normalisedQuery = normaliseSearchQuery(query);
  if (!normalisedQuery) return {};

  const cached = getExtractCache();
  if (cached && cached.query === normalisedQuery)
    return cached.extractedFeatures;

  const inFlight = getExtractInFlight();
  if (inFlight && inFlight.query === normalisedQuery) {
    const { extractedFeatures } = await inFlight.promise;
    return extractedFeatures;
  }

  const promise = fetchExtractFeatures(normalisedQuery);
  setExtractInFlight(normalisedQuery, promise);
  try {
    const result = await promise;
    setExtractCache(normalisedQuery, result.extractedFeatures);
    return result.extractedFeatures;
  } finally {
    clearExtractInFlight();
  }
}

export type SearchRequestResult = {
  searchId: string;
  resultsSummary: string;
  results: Array<{
    constituencyCode: string;
    sampleFeatures: Array<{
      featureKey: string;
      raw: number | null;
      bucket: string;
      homediveScore?: number | null;
    }>;
  }>;
};

export async function executeSearchRequest(
  query: string,
  extractedFeatures: Record<string, unknown>,
): Promise<SearchRequestResult> {
  const normalisedQuery = normaliseSearchQuery(query);
  if (!normalisedQuery) throw new Error('Query is empty');

  const response = await apiFetch('/api/search', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ userQuery: normalisedQuery, extractedFeatures }),
  });
  const payload = await getResponsePayload(response);
  syncTierAAllowanceFromHeaders(response.headers);

  if (!response.ok) {
    maybeThrowTierALoginRequired(response, payload, 'Search failed');
    maybeThrowHomeDivePlusOffer(response, payload, 'Search failed');
    throw new Error(
      getResponseErrorMessage(response, payload, 'Search failed'),
    );
  }

  const data = payload;
  const results = Array.isArray(data?.results) ? data.results : null;

  if (
    !data ||
    data.error ||
    !data.searchId ||
    !results ||
    results.length === 0 ||
    !data.resultsSummary
  ) {
    throw new Error('Invalid search response');
  }

  const hasInvalidResults = results.some(
    (result: any) =>
      !result.constituencyCode ||
      !result.sampleFeatures ||
      !Array.isArray(result.sampleFeatures) ||
      result.sampleFeatures.length === 0,
  );
  if (hasInvalidResults) throw new Error('Invalid result format');

  return data as SearchRequestResult;
}

export function cacheSearchResult(
  data: SearchRequestResult,
  userQuery: string,
): void {
  setSearchResult(data.searchId, { ...data, userQuery });
}
