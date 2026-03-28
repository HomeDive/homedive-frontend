'use client';

import { useCallback, useEffect, useRef } from 'react';
import {
  fetchExtractFeatures,
  getExtractedFeaturesForQuery,
} from '@/lib/searchFlow';
import { normaliseSearchQuery } from '@/lib/searchQuery';
import {
  setExtractCache,
  setExtractInFlight,
  clearExtractInFlight,
} from '@/lib/cache';

const DEFAULT_DEBOUNCE_MS = 3000;

type QueryRef = { current: string };

export function useExtractFeatures(
  debounceMs: number = DEFAULT_DEBOUNCE_MS,
  queryRef?: QueryRef,
): {
  getExtractedFeaturesForQuery: (
    query: string,
  ) => Promise<Record<string, unknown>>;
  scheduleDebouncedExtract: () => void;
  queryRef: QueryRef;
} {
  const internalQueryRef = useRef('');
  const currentQueryRef = queryRef ?? internalQueryRef;
  const extractDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (extractDebounceRef.current) clearTimeout(extractDebounceRef.current);
    };
  }, []);

  const scheduleDebouncedExtract = useCallback(() => {
    if (extractDebounceRef.current) clearTimeout(extractDebounceRef.current);
    extractDebounceRef.current = setTimeout(() => {
      extractDebounceRef.current = null;
      let query = '';
      try {
        query = normaliseSearchQuery(currentQueryRef.current ?? '');
      } catch {
        return;
      }
      if (!query) return;

      const promise = fetchExtractFeatures(query);
      setExtractInFlight(query, promise);
      promise
        .then(({ extractedFeatures }) => {
          setExtractCache(query, extractedFeatures);
          clearExtractInFlight();
        })
        .catch(() => {
          clearExtractInFlight();
        });
    }, debounceMs);
  }, [debounceMs, currentQueryRef]);

  return {
    getExtractedFeaturesForQuery,
    scheduleDebouncedExtract,
    queryRef: currentQueryRef,
  };
}
