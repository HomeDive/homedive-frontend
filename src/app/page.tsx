'use client';

import { useEffect, useRef, useState } from 'react';

import {
  allLQImageNames,
  placeholderExamples,
  SEARCH_QUERY_MAX_LENGTH,
} from '../lib/constants';
import { CuratedPersonaLinks } from '../components/home/CuratedPersonaLinks';
import { getImagePath, getRandomShuffleImages } from '../lib/utils';
import { SearchLoadingOverlay } from '../components/ui/SearchLoadingOverlay';
import { useAuth } from '../contexts/AuthContext';
import { useExtractFeatures } from '../hooks/useExtractFeatures';
import { useHomeDivePlusModal } from '../contexts/HomeDivePlusModalContext';
import { useLoginModal } from '../contexts/LoginModalContext';
import { delay, getRequiredLoadingTimelineMs } from '../lib/searchLoading';
import { useToast } from '../contexts/ToastContext';
import {
  executeSearchRequest,
  cacheSearchResult,
  getExtractedFeaturesForQuery,
  isHomeDivePlusOfferError,
  isTierALoginRequiredError,
} from '../lib/searchFlow';
import {
  getPendingSearchQuery,
  clearPendingSearchQuery,
  setSearchLoadingImages,
} from '../lib/cache';
import { canSubmitSearchQuery } from '../lib/searchQuery';
import { captureAnalyticsError, captureAnalyticsEvent } from '../lib/analytics';
import { logger } from '../lib/logger';
import { isTierALoginRequired } from '../lib/tierA';

const HOME_PENDING_QUERY_STORAGE_KEY = 'hd_pending_home_query';

const PERSONA_PREVIEW_FADE_MS = 300;

