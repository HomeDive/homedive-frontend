"use client";

import { useEffect, useRef, useState } from "react";

import {
  allImages,
  placeholderExamples,
  loadingTexts,
} from "../lib/constants";
import {
  getImagePath,
  getRandomShuffleImages,
} from "../lib/utils";

export default function Home() {
  const searchInputRef = useRef<HTMLTextAreaElement>(null);
  const [prefetchedImages, setPrefetchedImages] = useState<string[]>([]);
  const [shuffledImages, setShuffledImages] = useState<string[]>([]);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [isClearing, setIsClearing] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [placeholderText, setPlaceholderText] = useState("");
  const [placeholderIndex, setPlaceholderIndex] = useState(0);
  const [isPlaceholderTyping, setIsPlaceholderTyping] = useState(true);
  const [isInputFocused, setIsInputFocused] = useState(false);
  const [showError, setShowError] = useState(false);

  // Search loading overlay
  const [isSearchLoading, setIsSearchLoading] = useState(false);
  const [loadingTextIndex, setLoadingTextIndex] = useState(0);
  const [loadingTextOpacity, setLoadingTextOpacity] = useState(0);
  const [loadingTextTransform, setLoadingTextTransform] = useState("translateY(6px)");
  const [isCardShuffling, setIsCardShuffling] = useState(false);
  const [shuffleImages, setShuffleImages] = useState<string[]>([]);
  const loadingAnimationRef = useRef<NodeJS.Timeout | null>(null);
  const loadingShuffleRef = useRef<NodeJS.Timeout | null>(null);

  // Check for error parameter in URL (e.g. from expired search cache)
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get("error")) {
      setShowError(true);
      window.history.replaceState({}, "", "/");
    }
  }, []);


  // Delay error message trigger by 300ms after page content loads
  useEffect(() => {
    if (showError) {
      const timer = setTimeout(() => {
        const errorElement = document.querySelector(".error-message");
        if (errorElement) {
          errorElement.classList.add("triggered");
        }
      }, 400);

      return () => clearTimeout(timer);
    }
  }, [showError]);

  // Initialize shuffled images and prefetch queue
  useEffect(() => {
    // Create shuffled array for better randomness
    const shuffled = [...allImages].sort(() => Math.random() - 0.5);
    setShuffledImages(shuffled);

    // Also preload the current display images so first hover is instant
    const currentDisplayImages = [
      "E14001334", // leyton+wanstead
      "E14001086", // bethnal_green+stepney
      "E14001310", // kensington+bayswater
    ];

    // Prefetch first 3 shuffled images + current display images
    const initialPrefetch = shuffled.slice(0, 3);
    setPrefetchedImages(initialPrefetch);
    setCurrentImageIndex(3); // Next index to use from shuffled array

    // Actually preload the shuffled images
    initialPrefetch.forEach((imageName) => {
      const preloadImg = new window.Image();
      preloadImg.src = getImagePath(imageName, "lq");
    });

    // Also preload current display images for instant first hover
    currentDisplayImages.forEach((imageName) => {
      const preloadImg = new window.Image();
      preloadImg.src = getImagePath(imageName, "lq");
    });
  }, []);

  const handleMiniHover = (e: React.MouseEvent) => {
    // Don't do anything if no prefetched images available yet
    if (prefetchedImages.length === 0) return;

    const img = e.currentTarget.querySelector("img") as HTMLImageElement;

    if (img) {
      // Use the first prefetched image (guaranteed to be loaded)
      const nextImage = prefetchedImages[0];
      // Reset display in case it was hidden from a previous failed load
      img.style.display = '';
      img.src = getImagePath(nextImage, "lq");

      // Remove used image from prefetch queue
      const remainingPrefetched = prefetchedImages.slice(1);

      // Add new image to prefetch queue (loop back to start if we've used all)
      let nextIndex = currentImageIndex;
      if (nextIndex >= shuffledImages.length) {
        // We've used all images, loop back to the beginning
        nextIndex = 0;
      }

      const newImageToPrefetch = shuffledImages[nextIndex];

      // Preload the new image
      const preloadImg = new window.Image();
      preloadImg.src = getImagePath(newImageToPrefetch, "lq");

      // Update state
      setPrefetchedImages([...remainingPrefetched, newImageToPrefetch]);
      setCurrentImageIndex(nextIndex + 1);
    }
  };

  const handleClearSearch = (e: React.MouseEvent) => {
    e.preventDefault();

    if (searchInputRef.current && searchInputRef.current.value.trim() !== "") {
      setIsClearing(true);

      // Wait for animation to complete, then clear the text
      setTimeout(() => {
        if (searchInputRef.current) {
          searchInputRef.current.value = "";
          searchInputRef.current.focus(); // Keep the input focused
        }
        setIsClearing(false);
        setIsTyping(false); // Reset typing state when cleared
      }, 400); // Match animation duration
    }
  };

  const performSearch = async (query: string) => {
    const trimmed = query.trim();
    if (!trimmed) return;

    setIsSearchLoading(true);
    setShuffleImages(getRandomShuffleImages(trimmed));

    try {
      const response = await fetch("/api/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userQuery: trimmed }),
      });

      if (!response.ok) {
        setIsSearchLoading(false);
        setShowError(true);
        return;
      }

      const data = await response.json();

      if (
        data.error ||
        !data.searchId ||
        !data.results ||
        data.results.length === 0 ||
        !data.resultsSummary
      ) {
        setIsSearchLoading(false);
        setShowError(true);
        return;
      }

      const hasInvalidResults = data.results.some(
        (result: any) =>
          !result.constituencyCode ||
          !result.sampleFeatures ||
          !Array.isArray(result.sampleFeatures) ||
          result.sampleFeatures.length === 0
      );
      if (hasInvalidResults) {
        setIsSearchLoading(false);
        setShowError(true);
        return;
      }

      const cacheKey = `search-${data.searchId}`;
      sessionStorage.setItem(cacheKey, JSON.stringify({ ...data, userQuery: trimmed }));
      window.location.href = `/search/${data.searchId}`;
    } catch (error) {
      console.error("Search failed:", error);
      setIsSearchLoading(false);
      setShowError(true);
    }
  };

  // Run pending search from results page
  useEffect(() => {
    const pending = sessionStorage.getItem("pending-search-query");
    if (pending != null) {
      sessionStorage.removeItem("pending-search-query");
      performSearch(pending);
    }
  }, []);

  const handleSubmitSearch = () => {
    const searchText = searchInputRef.current?.value || "";
    if (!searchText.trim()) return;
    performSearch(searchText);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setIsTyping(e.target.value.trim() !== "");
  };

  const handleInputFocus = () => {
    setIsInputFocused(true);
  };

  const handleInputBlur = () => {
    setIsInputFocused(false);

    // If user clicked out with no text, start the next placeholder in queue
    if (searchInputRef.current && searchInputRef.current.value.trim() === "") {
      setPlaceholderText("");
      setPlaceholderIndex((prev) => (prev + 1) % placeholderExamples.length);
      setIsPlaceholderTyping(true);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    // Command+Enter (Mac) or Ctrl+Enter (Windows/Linux) to submit search
    if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
      e.preventDefault();
      if (isTyping) {
        handleSubmitSearch();
      }
    }
  };

  // Loading overlay
  useEffect(() => {
    if (!isSearchLoading) {
      if (loadingAnimationRef.current) {
        clearTimeout(loadingAnimationRef.current);
        loadingAnimationRef.current = null;
      }
      return;
    }
    const animateText = () => {
      setLoadingTextOpacity(1);
      setLoadingTextTransform("translateY(0px)");
      const fadeOutTimeout = setTimeout(() => {
        setLoadingTextOpacity(0);
        setLoadingTextTransform("translateY(-6px)");
        const nextTextTimeout = setTimeout(() => {
          setLoadingTextIndex((prev) => (prev + 1) % loadingTexts.length);
          setLoadingTextTransform("translateY(6px)");
          loadingAnimationRef.current = setTimeout(animateText, 50);
        }, 150);
        loadingAnimationRef.current = nextTextTimeout;
      }, 2000);
      loadingAnimationRef.current = fadeOutTimeout;
    };
    loadingAnimationRef.current = setTimeout(animateText, 500);
    return () => {
      if (loadingAnimationRef.current) clearTimeout(loadingAnimationRef.current);
    };
  }, [isSearchLoading]);

  // Loading overlay: card shuffle animation
  useEffect(() => {
    if (!isSearchLoading) {
      if (loadingShuffleRef.current) {
        clearTimeout(loadingShuffleRef.current);
        loadingShuffleRef.current = null;
      }
      return;
    }
    const startShuffle = () => {
      setIsCardShuffling(true);
      loadingShuffleRef.current = setTimeout(() => {
        setIsCardShuffling(false);
        loadingShuffleRef.current = setTimeout(startShuffle, 100);
      }, 3000);
    };
    loadingShuffleRef.current = setTimeout(startShuffle, 500);
    return () => {
      if (loadingShuffleRef.current) clearTimeout(loadingShuffleRef.current);
    };
  }, [isSearchLoading]);

  // Typing animation effect
  useEffect(() => {
    if (!isPlaceholderTyping || isInputFocused) return;

    const currentExample = placeholderExamples[placeholderIndex];
    let charIndex = 0;

    const typeInterval = setInterval(() => {
      if (charIndex < currentExample.length) {
        setPlaceholderText(currentExample.slice(0, charIndex + 1));
        charIndex++;
      } else {
        clearInterval(typeInterval);

        // Wait 1.5s, then fade out
        setTimeout(() => {
          setIsPlaceholderTyping(false);

          // Fade out animation (0.2s)
          setTimeout(() => {
            setPlaceholderText("");
            setPlaceholderIndex(
              (prev) => (prev + 1) % placeholderExamples.length
            );
            setIsPlaceholderTyping(true);
          }, 200);
        }, 1500);
      }
    }, 35); // Faster typing pace

    return () => clearInterval(typeInterval);
  }, [placeholderIndex, isPlaceholderTyping, isInputFocused]);

  return (
    <div className="page-wrapper is-fade-in">
      {/* Search loading overlay */}
      {isSearchLoading && (
        <div className="loading-state" style={{ position: "fixed", inset: 0, zIndex: 50 }}>
          <div className="loading-content">
            <div className="card-shuffle-wrapper">
              <ul className={`card-shuffle-list ${isCardShuffling ? "is-shuffling" : ""}`}>
                {[0, 1, 2].map((cardIndex) => (
                  <li key={cardIndex} className="card-shuffle-item" data-card={cardIndex}>
                    <div className="card-shuffle">
                      <img
                        src={getImagePath(shuffleImages[cardIndex] ?? "E14001334", "lq")}
                        alt=""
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
                  transition: "opacity 150ms ease, transform 300ms cubic-bezier(0.6, 0.6, 0, 1)",
                  color: "var(--neutral-400)",
                }}
              >
                {loadingTexts[loadingTextIndex] ?? ""}
              </div>
            </div>
          </div>
        </div>
      )}

        {/* Home Content */}
        <section className="section is-hero">
          <div className="container flex-v-24">
            <div className="flex-v-16 width-504">
              <div className="minis">
                <div
                  className="mini-wrapper centre"
                  onMouseEnter={handleMiniHover}
                >
                  <img src={getImagePath("E14001334", "lq")} alt="Mini Card" onError={(e) => { e.currentTarget.style.display = 'none'; }} />
                </div>
                <div
                  className="mini-wrapper left"
                  onMouseEnter={handleMiniHover}
                >
                  <img
                    src={getImagePath("E14001086", "lq")}
                    alt="Mini Card Left"
                    onError={(e) => { e.currentTarget.style.display = 'none'; }}
                  />
                </div>
                <div
                  className="mini-wrapper right"
                  onMouseEnter={handleMiniHover}
                >
                  <img
                    src={getImagePath("E14001310", "lq")}
                    alt="Mini Card Right"
                    onError={(e) => { e.currentTarget.style.display = 'none'; }}
                  />
                </div>
              </div>
              <div className="flex-v-8">
                <h1
                  className="display-large text-center neutral-950"
                >
                  Find your perfect
                  <br />
                  neighbourhood
                </h1>
                <h2
                  className="body-large text-center neutral-600"
                >
                  Tell us what matters to you. Our AI analyses over ten million
                  hyperlocal data points to match you to the right area.
                </h2>
              </div>
            </div>
            <div className="flex-v-36">
              <div className="flex-h-16">
                <div className="hero-badge">
                  <div className="hero-icon">
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="20"
                      height="20"
                      viewBox="0 0 20 20"
                      fill="none"
                    >
                      <path
                        d="M3.125 15.2083H6.04167M3.125 9.99996H7.70833M3.125 4.79163H16.875M14.1667 8.74996L15.4167 11.25L17.9167 12.5L15.4167 13.75L14.1667 16.25L12.9167 13.75L10.4167 12.5L12.9167 11.25L14.1667 8.74996Z"
                        stroke="#6D6D6D"
                        strokeWidth="1.25"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </div>
                  <span
                    className="label-small neutral-800"
                  >
                    Custom AI Model
                  </span>
                </div>
                <div className="hero-badge">
                  <div className="hero-icon">
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="20"
                      height="20"
                      viewBox="0 0 20 20"
                      fill="none"
                    >
                      <path
                        d="M16.0515 3.125V6.45833H12.7182M3.95833 16.875V13.5417H7.29167M3.17819 10.8594C3.14308 10.5778 3.125 10.291 3.125 10C3.125 6.20304 6.20304 3.125 10 3.125C12.2305 3.125 14.2593 4.18719 15.5268 5.83333M16.8218 9.14062C16.8569 9.42215 16.875 9.70896 16.875 10C16.875 13.797 13.797 16.875 10 16.875C7.76951 16.875 5.74073 15.8128 4.4732 14.1667"
                        stroke="#6D6D6D"
                        strokeWidth="1.25"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </div>
                  <span
                    className="label-small neutral-800"
                  >
                    Regularly Updated
                  </span>
                </div>
                <div className="hero-badge">
                  <div className="hero-icon">
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="20"
                      height="20"
                      viewBox="0 0 20 20"
                      fill="none"
                    >
                      <path
                        d="M11.0417 11.1207C10.7063 11.0687 10.3587 11.0416 10.0001 11.0416C7.51802 11.0416 5.56201 12.3365 4.52786 14.26C3.83027 15.5575 5.02297 16.875 6.49611 16.875H10.217M15.0001 17.7314C15.2258 17.7314 17.7084 16.4525 17.7084 14.7222C17.7084 13.5185 16.9561 12.9166 16.2038 12.9166C15.4515 12.9166 15.0001 13.368 15.0001 13.368C15.0001 13.368 14.5487 12.9166 13.7964 12.9166C13.044 12.9166 12.2917 13.5185 12.2917 14.7222C12.2917 16.4525 14.7744 17.7314 15.0001 17.7314ZM13.1251 5.41663C13.1251 7.14252 11.726 8.54163 10.0001 8.54163C8.27417 8.54163 6.87506 7.14252 6.87506 5.41663C6.87506 3.69074 8.27417 2.29163 10.0001 2.29163C11.726 2.29163 13.1251 3.69074 13.1251 5.41663Z"
                        stroke="#6D6D6D"
                        strokeWidth="1.25"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </div>
                  <span
                    className="label-small neutral-800"
                  >
                    Personalised Results
                  </span>
                </div>
              </div>
              <div className="search-wrapper">
                <div className="search-container">
                  <textarea
                    ref={searchInputRef}
                    className={`search-input ${isClearing ? "clearing" : ""} ${
                      isInputFocused ? "focused" : ""
                    }`}
                    rows={4}
                    onChange={handleInputChange}
                    onFocus={handleInputFocus}
                    onBlur={handleInputBlur}
                    onKeyDown={handleKeyDown}
                    placeholder={placeholderText}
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
                        isTyping ? "active" : ""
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
                <div className="search-disclaimer body-x-small">
                  Smart recommendations, human decisions. Visit areas to confirm
                  they&apos;re right for you.
                </div>
                <div className="error-message">
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 20 20"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      d="M16.875 16.875L13.4388 13.4388M13.4388 13.4388C14.5321 12.3454 15.2083 10.835 15.2083 9.16667C15.2083 5.82995 12.5034 3.125 9.16667 3.125C5.82995 3.125 3.125 5.82995 3.125 9.16667C3.125 12.5034 5.82995 15.2083 9.16667 15.2083C10.835 15.2083 12.3454 14.5321 13.4388 13.4388Z"
                      stroke="var(--neutral-500, #6d6d6d)"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                  <span className="label-small neutral-800">
                    Try searching for specific features like 'good schools' or
                    'low crime areas.'
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>
    </div>
  );
}
