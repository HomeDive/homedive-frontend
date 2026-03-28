'use client';

import { useEffect, useRef, useState } from 'react';

import {
  allLQImageNames,
  placeholderExamples,
  SEARCH_QUERY_MAX_LENGTH,
} from '../lib/constants';
import { getImagePath, getRandomShuffleImages } from '../lib/utils';
import { SearchLoadingOverlay } from '../components/ui/SearchLoadingOverlay';
import { useAuth } from '../contexts/AuthContext';
import { useExtractFeatures } from '../hooks/useExtractFeatures';
import { useLoginModal } from '../contexts/LoginModalContext';
import { delay, getRequiredLoadingTimelineMs } from '../lib/searchLoading';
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
import { canSubmitSearchQuery } from '../lib/searchQuery';
import { logger } from '../lib/logger';

const PERSONA_QUERIES = {
  socialButterfly:
    'I want to rent somewhere with great bars, live music and good transport links',
  newNester:
    "We're expecting and need somewhere safe with good schools and green space nearby",
  countryBumpkin:
    'Ready to retire somewhere quieter with clean air, green space and good broadband',
  calmSeeker:
    'I want somewhere with high safety levels, easy pharmacy access and a hospital close by',
  cultureVulture:
    'Looking for somewhere with museums, galleries, restaurants and a buzzing food scene',
} as const;

const HOME_PENDING_QUERY_STORAGE_KEY = 'hd_pending_home_query';

