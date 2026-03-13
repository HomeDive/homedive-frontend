import {
  getExtractCache,
  setExtractCache,
  getExtractInFlight,
  setExtractInFlight,
  clearExtractInFlight,
  setSearchResult,
} from '@/lib/cache';

export function fetchExtractFeatures(
  query: string,
): Promise<{ extractedFeatures: Record<string, unknown> }> {
  return fetch('/api/extract-features', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ userQuery: query }),
  })
    .then((res) => res.json())
    .then((data: { extractedFeatures?: Record<string, unknown> }) => ({
      extractedFeatures: data.extractedFeatures ?? {},
    }));
}

export async function getExtractedFeaturesForQuery(
  query: string,
): Promise<Record<string, unknown>> {
  const trimmed = query.trim();
  if (!trimmed) return {};

  const cached = getExtractCache();
  if (cached && cached.query === trimmed) return cached.extractedFeatures;

  const inFlight = getExtractInFlight();
  if (inFlight && inFlight.query === trimmed) {
    const { extractedFeatures } = await inFlight.promise;
    return extractedFeatures;
  }

  const promise = fetchExtractFeatures(trimmed);
  setExtractInFlight(trimmed, promise);
  const result = await promise;
  setExtractCache(trimmed, result.extractedFeatures);
  clearExtractInFlight();
  return result.extractedFeatures;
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
  const trimmed = query.trim();
  if (!trimmed) throw new Error('Query is empty');

  const response = await fetch('/api/search', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ userQuery: trimmed, extractedFeatures }),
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