export default function Home() {
  const availableLQImages = allLQImageNames;

  const searchInputRef = useRef<HTMLTextAreaElement>(null);
  const personaPreviewTimeoutRef = useRef<number | null>(null);
  const personaStopFadeTimeoutRef = useRef<number | null>(null);
  /** Last persona query the user chose via click; hover previews restore this on mouse leave. */
  const committedPersonaQueryRef = useRef<string | null>(null);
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
  const [showCuratedInspiration, setShowCuratedInspiration] = useState(false);
  const [curatedInspirationEntered, setCuratedInspirationEntered] =
    useState(false);
  const [isInspirationButtonDismissed, setIsInspirationButtonDismissed] =
    useState(false);
  const [searchInputValue, setSearchInputValue] = useState('');

  const [isPreparingSearch, setIsPreparingSearch] = useState(false);
  const [isSearchLoading, setIsSearchLoading] = useState(false);
  const [shuffleImages, setShuffleImages] = useState<string[]>([]);
  const [loadingExtractedFeatures, setLoadingExtractedFeatures] =
    useState<Record<string, unknown> | null>(null);
  const { user, userLevel, loading: isAuthLoading } = useAuth();
  const { openLogin } = useLoginModal();
  const { openHomeDivePlusModal } = useHomeDivePlusModal();
  const { showErrorToast } = useToast();

  const { scheduleDebouncedExtract, queryRef: extractQueryRef } =
    useExtractFeatures(3000);

  useEffect(() => {
    return () => {
      if (personaPreviewTimeoutRef.current !== null) {
        window.clearTimeout(personaPreviewTimeoutRef.current);
      }
      if (personaStopFadeTimeoutRef.current !== null) {
        window.clearTimeout(personaStopFadeTimeoutRef.current);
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
    }
  }, [user]);

  const canSubmitSearch =
    canSubmitSearchQuery(searchInputValue) &&
    !isPreparingSearch &&
    !isSearchLoading;

  const openTierALoginGate = (query: string) => {
    const trimmedQuery = query.trim();
    if (typeof window !== 'undefined' && trimmedQuery) {
      window.localStorage.setItem(HOME_PENDING_QUERY_STORAGE_KEY, trimmedQuery);
    }
    captureAnalyticsEvent('search_limit_login_gate_opened', {
      query_length: trimmedQuery.length,
      user_level: userLevel ?? 'anonymous',
    });
    setIsPreparingSearch(false);
    setIsSearchLoading(false);
    openLogin(true, { showSearchLimitNotif: true });
  };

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
      preloadImg.src = getImagePath(imageName, 'mini');
    });

    // Also preload current display images for instant first hover
    currentDisplayImages.forEach((imageName) => {
      const preloadImg = new window.Image();
      preloadImg.src = getImagePath(imageName, 'mini');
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
      img.src = getImagePath(nextImage, 'mini');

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
      preloadImg.src = getImagePath(newImageToPrefetch, 'mini');

      // Update state
      setPrefetchedImages([...remainingPrefetched, newImageToPrefetch]);
      setCurrentImageIndex(nextIndex + 1);
    }
  };

  const handleClearSearch = (e: React.MouseEvent) => {
    e.preventDefault();

    if (personaPreviewTimeoutRef.current !== null) {
      window.clearTimeout(personaPreviewTimeoutRef.current);
      personaPreviewTimeoutRef.current = null;
    }
    if (personaStopFadeTimeoutRef.current !== null) {
      window.clearTimeout(personaStopFadeTimeoutRef.current);
      personaStopFadeTimeoutRef.current = null;
    }
    setIsPersonaPreviewVisible(false);
    setIsPersonaPreviewActive(false);
    committedPersonaQueryRef.current = null;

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

    captureAnalyticsEvent('search_submitted', {
      query_length: trimmed.length,
      extracted_feature_count: Object.keys(extractedFeatures).length,
      is_authenticated: Boolean(user),
      user_level: userLevel ?? 'anonymous',
    });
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
      captureAnalyticsEvent('search_completed', {
        query_length: trimmed.length,
        result_count: data.results.length,
        is_authenticated: Boolean(user),
        user_level: userLevel ?? 'anonymous',
      });
      window.location.href = `/search/${data.searchId}`;
    } catch (error) {
      if (!user && isTierALoginRequiredError(error)) {
        openTierALoginGate(trimmed);
        return;
      }
      if (isHomeDivePlusOfferError(error)) {
        setIsSearchLoading(false);
        openHomeDivePlusModal();
        return;
      }
      captureAnalyticsError('search_failed', error, {
        query_length: trimmed.length,
        is_authenticated: Boolean(user),
        user_level: userLevel ?? 'anonymous',
      });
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
        } catch (error) {
          if (isHomeDivePlusOfferError(error)) {
            setIsPreparingSearch(false);
            openHomeDivePlusModal();
            return;
          }
          setIsPreparingSearch(false);
          setShowError(true);
          showErrorToast('Search failed. Please try again.');
        }
      };

      void runPendingSearch();
    }
  }, [showErrorToast, user, userLevel, openHomeDivePlusModal]);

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
    } catch (error) {
      if (!user && isTierALoginRequiredError(error)) {
        openTierALoginGate(query);
        return;
      }
      if (isHomeDivePlusOfferError(error)) {
        setIsPreparingSearch(false);
        openHomeDivePlusModal();
        return;
      }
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

    if (!isAuthLoading && !user && isTierALoginRequired()) {
      openTierALoginGate(query);
      return;
    }

    await submitSearchQuery(query);
  };

  const startPersonaPreview = (query: string) => {
    if (isPreparingSearch || isSearchLoading) {
      return;
    }

    if (personaStopFadeTimeoutRef.current !== null) {
      window.clearTimeout(personaStopFadeTimeoutRef.current);
      personaStopFadeTimeoutRef.current = null;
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
      personaPreviewTimeoutRef.current = null;
    }, 10);
  };

  const stopPersonaPreview = () => {
    if (personaPreviewTimeoutRef.current !== null) {
      window.clearTimeout(personaPreviewTimeoutRef.current);
      personaPreviewTimeoutRef.current = null;
    }

    setIsPersonaPreviewVisible(false);

    if (personaStopFadeTimeoutRef.current !== null) {
      window.clearTimeout(personaStopFadeTimeoutRef.current);
    }

    personaStopFadeTimeoutRef.current = window.setTimeout(() => {
      personaStopFadeTimeoutRef.current = null;
      setIsPersonaPreviewActive(false);

      const baseline = committedPersonaQueryRef.current;
      const shouldRestoreCommitted =
        baseline !== null && baseline.trim() !== '';

      if (shouldRestoreCommitted) {
        if (searchInputRef.current) {
          searchInputRef.current.value = baseline;
        }
        setSearchInputValue(baseline);
        setIsTyping(true);
        extractQueryRef.current = baseline;
        scheduleDebouncedExtract();
        setPlaceholderText('');
        setIsPlaceholderTyping(false);
      } else {
        setIsTyping(false);

        if (searchInputRef.current) {
          searchInputRef.current.value = '';
        }
        setSearchInputValue('');

        setPlaceholderText('');
        setIsPlaceholderTyping(false);
        setPlaceholderIndex((prev) => (prev + 1) % placeholderExamples.length);
        personaPreviewTimeoutRef.current = window.setTimeout(() => {
          setIsPlaceholderTyping(true);
          personaPreviewTimeoutRef.current = null;
        }, 0);
      }
    }, PERSONA_PREVIEW_FADE_MS);
  };

  const handleNeedInspiration = () => {
    setIsInspirationButtonDismissed(true);
    setShowCuratedInspiration(true);
  };

  useEffect(() => {
    if (!showCuratedInspiration) {
      setCuratedInspirationEntered(false);
      return;
    }
    const id = window.setTimeout(() => setCuratedInspirationEntered(true), 10);
    return () => window.clearTimeout(id);
  }, [showCuratedInspiration]);

  const handlePersonaClick = (
    event: React.MouseEvent<HTMLAnchorElement>,
    query: string,
  ) => {
    event.preventDefault();

    committedPersonaQueryRef.current = query;

    if (personaPreviewTimeoutRef.current !== null) {
      window.clearTimeout(personaPreviewTimeoutRef.current);
      personaPreviewTimeoutRef.current = null;
    }
    if (personaStopFadeTimeoutRef.current !== null) {
      window.clearTimeout(personaStopFadeTimeoutRef.current);
      personaStopFadeTimeoutRef.current = null;
    }

    setIsPersonaPreviewActive(false);
    setIsPersonaPreviewVisible(false);

    if (searchInputRef.current) {
      searchInputRef.current.value = query;
    }
    setSearchInputValue(query);
    setIsTyping(true);
    setPlaceholderText('');
    setIsPlaceholderTyping(false);

    if (typeof window !== 'undefined') {
      window.localStorage.removeItem(HOME_PENDING_QUERY_STORAGE_KEY);
    }

    extractQueryRef.current = query;
    scheduleDebouncedExtract();

    const input = searchInputRef.current;
    if (input) {
      input.focus();
      setIsInputFocused(true);
    }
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
                  src={getImagePath('E14001334', 'mini')}
                  alt="Mini Card"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                  }}
                />
              </div>
              <div className="mini-wrapper left" onMouseEnter={handleMiniHover}>
                <img
                  src={getImagePath('E14001086', 'mini')}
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
                  src={getImagePath('E14001310', 'mini')}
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
                  <div className="flex-h-8">
                    <div
                      className="clear-search-button body-x-small"
                      onClick={handleClearSearch}
                    >
                      Clear search
                    </div>
                    <div
                      className={`unsure-button body-x-small${
                        isInspirationButtonDismissed
                          ? ' unsure-button--dismissed'
                          : ''
                      }`}
                      onClick={handleNeedInspiration}
                    >
                      Need inspiration?
                    </div>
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
            {showCuratedInspiration && (
              <div
                className={`curated-inspiration-panel${
                  curatedInspirationEntered ? ' is-visible' : ''
                }`}
              >
                <CuratedPersonaLinks
                  startPersonaPreview={startPersonaPreview}
                  stopPersonaPreview={stopPersonaPreview}
                  handlePersonaClick={handlePersonaClick}
                />
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
