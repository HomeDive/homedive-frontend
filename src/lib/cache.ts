const SEARCH_RESULT_PREFIX = 'search-';
const SEARCH_LOADING_IMAGES_PREFIX = 'search-loading-images-';
const PENDING_SEARCH_QUERY_KEY = 'pending-search-query';
const INTRO_ANIMATION_SEEN_KEY = 'homedive-has-seen-animation';

export function getSearchResult(searchId: string): string | null {
  return sessionStorage.getItem(SEARCH_RESULT_PREFIX + searchId);
}

export function setSearchResult(searchId: string, data: unknown): void {
  sessionStorage.setItem(SEARCH_RESULT_PREFIX + searchId, JSON.stringify(data));
}

export function getSearchLoadingImages(searchId: string): string[] | null {
  const raw = sessionStorage.getItem(SEARCH_LOADING_IMAGES_PREFIX + searchId);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return null;
    const valid = parsed.filter(
      (value): value is string => typeof value === 'string',
    );
    return valid.length > 0 ? valid : null;
  } catch {
    return null;
  }
}

export function setSearchLoadingImages(
  searchId: string,
  images: string[],
): void {
  sessionStorage.setItem(
    SEARCH_LOADING_IMAGES_PREFIX + searchId,
    JSON.stringify(images),
  );
}

export function clearSearchLoadingImages(searchId: string): void {
  sessionStorage.removeItem(SEARCH_LOADING_IMAGES_PREFIX + searchId);
}

export function getPendingSearchQuery(): string | null {
  return sessionStorage.getItem(PENDING_SEARCH_QUERY_KEY);
}

export function setPendingSearchQuery(query: string): void {
  sessionStorage.setItem(PENDING_SEARCH_QUERY_KEY, query);
}

export function clearPendingSearchQuery(): void {
  sessionStorage.removeItem(PENDING_SEARCH_QUERY_KEY);
}

type ExtractCacheEntry = {
  query: string;
  extractedFeatures: Record<string, unknown>;
};
type ExtractInFlightEntry = {
  query: string;
  promise: Promise<{ extractedFeatures: Record<string, unknown> }>;
};

let extractCache: ExtractCacheEntry | null = null;
let extractInFlight: ExtractInFlightEntry | null = null;

export function getExtractCache(): ExtractCacheEntry | null {
  return extractCache;
}

export function setExtractCache(
  query: string,
  extractedFeatures: Record<string, unknown>,
): void {
  extractCache = { query, extractedFeatures };
}

export function getExtractInFlight(): ExtractInFlightEntry | null {
  return extractInFlight;
}

export function setExtractInFlight(
  query: string,
  promise: Promise<{ extractedFeatures: Record<string, unknown> }>,
): void {
  extractInFlight = { query, promise };
}

export function clearExtractInFlight(): void {
  extractInFlight = null;
}

export function getIntroAnimationSeen(): boolean {
  if (typeof window === 'undefined') return false;
  if (typeof localStorage === 'undefined') return false;
  if (typeof localStorage.getItem !== 'function') return false;
  return localStorage.getItem(INTRO_ANIMATION_SEEN_KEY) === 'true';
}

export function setIntroAnimationSeen(): void {
  if (typeof window === 'undefined') return;
  if (typeof localStorage === 'undefined') return;
  if (typeof localStorage.setItem !== 'function') return;
  localStorage.setItem(INTRO_ANIMATION_SEEN_KEY, 'true');
}
