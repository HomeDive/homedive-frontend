"use client";

import { useSearchParams, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { getFeatureIcon } from "../../components/icons/feature-icons";
import { loadingTexts, allImages } from "../../lib/constants";
import {
  processSearchResults,
  getImagePath,
  getRandomShuffleImages,
} from "../../lib/utils";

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
  const [resultsSummary, setResultsSummary] = useState("");
  const [savedItems, setSavedItems] = useState(new Set());

  const animationRef = useRef<NodeJS.Timeout | null>(null);
  const shuffleRef = useRef<NodeJS.Timeout | null>(null);

  const toggleSaved = (constituencyId: string) => {
    setSavedItems((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(constituencyId)) {
        newSet.delete(constituencyId);
      } else {
        newSet.add(constituencyId);
      }
      return newSet;
    });
  };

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

        const data = await response.json();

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

        // If we get here, everything is good - process normally
        const processedData = processSearchResults(data);
        setSearchResults(processedData.results);
        setResultsSummary(processedData.resultsSummary);
        setIsLoading(false);
        setIsCardShuffling(false);
      } catch (error) {
        // Handle network errors, JSON parsing errors, etc.
        console.error("Search failed:", error);
        const url = new URL("/", window.location.origin);
        url.searchParams.set("error", "user-input");
        url.searchParams.set("redirect", "true");
        router.push(url.toString());
      }
    };

    performSearch();
  }, [query, router]);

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
          <div className="container">
            {resultsSummary && (
              <div className="results-summary body-small">{resultsSummary}</div>
            )}
            <div className="results-flex">
              {searchResults.map((result, index) => {
                const imagePath = getImagePath(result.constituency_code, "hq");
                return (
                  <div key={index} className="result-div-wrapper">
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
                                <div className="result-answer">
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
                                <div className="result-answer">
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
                        className={`saved-button ${
                          savedItems.has(result.constituencyName) ? "saved" : ""
                        }`}
                        onClick={() => toggleSaved(result.constituencyName)}
                      >
                        {savedItems.has(result.constituencyName) ? (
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
        </div>
      )}
    </>
  );
}
