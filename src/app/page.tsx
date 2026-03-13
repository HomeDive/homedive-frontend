'use client';

import { useEffect, useRef, useState } from 'react';

import { allLQImageNames, placeholderExamples } from '../lib/constants';
import { getImagePath, getRandomShuffleImages } from '../lib/utils';
import { SearchLoadingOverlay } from '../components/ui/SearchLoadingOverlay';
import { useExtractFeatures } from '../hooks/useExtractFeatures';
import { useToast } from '../contexts/ToastContext';
import {
  executeSearchRequest,
  cacheSearchResult,
  getExtractedFeaturesForQuery,
} from '../lib/searchFlow';
import {
  getPendingSearchQuery,
  clearPendingSearchQuery,
  setSearchLoadingImages,
} from '../lib/cache';
import { logger } from '../lib/logger';

const LOAD_EXTRACTED_PANEL_DELAY_MS = 1000;
const LOAD_EXTRACTED_BADGE_STAGGER_MS = 180;
const LOAD_EXTRACTED_BADGE_FADE_MS = 420;
const LOAD_EXTRACTED_MAX_BADGES = 4;
const LOAD_EXTRACTED_BUFFER_MS = 100;
const EXTRACTED_LOCATION_KEYS = new Set([
  'extracted_location_preference',
  'extracted_location_not_preference',
]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function getDisplayedExtractedBadgeCount(
  extractedFeatures: Record<string, unknown>,
): number {
  const keys: string[] = [];
  const seen = new Set<string>();
  const addKey = (key: string) => {
    if (!key || seen.has(key) || EXTRACTED_LOCATION_KEYS.has(key)) return;
    seen.add(key);
    keys.push(key);
  };

  const extracted = extractedFeatures.extracted_features;
  if (Array.isArray(extracted)) {
    extracted.forEach((key) => {
      if (typeof key === 'string') addKey(key);
    });
  }

  const scaled = extractedFeatures.extracted_scaled_features;
  if (isRecord(scaled)) {
    Object.keys(scaled).forEach(addKey);
  }

  const raw = extractedFeatures.extracted_raw_features;
  if (isRecord(raw)) {
    Object.keys(raw).forEach(addKey);
  }

  if (keys.length === 0) {
    Object.keys(extractedFeatures).forEach((key) => {
      if (key.startsWith('extracted_')) return;
      addKey(key);
    });
  }

  return Math.min(LOAD_EXTRACTED_MAX_BADGES, keys.length);
}

function getRequiredLoadingTimelineMs(
  extractedFeatures: Record<string, unknown>,
): number {
  const badgeCount = Math.max(
    1,
    getDisplayedExtractedBadgeCount(extractedFeatures),
  );
  return (
    LOAD_EXTRACTED_PANEL_DELAY_MS +
    badgeCount * LOAD_EXTRACTED_BADGE_STAGGER_MS +
    LOAD_EXTRACTED_BADGE_FADE_MS +
    LOAD_EXTRACTED_BUFFER_MS
  );
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

export default function Home() {
  const availableLQImages = allLQImageNames;

  const searchInputRef = useRef<HTMLTextAreaElement>(null);
  const [prefetchedImages, setPrefetchedImages] = useState<string[]>([]);
  const [shuffledImages, setShuffledImages] = useState<string[]>([]);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [isClearing, setIsClearing] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [placeholderText, setPlaceholderText] = useState('');
  const [placeholderIndex, setPlaceholderIndex] = useState(0);
  const [isPlaceholderTyping, setIsPlaceholderTyping] = useState(true);
  const [isInputFocused, setIsInputFocused] = useState(false);
  const [showError, setShowError] = useState(false);

  const [isPreparingSearch, setIsPreparingSearch] = useState(false);
  const [isSearchLoading, setIsSearchLoading] = useState(false);
  const [shuffleImages, setShuffleImages] = useState<string[]>([]);
  const [loadingExtractedFeatures, setLoadingExtractedFeatures] =
    useState<Record<string, unknown> | null>(null);
  const { showErrorToast } = useToast();

  const { scheduleDebouncedExtract, queryRef: extractQueryRef } =
    useExtractFeatures(3000);

  // Check for error parameter in URL (e.g. from expired search cache)
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get('error')) {
      setShowError(true);
      window.history.replaceState({}, '', '/');
    }
  }, []);

  // Delay error message trigger by 300ms after page content loads
  useEffect(() => {
    if (showError) {
      const timer = setTimeout(() => {
        const errorElement = document.querySelector('.error-message');
        if (errorElement) {
          errorElement.classList.add('triggered');
        }
      }, 400);

      return () => clearTimeout(timer);
    }
  }, [showError]);

  // Initialize shuffled images and prefetch queue
  useEffect(() => {
    // Create shuffled array for better randomness
    const shuffled = [...availableLQImages].sort(() => Math.random() - 0.5);
    setShuffledImages(shuffled);

    // Also preload the current display images so first hover is instant
    const currentDisplayImages = [
      'E14001334', // leyton+wanstead
      'E14001086', // bethnal_green+stepney
      'E14001310', // kensington+bayswater
    ];

    // Prefetch first 3 shuffled images + current display images
    const initialPrefetch = shuffled.slice(0, 3);
    setPrefetchedImages(initialPrefetch);
    setCurrentImageIndex(3); // Next index to use from shuffled array

    // Actually preload the shuffled images
    initialPrefetch.forEach((imageName) => {
      const preloadImg = new window.Image();
      preloadImg.src = getImagePath(imageName, 'lq');
    });

    // Also preload current display images for instant first hover
    currentDisplayImages.forEach((imageName) => {
      const preloadImg = new window.Image();
      preloadImg.src = getImagePath(imageName, 'lq');
    });
  }, []);

  const handleMiniHover = (e: React.MouseEvent) => {
    // Don't do anything if no prefetched images available yet
    if (prefetchedImages.length === 0) return;

    const img = e.currentTarget.querySelector('img') as HTMLImageElement;

    if (img) {
      // Use the first prefetched image (guaranteed to be loaded)
      const nextImage = prefetchedImages[0];
      // Reset display in case it was hidden from a previous failed load
      img.style.display = '';
      img.src = getImagePath(nextImage, 'lq');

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
      preloadImg.src = getImagePath(newImageToPrefetch, 'lq');

      // Update state
      setPrefetchedImages([...remainingPrefetched, newImageToPrefetch]);
      setCurrentImageIndex(nextIndex + 1);
    }
  };

  const handleClearSearch = (e: React.MouseEvent) => {
    e.preventDefault();

    if (searchInputRef.current && searchInputRef.current.value.trim() !== '') {
      setIsClearing(true);

      // Wait for animation to complete, then clear the text
      setTimeout(() => {
        if (searchInputRef.current) {
          searchInputRef.current.value = '';
          searchInputRef.current.focus(); // Keep the input focused
        }
        setIsClearing(false);
        setIsTyping(false); // Reset typing state when cleared
      }, 400); // Match animation duration
    }
  };

  const performSearch = async (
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
      setShowError(true);
      showErrorToast('Search failed. Please try again.');
    }
  };

  // Run pending search from results page
  useEffect(() => {
    const pending = getPendingSearchQuery();
    if (pending != null) {
      const runPendingSearch = async () => {
        clearPendingSearchQuery();
        const loadingStartedAtMs = Date.now();
        const loadingImages = getRandomShuffleImages();
        setShuffleImages(loadingImages);
        setLoadingExtractedFeatures(null);
        setIsPreparingSearch(true);
        try {
          const features = await getExtractedFeaturesForQuery(pending);
          setLoadingExtractedFeatures(features);
          setIsPreparingSearch(false);
          await performSearch(
            pending,
            features,
            loadingImages,
            loadingStartedAtMs,
          );
        } catch {
          setIsPreparingSearch(false);
          setShowError(true);
          showErrorToast('Search failed. Please try again.');
        }
      };

      void runPendingSearch();
    }
  }, [showErrorToast]);

  const handleSubmitSearch = async () => {
    const query = searchInputRef.current?.value?.trim() ?? '';
    if (!query || isPreparingSearch || isSearchLoading) return;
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
      setShowError(true);
      showErrorToast('Search failed. Please try again.');
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setIsTyping(e.target.value.trim() !== '');
    extractQueryRef.current = e.target.value;
    scheduleDebouncedExtract();
  };

  const handleInputFocus = () => {
    setIsInputFocused(true);
  };

  const handleInputBlur = () => {
    setIsInputFocused(false);

    // If user clicked out with no text, start the next placeholder in queue
    if (searchInputRef.current && searchInputRef.current.value.trim() === '') {
      setPlaceholderText('');
      setPlaceholderIndex((prev) => (prev + 1) % placeholderExamples.length);
      setIsPlaceholderTyping(true);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    // Command+Enter (Mac) or Ctrl+Enter (Windows/Linux) to submit search
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault();
      if (isTyping) {
        handleSubmitSearch();
      }
    }
  };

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
            setPlaceholderText('');
            setPlaceholderIndex(
              (prev) => (prev + 1) % placeholderExamples.length,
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
      <SearchLoadingOverlay
        isActive={isPreparingSearch || isSearchLoading}
        shuffleImages={shuffleImages}
        extractedFeatures={loadingExtractedFeatures}
        className="loading-state"
      />

      {/* Home Content */}
      <section className="section is-hero">
        <div className="container flex-v-24">
          <div className="flex-v-16 width-504">
            <div className="minis">
              <div
                className="mini-wrapper centre"
                onMouseEnter={handleMiniHover}
              >
                <img
                  src={getImagePath('E14001334', 'lq')}
                  alt="Mini Card"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                  }}
                />
              </div>
              <div className="mini-wrapper left" onMouseEnter={handleMiniHover}>
                <img
                  src={getImagePath('E14001086', 'lq')}
                  alt="Mini Card Left"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                  }}
                />
              </div>
              <div
                className="mini-wrapper right"
                onMouseEnter={handleMiniHover}
              >
                <img
                  src={getImagePath('E14001310', 'lq')}
                  alt="Mini Card Right"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                  }}
                />
              </div>
            </div>
            <div className="flex-v-8">
              <h1 className="display-large text-center neutral-950">
                Find your perfect
                <br />
                neighbourhood
              </h1>
              <h2 className="body-large text-center neutral-600">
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
                <span className="label-small neutral-800">Custom AI Model</span>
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
                <span className="label-small neutral-800">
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
                <span className="label-small neutral-800">
                  Personalised Results
                </span>
              </div>
            </div>
            <div className="search-wrapper">
              <div className="search-container">
                <textarea
                  ref={searchInputRef}
                  className={`search-input ${isClearing ? 'clearing' : ''} ${
                    isInputFocused ? 'focused' : ''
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
                      isTyping ? 'active' : ''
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
