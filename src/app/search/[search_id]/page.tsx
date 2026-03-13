'use client';

import { useParams, useRouter } from 'next/navigation';
import { useEffect, useRef, useState, useMemo, useCallback } from 'react';
import { SearchLoadingOverlay } from '@/components/ui/SearchLoadingOverlay';
import ConstituencyModal from '@/components/ui/ConstituencyModal';
import ConstituencyListItem from '@/components/ui/ConstituencyListItem';
import Map from '@/components/ui/Map';
import { CONSTITUENCY_BLURBS } from '@/data/constituencies';
import { useExtractFeatures } from '@/hooks/useExtractFeatures';
import {
  getNextActiveConstituencyCode,
  isEditableEventTarget,
} from '@/lib/resultNavigation';
import { delay, getRequiredLoadingTimelineMs } from '@/lib/searchLoading';
import { logger } from '@/lib/logger';
import { processSearchResults } from '../../../lib/utils';
import {
  executeSearchRequest,
  cacheSearchResult,
} from '../../../lib/searchFlow';
import {
  getSearchResult,
  setSearchLoadingImages,
  setSearchResult,
} from '../../../lib/cache';
import { getRandomShuffleImages } from '../../../lib/utils';
import { useToast } from '../../../contexts/ToastContext';

export default function SearchResults() {
  const params = useParams();
  const router = useRouter();
  const searchId = params.search_id as string;
  const { showErrorToast } = useToast();

  const [isLoading, setIsLoading] = useState(true);
  const [isPreparingSearch, setIsPreparingSearch] = useState(false);
  const [isSearchLoading, setIsSearchLoading] = useState(false);
  const [shuffleImages, setShuffleImages] = useState<string[]>([]);
  const [loadingExtractedFeatures, setLoadingExtractedFeatures] =
    useState<Record<string, unknown> | null>(null);
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [resultsSummary, setResultsSummary] = useState('');
  const [selectedConstituency, setSelectedConstituency] = useState<any>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [activeConstituencyCode, setActiveConstituencyCode] = useState<
    string | undefined
  >(undefined);
  const [showTopFade, setShowTopFade] = useState(false);
  const [showBottomFade, setShowBottomFade] = useState(true);
  const [searchInputValue, setSearchInputValue] = useState('');
  const listItemRefs = useRef(new globalThis.Map<string, HTMLDivElement>());
  const listContainerRef = useRef<HTMLDivElement>(null);
  const resultsLayoutRef = useRef<HTMLDivElement>(null);

  const searchInputValueRef = useRef('');

  useEffect(() => {
    searchInputValueRef.current = searchInputValue;
  }, [searchInputValue]);

  const { getExtractedFeaturesForQuery, scheduleDebouncedExtract } =
    useExtractFeatures(3000, searchInputValueRef);

  // Shared helper to validate and apply search data
  const applySearchData = (data: any) => {
    // Validate data structure
    if (
      data.error ||
      !data.results ||
      data.results.length === 0 ||
      !data.resultsSummary
    ) {
      logger.warn('Invalid search data');
      showErrorToast('Search data is unavailable. Please run a new search.');
      const url = new URL('/', window.location.origin);
      url.searchParams.set('error', 'expired');
      router.replace(url.toString());
      return false;
    }

    // Validate new format: each result should have constituencyCode and sampleFeatures
    const hasInvalidResults = data.results.some(
      (result: any) =>
        !result.constituencyCode ||
        !result.sampleFeatures ||
        !Array.isArray(result.sampleFeatures) ||
        result.sampleFeatures.length === 0,
    );
    if (hasInvalidResults) {
      logger.warn('Invalid search result format');
      showErrorToast('Search data is unavailable. Please run a new search.');
      const url = new URL('/', window.location.origin);
      url.searchParams.set('error', 'expired');
      router.replace(url.toString());
      return false;
    }

    // Set state with results and the query that produced them
    const processedData = processSearchResults(data);
    setSearchResults(processedData.results);
    setResultsSummary(processedData.resultsSummary);
    if (typeof data.userQuery === 'string') setSearchInputValue(data.userQuery);
    setIsLoading(false);
    return true;
  };

  const redirectToError = () => {
    const url = new URL('/', window.location.origin);
    url.searchParams.set('error', 'expired');
    router.replace(url.toString());
  };

  const performSearch = useCallback(
    async (
      query: string,
      extractedFeatures: Record<string, unknown>,
      loadingImages: string[],
      loadingStartedAtMs: number,
    ) => {
      const trimmed = query.trim();
      if (!trimmed) return;

      setIsSearchLoading(true);

      try {
        const requiredTimelineMs =
          getRequiredLoadingTimelineMs(extractedFeatures);
        const elapsedMs = Date.now() - loadingStartedAtMs;
        const remainingTimelineMs = Math.max(0, requiredTimelineMs - elapsedMs);
        const [data] = await Promise.all([
          executeSearchRequest(trimmed, extractedFeatures),
          delay(remainingTimelineMs),
        ]);
        setSearchLoadingImages(data.searchId, loadingImages);
        cacheSearchResult(data, trimmed);
        window.location.href = `/search/${data.searchId}`;
      } catch (error) {
        logger.error('Search failed', error);
        setIsSearchLoading(false);
        showErrorToast('Search failed. Please try again.');
        redirectToError();
      }
    },
    [showErrorToast],
  );

  // Load search results from sessionStorage or API when component mounts
  useEffect(() => {
    if (!searchId) {
      router.replace('/');
      return;
    }

    setIsLoading(true);

    const loadSearchResults = async () => {
      const cachedData = getSearchResult(searchId);

      if (cachedData) {
        try {
          const data = JSON.parse(cachedData);
          applySearchData(data);
        } catch (error) {
          logger.warn('Error parsing cached search data', error);
          showErrorToast(
            'Cached search data is invalid. Please run a new search.',
          );
          redirectToError();
        }
        return;
      }

      try {
        const res = await fetch(`/api/search/${searchId}`, {
          credentials: 'include',
        });

        if (!res.ok) {
          redirectToError();
          return;
        }

        const data = await res.json();

        if (applySearchData(data)) {
          setSearchResult(searchId, {
            ...data,
            userQuery: data.userQuery ?? '',
          });
        }
      } catch (error) {
        logger.error('Error fetching search data', error);
        showErrorToast('Unable to load this search. Please try again.');
        redirectToError();
      }
    };

    loadSearchResults();
  }, [searchId, router, showErrorToast]);

  // Scroll detection for list container fades
  useEffect(() => {
    const container = listContainerRef.current;
    if (!container) return;

    const handleListScroll = () => {
      const { scrollTop, scrollHeight, clientHeight } = container;

      // Show top fade if scrolled down from top
      setShowTopFade(scrollTop > 10);

      // Show bottom fade if not at bottom (with 10px threshold)
      setShowBottomFade(scrollTop + clientHeight < scrollHeight - 10);
    };

    container.addEventListener('scroll', handleListScroll);
    handleListScroll(); // Check initial state

    return () => {
      container.removeEventListener('scroll', handleListScroll);
    };
  }, [searchResults]);

  // Scroll to constituency in list - memoized to prevent map re-renders
  const scrollToConstituency = useCallback((constituencyCode: string) => {
    const itemElement = listItemRefs.current.get(constituencyCode);
    const container = listContainerRef.current;

    if (itemElement && container) {
      const containerRect = container.getBoundingClientRect();
      const itemRect = itemElement.getBoundingClientRect();
      const scrollTop = container.scrollTop;
      const itemTop = itemRect.top - containerRect.top + scrollTop;

      // Scroll to center the item in the viewport
      const itemHeight = itemRect.height;
      const containerHeight = container.clientHeight;
      const targetScroll = itemTop - containerHeight / 2 + itemHeight / 2;

      container.scrollTo({
        top: Math.max(0, targetScroll),
        behavior: 'smooth',
      });
    }
  }, []);

  const scrollResultsLayoutIntoView = useCallback(() => {
    resultsLayoutRef.current?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    });
  }, []);

  const activateConstituency = useCallback(
    (constituencyCode: string) => {
      setActiveConstituencyCode(constituencyCode);
      scrollToConstituency(constituencyCode);
    },
    [scrollToConstituency],
  );

  // Memoize resultConstituencyCodes to prevent unnecessary map re-renders
  const resultConstituencyCodes = useMemo(() => {
    return searchResults.map((r) => r.constituency_code).filter(Boolean);
  }, [searchResults]);

  useEffect(() => {
    if (searchResults.length === 0) {
      setActiveConstituencyCode(undefined);
      return;
    }

    if (
      activeConstituencyCode &&
      searchResults.some(
        (result) => result.constituency_code === activeConstituencyCode,
      )
    ) {
      return;
    }

    setActiveConstituencyCode(undefined);
  }, [searchResults, activeConstituencyCode]);

  useEffect(() => {
    if (isLoading || isModalOpen || searchResults.length === 0) {
      return;
    }

    const handleResultsArrowNavigation = (event: KeyboardEvent) => {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') {
        return;
      }

      if (isEditableEventTarget(event.target)) {
        return;
      }

      event.preventDefault();
      scrollResultsLayoutIntoView();

      const nextConstituencyCode = getNextActiveConstituencyCode(
        searchResults.map((result) => result.constituency_code).filter(Boolean),
        activeConstituencyCode,
        event.key === 'ArrowRight' ? 'next' : 'previous',
      );

      if (!nextConstituencyCode) {
        return;
      }

      activateConstituency(nextConstituencyCode);
    };

    window.addEventListener('keydown', handleResultsArrowNavigation);

    return () => {
      window.removeEventListener('keydown', handleResultsArrowNavigation);
    };
  }, [
    activateConstituency,
    activeConstituencyCode,
    isLoading,
    isModalOpen,
    scrollResultsLayoutIntoView,
    searchResults,
  ]);

  const handleSubmitSearch = useCallback(async () => {
    const query = searchInputValue.trim();
    if (!query || isPreparingSearch || isLoading || isSearchLoading) return;
    const loadingStartedAtMs = Date.now();
    const loadingImages = getRandomShuffleImages();
    setShuffleImages(loadingImages);
    setLoadingExtractedFeatures(null);
    setIsPreparingSearch(true);
    try {
      const extractedFeatures = await getExtractedFeaturesForQuery(query);
      setLoadingExtractedFeatures(extractedFeatures);
      setIsPreparingSearch(false);
      await performSearch(
        query,
        extractedFeatures,
        loadingImages,
        loadingStartedAtMs,
      );
    } catch {
      setIsPreparingSearch(false);
      setIsSearchLoading(false);
      redirectToError();
    }
  }, [
    searchInputValue,
    isPreparingSearch,
    isLoading,
    isSearchLoading,
    getExtractedFeaturesForQuery,
    performSearch,
  ]);

  const handleSearchInputChange = useCallback(
    (e: React.ChangeEvent<HTMLTextAreaElement>) => {
      setSearchInputValue(e.target.value);
      scheduleDebouncedExtract();
    },
    [scheduleDebouncedExtract],
  );

  const handleClearSearch = useCallback(() => {
    setSearchInputValue('');
  }, []);

  const handleSearchKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
        e.preventDefault();
        if (searchInputValue.trim()) handleSubmitSearch();
      }
    },
    [searchInputValue, handleSubmitSearch],
  );

  if (!searchId) return null;

  return (
    <>
      <SearchLoadingOverlay
        isActive={isPreparingSearch || isSearchLoading}
        shuffleImages={shuffleImages}
        extractedFeatures={loadingExtractedFeatures}
        className="loading-state"
      />

      {/* Results */}
      {!isLoading && (
        <div className="search-results-content">
          <div className="container is-1400">
            <div className="results-top-row">
              {resultsSummary && (
                <div className="results-summary-div">
                  <div className="results-div-icon">
                    <svg
                      width="24"
                      height="24"
                      viewBox="0 0 24 24"
                      fill="none"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <path
                        d="M10.8673 22.0231C11.5204 22.5773 12.4786 22.5773 13.1317 22.0231L20.3817 15.8716C20.7736 15.5391 20.9995 15.0511 20.9995 14.5372L20.9995 4.75018C20.9995 3.78369 20.216 3.00018 19.2495 3.00018H15.7495C14.783 3.00018 13.9995 3.78369 13.9995 4.75018V8.74102C13.9995 8.87909 13.8876 8.99102 13.7495 8.99102L10.2495 8.99102C10.1114 8.99102 9.99951 8.87909 9.99951 8.74102V4.75018C9.99951 3.78369 9.21601 3.00018 8.24951 3.00018L4.74951 3.00018C3.78301 3.00018 2.99951 3.78368 2.99951 4.75018L2.99951 14.5372C2.99951 15.0511 3.22542 15.5391 3.6173 15.8716L10.8673 22.0231Z"
                        fill="#24A890"
                      />
                    </svg>
                  </div>
                  <div className="label-medium neutral-950">
                    HomeDive Summary
                  </div>
                  <div className="results-summary body-small">
                    {resultsSummary}
                  </div>
                </div>
              )}
            </div>
            <div className="results-layout" ref={resultsLayoutRef}>
              <div className="results-map-container">
                <Map
                  height="100%"
                  selectedConstituencyCode={activeConstituencyCode}
                  resultConstituencyCodes={resultConstituencyCodes}
                  onConstituencyClick={(constituencyCode) => {
                    scrollResultsLayoutIntoView();
                    activateConstituency(constituencyCode);
                  }}
                />
                {/* Colour Key */}
                <div className="colour-key">
                  <div className="colour-code-flex">
                    <div className="colour-code-dot outstanding"></div>
                    <div className="colour-code-label label-medium">
                      Outstanding
                    </div>
                  </div>
                  <div className="colour-code-flex">
                    <div className="colour-code-dot great"></div>
                    <div className="colour-code-label label-medium">Great</div>
                  </div>
                  <div className="colour-code-flex">
                    <div className="colour-code-dot good"></div>
                    <div className="colour-code-label label-medium">Good</div>
                  </div>
                  <div className="colour-code-flex">
                    <div className="colour-code-dot average"></div>
                    <div className="colour-code-label label-medium">
                      Average
                    </div>
                  </div>
                  <div className="colour-code-flex">
                    <div className="colour-code-dot poor"></div>
                    <div className="colour-code-label label-medium">Poor</div>
                  </div>
                </div>
              </div>
              <div className="results-list-wrapper">
                <div
                  className={`results-div-fade-top ${showTopFade ? 'visible' : ''}`}
                ></div>
                <div className="results-list-container" ref={listContainerRef}>
                  {searchResults.map((result, index) => {
                    const handleCardClick = () => {
                      setActiveConstituencyCode(result.constituency_code);
                      setSelectedConstituency(result);
                      setIsModalOpen(true);
                    };

                    return (
                      <div
                        key={result.constituency_code || index}
                        ref={(el) => {
                          if (result.constituency_code && el) {
                            listItemRefs.current.set(
                              result.constituency_code,
                              el,
                            );
                          } else {
                            listItemRefs.current.delete(
                              result.constituency_code || '',
                            );
                          }
                        }}
                      >
                        <ConstituencyListItem
                          result={result}
                          blurb={CONSTITUENCY_BLURBS[result.constituency_code]}
                          isSelected={
                            activeConstituencyCode === result.constituency_code
                          }
                          onCardClick={handleCardClick}
                        />
                      </div>
                    );
                  })}
                </div>
                <div
                  className={`results-div-fade ${showBottomFade ? 'visible' : ''}`}
                ></div>
              </div>
            </div>
            <div className="results-search-wrap">
              <div className="search-wrapper">
                <div className="search-container">
                  <textarea
                    className="search-input"
                    rows={4}
                    value={searchInputValue}
                    onChange={handleSearchInputChange}
                    onKeyDown={handleSearchKeyDown}
                    placeholder="Search again..."
                  />
                  <div className="search-bottom">
                    <div
                      className="clear-search-button body-x-small"
                      onClick={handleClearSearch}
                    >
                      Clear Search
                    </div>
                    <div
                      className={`submit-search-button ${
                        searchInputValue.trim() ? 'active' : ''
                      } ${isPreparingSearch || isSearchLoading ? 'loading' : ''}`}
                      onClick={
                        isPreparingSearch || isSearchLoading
                          ? undefined
                          : handleSubmitSearch
                      }
                      aria-busy={isPreparingSearch || isSearchLoading}
                    >
                      <span className="submit-search-button-icon">
                        <svg
                          width="16"
                          height="16"
                          viewBox="0 0 16 16"
                          fill="none"
                          xmlns="http://www.w3.org/2000/svg"
                          aria-hidden
                        >
                          <path
                            d="M4 6.66663L7.99999 2.66663M7.99999 2.66663L12 6.66663M7.99999 2.66663V13.3333"
                            stroke="white"
                            strokeWidth="1.33333"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      <ConstituencyModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setSelectedConstituency(null);
        }}
        constituency={selectedConstituency}
      />
    </>
  );
}
