'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { FEATURE_LABELS, loadingTexts } from '@/lib/constants';
import { getFeatureIcon } from '../icons/feature-icons';
import { getImagePath } from '@/lib/utils';

type SearchLoadingOverlayProps = {
  isActive: boolean;
  shuffleImages: string[];
  extractedFeatures?: Record<string, unknown> | null;
  className?: string;
  style?: React.CSSProperties;
  minVisibleMs?: number;
};

const MAX_EXTRACTED_BADGES = 4;
const EXTRACTED_BADGE_STAGGER_MS = 180;
const EXTRACTED_LOCATION_KEYS = new Set([
  'extracted_location_preference',
  'extracted_location_not_preference',
]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function getDisplayFeatureKeys(
  extractedFeatures: Record<string, unknown> | null | undefined,
): string[] {
  if (!extractedFeatures) return [];

  const orderedKeys: string[] = [];
  const seen = new Set<string>();
  const addKey = (key: string) => {
    if (!key || seen.has(key) || EXTRACTED_LOCATION_KEYS.has(key)) return;
    seen.add(key);
    orderedKeys.push(key);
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

  if (orderedKeys.length === 0) {
    Object.keys(extractedFeatures).forEach((key) => {
      if (key.startsWith('extracted_')) return;
      addKey(key);
    });
  }

  return orderedKeys.slice(0, MAX_EXTRACTED_BADGES);
}

function chunkFeatureKeys(featureKeys: string[]): string[][] {
  const rows: string[][] = [];
  for (let i = 0; i < featureKeys.length; i += 2) {
    rows.push(featureKeys.slice(i, i + 2));
  }
  return rows;
}

export function SearchLoadingOverlay({
  isActive,
  shuffleImages,
  extractedFeatures,
  className,
  style,
  minVisibleMs = 2000,
}: SearchLoadingOverlayProps) {
  const [isOverlayActive, setIsOverlayActive] = useState(isActive);
  const [isLoadExtractedVisible, setIsLoadExtractedVisible] = useState(false);
  const [revealedFeatureCount, setRevealedFeatureCount] = useState(0);
  const [loadingTextIndex, setLoadingTextIndex] = useState(0);
  const [loadingTextOpacity, setLoadingTextOpacity] = useState(0);
  const [loadingTextTransform, setLoadingTextTransform] =
    useState('translateY(6px)');
  const [isCardShuffling, setIsCardShuffling] = useState(false);
  const animationRef = useRef<NodeJS.Timeout | null>(null);
  const shuffleRef = useRef<NodeJS.Timeout | null>(null);
  const loadExtractedTimerRef = useRef<NodeJS.Timeout | null>(null);
  const extractedBadgeTimersRef = useRef<NodeJS.Timeout[]>([]);
  const hideDelayRef = useRef<NodeJS.Timeout | null>(null);
  const activeSinceRef = useRef<number | null>(isActive ? Date.now() : null);
  const displayFeatureKeys = useMemo(
    () => getDisplayFeatureKeys(extractedFeatures),
    [extractedFeatures],
  );
  const displayFeatureRows = useMemo(
    () => chunkFeatureKeys(displayFeatureKeys),
    [displayFeatureKeys],
  );
  useEffect(() => {
    if (isActive) {
      if (hideDelayRef.current) {
        clearTimeout(hideDelayRef.current);
        hideDelayRef.current = null;
      }
      if (!isOverlayActive) {
        setIsOverlayActive(true);
      }
      if (activeSinceRef.current === null) {
        activeSinceRef.current = Date.now();
      }
      return;
    }

    if (!isOverlayActive) {
      activeSinceRef.current = null;
      return;
    }

    const activeSince = activeSinceRef.current ?? Date.now();
    const elapsedMs = Date.now() - activeSince;
    const remainingMs = Math.max(0, minVisibleMs - elapsedMs);

    hideDelayRef.current = setTimeout(() => {
      setIsOverlayActive(false);
      activeSinceRef.current = null;
      hideDelayRef.current = null;
    }, remainingMs);

    return () => {
      if (hideDelayRef.current) {
        clearTimeout(hideDelayRef.current);
        hideDelayRef.current = null;
      }
    };
  }, [isActive, isOverlayActive, minVisibleMs]);

  useEffect(() => {
    if (!isOverlayActive) {
      if (loadExtractedTimerRef.current) {
        clearTimeout(loadExtractedTimerRef.current);
        loadExtractedTimerRef.current = null;
      }
      setIsLoadExtractedVisible(false);
      setRevealedFeatureCount(0);
      return;
    }

    setIsLoadExtractedVisible(false);
    loadExtractedTimerRef.current = setTimeout(() => {
      setIsLoadExtractedVisible(true);
      loadExtractedTimerRef.current = null;
    }, 1000);

    return () => {
      if (loadExtractedTimerRef.current) {
        clearTimeout(loadExtractedTimerRef.current);
        loadExtractedTimerRef.current = null;
      }
    };
  }, [isOverlayActive]);

  useEffect(() => {
    extractedBadgeTimersRef.current.forEach((timerId) => clearTimeout(timerId));
    extractedBadgeTimersRef.current = [];
    setRevealedFeatureCount(0);

    if (
      !isOverlayActive ||
      !isLoadExtractedVisible ||
      displayFeatureKeys.length === 0
    ) {
      return;
    }

    displayFeatureKeys.forEach((_, index) => {
      const timerId = setTimeout(() => {
        setRevealedFeatureCount(index + 1);
      }, index * EXTRACTED_BADGE_STAGGER_MS);
      extractedBadgeTimersRef.current.push(timerId);
    });

    return () => {
      extractedBadgeTimersRef.current.forEach((timerId) =>
        clearTimeout(timerId),
      );
      extractedBadgeTimersRef.current = [];
    };
  }, [isOverlayActive, isLoadExtractedVisible, displayFeatureKeys]);

  useEffect(() => {
    if (!isOverlayActive) {
      if (animationRef.current) {
        clearTimeout(animationRef.current);
        animationRef.current = null;
      }
      return;
    }
    const animateText = () => {
      setLoadingTextOpacity(1);
      setLoadingTextTransform('translateY(0px)');
      const fadeOutTimeout = setTimeout(() => {
        setLoadingTextOpacity(0);
        setLoadingTextTransform('translateY(-6px)');
        const nextTextTimeout = setTimeout(() => {
          setLoadingTextIndex((prev) => (prev + 1) % loadingTexts.length);
          setLoadingTextTransform('translateY(6px)');
          animationRef.current = setTimeout(animateText, 50);
        }, 150);
        animationRef.current = nextTextTimeout;
      }, 2000);
      animationRef.current = fadeOutTimeout;
    };
    animationRef.current = setTimeout(animateText, 500);
    return () => {
      if (animationRef.current) clearTimeout(animationRef.current);
    };
  }, [isOverlayActive]);

  useEffect(() => {
    if (!isOverlayActive) {
      if (shuffleRef.current) {
        clearTimeout(shuffleRef.current);
        shuffleRef.current = null;
      }
      return;
    }
    const startShuffle = () => {
      setIsCardShuffling(true);
      shuffleRef.current = setTimeout(() => {
        setIsCardShuffling(false);
        shuffleRef.current = setTimeout(startShuffle, 100);
      }, 3000);
    };
    shuffleRef.current = setTimeout(startShuffle, 500);
    return () => {
      if (shuffleRef.current) clearTimeout(shuffleRef.current);
    };
  }, [isOverlayActive]);

  if (!isOverlayActive) return null;

  return (
    <div className={className} style={style}>
      <div className="loading-content">
        <div className="card-shuffle-wrapper">
          <ul
            className={`card-shuffle-list ${isCardShuffling ? 'is-shuffling' : ''}`}
          >
            {[0, 1, 2].map((cardIndex) => (
              <li
                key={cardIndex}
                className="card-shuffle-item"
                data-card={cardIndex}
              >
                <div className="card-shuffle">
                  <img
                    src={getImagePath(
                      shuffleImages[cardIndex] ?? 'E14001334',
                      'lq',
                    )}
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
              transition:
                'opacity 150ms ease, transform 300ms cubic-bezier(0.6, 0.6, 0, 1)',
              color: 'var(--neutral-400)',
            }}
          >
            {loadingTexts[loadingTextIndex] ?? ''}
          </div>
        </div>
        <div
          className={`load-extracted-div ${isLoadExtractedVisible ? 'is-visible' : ''}`}
        >
          <div className="loading-green-pill">
            <svg
              width="22"
              height="22"
              viewBox="0 0 22 22"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M18.5625 18.5625L14.7826 14.7827M14.7826 14.7827C13.58 15.9854 11.9185 16.7292 10.0833 16.7292C6.41295 16.7292 3.4375 13.7537 3.4375 10.0833C3.4375 6.96716 5.58226 4.35189 8.47615 3.63318M14.7826 14.7827C15.6232 13.942 16.2398 12.8773 16.5347 11.6857"
                stroke="white"
                strokeWidth="1.375"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M15.8038 3.83633L15.165 2.17548C15.0857 1.9693 14.8876 1.83325 14.6667 1.83325C14.4457 1.83325 14.2477 1.9693 14.1684 2.17548L13.5295 3.83633C13.4365 4.07842 13.2452 4.26972 13.0031 4.36284L11.3422 5.00163C11.136 5.08093 11 5.27901 11 5.49992C11 5.72083 11.136 5.91891 11.3422 5.99821L13.0031 6.637C13.2452 6.73011 13.4365 6.92142 13.5295 7.1635L14.1684 8.82436C14.2477 9.03053 14.4457 9.16658 14.6667 9.16658C14.8876 9.16658 15.0857 9.03053 15.165 8.82436L15.8038 7.1635C15.8968 6.92142 16.0881 6.73011 16.3302 6.637L17.9911 5.99821C18.1973 5.91891 18.3333 5.72083 18.3333 5.49992C18.3333 5.27901 18.1973 5.08093 17.9911 5.00163L16.3302 4.36284C16.0881 4.26972 15.8968 4.07842 15.8038 3.83633Z"
                fill="white"
              />
            </svg>
            <div className="body-medium neutral-0">
              Searching based on what matters to you...
            </div>
          </div>
          {displayFeatureRows.length > 0 && (
            <div className="load-extracted-features-rows">
              {displayFeatureRows.map((row, rowIndex) => (
                <div
                  key={`load-extracted-row-${rowIndex}`}
                  className="load-extracted-features-row"
                >
                  {row.map((featureKey, colIndex) => {
                    const label =
                      FEATURE_LABELS[
                        featureKey as keyof typeof FEATURE_LABELS
                      ] ?? featureKey;
                    const featureIndex = rowIndex * 2 + colIndex;
                    const isVisible = featureIndex < revealedFeatureCount;
                    return (
                      <div
                        key={featureKey}
                        className={`load-extracted-feature-icon-pill ${isVisible ? 'is-visible' : ''}`}
                      >
                        <div className="feature-icon">
                          {getFeatureIcon(featureKey)}
                        </div>
                        <div className="feature-name label-small">{label}</div>
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
