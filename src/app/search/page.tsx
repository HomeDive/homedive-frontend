'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState, useMemo, useCallback } from 'react';
import { SearchLoadingOverlay } from '@/components/ui/SearchLoadingOverlay';
import ConstituencyModal from '@/components/ui/ConstituencyModal';
import ConstituencyListItem from '@/components/ui/ConstituencyListItem';
import Map from '@/components/ui/Map';
import { useAuth } from '@/contexts/AuthContext';
import { useHomeDivePlusModal } from '@/contexts/HomeDivePlusModalContext';
import { useLoginModal } from '@/contexts/LoginModalContext';
import { CONSTITUENCY_BLURBS } from '@/data/constituencies';
import { useExtractFeatures } from '@/hooks/useExtractFeatures';
import { SEARCH_QUERY_MAX_LENGTH } from '@/lib/constants';
import {
  getNextActiveConstituencyCode,
  isEditableEventTarget,
} from '@/lib/resultNavigation';
import { canSubmitSearchQuery } from '@/lib/searchQuery';
import { delay, getRequiredLoadingTimelineMs } from '@/lib/searchLoading';
import { logger } from '@/lib/logger';
import { processSearchResults } from '@/lib/utils';
import {
  executeSearchRequest,
  cacheSearchResult,
  isHomeDivePlusOfferError,
  isTierALoginRequiredError,
} from '@/lib/searchFlow';
import {
  getSearchResult,
  setSearchLoadingImages,
  setSearchResult,
} from '@/lib/cache';
import { getRandomShuffleImages } from '@/lib/utils';
import { useToast } from '@/contexts/ToastContext';
import { isTierALoginRequired } from '@/lib/tierA';
import { captureAnalyticsEvent } from '@/lib/analytics';
import { apiFetch } from '@/lib/api';

