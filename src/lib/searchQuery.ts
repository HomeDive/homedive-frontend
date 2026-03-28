import { SEARCH_QUERY_MAX_LENGTH } from './constants';

export const SEARCH_QUERY_TOO_LONG_ERROR = `Search queries must be ${SEARCH_QUERY_MAX_LENGTH} characters or fewer.`;

export function clampSearchQuery(query: string): string {
  return query.slice(0, SEARCH_QUERY_MAX_LENGTH);
}

export function isSearchQueryTooLong(query: string): boolean {
  return query.length > SEARCH_QUERY_MAX_LENGTH;
}

export function canSubmitSearchQuery(query: string): boolean {
  return query.trim() !== '' && !isSearchQueryTooLong(query);
}

export function normaliseSearchQuery(query: string): string {
  const trimmed = query.trim();
  if (!trimmed) return '';
  if (trimmed.length > SEARCH_QUERY_MAX_LENGTH) {
    throw new Error(SEARCH_QUERY_TOO_LONG_ERROR);
  }
  return trimmed;
}
