import {
  getExtractCache,
  setExtractCache,
  getExtractInFlight,
  setExtractInFlight,
  clearExtractInFlight,
  setSearchResult,
} from '@/lib/cache';
import { normaliseSearchQuery } from '@/lib/searchQuery';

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

export function fetchExtractFeatures(
  query: string,
): Promise<{ extractedFeatures: Record<string, unknown> }> {
  const normalisedQuery = normaliseSearchQuery(query);
  if (!normalisedQuery) {
    throw new Error('Query is empty');
  }

  return fetch('/api/extract-features', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ userQuery: normalisedQuery }),
  }).then(async (response) => {
    const payload = await getResponsePayload(response);

    if (!response.ok) {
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

  const response = await fetch('/api/search', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ userQuery: normalisedQuery, extractedFeatures }),
  });

  if (!response.ok) throw new Error(`Search failed: ${response.status}`);

  const data = await response.json();

  if (
    data.error ||
    !data.searchId ||
    !data.results ||
    data.results.length === 0 ||
    !data.resultsSummary
  ) {
    throw new Error('Invalid search response');
  }

  const hasInvalidResults = data.results.some(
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