export default function SearchResults() {
  const pathname = usePathname();
  const router = useRouter();
  const searchId = useMemo(() => {
    const parts = pathname.split('/').filter(Boolean);
    return parts[0] === 'search' ? parts[1] : undefined;
  }, [pathname]);
  const { showErrorToast } = useToast();
  const { user, loading: isAuthLoading } = useAuth();
  const { openLogin } = useLoginModal();
  const { openHomeDivePlusModal } = useHomeDivePlusModal();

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

  const canSubmitSearch =
    canSubmitSearchQuery(searchInputValue) &&
    !isPreparingSearch &&
    !isLoading &&
    !isSearchLoading;

  const { getExtractedFeaturesForQuery, scheduleDebouncedExtract } =
    useExtractFeatures(3000, searchInputValueRef);

  const openTierALoginGate = useCallback(() => {
    setIsPreparingSearch(false);
    setIsSearchLoading(false);
    openLogin(true, { showSearchLimitNotif: true });
  }, [openLogin]);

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
    if (typeof data.userQuery === 'string') {
      setSearchInputValue(data.userQuery);
    }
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
        if (!user && isTierALoginRequiredError(error)) {
          openTierALoginGate();
          return;
        }
        if (isHomeDivePlusOfferError(error)) {
          setIsSearchLoading(false);
          openHomeDivePlusModal();
          return;
        }
        logger.error('Search failed', error);
        setIsSearchLoading(false);
        showErrorToast('Search failed. Please try again.');
        redirectToError();
      }
    },
    [openHomeDivePlusModal, openTierALoginGate, showErrorToast, user],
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
        const res = await apiFetch(`/api/search/${searchId}`);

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
    const query = searchInputValue;
    if (
      !canSubmitSearchQuery(query) ||
      isPreparingSearch ||
      isLoading ||
      isSearchLoading
    ) {
      return;
    }
    if (!isAuthLoading && !user && isTierALoginRequired()) {
      openTierALoginGate();
      return;
    }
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
    } catch (error) {
      if (!user && isTierALoginRequiredError(error)) {
        openTierALoginGate();
        return;
      }
      if (isHomeDivePlusOfferError(error)) {
        setIsPreparingSearch(false);
        setIsSearchLoading(false);
        openHomeDivePlusModal();
        return;
      }
      setIsPreparingSearch(false);
      setIsSearchLoading(false);
      redirectToError();
    }
  }, [
    searchInputValue,
    isPreparingSearch,
    isLoading,
    isSearchLoading,
    isAuthLoading,
    getExtractedFeaturesForQuery,
    openHomeDivePlusModal,
    openTierALoginGate,
    performSearch,
    user,
  ]);

  const handleSearchInputChange = useCallback(
    (e: React.ChangeEvent<HTMLTextAreaElement>) => {
      setSearchInputValue(e.target.value);
      scheduleDebouncedExtract();
    },
    [scheduleDebouncedExtract],
  );

  const handleSearchKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
        e.preventDefault();
        if (canSubmitSearch) handleSubmitSearch();
      }
    },
    [canSubmitSearch, handleSubmitSearch],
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
          <div className="container is-1400 results-page-container">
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
                  <div className="results-summary-content">
                    <div className="flex-h-6 lhs">
                      <div className="label-medium neutral-950">
                        HomeDive Summary
                      </div>
                      <svg
                        width="20"
                        height="20"
                        viewBox="0 0 20 20"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg"
                      >
                        <path
                          d="M5.20005 3.48767L4.61933 1.9778C4.54724 1.79037 4.36717 1.66669 4.16634 1.66669C3.96552 1.66669 3.78544 1.79037 3.71335 1.9778L3.13263 3.48767C3.04798 3.70775 2.87407 3.88166 2.65399 3.96631L1.14412 4.54703C0.956691 4.61912 0.833008 4.7992 0.833008 5.00002C0.833008 5.20085 0.956691 5.38092 1.14412 5.45301L2.65399 6.03373C2.87407 6.11838 3.04798 6.2923 3.13263 6.51237L3.71335 8.02224C3.78544 8.20967 3.96552 8.33335 4.16634 8.33335C4.36717 8.33335 4.54724 8.20967 4.61933 8.02224L5.20005 6.51237C5.2847 6.2923 5.45862 6.11838 5.67869 6.03373L7.18856 5.45301C7.37599 5.38092 7.49967 5.20085 7.49967 5.00002C7.49967 4.7992 7.37599 4.61912 7.18856 4.54703L5.67869 3.96631C5.45862 3.88166 5.2847 3.70775 5.20005 3.48767Z"
                          fill="#24A890"
                        />
                        <path
                          d="M16.8671 13.4877L16.2863 11.9778C16.2143 11.7904 16.0342 11.6667 15.8333 11.6667C15.6325 11.6667 15.4524 11.7904 15.3803 11.9778L14.7996 13.4877C14.715 13.7078 14.5411 13.8817 14.321 13.9663L12.8111 14.547C12.6237 14.6191 12.5 14.7992 12.5 15C12.5 15.2009 12.6237 15.3809 12.8111 15.453L14.321 16.0338C14.5411 16.1184 14.715 16.2923 14.7996 16.5124L15.3803 18.0223C15.4524 18.2097 15.6325 18.3334 15.8333 18.3334C16.0342 18.3334 16.2143 18.2097 16.2863 18.0223L16.8671 16.5124C16.9517 16.2923 17.1256 16.1184 17.3457 16.0338L18.8556 15.453C19.043 15.3809 19.1667 15.2009 19.1667 15C19.1667 14.7992 19.043 14.6191 18.8556 14.547L17.3457 13.9663C17.1256 13.8817 16.9517 13.7078 16.8671 13.4877Z"
                          fill="#24A890"
                        />
                        <path
                          d="M9.79199 3.98761H15.2087C16.1292 3.98761 16.8753 4.7338 16.8753 5.65428V9.40431"
                          stroke="#24A890"
                          strokeWidth="1.25"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                        <path
                          d="M3.125 10.625V14.375C3.125 15.2955 3.87119 16.0417 4.79167 16.0417H10.2083"
                          stroke="#24A890"
                          strokeWidth="1.25"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </div>
                    <div className="results-summary body-small">
                      {resultsSummary}
                    </div>
                  </div>
                  <div className="results-summary-blur"></div>
                </div>
              )}
              <div className="search-wrapper">
                <div className="search-container">
                  <textarea
                    className="search-input"
                    rows={4}
                    maxLength={SEARCH_QUERY_MAX_LENGTH}
                    value={searchInputValue}
                    onChange={handleSearchInputChange}
                    onKeyDown={handleSearchKeyDown}
                    placeholder="Search again..."
                  />
                  <div className="search-bottom">
                    <div
                      className={`submit-search-button ${
                        canSubmitSearch ? 'active' : ''
                      } ${isPreparingSearch || isLoading || isSearchLoading ? 'loading' : ''}`}
                      onClick={canSubmitSearch ? handleSubmitSearch : undefined}
                      aria-busy={
                        isPreparingSearch || isLoading || isSearchLoading
                      }
                      aria-disabled={!canSubmitSearch}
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
                      captureAnalyticsEvent('constituency_detail_viewed', {
                        constituency_code: result.constituency_code,
                        rank: index + 1,
                      });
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
