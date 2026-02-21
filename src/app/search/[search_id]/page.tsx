"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect, useRef, useState, useMemo, useCallback } from "react";
import { loadingTexts } from "../../../lib/constants";
import {
  processSearchResults,
  getImagePath,
  getRandomShuffleImages,
} from "../../../lib/utils";
import { useExtractFeatures } from "../../../hooks/useExtractFeatures";
import { executeSearchRequest, cacheSearchResult } from "../../../lib/searchFlow";
import { getSearchResult, setSearchResult } from "../../../lib/cache";
import ConstituencyModal from "../../../components/ui/ConstituencyModal";
import Map from "../../../components/ui/Map";
import ConstituencyListItem from "../../../components/ui/ConstituencyListItem";

export default function SearchResults() {
  const params = useParams();
  const router = useRouter();
  const searchId = params.search_id as string;

  const [isLoading, setIsLoading] = useState(true);
  const [loadingTextIndex, setLoadingTextIndex] = useState(0);
  const [loadingTextOpacity, setLoadingTextOpacity] = useState(0);
  const [loadingTextTransform, setLoadingTextTransform] =
    useState("translateY(6px)");
  const [isCardShuffling, setIsCardShuffling] = useState(false);
  const shuffleImages = useMemo(
    () => getRandomShuffleImages(searchId || ""),
    [searchId]
  );
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [resultsSummary, setResultsSummary] = useState("");
  const [selectedConstituency, setSelectedConstituency] = useState<any>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedConstituencyCode, setSelectedConstituencyCode] = useState<string | undefined>(undefined);
  const [showTopFade, setShowTopFade] = useState(false);
  const [showBottomFade, setShowBottomFade] = useState(true);
  const [searchInputValue, setSearchInputValue] = useState("");
  const listItemRefs = useRef(new globalThis.Map<string, HTMLDivElement>());
  const listContainerRef = useRef<HTMLDivElement>(null);

  const animationRef = useRef<NodeJS.Timeout | null>(null);
  const shuffleRef = useRef<NodeJS.Timeout | null>(null);
  const buttonRefs = useRef(new globalThis.Map<string, HTMLButtonElement>());

  const searchInputValueRef = useRef("");

  useEffect(() => {
    searchInputValueRef.current = searchInputValue;
  }, [searchInputValue]);

  const { getExtractedFeaturesForQuery, scheduleDebouncedExtract } = useExtractFeatures(
    3000,
    searchInputValueRef
  );

  // Loading text animation effect
  useEffect(() => {
    if (!isLoading) {
      if (animationRef.current) {
        clearTimeout(animationRef.current);
        animationRef.current = null;
      }
      return;
    }

    const animateText = () => {
      if (!isLoading) return;
      setLoadingTextOpacity(1);
      setLoadingTextTransform("translateY(0px)");

      const fadeOutTimeout = setTimeout(() => {
        if (!isLoading) return;
        setLoadingTextOpacity(0);
        setLoadingTextTransform("translateY(-6px)");

        const nextTextTimeout = setTimeout(() => {
          if (!isLoading) return;
          setLoadingTextIndex((prev) => (prev + 1) % loadingTexts.length);
          setLoadingTextTransform("translateY(6px)");
          animationRef.current = setTimeout(animateText, 50);
        }, 150);
        animationRef.current = nextTextTimeout;
      }, 2000);
      animationRef.current = fadeOutTimeout;
    };

    animationRef.current = setTimeout(animateText, 500);
    return () => {
      if (animationRef.current) {
        clearTimeout(animationRef.current);
        animationRef.current = null;
      }
    };
  }, [isLoading]);

  // Card shuffle animation effect
  useEffect(() => {
    if (!isLoading) {
      if (shuffleRef.current) {
        clearTimeout(shuffleRef.current);
        shuffleRef.current = null;
      }
      return;
    }

    const startShuffle = () => {
      if (!isLoading) return;
      setIsCardShuffling(true);
      shuffleRef.current = setTimeout(() => {
        if (!isLoading) return;
        setIsCardShuffling(false);
        shuffleRef.current = setTimeout(startShuffle, 100);
      }, 3000);
    };

    shuffleRef.current = setTimeout(startShuffle, 500);
    return () => {
      if (shuffleRef.current) {
        clearTimeout(shuffleRef.current);
        shuffleRef.current = null;
      }
    };
  }, [isLoading]);

  // Shared helper to validate and apply search data
  const applySearchData = (data: any) => {
    // Validate data structure
    if (
      data.error ||
      !data.results ||
      data.results.length === 0 ||
      !data.resultsSummary
    ) {
      console.log("Invalid search data");
      const url = new URL("/", window.location.origin);
      url.searchParams.set("error", "expired");
      router.replace(url.toString());
      return false;
    }

    // Validate new format: each result should have constituencyCode and sampleFeatures
    const hasInvalidResults = data.results.some(
      (result: any) =>
        !result.constituencyCode ||
        !result.sampleFeatures ||
        !Array.isArray(result.sampleFeatures) ||
        result.sampleFeatures.length === 0
    );
    if (hasInvalidResults) {
      console.log("Invalid result format in search data");
      const url = new URL("/", window.location.origin);
      url.searchParams.set("error", "expired");
      router.replace(url.toString());
      return false;
    }

    // Set state with results and the query that produced them
    const processedData = processSearchResults(data);
    setSearchResults(processedData.results);
    setResultsSummary(processedData.resultsSummary);
    if (typeof data.userQuery === "string") setSearchInputValue(data.userQuery);
    setIsLoading(false);
    setIsCardShuffling(false);
    return true;
  };

  const redirectToError = () => {
    const url = new URL("/", window.location.origin);
    url.searchParams.set("error", "expired");
    router.replace(url.toString());
  };

  const performSearch = useCallback(
    async (query: string, extractedFeatures: Record<string, unknown>) => {
      const trimmed = query.trim();
      if (!trimmed) return;

      setIsLoading(true);

      try {
        const data = await executeSearchRequest(trimmed, extractedFeatures);
        cacheSearchResult(data, trimmed);
        window.location.href = `/search/${data.searchId}`;
      } catch (error) {
        console.error("Search failed:", error);
        setIsLoading(false);
        redirectToError();
      }
    },
    []
  );

  // Load search results from sessionStorage or API when component mounts
  useEffect(() => {
    if (!searchId) {
      router.replace("/");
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
          console.error("Error parsing cached data:", error);
          redirectToError();
        }
        return;
      }

      try {
        const res = await fetch(`/api/search/${searchId}`, {
          credentials: "include",
        });

        if (!res.ok) {
          redirectToError();
          return;
        }

        const data = await res.json();

        if (applySearchData(data)) {
          setSearchResult(searchId, { ...data, userQuery: data.userQuery ?? "" });
        }
      } catch (error) {
        console.error("Error fetching search data:", error);
        redirectToError();
      }
    };

    loadSearchResults();
  }, [searchId, router]);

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

    container.addEventListener("scroll", handleListScroll);
    handleListScroll(); // Check initial state

    return () => {
      container.removeEventListener("scroll", handleListScroll);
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
      const targetScroll = itemTop - (containerHeight / 2) + (itemHeight / 2);
      
      container.scrollTo({
        top: Math.max(0, targetScroll),
        behavior: "smooth",
      });
    }
  }, []);

  // Memoize resultConstituencyCodes to prevent unnecessary map re-renders
  const resultConstituencyCodes = useMemo(() => {
    return searchResults.map((r) => r.constituency_code).filter(Boolean);
  }, [searchResults]);

  const handleSubmitSearch = useCallback(async () => {
    const query = searchInputValue.trim();
    if (!query) return;
    const extractedFeatures = await getExtractedFeaturesForQuery(query);
    performSearch(query, extractedFeatures);
  }, [searchInputValue, getExtractedFeaturesForQuery, performSearch]);

  const handleSearchInputChange = useCallback(
    (e: React.ChangeEvent<HTMLTextAreaElement>) => {
      setSearchInputValue(e.target.value);
      scheduleDebouncedExtract();
    },
    [scheduleDebouncedExtract]
  );

  const handleClearSearch = useCallback(() => {
    setSearchInputValue("");
  }, []);

  const handleSearchKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
        e.preventDefault();
        if (searchInputValue.trim()) handleSubmitSearch();
      }
    },
    [searchInputValue, handleSubmitSearch]
  );

  if (!searchId) return null;

  return (
    <>
      {/* Loading State */}
      {isLoading && (
        <div className="loading-state">
          <div className="loading-content">
            <div className="card-shuffle-wrapper">
              <ul
                className={`card-shuffle-list ${
                  isCardShuffling ? "is-shuffling" : ""
                }`}
              >
                {[0, 1, 2].map((cardIndex, index) => (
                  <li
                    key={cardIndex}
                    className="card-shuffle-item"
                    data-card={index}
                  >
                    <div className="card-shuffle">
                      <img
                        src={getImagePath(shuffleImages[cardIndex], "lq")}
                        alt={`Card ${cardIndex}`}
                        className="card-shuffle-image"
                      />
                    </div>
                  </li>
                ))}
              </ul>
            </div>
            <div className="loading-text-wrap">
              <div
                className="loading-text body-medium"
                style={{
                  opacity: loadingTextOpacity,
                  transform: loadingTextTransform,
                  transition:
                    "opacity 150ms ease, transform 300ms cubic-bezier(0.6, 0.6, 0, 1)",
                  color: "var(--neutral-400)",
                }}
              >
                {loadingTexts[loadingTextIndex] || ""}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Results */}
      {!isLoading && (
        <div className="search-results-content">
          <div className="container is-1400">
            <div className="results-top-row">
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
                          searchInputValue.trim() ? "active" : ""
                        }`}
                        onClick={handleSubmitSearch}
                      >
                        <svg
                          width="16"
                          height="16"
                          viewBox="0 0 16 16"
                          fill="none"
                          xmlns="http://www.w3.org/2000/svg"
                        >
                          <path
                            d="M4 6.66663L7.99999 2.66663M7.99999 2.66663L12 6.66663M7.99999 2.66663V13.3333"
                            stroke="white"
                            strokeWidth="1.33333"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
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
            <div className="results-layout">
              <div className="results-map-container">
                <Map
                  height="100%"
                  selectedConstituencyCode={isModalOpen ? selectedConstituencyCode : undefined}
                  resultConstituencyCodes={resultConstituencyCodes}
                  onConstituencyClick={scrollToConstituency}
                />
                {/* Colour Key */}
                <div className="colour-key">
                  <div className="colour-code-flex">
                    <div className="colour-code-dot outstanding"></div>
                    <div className="colour-code-label label-medium">Outstanding</div>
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
                    <div className="colour-code-label label-medium">Average</div>
                  </div>
                  <div className="colour-code-flex">
                    <div className="colour-code-dot poor"></div>
                    <div className="colour-code-label label-medium">Poor</div>
                  </div>
                </div>
              </div>
              <div className="results-list-wrapper">
                <div className={`results-div-fade-top ${showTopFade ? 'visible' : ''}`}></div>
                <div className="results-list-container" ref={listContainerRef}>
                  {searchResults.map((result, index) => {
                    const handleCardClick = () => {
                      setSelectedConstituency(result);
                      setSelectedConstituencyCode(result.constituency_code);
                      setIsModalOpen(true);
                    };

                    return (
                      <div
                        key={result.constituency_code || index}
                        ref={(el) => {
                          if (el && result.constituency_code) {
                            listItemRefs.current.set(result.constituency_code, el);
                          } else if (!result.constituency_code) {
                            listItemRefs.current.delete(result.constituency_code || "");
                          }
                        }}
                      >
                        <ConstituencyListItem
                          result={result}
                          isSelected={isModalOpen && selectedConstituencyCode === result.constituency_code}
                          onCardClick={handleCardClick}
                          buttonRefs={buttonRefs}
                        />
                      </div>
                    );
                  })}
                </div>
                <div className={`results-div-fade ${showBottomFade ? 'visible' : ''}`}></div>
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
          setSelectedConstituencyCode(undefined);
        }}
        constituency={selectedConstituency}
      />
    </>
  );
}
