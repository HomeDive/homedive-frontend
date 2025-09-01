"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  SignInButton,
  SignUpButton,
  SignedIn,
  SignedOut,
  UserButton,
} from "@clerk/nextjs";
import { getFeatureIcon } from "../components/icons/feature-icons";
import {
  FEATURE_LABELS,
  allImages,
  placeholderExamples,
  loadingTexts,
  allLQImageNames,
} from "../lib/constants";
import {
  formatConstituencyName,
  formatFeatureValue,
  getRandomFeatures,
  processSearchResults,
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
  const [wasInterrupted, setWasInterrupted] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [loadingTextIndex, setLoadingTextIndex] = useState(0);
  const [loadingTextOpacity, setLoadingTextOpacity] = useState(0);
  const [loadingTextTransform, setLoadingTextTransform] =
    useState("translateY(6px)");
  const animationRef = useRef<NodeJS.Timeout | null>(null);
  const shuffleRef = useRef<NodeJS.Timeout | null>(null);
  const [isCardShuffling, setIsCardShuffling] = useState(false);
  const [searchResults, setSearchResults] = useState<
    Array<{
      constituencyName: string;
      constituency_code: string;
      displayName: string;
      features: Array<{
        name: string;
        displayName: string;
        displayValue: string;
      }>;
    }>
  >([]);
  const [resultsSummary, setResultsSummary] = useState<string>("");
  const [showResults, setShowResults] = useState(false);
  const [savedItems, setSavedItems] = useState<Set<string>>(new Set());

  // Function to toggle saved state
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

  const handleSubmitSearch = async () => {
    const searchText = searchInputRef.current?.value || "";

    if (!searchText.trim()) return;

    // Start loading state
    setIsLoading(true);
    setShowResults(false);

    // Reset shuffle state and generate new random images
    setIsCardShuffling(false);
    setLoadingTextIndex(0);
    setLoadingTextOpacity(0);
    setLoadingTextTransform("translateY(6px)");

    // Generate new random shuffle images
    setShuffleImages(getRandomShuffleImages());

    console.log("Sending search request with text:", searchText);
    console.log("Request URL:", "/api/search");
    console.log("Request payload:", { userQuery: searchText });

    try {
      // Use Next.js proxy route to avoid routing issues
      const response = await fetch("/api/search", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ userQuery: searchText }),
      });

      if (!response.ok) {
        // Try to get the error response body to see what the backend is sending
        try {
          const errorData = await response.text();
          console.log("Backend error response:", errorData);
          throw new Error(
            `HTTP error! status: ${response.status} - Backend says: ${errorData}`
          );
        } catch {
          throw new Error(`HTTP error! status: ${response.status}`);
        }
      }

      const data = await response.json();
      console.log("Search response:", data);

      // Process the backend response
      const processedData = processSearchResults(data);
      setSearchResults(processedData.results);
      setResultsSummary(processedData.resultsSummary);
      setShowResults(true);
      setIsLoading(false);
      setIsCardShuffling(false);
    } catch (error) {
      console.error("Search failed:", error);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setIsTyping(e.target.value.trim() !== "");
  };

  const handleInputFocus = () => {
    setIsInputFocused(true);
    setWasInterrupted(true); // Mark that we interrupted the current placeholder
  };

  const handleInputBlur = () => {
    setIsInputFocused(false);

    // If user clicked out with no text, start the next placeholder in queue
    if (searchInputRef.current && searchInputRef.current.value.trim() === "") {
      setPlaceholderText("");
      setPlaceholderIndex((prev) => (prev + 1) % placeholderExamples.length);
      setIsPlaceholderTyping(true);
      setWasInterrupted(false);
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

  const [shuffleImages, setShuffleImages] = useState(getRandomShuffleImages());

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

  // Loading text animation effect
  useEffect(() => {
    if (!isLoading) {
      // Immediately stop animations when loading ends
      if (animationRef.current) {
        clearTimeout(animationRef.current);
        animationRef.current = null;
      }
      return;
    }

    const animateText = () => {
      // Check if still loading before continuing
      if (!isLoading) return;

      // Start with slide up and fade in
      setLoadingTextOpacity(1);
      setLoadingTextTransform("translateY(0px)");

      // After 2s, fade out and slide up
      const fadeOutTimeout = setTimeout(() => {
        // Check if still loading before continuing
        if (!isLoading) return;

        setLoadingTextOpacity(0);
        setLoadingTextTransform("translateY(-6px)");

        // After fade out, prepare next text
        const nextTextTimeout = setTimeout(() => {
          // Check if still loading before continuing
          if (!isLoading) return;

          setLoadingTextIndex((prev) => (prev + 1) % loadingTexts.length);
          setLoadingTextTransform("translateY(6px)");

          // Start next animation cycle
          animationRef.current = setTimeout(animateText, 50);
        }, 150);

        // Store timeout for cleanup
        animationRef.current = nextTextTimeout;
      }, 2000);

      // Store timeout for cleanup
      animationRef.current = fadeOutTimeout;
    };

    // Start the animation cycle
    animationRef.current = setTimeout(animateText, 500);

    return () => {
      // Cleanup animation on unmount or when isLoading changes
      if (animationRef.current) {
        clearTimeout(animationRef.current);
        animationRef.current = null;
      }
    };
  }, [isLoading]);

  // Card shuffle animation effect
  useEffect(() => {
    if (!isLoading) {
      // Immediately stop animations when loading ends
      if (shuffleRef.current) {
        clearTimeout(shuffleRef.current);
        shuffleRef.current = null;
      }
      return;
    }

    const startShuffle = () => {
      // Check if still loading before continuing
      if (!isLoading) return;

      setIsCardShuffling(true);

      // Toggle shuffle state every 3 seconds
      shuffleRef.current = setTimeout(() => {
        // Check if still loading before continuing
        if (!isLoading) return;

        setIsCardShuffling(false);

        // Start next shuffle cycle
        shuffleRef.current = setTimeout(startShuffle, 100); // Brief pause before next shuffle
      }, 3000); // Shuffle duration
    };

    // Start the shuffle cycle
    shuffleRef.current = setTimeout(startShuffle, 500); // Start after 500ms

    return () => {
      // Cleanup shuffle animation on unmount or when isLoading changes
      if (shuffleRef.current) {
        clearTimeout(shuffleRef.current);
        shuffleRef.current = null;
      }
    };
  }, [isLoading]);

  return (
    <>
      {/* Test Load State */}
      {isLoading && (
        <div className="loading-state">
          <div className="loading-content">
            {/* Card Shuffle Section */}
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

            {/* Loading Text Section */}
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
                {loadingTexts[loadingTextIndex]
                  ? loadingTexts[loadingTextIndex]
                  : ""}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Loading Screen */}
      <div className="loader">
        <div className="loader-content">
          <div className="loader-container">
            <div className="loader-card loader-card-1">
              <img src="/loader/load1.png" alt="Card 1" />
            </div>
            <div className="loader-card loader-card-2">
              <img src="/loader/load2.png" alt="Card 2" />
            </div>
            <div className="loader-card-3-wrapper">
              <div className="loader-card loader-card-3">
                <img src="/loader/load3.png" alt="Card 3" />
              </div>
              <div className="loader-card-3-back">
                <img src="/loader/load-logo.svg" alt="HomeDive Logo" />
              </div>
            </div>
            <div className="loader-card loader-card-4">
              <img src="/loader/load4.png" alt="Card 4" />
            </div>
            <div className="loader-card loader-card-5">
              <img src="/loader/load5.png" alt="Card 5" />
            </div>
          </div>
          <div className="loader-text label-small">
            Because a Home is more than a house.
          </div>
        </div>
        <div className="loader-bottom-text label-medium">HomeDive.</div>
      </div>

      <div className="page-wrapper">
        {/* Authentication Header */}
        <div className="auth-header">
          <SignedOut>
            <div className="auth-buttons">
              <SignInButton mode="modal">
                <button className="auth-button signin-button">Sign In</button>
              </SignInButton>
              <SignUpButton mode="modal">
                <button className="auth-button signup-button">Sign Up</button>
              </SignUpButton>
            </div>
          </SignedOut>
          <SignedIn>
            <div className="user-section">
              <UserButton />
            </div>
          </SignedIn>
        </div>

        {/* Conditional content below nav */}
        {!showResults ? (
          <section className="section is-hero">
            <div className="container flex-v-24">
              <div className="flex-v-16 width-504">
                <div className="minis">
                  <div
                    className="mini-wrapper centre"
                    onMouseEnter={handleMiniHover}
                  >
                    <img
                      src={getImagePath("E14001334", "lq")}
                      alt="Mini Card"
                    />
                  </div>
                  <div
                    className="mini-wrapper left"
                    onMouseEnter={handleMiniHover}
                  >
                    <img
                      src={getImagePath("E14001086", "lq")}
                      alt="Mini Card Left"
                    />
                  </div>
                  <div
                    className="mini-wrapper right"
                    onMouseEnter={handleMiniHover}
                  >
                    <img
                      src={getImagePath("E14001310", "lq")}
                      alt="Mini Card Right"
                    />
                  </div>
                </div>
                <div className="flex-v-8">
                  <h1
                    className="display-large text-center"
                    style={{ color: "var(--neutral-950)" }}
                  >
                    Find your perfect
                    <br />
                    London neighbourhood
                  </h1>
                  <h2
                    className="body-large text-center"
                    style={{ color: "var(--neutral-600)" }}
                  >
                    Tell us what matters to you. Our AI analyses over six
                    million hyperlocal data points to match you to the right
                    area.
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
                      className="label-small"
                      style={{ color: "var(--neutral-800)" }}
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
                      className="label-small"
                      style={{ color: "var(--neutral-800)" }}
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
                      className="label-small"
                      style={{ color: "var(--neutral-800)" }}
                    >
                      Personalised Results
                    </span>
                  </div>
                </div>
                <div className="search-wrapper">
                  <div className="search-container">
                    <textarea
                      ref={searchInputRef}
                      className={`search-input ${
                        isClearing ? "clearing" : ""
                      } ${isInputFocused ? "focused" : ""}`}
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
                    Smart recommendations, human decisions. Visit areas to
                    confirm they&apos;re right for you.
                  </div>
                </div>
              </div>
            </div>
          </section>
        ) : (
          <div className="search-results-content">
            <div className="container">
              {resultsSummary && (
                <div className="results-summary body-small">
                  {resultsSummary}
                </div>
              )}
              <div className="results-flex">
                {searchResults.map((result, index) => {
                  const imagePath = getImagePath(
                    result.constituency_code,
                    "hq"
                  );
                  return (
                    <div key={index} className="result-div-wrapper">
                      <div className="result-div-lhs">
                        <div className="flex-v-4 lhs">
                          <div className="constituency-name display-small">
                            {result.displayName}
                          </div>
                          <div className="constituency-description body-medium">
                            This constituency is a vibrant and well-connected
                            constituency, known for its riverside charm,
                            thriving local communities, and proximity to central
                            London and many other parts of the city.
                          </div>
                        </div>
                        <div className="features-grid">
                          <div className="features-row">
                            {result.features.slice(0, 2).map(
                              (
                                feature: {
                                  name: string;
                                  displayName: string;
                                  displayValue: string;
                                },
                                featureIndex: number
                              ) => (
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
                              )
                            )}
                          </div>
                          <div className="features-row">
                            {result.features.slice(2, 4).map(
                              (
                                feature: {
                                  name: string;
                                  displayName: string;
                                  displayValue: string;
                                },
                                featureIndex: number
                              ) => (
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
                              )
                            )}
                          </div>
                        </div>
                      </div>
                      <div className="result-image-div">
                        <div
                          className="result-image"
                          style={{
                            backgroundImage: `url(${imagePath})`,
                          }}
                        ></div>
                        <button
                          className={`saved-button ${
                            savedItems.has(result.constituencyName)
                              ? "saved"
                              : ""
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
      </div>
    </>
  );
}
