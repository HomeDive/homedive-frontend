"use client";

import { useSearchParams, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { getFeatureIcon } from "../../components/icons/feature-icons";
import { loadingTexts, allImages } from "../../lib/constants";
import {
  processSearchResults,
  getImagePath,
  getRandomShuffleImages,
  getBucketClass,
} from "../../lib/utils";
import { useSavedItems } from "../../contexts/SavedItemsContext";
import { useToast } from "../../contexts/ToastContext";
import ConstituencyModal from "../../components/ui/ConstituencyModal";

export default function Results() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const query = searchParams.get("q");

  const [isLoading, setIsLoading] = useState(true);
  const [loadingTextIndex, setLoadingTextIndex] = useState(0);
  const [loadingTextOpacity, setLoadingTextOpacity] = useState(0);
  const [loadingTextTransform, setLoadingTextTransform] =
    useState("translateY(6px)");
  const [isCardShuffling, setIsCardShuffling] = useState(false);
  const [shuffleImages, setShuffleImages] = useState(
    getRandomShuffleImages(query || "")
  );
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [rawApiData, setRawApiData] = useState<any>(null);
  const [resultsSummary, setResultsSummary] = useState("");
  const [isAtBottom, setIsAtBottom] = useState(false);
  const [isDisappearing, setIsDisappearing] = useState(false);
  const [selectedConstituency, setSelectedConstituency] = useState<any>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const { saveItem, unsaveItem, isSaved } = useSavedItems();
  const { showToast } = useToast();

  const animationRef = useRef<NodeJS.Timeout | null>(null);
  const shuffleRef = useRef<NodeJS.Timeout | null>(null);
  const prevIsAtBottomRef = useRef(false);
  const buttonRefs = useRef<Map<string, HTMLButtonElement>>(new Map());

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

  // Perform search when component mounts
  useEffect(() => {
    if (!query) {
      router.push("/");
      return;
    }

    const performSearch = async () => {
      const cacheKey = `search-results-${query}`;
      let data: any = null;

      // Check for cached results in sessionStorage
      const cachedData = sessionStorage.getItem(cacheKey);
      if (cachedData) {
        try {
          data = JSON.parse(cachedData);
          console.log("Cache hit:", JSON.parse(cachedData));
        } catch (error) {
          // If cache is corrupted, clear it and proceed with API call
          console.error("Error parsing cached data:", error);
          sessionStorage.removeItem(cacheKey);
        }
      }

      // If cache miss, fetch from API
      if (!data) {
        console.log("Cache miss, fetching from API");
        try {
          const response = await fetch("/api/search", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ userQuery: query }),
          });

          // Handle HTTP errors (500, 404, etc.) - redirect to homepage
          if (!response.ok) {
            console.log(`API error: ${response.status}`);
            const url = new URL("/", window.location.origin);
            url.searchParams.set("error", "user-input");
            url.searchParams.set("redirect", "true");
            router.push(url.toString());
            return; // EXIT EARLY
          }

          data = await response.json();

          // Handle successful API calls with bad/missing data
          if (
            data.error ||
            !data.extractedFeatures ||
            data.extractedFeatures.length === 0 ||
            !data.results ||
            data.results.length === 0 ||
            !data.resultsSummary
          ) {
            console.log(
              "User input issue detected:",
              data.error || "Missing/empty data"
            );
            const url = new URL("/", window.location.origin);
            url.searchParams.set("error", "user-input");
            url.searchParams.set("redirect", "true");
            router.push(url.toString());
            return; // EXIT EARLY
          }

          // Cache the results in sessionStorage
          sessionStorage.setItem(cacheKey, JSON.stringify(data));
        } catch (error) {
          // Handle network errors, JSON parsing errors, etc.
          console.error("Search failed:", error);
          const url = new URL("/", window.location.origin);
          url.searchParams.set("error", "user-input");
          url.searchParams.set("redirect", "true");
          router.push(url.toString());
          return;
        }
      }

      // Set state with results
      const processedData = processSearchResults(data);
      setSearchResults(processedData.results);
      setRawApiData(data); // Store raw API data for modal
      setResultsSummary(processedData.resultsSummary);
      setIsLoading(false);
      setIsCardShuffling(false);
    };

    performSearch();
  }, [query, router]);

  // Scroll detection for colour key visibility
  useEffect(() => {
    if (isLoading) return;

    const handleScroll = () => {
      const windowHeight = window.innerHeight;
      const documentHeight = document.documentElement.scrollHeight;
      const scrollTop = window.scrollY || document.documentElement.scrollTop;
      const scrollBottom = scrollTop + windowHeight;
      
      // Check if we're within 50px of the bottom
      const threshold = 50;
      const atBottom = documentHeight - scrollBottom <= threshold;
      
      // Track direction: disappearing = transitioning from visible to hidden
      if (atBottom !== prevIsAtBottomRef.current) {
        setIsDisappearing(atBottom);
        prevIsAtBottomRef.current = atBottom;
      }
      
      setIsAtBottom(atBottom);
    };

    window.addEventListener("scroll", handleScroll);
    handleScroll(); // Check initial state

    return () => {
      window.removeEventListener("scroll", handleScroll);
    };
  }, [isLoading]);

  if (!query) return null;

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
          <div className="container is-1300">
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
                <div
                  className="label-medium"
                  style={{ color: "var(--neutral-950)" }}
                >
                  HomeDive Summary
                </div>
                <div className="results-summary body-small">
                  {resultsSummary}
                </div>
              </div>
            )}
            <div className="results-flex">
              {searchResults.map((result, index) => {
                const imagePath = getImagePath(result.constituency_code, "hq");
                const handleCardClick = () => {
                  // Find the raw data for this constituency
                  const rawConstituencyData =
                    rawApiData?.results?.find(
                      (r: any) =>
                        r.constituency_code === result.constituency_code ||
                        r.constituency_name === result.constituencyName
                    ) || null;
                  setSelectedConstituency({ ...result, rawData: rawConstituencyData });
                  setIsModalOpen(true);
                };
                return (
                  <div
                    key={index}
                    className="result-div-wrapper"
                    onClick={handleCardClick}
                  >
                    <div className="result-div-lhs">
                      <div className="flex-v-4 lhs">
                        <div className="constituency-name display-small">
                          {result.displayName}
                        </div>
                        <div className="constituency-description body-medium">
                          This constituency is a vibrant and well-connected
                          constituency, known for its riverside charm, thriving
                          local communities, and proximity to central London and
                          many other parts of the city.
                        </div>
                      </div>
                      <div className="features-grid">
                        <div className="features-row">
                          {result.features
                            .slice(0, 2)
                            .map((feature: any, featureIndex: number) => (
                              <div
                                key={featureIndex}
                                className="result-data-flex"
                              >
                                <div className="result-icon-pill">
                                  <div className="feature-icon">
                                    {getFeatureIcon(feature.name)}
                                  </div>
                                  <div className="feature-name label-small">
                                    {feature.displayName}
                                  </div>
                                </div>
                                <div className={`result-answer ${getBucketClass(feature.bucket, feature.displayValue)}`}>
                                  <div className="feature-score label-small">
                                    {feature.displayValue}
                                  </div>
                                </div>
                              </div>
                            ))}
                        </div>
                        <div className="features-row">
                          {result.features
                            .slice(2, 4)
                            .map((feature: any, featureIndex: number) => (
                              <div
                                key={featureIndex + 2}
                                className="result-data-flex"
                              >
                                <div className="result-icon-pill">
                                  <div className="feature-icon">
                                    {getFeatureIcon(feature.name)}
                                  </div>
                                  <div className="feature-name label-small">
                                    {feature.displayName}
                                  </div>
                                </div>
                                <div className={`result-answer ${getBucketClass(feature.bucket, feature.displayValue)}`}>
                                  <div className="feature-score label-small">
                                    {feature.displayValue}
                                  </div>
                                </div>
                              </div>
                            ))}
                        </div>
                      </div>
                    </div>
                    <div className="result-image-div">
                      <div
                        className="result-image"
                        style={{ backgroundImage: `url(${imagePath})` }}
                      ></div>
                      <button
                        ref={(el) => {
                          if (el) {
                            buttonRefs.current.set(result.constituencyName, el);
                          } else {
                            buttonRefs.current.delete(result.constituencyName);
                          }
                        }}
                        className={`saved-button ${
                          isSaved(result.constituencyName) ? "saved" : ""
                        }`}
                        onClick={(e) => {
                          e.stopPropagation();
                          const savedResult = {
                            constituencyName: result.constituencyName,
                            constituency_code: result.constituency_code,
                            displayName: result.displayName,
                          };
                          
                          if (isSaved(result.constituencyName)) {
                            unsaveItem(result.constituencyName);
                            showToast("unsave", savedResult, () => {
                              // Undo function: restore the saved state
                              saveItem(savedResult);
                              // Trigger animation on the button after state update
                              requestAnimationFrame(() => {
                                const button = buttonRefs.current.get(result.constituencyName);
                                if (button) {
                                  button.classList.add("animate-click");
                                  setTimeout(() => {
                                    button.classList.remove("animate-click");
                                  }, 400);
                                }
                              });
                            });
                          } else {
                            saveItem(savedResult);
                            showToast("save", savedResult);
                          }
                        }}
                      >
                        {isSaved(result.constituencyName) ? (
                          <svg
                            width="32"
                            height="32"
                            viewBox="0 0 32 32"
                            fill="none"
                            xmlns="http://www.w3.org/2000/svg"
                          >
                            <path
                              d="M16.0001 7.42924C24.4442 -1.15687 38.9198 14.7888 16.0001 27.6667C-6.91968 14.7888 7.5559 -1.15687 16.0001 7.42924Z"
                              fill="#FF4D70"
                              stroke="white"
                              strokeWidth="2"
                              strokeLinejoin="round"
                            />
                          </svg>
                        ) : (
                          <svg
                            width="32"
                            height="32"
                            viewBox="0 0 32 32"
                            fill="none"
                            xmlns="http://www.w3.org/2000/svg"
                          >
                            <path
                              d="M16 7.42924C24.4441 -1.15687 38.9197 14.7888 16 27.6667C-6.9198 14.7888 7.55578 -1.15687 16 7.42924Z"
                              stroke="white"
                              strokeWidth="2"
                              strokeLinejoin="round"
                            />
                          </svg>
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
          {/* Colour Key */}
          <div
            className="colour-key"
            style={{
              opacity: isAtBottom ? 0 : 1,
              transform: isAtBottom
                ? "translateX(-50%) translateY(20px)"
                : "translateX(-50%) translateY(0)",
              transition: isDisappearing
                ? "opacity 150ms cubic-bezier(0.6, 0.6, 0, 1), transform 400ms cubic-bezier(0.6, 0.6, 0, 1)"
                : "opacity 400ms cubic-bezier(0.6, 0.6, 0, 1), transform 150ms cubic-bezier(0.6, 0.6, 0, 1)",
            }}
          >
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
      )}

      <ConstituencyModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setSelectedConstituency(null);
        }}
        constituency={selectedConstituency}
        rawData={selectedConstituency?.rawData || null}
      />
    </>
  );
}