export default function Home() {
  const availableLQImages = allLQImageNames;

  const searchInputRef = useRef<HTMLTextAreaElement>(null);
  const personaPreviewTimeoutRef = useRef<number | null>(null);
  const [prefetchedImages, setPrefetchedImages] = useState<string[]>([]);
  const [shuffledImages, setShuffledImages] = useState<string[]>([]);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [isClearing, setIsClearing] = useState(false);
  const [, setIsTyping] = useState(false);
  const [placeholderText, setPlaceholderText] = useState('');
  const [placeholderIndex, setPlaceholderIndex] = useState(0);
  const [isPlaceholderTyping, setIsPlaceholderTyping] = useState(true);
  const [isInputFocused, setIsInputFocused] = useState(false);
  const [showError, setShowError] = useState(false);
  const [isPersonaPreviewActive, setIsPersonaPreviewActive] = useState(false);
  const [isPersonaPreviewVisible, setIsPersonaPreviewVisible] = useState(false);
  const [isPersonaModalOpen, setIsPersonaModalOpen] = useState(false);
  const [searchInputValue, setSearchInputValue] = useState('');

  const [isPreparingSearch, setIsPreparingSearch] = useState(false);
  const [isSearchLoading, setIsSearchLoading] = useState(false);
  const [shuffleImages, setShuffleImages] = useState<string[]>([]);
  const [loadingExtractedFeatures, setLoadingExtractedFeatures] =
    useState<Record<string, unknown> | null>(null);
  const { user, loading: isAuthLoading } = useAuth();
  const { openLogin } = useLoginModal();
  const { showErrorToast } = useToast();

  const { scheduleDebouncedExtract, queryRef: extractQueryRef } =
    useExtractFeatures(3000);

  useEffect(() => {
    return () => {
      if (personaPreviewTimeoutRef.current !== null) {
        window.clearTimeout(personaPreviewTimeoutRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }

    const pendingQuery = window.localStorage.getItem(
      HOME_PENDING_QUERY_STORAGE_KEY,
    );
    if (!pendingQuery) {
      return;
    }

    if (searchInputRef.current) {
      searchInputRef.current.value = pendingQuery;
    }
    setSearchInputValue(pendingQuery);
    setIsTyping(pendingQuery.trim() !== '');

    if (user) {
      window.localStorage.removeItem(HOME_PENDING_QUERY_STORAGE_KEY);
      setIsPersonaModalOpen(false);
    }
  }, [user]);

  const canSubmitSearch =
    canSubmitSearchQuery(searchInputValue) &&
    !isPreparingSearch &&
    !isSearchLoading;

  // Check for error parameter in URL (e.g. from expired search cache)
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    let didMutateParams = false;

    if (urlParams.get('openLogin') === '1') {
      openLogin();
      urlParams.delete('openLogin');
      didMutateParams = true;
    }

    if (urlParams.get('error')) {
      setShowError(true);
      urlParams.delete('error');
      didMutateParams = true;
    }

    if (didMutateParams) {
      const nextQuery = urlParams.toString();
      window.history.replaceState({}, '', nextQuery ? `/?${nextQuery}` : '/');
    }
  }, [openLogin]);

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
        setSearchInputValue('');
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

  const submitSearchQuery = async (query: string) => {
    if (!canSubmitSearchQuery(query) || isPreparingSearch || isSearchLoading) {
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
    } catch {
      setIsPreparingSearch(false);
      setShowError(true);
      showErrorToast('Search failed. Please try again.');
    }
  };

  const handleSubmitSearch = async () => {
    const query = searchInputRef.current?.value ?? '';
    if (!canSubmitSearchQuery(query)) {
      return;
    }

    if (!isAuthLoading && !user) {
      setIsPersonaModalOpen(true);
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(HOME_PENDING_QUERY_STORAGE_KEY, query);
      }
      return;
    }

    await submitSearchQuery(query);
  };

  const startPersonaPreview = (query: string) => {
    if (isPreparingSearch || isSearchLoading) {
      return;
    }

    setIsPlaceholderTyping(false);
    setPlaceholderText('');
    setIsPersonaPreviewActive(true);
    setIsPersonaPreviewVisible(false);
    setIsTyping(true);

    if (searchInputRef.current) {
      searchInputRef.current.value = query;
    }
    setSearchInputValue(query);

    if (personaPreviewTimeoutRef.current !== null) {
      window.clearTimeout(personaPreviewTimeoutRef.current);
    }
    personaPreviewTimeoutRef.current = window.setTimeout(() => {
      setIsPersonaPreviewVisible(true);
    }, 0);
  };

  const stopPersonaPreview = () => {
    if (personaPreviewTimeoutRef.current !== null) {
      window.clearTimeout(personaPreviewTimeoutRef.current);
    }

    setIsPersonaPreviewVisible(false);
    setIsPersonaPreviewActive(false);
    setIsTyping(false);

    if (searchInputRef.current) {
      searchInputRef.current.value = '';
    }
    setSearchInputValue('');

    // Restart placeholder cycle from the next example.
    setPlaceholderText('');
    setIsPlaceholderTyping(false);
    setPlaceholderIndex((prev) => (prev + 1) % placeholderExamples.length);
    personaPreviewTimeoutRef.current = window.setTimeout(() => {
      setIsPlaceholderTyping(true);
    }, 0);
  };

  const handlePersonaClick = (
    event: React.MouseEvent<HTMLAnchorElement>,
    query: string,
  ) => {
    event.preventDefault();
    setIsPersonaModalOpen(false);
    setIsPersonaPreviewActive(false);
    setIsPersonaPreviewVisible(false);
    if (searchInputRef.current) {
      searchInputRef.current.value = query;
    }
    setSearchInputValue(query);
    setIsTyping(true);
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem(HOME_PENDING_QUERY_STORAGE_KEY);
    }
    void submitSearchQuery(query);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const nextValue = e.target.value;
    setSearchInputValue(nextValue);
    setIsTyping(nextValue.trim() !== '');
    extractQueryRef.current = nextValue;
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
      if (canSubmitSearch) {
        handleSubmitSearch();
      }
    }
  };

  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isPersonaModalOpen) {
        setIsPersonaModalOpen(false);
      }
    };
    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [isPersonaModalOpen]);

  useEffect(() => {
    const handleClosePersonaModal = () => setIsPersonaModalOpen(false);
    window.addEventListener(
      'homedive:close-persona-modal',
      handleClosePersonaModal,
    );
    return () =>
      window.removeEventListener(
        'homedive:close-persona-modal',
        handleClosePersonaModal,
      );
  }, []);

  // Typing animation effect
  useEffect(() => {
    if (!isPlaceholderTyping || isInputFocused) return;

    const currentExample = placeholderExamples[placeholderIndex];
    let charIndex = 0;
    let pauseTimeoutId: number | null = null;

    const typeInterval = setInterval(() => {
      if (charIndex < currentExample.length) {
        setPlaceholderText(currentExample.slice(0, charIndex + 1));
        charIndex++;
      } else {
        clearInterval(typeInterval);

        // Wait 1.5s, then fade out
        pauseTimeoutId = window.setTimeout(() => {
          // Fade out animation (0.2s)
          setPlaceholderText('');
          setPlaceholderIndex(
            (prev) => (prev + 1) % placeholderExamples.length,
          );
        }, 1500);
      }
    }, 35); // Faster typing pace

    return () => {
      clearInterval(typeInterval);
      if (pauseTimeoutId !== null) {
        window.clearTimeout(pauseTimeoutId);
      }
    };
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
      <section className="section is-hero home-section">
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
                  } ${isPersonaPreviewActive ? 'persona-preview' : ''} ${
                    isPersonaPreviewVisible ? 'persona-preview-visible' : ''
                  }`}
                  rows={4}
                  maxLength={SEARCH_QUERY_MAX_LENGTH}
                  readOnly={isPersonaPreviewActive}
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
                      canSubmitSearch ? 'active' : ''
                    } ${isPreparingSearch || isSearchLoading ? 'loading' : ''}`}
                    onClick={canSubmitSearch ? handleSubmitSearch : undefined}
                    aria-busy={isPreparingSearch || isSearchLoading}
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
                  'high safety levels.'
                </span>
              </div>
            </div>
          </div>
          {null}
        </div>
      </section>
      {isPersonaModalOpen ? (
        <div className="persona-modal">
          <div className="persona-choice-modal">
            <svg
              width="145"
              height="36"
              viewBox="0 0 145 36"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M16.585 30.5288C17.4014 31.2215 18.5991 31.2215 19.4155 30.5288L28.478 22.8394C28.9679 22.4238 29.2502 21.8139 29.2502 21.1714L29.2502 8.93766C29.2502 7.72954 28.2709 6.75016 27.0627 6.75016H22.6877C21.4796 6.75016 20.5002 7.72954 20.5002 8.93766L20.5002 13.9262C20.5002 14.0988 20.3603 14.2387 20.1877 14.2387H15.8127C15.6402 14.2387 15.5002 14.0988 15.5002 13.9262L15.5002 8.93766C15.5002 7.72954 14.5209 6.75016 13.3127 6.75016H8.93774C7.72962 6.75016 6.75024 7.72954 6.75024 8.93766L6.75024 21.1714C6.75024 21.8139 7.03263 22.4238 7.52248 22.8394L16.585 30.5288Z"
                fill="#24A890"
              />
              <path
                d="M37.5999 26.4964V9.69635H40.3599V16.7524H48.1599V9.69635H50.9199V26.4964H48.1599V19.2004H40.3599V26.4964H37.5999Z"
                fill="#0A0A0A"
              />
              <path
                d="M59.0467 26.6404C55.3027 26.6404 52.7827 24.1204 52.7827 20.3524C52.7827 16.6084 55.3027 14.0644 59.0467 14.0644C62.7907 14.0644 65.3107 16.6084 65.3107 20.3524C65.3107 24.1204 62.7907 26.6404 59.0467 26.6404ZM59.0467 24.4324C61.2307 24.4324 62.6707 22.7284 62.6707 20.3524C62.6707 17.9764 61.2307 16.2724 59.0467 16.2724C56.8627 16.2724 55.4467 17.9764 55.4467 20.3524C55.4467 22.7284 56.8627 24.4324 59.0467 24.4324Z"
                fill="#0A0A0A"
              />
              <path
                d="M81.0509 14.0644C83.5949 14.0644 85.6589 15.5284 85.6589 19.4164V26.4964H83.0669V19.5844C83.0669 17.4244 82.1789 16.2964 80.4989 16.2964C78.7229 16.2964 77.5949 17.6404 77.5949 19.8484V26.4964H74.9789V19.5844C74.9789 17.4244 74.0909 16.2964 72.3869 16.2964C70.6109 16.2964 69.5069 17.7364 69.5069 19.9204V26.4964H66.9149V14.2084H69.1709L69.4589 15.8164C70.1549 14.9044 71.2109 14.0884 73.0589 14.0644C74.6669 14.0644 76.1069 14.7124 76.8509 16.2964C77.6429 14.9524 79.0349 14.0644 81.0509 14.0644Z"
                fill="#0A0A0A"
              />
              <path
                d="M93.2669 26.6404C89.4029 26.6404 86.9789 24.1444 86.9789 20.3764C86.9789 16.5844 89.4029 14.0644 93.0269 14.0644C96.5789 14.0644 98.9549 16.3204 99.0269 19.9204C99.0269 20.2324 99.0029 20.5684 98.9549 20.9044H89.6909V21.0724C89.7629 23.1604 91.0829 24.5284 93.1229 24.5284C94.7069 24.5284 95.8589 23.7364 96.2189 22.3684H98.8109C98.3789 24.7924 96.3149 26.6404 93.2669 26.6404ZM89.7869 19.0084H96.3389C96.1229 17.1844 94.8509 16.1524 93.0509 16.1524C91.3949 16.1524 89.9789 17.2564 89.7869 19.0084Z"
                fill="#0A0A0A"
              />
              <path
                d="M106.618 26.4964H100.906V9.69635H106.618C111.874 9.69635 115.186 13.0804 115.186 18.0724C115.186 23.0644 111.874 26.4964 106.618 26.4964ZM103.666 12.0964V24.0964H106.618C110.314 24.0964 112.354 21.6724 112.354 18.0724C112.354 14.4724 110.314 12.0964 106.618 12.0964H103.666Z"
                fill="#0A0A0A"
              />
              <path
                d="M118.193 12.4804C117.305 12.4804 116.609 11.8324 116.609 10.9204C116.609 10.0084 117.305 9.36035 118.193 9.36035C119.081 9.36035 119.777 10.0084 119.777 10.9204C119.777 11.8324 119.081 12.4804 118.193 12.4804ZM116.873 26.4964V14.2084H119.465V26.4964H116.873Z"
                fill="#0A0A0A"
              />
              <path
                d="M124.838 26.4964L120.302 14.2084H123.086L126.47 23.7124L129.806 14.2084H132.542L128.006 26.4964H124.838Z"
                fill="#0A0A0A"
              />
              <path
                d="M138.644 26.6404C134.78 26.6404 132.356 24.1444 132.356 20.3764C132.356 16.5844 134.78 14.0644 138.404 14.0644C141.956 14.0644 144.332 16.3204 144.404 19.9204C144.404 20.2324 144.38 20.5684 144.332 20.9044H135.068V21.0724C135.14 23.1604 136.46 24.5284 138.5 24.5284C140.084 24.5284 141.236 23.7364 141.596 22.3684H144.188C143.756 24.7924 141.692 26.6404 138.644 26.6404ZM135.164 19.0084H141.716C141.5 17.1844 140.228 16.1524 138.428 16.1524C136.772 16.1524 135.356 17.2564 135.164 19.0084Z"
                fill="#0A0A0A"
              />
            </svg>
            <div className="flex-v-24">
              <span className="body-medium neutral-950">
                Create a free account to run your own search.
              </span>
              <button
                type="button"
                className="persona-create-account-button label-medium"
                onClick={() => {
                  window.dispatchEvent(
                    new CustomEvent('homedive:open-signup-modal'),
                  );
                }}
              >
                <div className="sign-up-glow"></div>
                Create account
              </button>
            </div>
            <div className="persona-choice-divider"></div>
            <div className="flex-v-24">
              <span className="body-medium neutral-950">
                Or explore one of our curated searches below.
              </span>
              <div className="flex-v-16">
                <div className="flex-h-16">
                  <a
                    href="#"
                    className="flex-h-6 persona-link"
                    onMouseEnter={() =>
                      startPersonaPreview(PERSONA_QUERIES.socialButterfly)
                    }
                    onMouseLeave={stopPersonaPreview}
                    onClick={(event) =>
                      handlePersonaClick(event, PERSONA_QUERIES.socialButterfly)
                    }
                  >
                    <div className="persona-icon">
                      <svg
                        width="24"
                        height="24"
                        viewBox="0 0 24 24"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg"
                      >
                        <path
                          d="M12 21.25C16.8325 21.25 20.75 17.3325 20.75 12.5C20.75 11.6044 20.6154 10.7401 20.3654 9.92647H4M12 3.75C7.16751 3.75 3.25 7.66751 3.25 12.5C3.25 13.3956 3.38457 14.2599 3.63459 15.0735H20"
                          stroke="#5D5D5D"
                          strokeWidth="1.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                        <path
                          d="M12 21.25C13.7949 21.25 15.25 17.3325 15.25 12.5C15.25 7.66751 13.7949 3.75 12 3.75C10.2051 3.75 8.75 7.66751 8.75 12.5C8.75 17.3325 10.2051 21.25 12 21.25Z"
                          stroke="#5D5D5D"
                          strokeWidth="1.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                        <path
                          d="M12 3.5V1.75"
                          stroke="#5D5D5D"
                          strokeWidth="1.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                        <path
                          d="M5.89045 18.5352L5.40769 17.28C5.34281 17.1113 5.18074 17 5 17C4.81926 17 4.65719 17.1113 4.59231 17.28L4.10955 18.5352C4.00797 18.7993 3.79927 19.008 3.53518 19.1095L2.28 19.5923C2.11131 19.6572 2 19.8193 2 20C2 20.1807 2.11131 20.3428 2.28 20.4077L3.53518 20.8905C3.79927 20.992 4.00797 21.2007 4.10955 21.4648L4.59231 22.72C4.65719 22.8887 4.81926 23 5 23C5.18074 23 5.34281 22.8887 5.40769 22.72L5.89045 21.4648C5.99203 21.2007 6.20073 20.992 6.46482 20.8905L7.72 20.4077C7.88869 20.3428 8 20.1807 8 20C8 19.8193 7.88869 19.6572 7.72 19.5923L6.46482 19.1095C6.20073 19.008 5.99203 18.7993 5.89045 18.5352Z"
                          fill="#5D5D5D"
                        />
                        <path
                          d="M20.5655 2.86018L19.9756 1.32667C19.8999 1.12986 19.7109 1 19.5 1C19.2891 1 19.1001 1.12986 19.0244 1.32667L18.4345 2.86018C18.333 3.12427 18.1243 3.33297 17.8602 3.43455L16.3267 4.02436C16.1299 4.10005 16 4.28914 16 4.5C16 4.71086 16.1299 4.89995 16.3267 4.97564L17.8602 5.56545C18.1243 5.66703 18.333 5.87573 18.4345 6.13982L19.0244 7.67333C19.1001 7.87014 19.2891 8 19.5 8C19.7109 8 19.8999 7.87014 19.9756 7.67333L20.5655 6.13982C20.667 5.87573 20.8757 5.66703 21.1398 5.56545L22.6733 4.97564C22.8701 4.89995 23 4.71086 23 4.5C23 4.28914 22.8701 4.10005 22.6733 4.02436L21.1398 3.43455C20.8757 3.33297 20.667 3.12427 20.5655 2.86018Z"
                          fill="#5D5D5D"
                        />
                      </svg>
                    </div>
                    <div className="persona-badge">
                      <span className="label-medium neutral-900">
                        Social Butterfly
                      </span>
                    </div>
                  </a>
                  <a
                    href="#"
                    className="flex-h-6 persona-link is-placeholder"
                    onMouseEnter={() =>
                      startPersonaPreview(PERSONA_QUERIES.newNester)
                    }
                    onMouseLeave={stopPersonaPreview}
                    onClick={(event) =>
                      handlePersonaClick(event, PERSONA_QUERIES.newNester)
                    }
                  >
                    <div className="persona-icon">
                      <svg
                        width="24"
                        height="24"
                        viewBox="0 0 24 24"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg"
                      >
                        <path
                          d="M8.75 11.75C8.05785 12.891 7.68107 14.1367 7.76046 15.75"
                          stroke="#5D5D5D"
                          strokeWidth="1.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                        <path
                          d="M15.25 11.75C15.9421 12.891 16.3189 14.1367 16.2395 15.75"
                          stroke="#5D5D5D"
                          strokeWidth="1.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                        <path
                          d="M9.5 19.25C11.2245 19.9167 12.7755 19.9167 14.5 19.25"
                          stroke="#5D5D5D"
                          strokeWidth="1.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                        <path
                          d="M9.5 18.625C9.5 20.0747 8.32475 21.25 6.875 21.25C5.42525 21.25 4.25 20.0747 4.25 18.625C4.25 17.1753 5.42525 16 6.875 16C8.32475 16 9.5 17.1753 9.5 18.625Z"
                          stroke="#5D5D5D"
                          strokeWidth="1.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                        <path
                          d="M19.75 18.625C19.75 20.0747 18.5747 21.25 17.125 21.25C15.6753 21.25 14.5 20.0747 14.5 18.625C14.5 17.1753 15.6753 16 17.125 16C18.5747 16 19.75 17.1753 19.75 18.625Z"
                          stroke="#5D5D5D"
                          strokeWidth="1.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                        <path
                          d="M8.25 11.5L5.29667 12.3204C4.38259 12.5743 3.75 13.4065 3.75 14.3552C3.75 14.8975 3.9586 15.419 4.3326 15.8117L4.75 16.25"
                          stroke="#5D5D5D"
                          strokeWidth="1.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                        <path
                          d="M15.75 11.5L18.7033 12.3204C19.6174 12.5743 20.25 13.4065 20.25 14.3552C20.25 14.8975 20.0414 15.419 19.6674 15.8117L19.25 16.25"
                          stroke="#5D5D5D"
                          strokeWidth="1.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                        <path
                          d="M12 2.75C11.2137 2.75 10.468 2.90892 9.7996 3.19347C9.38606 2.91334 8.88894 2.75 8.35417 2.75C6.91593 2.75 5.75 3.93147 5.75 5.38889C5.75 6.25224 6.15914 7.01875 6.79167 7.50019C6.79178 10.1235 9.12359 12.25 12 12.25C14.8764 12.25 17.2082 10.1235 17.2083 7.50019C17.8409 7.01875 18.25 6.25224 18.25 5.38889C18.25 3.93147 17.0841 2.75 15.6458 2.75C15.1111 2.75 14.6139 2.91334 14.2004 3.19348C13.532 2.90892 12.7863 2.75 12 2.75Z"
                          stroke="#5D5D5D"
                          strokeWidth="1.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                        <path
                          d="M10.9554 8.10982C10.5727 8.18767 10.3796 8.53558 10.5808 8.82263C10.875 9.24226 11.3626 9.75 12 9.75C12.6374 9.75 13.125 9.24226 13.4192 8.82263C13.6204 8.53558 13.4273 8.18767 13.0446 8.10982C12.3248 7.96339 11.6752 7.96339 10.9554 8.10982Z"
                          fill="#5D5D5D"
                        />
                      </svg>
                    </div>
                    <div className="persona-badge">
                      <span className="label-medium neutral-900">
                        New Nester
                      </span>
                    </div>
                  </a>
                  <a
                    href="#"
                    className="flex-h-6 persona-link is-placeholder"
                    onMouseEnter={() =>
                      startPersonaPreview(PERSONA_QUERIES.countryBumpkin)
                    }
                    onMouseLeave={stopPersonaPreview}
                    onClick={(event) =>
                      handlePersonaClick(event, PERSONA_QUERIES.countryBumpkin)
                    }
                  >
                    <div className="persona-icon">
                      <svg
                        width="24"
                        height="24"
                        viewBox="0 0 24 24"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg"
                      >
                        <path
                          d="M3.75 20.25H20.25"
                          stroke="#5D5D5D"
                          strokeWidth="1.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                        <path
                          d="M11.5 20C11.5 17 10.5 16 9 14.5"
                          stroke="#5D5D5D"
                          strokeWidth="1.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                        <path
                          d="M9 20C8 18 7.5 17.5 5 16"
                          stroke="#5D5D5D"
                          strokeWidth="1.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                        <path
                          d="M13 19.5C13 17.75 14 16.875 15 16"
                          stroke="#5D5D5D"
                          strokeWidth="1.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                        <path
                          d="M16 19.5C16.5 18.5857 17.5 17.5 19 16.5"
                          stroke="#5D5D5D"
                          strokeWidth="1.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                        <path
                          d="M15.0147 7.75071L13.5126 7.75049C12.2018 7.75029 11.0426 8.60112 10.6499 9.8517L10.25 11.1253L13.6049 11.8381C14.8506 12.1028 16.1502 11.8822 17.2388 11.2214L19.25 10.0004"
                          stroke="#5D5D5D"
                          strokeWidth="1.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                        <path
                          d="M18.2517 3.75H14.2646C13.2182 3.75 12.19 4.02366 11.282 4.54383L4.84777 8.22997C4.50828 8.42446 4.36895 8.84286 4.52406 9.20205C5.01722 10.3441 6.327 10.8894 7.48491 10.4349L10.5017 9.25056"
                          stroke="#5D5D5D"
                          strokeWidth="1.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </div>
                    <div className="persona-badge">
                      <span className="label-medium neutral-900">
                        Country Bumpkin
                      </span>
                    </div>
                  </a>
                </div>
                <div className="flex-h-16">
                  <a
                    href="#"
                    className="flex-h-6 persona-link is-placeholder"
                    onMouseEnter={() =>
                      startPersonaPreview(PERSONA_QUERIES.calmSeeker)
                    }
                    onMouseLeave={stopPersonaPreview}
                    onClick={(event) =>
                      handlePersonaClick(event, PERSONA_QUERIES.calmSeeker)
                    }
                  >
                    <div className="persona-icon">
                      <svg
                        width="24"
                        height="24"
                        viewBox="0 0 24 24"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg"
                      >
                        <path
                          d="M3.75 8.75H8.25L3.75 15.25H8.25"
                          stroke="#5D5D5D"
                          strokeWidth="1.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                        <path
                          d="M11.75 2.75H15.75L11.75 8.25H15.75"
                          stroke="#5D5D5D"
                          strokeWidth="1.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                        <path
                          d="M12.75 12.75H19.25L12.75 21.25H19.25"
                          stroke="#5D5D5D"
                          strokeWidth="1.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </div>
                    <div className="persona-badge">
                      <span className="label-medium neutral-900">
                        Calm Seeker
                      </span>
                    </div>
                  </a>
                  <a
                    href="#"
                    className="flex-h-6 persona-link is-placeholder"
                    onMouseEnter={() =>
                      startPersonaPreview(PERSONA_QUERIES.cultureVulture)
                    }
                    onMouseLeave={stopPersonaPreview}
                    onClick={(event) =>
                      handlePersonaClick(event, PERSONA_QUERIES.cultureVulture)
                    }
                  >
                    <div className="persona-icon">
                      <svg
                        width="24"
                        height="24"
                        viewBox="0 0 24 24"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg"
                      >
                        <path
                          d="M21.25 19.5C21.6642 19.5 22 19.8358 22 20.25C22 20.6642 21.6642 21 21.25 21H2.75C2.33579 21 2 20.6642 2 20.25C2 19.8358 2.33579 19.5 2.75 19.5H21.25Z"
                          fill="#5D5D5D"
                        />
                        <path
                          d="M3.93284 6.48847L11.2062 3.34324C11.7127 3.1242 12.2873 3.1242 12.7938 3.34324L20.0672 6.48847C20.7852 6.79896 21.25 7.50641 21.25 8.28867C21.25 9.37186 20.3719 10.25 19.2887 10.25H4.7113C3.62811 10.25 2.75 9.37186 2.75 8.28867C2.75 7.50641 3.21484 6.79896 3.93284 6.48847Z"
                          stroke="#5D5D5D"
                          strokeWidth="1.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                        <path
                          d="M3.75 20V10.5"
                          stroke="#5D5D5D"
                          strokeWidth="1.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                        <path
                          d="M20.25 20V10.5"
                          stroke="#5D5D5D"
                          strokeWidth="1.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                        <path
                          d="M9.25 20V13.75"
                          stroke="#5D5D5D"
                          strokeWidth="1.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                        <path
                          d="M14.75 20V13.75"
                          stroke="#5D5D5D"
                          strokeWidth="1.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                        <path
                          d="M12 8C12.5523 8 13 7.55228 13 7C13 6.44772 12.5523 6 12 6C11.4477 6 11 6.44772 11 7C11 7.55228 11.4477 8 12 8Z"
                          fill="#5D5D5D"
                        />
                      </svg>
                    </div>
                    <div className="persona-badge">
                      <span className="label-medium neutral-900">
                        Culture Vulture
                      </span>
                    </div>
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
