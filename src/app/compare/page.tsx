'use client';

import { useEffect, useState, useRef } from 'react';
import '../../styles/components/compare.css';
import '../../styles/components/mini-cards.css';
import '../../styles/components/results.css';
import {
  allLQImageNames,
  ALL_CONSTITUENCY_NAMES,
  CONSTITUENCY_NAME_TO_CODE,
  FEATURE_LABELS,
} from '../../lib/constants';
import { getFeatureAnchorId } from '../../lib/features';
import {
  getImagePath,
  formatFeatureValue,
  getBucketClass,
} from '../../lib/utils';
import { getFeatureIcon } from '../../components/icons/feature-icons';
import { useToast } from '../../contexts/ToastContext';
import { apiFetch } from '../../lib/api';
import { logger } from '../../lib/logger';

interface ConstituencyData {
  constituency_code: string;
  constituency_name: string;
  [key: string]: any;
}

interface Feature {
  name: string;
  displayName: string;
  displayValue: string;
  bucket: string | null;
}

const RAW_VALUE_FEATURE_KEYS = new Set([
  'distance_from_airport_km',
  'distance_from_hospital_km',
  'med_house_price_24£',
]);

export default function Compare() {
  const { showErrorToast } = useToast();
  const [prefetchedImages, setPrefetchedImages] = useState<string[]>([]);
  const [shuffledImages, setShuffledImages] = useState<string[]>([]);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);

  // Autocomplete state for first input
  const [input1Value, setInput1Value] = useState('');
  const [input1Suggestions, setInput1Suggestions] = useState<string[]>([]);
  const [input1SelectedIndex, setInput1SelectedIndex] = useState(-1);
  const [input1IsOpen, setInput1IsOpen] = useState(false);
  const input1Ref = useRef<HTMLInputElement>(null);
  const dropdown1Ref = useRef<HTMLDivElement>(null);

  // Autocomplete state for second input
  const [input2Value, setInput2Value] = useState('');
  const [input2Suggestions, setInput2Suggestions] = useState<string[]>([]);
  const [input2SelectedIndex, setInput2SelectedIndex] = useState(-1);
  const [input2IsOpen, setInput2IsOpen] = useState(false);
  const input2Ref = useRef<HTMLInputElement>(null);
  const dropdown2Ref = useRef<HTMLDivElement>(null);

  // Selected constituency data
  const [selectedConstituency1, setSelectedConstituency1] =
    useState<ConstituencyData | null>(null);
  const [selectedConstituency2, setSelectedConstituency2] =
    useState<ConstituencyData | null>(null);

  // Hidden features state - stores feature names that have been removed
  const [hiddenFeatures, setHiddenFeatures] = useState<Set<string>>(new Set());

  // Hide a feature (move to pick wrapper)
  const hideFeature = (featureName: string) => {
    setHiddenFeatures((prev) => new Set([...prev, featureName]));
  };

  // Show a feature (restore from pick wrapper)
  const showFeature = (featureName: string) => {
    setHiddenFeatures((prev) => {
      const newSet = new Set(prev);
      newSet.delete(featureName);
      return newSet;
    });
  };

  const fetchConstituencyData = async (
    constituencyName: string,
  ): Promise<ConstituencyData | null> => {
    const code = CONSTITUENCY_NAME_TO_CODE[constituencyName];
    if (!code) return null;
    try {
      const response = await apiFetch(`/api/metadata/${code}`);
      if (!response.ok) {
        logger.warn('Compare metadata request failed', {
          constituencyName,
          code,
          status: response.status,
        });
        showErrorToast('Compare metadata request failed');
        return null;
      }
      const data = await response.json();
      const metadata = data.metadata ?? data;
      return {
        constituency_code: code,
        constituency_name: constituencyName,
        ...metadata,
      } as ConstituencyData;
    } catch (error) {
      logger.warn('Failed to fetch constituency data', error);
      showErrorToast('Compare metadata request failed');
      return null;
    }
  };

  // Get all features for a constituency in FEATURE_LABELS order
  const getConstituencyFeatures = (data: ConstituencyData): Feature[] => {
    return Object.entries(FEATURE_LABELS)
      .filter(([featureName]) => {
        const value = data[featureName];
        return value !== null && value !== undefined;
      })
      .map(([featureName, displayName]) => {
        const value = data[featureName];
        const bucket =
          typeof value === 'object' && value !== null
            ? ((value as any).bucket ?? (value as any).label)
            : null;
        const homediveScore =
          typeof value === 'object' && value !== null
            ? (value as { homediveScore?: number | null }).homediveScore
            : null;

        return {
          name: featureName,
          displayName,
          displayValue:
            !RAW_VALUE_FEATURE_KEYS.has(featureName) && homediveScore != null
              ? String(homediveScore)
              : formatFeatureValue(featureName, value),
          bucket: bucket || null,
        };
      });
  };

  // Initialize shuffled images and prefetch queue
  useEffect(() => {
    // Create shuffled array for better randomness
    const shuffled = [...allLQImageNames].sort(() => Math.random() - 0.5);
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
      preloadImg.src = getImagePath(imageName, 'compare-mini');
    });

    // Also preload current display images for instant first hover
    currentDisplayImages.forEach((imageName) => {
      const preloadImg = new window.Image();
      preloadImg.src = getImagePath(imageName, 'compare-mini');
    });
  }, []);

  // Filter constituencies based on search query
  const filterConstituencies = (query: string): string[] => {
    if (!query.trim()) return [];
    const lowerQuery = query.toLowerCase();
    return ALL_CONSTITUENCY_NAMES.filter((name) =>
      name.toLowerCase().includes(lowerQuery),
    ).slice(0, 10); // Limit to 10 results
  };

  // Handle input 1 changes
  const handleInput1Change = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setInput1Value(value);
    const suggestions = filterConstituencies(value);
    setInput1Suggestions(suggestions);
    setInput1SelectedIndex(-1);
    setInput1IsOpen(suggestions.length > 0 && value.trim().length > 0);
  };

  // Handle input 1 keydown
  const handleInput1KeyDown = async (
    e: React.KeyboardEvent<HTMLInputElement>,
  ) => {
    if (!input1IsOpen || input1Suggestions.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setInput1SelectedIndex((prev) =>
        prev < input1Suggestions.length - 1 ? prev + 1 : prev,
      );
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setInput1SelectedIndex((prev) => (prev > 0 ? prev - 1 : -1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (
        input1SelectedIndex >= 0 &&
        input1SelectedIndex < input1Suggestions.length
      ) {
        const selected = input1Suggestions[input1SelectedIndex];
        setInput1Value(selected);
        setInput1IsOpen(false);
        setInput1Suggestions([]);
        setInput1SelectedIndex(-1);

        // Fetch constituency data
        const data = await fetchConstituencyData(selected);
        setSelectedConstituency1(data);
      }
    } else if (e.key === 'Escape') {
      setInput1IsOpen(false);
      setInput1Suggestions([]);
      setInput1SelectedIndex(-1);
    }
  };

  // Handle input 1 suggestion click
  const handleInput1SuggestionClick = async (suggestion: string) => {
    setInput1Value(suggestion);
    setInput1IsOpen(false);
    setInput1Suggestions([]);
    setInput1SelectedIndex(-1);
    input1Ref.current?.blur();

    // Fetch constituency data
    const data = await fetchConstituencyData(suggestion);
    setSelectedConstituency1(data);
  };

  // Handle input 2 changes
  const handleInput2Change = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setInput2Value(value);
    const suggestions = filterConstituencies(value);
    setInput2Suggestions(suggestions);
    setInput2SelectedIndex(-1);
    setInput2IsOpen(suggestions.length > 0 && value.trim().length > 0);
  };

  // Handle input 2 keydown
  const handleInput2KeyDown = async (
    e: React.KeyboardEvent<HTMLInputElement>,
  ) => {
    if (!input2IsOpen || input2Suggestions.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setInput2SelectedIndex((prev) =>
        prev < input2Suggestions.length - 1 ? prev + 1 : prev,
      );
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setInput2SelectedIndex((prev) => (prev > 0 ? prev - 1 : -1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (
        input2SelectedIndex >= 0 &&
        input2SelectedIndex < input2Suggestions.length
      ) {
        const selected = input2Suggestions[input2SelectedIndex];
        setInput2Value(selected);
        setInput2IsOpen(false);
        setInput2Suggestions([]);
        setInput2SelectedIndex(-1);

        // Fetch constituency data
        const data = await fetchConstituencyData(selected);
        setSelectedConstituency2(data);
      }
    } else if (e.key === 'Escape') {
      setInput2IsOpen(false);
      setInput2Suggestions([]);
      setInput2SelectedIndex(-1);
    }
  };

  // Handle input 2 suggestion click
  const handleInput2SuggestionClick = async (suggestion: string) => {
    setInput2Value(suggestion);
    setInput2IsOpen(false);
    setInput2Suggestions([]);
    setInput2SelectedIndex(-1);
    input2Ref.current?.blur();

    // Fetch constituency data
    const data = await fetchConstituencyData(suggestion);
    setSelectedConstituency2(data);
  };

  // Close dropdowns when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        input1Ref.current &&
        !input1Ref.current.contains(event.target as Node) &&
        dropdown1Ref.current &&
        !dropdown1Ref.current.contains(event.target as Node)
      ) {
        setInput1IsOpen(false);
      }
      if (
        input2Ref.current &&
        !input2Ref.current.contains(event.target as Node) &&
        dropdown2Ref.current &&
        !dropdown2Ref.current.contains(event.target as Node)
      ) {
        setInput2IsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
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
      img.src = getImagePath(nextImage, 'compare-mini');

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
      preloadImg.src = getImagePath(newImageToPrefetch, 'compare-mini');

      // Update state
      setPrefetchedImages([...remainingPrefetched, newImageToPrefetch]);
      setCurrentImageIndex(nextIndex + 1);
    }
  };

  return (
    <div className="page-wrapper is-fade-in">
      <section className="section is-hero">
        <div className="container is-gap-60">
          <div className="our-story-flex">
            <div className="flex-v-16">
              <div className="minis compare-minis">
                <div className="compare-badge">
                  <svg
                    width="24"
                    height="24"
                    viewBox="0 0 24 24"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      d="M12.0002 16.25V20.25M12.0002 16.25H6.03648C5.38663 16.25 4.7773 15.9343 4.40254 15.4034L2.81431 13.1534C2.32622 12.4619 2.32622 11.5381 2.81431 10.8466L4.40254 8.59663C4.7773 8.06573 5.38663 7.75 6.03648 7.75H11.0002C11.5525 7.75 12.0002 8.19772 12.0002 8.75V16.25ZM13.0002 3.75H17.9639C18.6137 3.75 19.223 4.06573 19.5978 4.59663L21.186 6.84663C21.6741 7.53809 21.6741 8.46191 21.186 9.15337L19.5978 11.4034C19.223 11.9343 18.6137 12.25 17.9639 12.25H13.0002C12.4479 12.25 12.0002 11.8023 12.0002 11.25V4.75C12.0002 4.19772 12.4479 3.75 13.0002 3.75Z"
                      stroke="#F1FCF8"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </div>
                <div
                  className="mini-wrapper compare-mini-left"
                  onMouseEnter={handleMiniHover}
                >
                  <img
                    src={getImagePath('E14001334', 'compare-mini')}
                    alt="Mini Card Left"
                    onError={(e) => {
                      e.currentTarget.style.display = 'none';
                    }}
                  />
                </div>
                <div
                  className="mini-wrapper compare-mini-right"
                  onMouseEnter={handleMiniHover}
                >
                  <img
                    src={getImagePath('E14001086', 'compare-mini')}
                    alt="Mini Card Right"
                    onError={(e) => {
                      e.currentTarget.style.display = 'none';
                    }}
                  />
                </div>
              </div>
              <div className="flex-v-8">
                <div className="display-large neutral-950">Compare Areas</div>
                <div className="body-large neutral-600">
                  Select two constituencies to see how they stack up
                </div>
              </div>
            </div>
          </div>
          <div className="compare-content-flex">
            <div className="compare-wrapper">
              <div className="search-compare-flex">
                <div className="flex-v-16">
                  <div className="compare-number-pill">
                    <svg
                      width="13"
                      height="18"
                      viewBox="0 0 13 18"
                      fill="none"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <path
                        d="M12.0479 14.784V17.04H-8.97944e-05V14.784H12.0479ZM2.78391 2.76004C3.74391 2.76004 4.43991 2.54404 4.87191 2.11204C5.31991 1.66404 5.54391 0.960038 5.54391 3.8147e-05H7.43991V17.04H5.08791V4.72804H0.81591V2.76004H2.78391Z"
                        fill="white"
                      />
                    </svg>
                  </div>
                  <div className="flex-v-16">
                    <div className="display-x-small neutral-950">
                      Add your first area
                    </div>
                    <div className="compare-search-wrapper">
                      <input
                        ref={input1Ref}
                        type="text"
                        className="compare-search-input"
                        placeholder="Start typing constituency here..."
                        value={input1Value}
                        onChange={handleInput1Change}
                        onKeyDown={handleInput1KeyDown}
                        onFocus={() => {
                          if (
                            input1Suggestions.length > 0 &&
                            input1Value.trim().length > 0
                          ) {
                            setInput1IsOpen(true);
                          }
                        }}
                      />
                      {input1IsOpen && input1Suggestions.length > 0 && (
                        <div
                          ref={dropdown1Ref}
                          className="compare-autocomplete-dropdown"
                        >
                          {input1Suggestions.map((suggestion, index) => (
                            <div
                              key={suggestion}
                              className={`compare-autocomplete-item ${
                                index === input1SelectedIndex ? 'selected' : ''
                              }`}
                              onClick={() =>
                                handleInput1SuggestionClick(suggestion)
                              }
                              onMouseEnter={() => setInput1SelectedIndex(index)}
                            >
                              {suggestion}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
                <div className="flex-v-16">
                  <div className="compare-number-pill">
                    <svg
                      width="13"
                      height="18"
                      viewBox="0 0 13 18"
                      fill="none"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <path
                        d="M0.312219 5.54395C0.456219 4.47195 0.792219 3.51995 1.32022 2.68795C1.84822 1.85595 2.55222 1.19995 3.43222 0.719949C4.32822 0.23995 5.33622 -5.00679e-05 6.45622 -5.00679e-05C7.49622 -5.00679e-05 8.43222 0.21595 9.26422 0.647949C10.1122 1.07995 10.7762 1.67195 11.2562 2.42395C11.7362 3.15995 11.9762 3.99195 11.9762 4.91995C11.9762 6.07195 11.5922 7.09595 10.8242 7.99195C10.0722 8.88795 8.98422 9.75995 7.56022 10.6079C6.58422 11.1679 5.57622 11.8959 4.53622 12.792C3.51222 13.6719 2.97622 14.4639 2.92822 15.168H12.0962V17.424H0.000218809C0.000218809 15.952 0.256219 14.704 0.768219 13.68C1.29622 12.6559 1.93622 11.8239 2.68822 11.1839C3.45622 10.5279 4.46422 9.79995 5.71222 8.99995C5.96822 8.83995 6.22422 8.67995 6.48022 8.51995C6.70422 8.35995 6.93622 8.19995 7.17622 8.03995C7.92822 7.52795 8.50422 7.01595 8.90422 6.50395C9.32022 5.97595 9.52822 5.44795 9.52822 4.91995C9.52822 4.40795 9.39222 3.95195 9.12022 3.55195C8.86422 3.15195 8.50422 2.83995 8.04022 2.61595C7.57622 2.37595 7.04822 2.25595 6.45622 2.25595C5.46422 2.25595 4.64822 2.55995 4.00822 3.16795C3.38422 3.75995 2.96822 4.60795 2.76022 5.71195L0.312219 5.54395Z"
                        fill="white"
                      />
                    </svg>
                  </div>
                  <div className="flex-v-16">
                    <div className="display-x-small neutral-950">
                      Add your second area
                    </div>
                    <div className="compare-search-wrapper">
                      <input
                        ref={input2Ref}
                        type="text"
                        className="compare-search-input"
                        placeholder="Start typing constituency here..."
                        value={input2Value}
                        onChange={handleInput2Change}
                        onKeyDown={handleInput2KeyDown}
                        onFocus={() => {
                          if (
                            input2Suggestions.length > 0 &&
                            input2Value.trim().length > 0
                          ) {
                            setInput2IsOpen(true);
                          }
                        }}
                      />
                      {input2IsOpen && input2Suggestions.length > 0 && (
                        <div
                          ref={dropdown2Ref}
                          className="compare-autocomplete-dropdown"
                        >
                          {input2Suggestions.map((suggestion, index) => (
                            <div
                              key={suggestion}
                              className={`compare-autocomplete-item ${
                                index === input2SelectedIndex ? 'selected' : ''
                              }`}
                              onClick={() =>
                                handleInput2SuggestionClick(suggestion)
                              }
                              onMouseEnter={() => setInput2SelectedIndex(index)}
                            >
                              {suggestion}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Compare Results - Only show when BOTH constituencies are selected */}
            {selectedConstituency1 && selectedConstituency2 && (
              <div className="compare-results-container">
                {/* Header row with both images and names */}
                <div className="compare-header-row">
                  <div className="compare-header-left">
                    <div className="compare-image-wrapper">
                      <img
                        className="compare-image"
                        src={getImagePath(
                          selectedConstituency1.constituency_code,
                          'mini',
                        )}
                        alt={selectedConstituency1.constituency_name}
                        onError={(e) => {
                          e.currentTarget.style.display = 'none';
                        }}
                      />
                    </div>
                    <div className="display-x-small neutral-950 compare-constituency-name">
                      {selectedConstituency1.constituency_name?.replace(
                        /\s+and\s+/g,
                        ' & ',
                      )}
                    </div>
                  </div>
                  <div className="compare-header-right">
                    <div className="compare-image-wrapper">
                      <img
                        className="compare-image"
                        src={getImagePath(
                          selectedConstituency2.constituency_code,
                          'mini',
                        )}
                        alt={selectedConstituency2.constituency_name}
                        onError={(e) => {
                          e.currentTarget.style.display = 'none';
                        }}
                      />
                    </div>
                    <div className="display-x-small neutral-950 compare-constituency-name">
                      {selectedConstituency2.constituency_name?.replace(
                        /\s+and\s+/g,
                        ' & ',
                      )}
                    </div>
                  </div>
                </div>

                {/* Feature comparison rows */}
                <div className="compare-features-container">
                  {getConstituencyFeatures(selectedConstituency1)
                    .filter((feature) => !hiddenFeatures.has(feature.name))
                    .sort((a, b) =>
                      a.displayName.localeCompare(b.displayName, undefined, {
                        sensitivity: 'base',
                      }),
                    )
                    .map((feature1) => {
                      const features2 = getConstituencyFeatures(
                        selectedConstituency2,
                      );
                      const feature2 = features2.find(
                        (f) => f.name === feature1.name,
                      );

                      return (
                        <div
                          key={feature1.name}
                          className="compare-feature-comparison-row"
                        >
                          {/* Close button - appears on hover */}
                          <div
                            className="compare-close"
                            onClick={() => hideFeature(feature1.name)}
                          >
                            <svg
                              width="20"
                              height="20"
                              viewBox="0 0 20 20"
                              fill="none"
                              xmlns="http://www.w3.org/2000/svg"
                            >
                              <path
                                fillRule="evenodd"
                                clipRule="evenodd"
                                d="M6.01655 6.01643C6.26063 5.77235 6.65636 5.77235 6.90044 6.01643L10.0002 9.11616L13.0999 6.01643C13.344 5.77235 13.7397 5.77235 13.9838 6.01643C14.2278 6.26051 14.2278 6.65624 13.9838 6.90032L10.884 10L13.9838 13.0998C14.2278 13.3438 14.2278 13.7396 13.9838 13.9836C13.7397 14.2277 13.344 14.2277 13.0999 13.9836L10.0002 10.8839L6.90044 13.9836C6.65636 14.2277 6.26063 14.2277 6.01655 13.9836C5.77248 13.7396 5.77248 13.3438 6.01655 13.0998L9.11628 10L6.01655 6.90032C5.77248 6.65624 5.77248 6.26051 6.01655 6.01643Z"
                                fill="#5D5D5D"
                              />
                            </svg>
                          </div>
                          {/* Left side: icon-pill + value */}
                          <div className="compare-feature-left">
                            <a
                              className="compare-feature-icon-pill"
                              href={`/methodology#${getFeatureAnchorId(feature1.name)}`}
                              target="_blank"
                              rel="noreferrer"
                              aria-label={`Open methodology for ${feature1.displayName}`}
                            >
                              <div className="feature-icon">
                                {getFeatureIcon(feature1.name)}
                              </div>
                              <div className="feature-name label-small">
                                {feature1.displayName}
                              </div>
                            </a>
                            <div
                              className={`compare-feature-value ${getBucketClass(
                                feature1.bucket,
                                feature1.displayValue,
                              )}`}
                            >
                              <div className="feature-score label-small">
                                {feature1.displayValue}
                              </div>
                            </div>
                          </div>

                          {/* Divider line - fills available space */}
                          <div className="compare-feature-divider" />

                          {/* Right side: value + icon-pill (reversed order) */}
                          <div className="compare-feature-right">
                            <div
                              className={`compare-feature-value ${getBucketClass(
                                feature2?.bucket || null,
                                feature2?.displayValue || 'N/A',
                              )}`}
                            >
                              <div className="feature-score label-small">
                                {feature2?.displayValue || 'N/A'}
                              </div>
                            </div>
                            <a
                              className="compare-feature-icon-pill"
                              href={`/methodology#${getFeatureAnchorId(feature1.name)}`}
                              target="_blank"
                              rel="noreferrer"
                              aria-label={`Open methodology for ${feature1.displayName}`}
                            >
                              <div className="feature-icon">
                                {getFeatureIcon(feature1.name)}
                              </div>
                              <div className="feature-name label-small">
                                {feature1.displayName}
                              </div>
                            </a>
                          </div>
                        </div>
                      );
                    })}
                </div>
              </div>
            )}

            {/* Features Pick Wrapper - shows hidden features that can be restored */}
            {hiddenFeatures.size > 0 &&
              selectedConstituency1 &&
              selectedConstituency2 && (
                <div className="features-pick-wrapper">
                  <div className="label-small neutral-800 features-pick-label">
                    Click to add back a comparison feature
                  </div>
                  <div className="features-pick-divider" />
                  <div className="features-pick-pills">
                    {getConstituencyFeatures(selectedConstituency1)
                      .filter((feature) => hiddenFeatures.has(feature.name))
                      .map((feature) => (
                        <div
                          key={feature.name}
                          className="compare-feature-icon-pill is-clickable"
                          onClick={() => showFeature(feature.name)}
                        >
                          <div className="feature-icon">
                            {getFeatureIcon(feature.name)}
                          </div>
                          <div className="feature-name label-small">
                            {feature.displayName}
                          </div>
                        </div>
                      ))}
                  </div>
                </div>
              )}
          </div>
        </div>
      </section>
    </div>
  );
}
