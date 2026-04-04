'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useLoginModal } from '@/contexts/LoginModalContext';
import { getFeatureIcon } from '../icons/feature-icons';
import {
  FEATURE_LABELS,
  FEATURE_DEFINITIONS,
  FEATURE_MODAL_ORDER,
  getFeatureExplainerCopy,
  getFeatureAnchorId,
  getFeatureValueType,
  type FeatureKey,
} from '@/lib/features';
import {
  formatFeatureValue,
  getImagePath,
  getBucketClass,
} from '../../lib/utils';
import { logger } from '../../lib/logger';
import { useToast } from '../../contexts/ToastContext';
import ConstituencySaveButton from './ConstituencySaveButton';
import {
  CONSTITUENCY_BLURBS,
  CONSTITUENCY_ONTHEMARKET_URLS,
  CONSTITUENCY_RIGHTMOVE_URLS,
  CONSTITUENCY_ZOOPLA_URLS,
} from '@/data/constituencies';

interface Feature {
  name: string;
  displayName: string;
  displayValue: string;
  bucket: string | null;
  homediveScore?: number | null;
}

interface ConstituencyData {
  constituencyName: string;
  constituency_code: string;
  displayName: string;
  features: Feature[];
  [key: string]: any;
}

interface ConstituencyModalProps {
  isOpen: boolean;
  onClose: () => void;
  constituency: ConstituencyData | null;
}

const EXPLAINER_SCROLL_OFFSET = 24;
const EXPLAINER_SCROLL_DURATION_MS = 720;

const easeInOutCubic = (progress: number) => {
  if (progress < 0.5) {
    return 4 * progress * progress * progress;
  }

  return 1 - Math.pow(-2 * progress + 2, 3) / 2;
};

export default function ConstituencyModal({
  isOpen,
  onClose,
  constituency,
}: ConstituencyModalProps) {
  const modalRef = useRef<HTMLDivElement>(null);
  const backdropRef = useRef<HTMLDivElement>(null);
  const explainerRef = useRef<HTMLDivElement>(null);
  const scrollAnimationFrameRef = useRef<number | null>(null);
  const closeTimeoutRef = useRef<number | null>(null);
  const [isClosing, setIsClosing] = useState(false);
  const [metadataLoading, setMetadataLoading] = useState(false);
  const [metadataError, setMetadataError] = useState<string | null>(null);
  const [metadata, setMetadata] = useState<any>(null);
  const [selectedFeatureKey, setSelectedFeatureKey] =
    useState<FeatureKey | null>(null);
  const { showErrorToast } = useToast();
  const { openLogin } = useLoginModal();

  const handleClose = useCallback(
    (afterClose?: () => void) => {
      setIsClosing(true);
      if (closeTimeoutRef.current !== null) {
        window.clearTimeout(closeTimeoutRef.current);
      }

      closeTimeoutRef.current = window.setTimeout(() => {
        setIsClosing(false);
        onClose();
        afterClose?.();
        closeTimeoutRef.current = null;
      }, 150);
    },
    [onClose],
  );

  const handleLoginRequired = useCallback(() => {
    handleClose(() => {
      openLogin();
    });
  }, [handleClose, openLogin]);

  // Close on Escape key
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        handleClose();
      }
    };
    if (isOpen) {
      document.addEventListener('keydown', handleEscape);
      document.body.style.overflow = 'hidden';
    }
    return () => {
      document.removeEventListener('keydown', handleEscape);
      document.body.style.overflow = '';
    };
  }, [handleClose, isOpen]);

  useEffect(() => {
    return () => {
      if (closeTimeoutRef.current !== null) {
        window.clearTimeout(closeTimeoutRef.current);
      }
    };
  }, []);

  // Close on backdrop click
  const handleBackdropClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target === backdropRef.current) {
      handleClose();
    }
  };

  // Normalise API response to the flat constituency object { constituency_code, med_house_price_24£, ... }
  const normaliseMetadataResponse = (
    data: unknown,
  ): Record<string, unknown> | null => {
    if (data == null) return null;
    if (Array.isArray(data))
      return (data[0] as Record<string, unknown>) ?? null;
    if (typeof data !== 'object') return null;
    const obj = data as Record<string, unknown>;
    if ('metadata' in obj && obj.metadata != null) {
      const inner = obj.metadata;
      if (Array.isArray(inner))
        return (inner[0] as Record<string, unknown>) ?? null;
      if (typeof inner === 'object' && inner !== null)
        return inner as Record<string, unknown>;
    }
    return obj;
  };

  // Fetch metadata when modal opens
  useEffect(() => {
    if (!isOpen || !constituency?.constituency_code) {
      setMetadata(null);
      setMetadataError(null);
      setMetadataLoading(false);
      return;
    }

    let cancelled = false;
    const code = constituency.constituency_code;

    const fetchMetadata = async () => {
      setMetadataLoading(true);
      setMetadataError(null);

      try {
        const response = await fetch(
          `/api/metadata/${encodeURIComponent(code)}`,
        );
        if (!response.ok)
          throw new Error(`Failed to fetch metadata: ${response.status}`);

        const data = await response.json();
        const payload = normaliseMetadataResponse(data);

        if (cancelled) return;
        setMetadata(payload);
      } catch (error) {
        logger.error('ConstituencyModal metadata fetch failed', error);
        if (!cancelled) {
          showErrorToast('Unable to load constituency details');
          setMetadataError(
            error instanceof Error
              ? error.message
              : 'Failed to load constituency details',
          );
        }
      } finally {
        if (!cancelled) setMetadataLoading(false);
      }
    };

    fetchMetadata();
    return () => {
      cancelled = true;
    };
  }, [isOpen, constituency?.constituency_code, showErrorToast]);

  useEffect(() => {
    setSelectedFeatureKey(null);
  }, [isOpen, constituency?.constituency_code]);

  useEffect(() => {
    return () => {
      if (scrollAnimationFrameRef.current !== null) {
        cancelAnimationFrame(scrollAnimationFrameRef.current);
      }
    };
  }, []);

  const scrollExplainerIntoView = useCallback(() => {
    const modalElement = modalRef.current;
    const explainerElement = explainerRef.current;

    if (!modalElement || !explainerElement) {
      return;
    }

    const maxScrollTop = Math.max(
      0,
      modalElement.scrollHeight - modalElement.clientHeight,
    );
    const targetScrollTop = Math.max(
      0,
      Math.min(
        explainerElement.offsetTop - EXPLAINER_SCROLL_OFFSET,
        maxScrollTop,
      ),
    );
    const startScrollTop = modalElement.scrollTop;

    if (Math.abs(targetScrollTop - startScrollTop) < 2) {
      return;
    }

    if (scrollAnimationFrameRef.current !== null) {
      cancelAnimationFrame(scrollAnimationFrameRef.current);
      scrollAnimationFrameRef.current = null;
    }

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      modalElement.scrollTop = targetScrollTop;
      return;
    }

    const animationStart = performance.now();

    const animateScroll = (timestamp: number) => {
      const elapsed = timestamp - animationStart;
      const progress = Math.min(elapsed / EXPLAINER_SCROLL_DURATION_MS, 1);
      const easedProgress = easeInOutCubic(progress);

      modalElement.scrollTop =
        startScrollTop + (targetScrollTop - startScrollTop) * easedProgress;

      if (progress < 1) {
        scrollAnimationFrameRef.current = requestAnimationFrame(animateScroll);
        return;
      }

      scrollAnimationFrameRef.current = null;
    };

    scrollAnimationFrameRef.current = requestAnimationFrame(animateScroll);
  }, []);

  const handleFeatureSelect = (featureKey: FeatureKey) => {
    if (selectedFeatureKey === featureKey) {
      scrollExplainerIntoView();
      return;
    }

    setSelectedFeatureKey(featureKey);
  };

  useEffect(() => {
    if (!selectedFeatureKey) {
      return;
    }

    scrollExplainerIntoView();
  }, [selectedFeatureKey, scrollExplainerIntoView]);

  if (!isOpen || !constituency) return null;

  const constituencyBlurb =
    CONSTITUENCY_BLURBS[constituency.constituency_code] ?? null;
  const rightmoveUrl =
    CONSTITUENCY_RIGHTMOVE_URLS[constituency.constituency_code]
      ?.rightmove_url ?? null;
  const zooplaUrl =
    CONSTITUENCY_ZOOPLA_URLS[constituency.constituency_code]?.zoopla_url ??
    null;
  const onTheMarketUrl =
    CONSTITUENCY_ONTHEMARKET_URLS[constituency.constituency_code]
      ?.onthemarket_url ?? null;

  // Data source is normalised metadata (flat object with feature keys) - fall back to the 4 sample features until metadata loads
  const rawConstituencyData =
    metadata && typeof metadata === 'object' && !Array.isArray(metadata)
      ? (metadata as Record<string, unknown>)
      : null;

  const featureMap = new Map<
    string,
    { displayValue: string; bucket: string | null }
  >();

  if (
    rawConstituencyData &&
    typeof rawConstituencyData === 'object' &&
    !Array.isArray(rawConstituencyData)
  ) {
    FEATURE_MODAL_ORDER.forEach((featureName) => {
      const value = rawConstituencyData[featureName];
      if (value !== null && value !== undefined) {
        const bucket =
          typeof value === 'object' && value !== null
            ? ((value as { bucket?: string; label?: string }).bucket ??
              (value as { bucket?: string; label?: string }).label)
            : null;
        const homediveScore =
          typeof value === 'object' && value !== null
            ? (value as { homediveScore?: number | null }).homediveScore
            : null;
        featureMap.set(featureName, {
          displayValue:
            getFeatureValueType(featureName) === 'HomeDive Score' &&
            homediveScore != null
              ? String(homediveScore)
              : formatFeatureValue(featureName, value),
          bucket: bucket ?? null,
        });
      }
    });
  }

  // If no metadata yet, seed from the 4 sample features so we can show them when not loading
  if (featureMap.size === 0 && constituency.features?.length) {
    constituency.features.forEach((f: Feature) => {
      const featureKey = f.name as FeatureKey;
      featureMap.set(f.name, {
        displayValue:
          getFeatureValueType(featureKey) === 'HomeDive Score' &&
          f.homediveScore != null
            ? String(f.homediveScore)
            : f.displayValue,
        bucket: f.bucket,
      });
    });
  }

  const imagePath = getImagePath(constituency.constituency_code, 'hq');
  const selectedFeatureDefinition = selectedFeatureKey
    ? FEATURE_DEFINITIONS[selectedFeatureKey]
    : null;
  const selectedFeatureValueType = selectedFeatureKey
    ? getFeatureValueType(selectedFeatureKey)
    : null;
  const selectedFeatureExplainerCopy = selectedFeatureKey
    ? getFeatureExplainerCopy(selectedFeatureKey)
    : null;
  const selectedFeatureMethodologyHref = selectedFeatureKey
    ? `/methodology#${getFeatureAnchorId(selectedFeatureKey)}`
    : null;

  return (
    <div
      ref={backdropRef}
      className={`constituency-modal-backdrop ${isClosing ? 'closing' : ''}`}
      onClick={handleBackdropClick}
    >
      <div
        ref={modalRef}
        className={`constituency-modal ${isClosing ? 'closing' : ''}`}
      >
        <button
          className="constituency-modal-close"
          onClick={() => handleClose()}
          aria-label="Close modal"
        >
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M7.75 7.75L16.25 16.25M16.25 7.75L7.75 16.25"
              stroke="white"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          </svg>
        </button>

        <div className="constituency-modal-top-section flex-v-24 is-520">
          <div className="constituency-modal-image-wrapper">
            <ConstituencySaveButton
              result={{
                constituencyName: constituency.constituencyName,
                constituency_code: constituency.constituency_code,
                displayName: constituency.displayName,
              }}
              onRequireLogin={handleLoginRequired}
            />
            <img
              className="constituency-modal-image"
              src={imagePath}
              alt={constituency.displayName}
            />
          </div>
          <div className="constituency-modal-text-section flex-v-6">
            <h2 className="constituency-modal-title display-medium neutral-950">
              {constituency.displayName}
            </h2>
            <p className="constituency-modal-description body-medium neutral-600">
              {constituencyBlurb ??
                'This constituency offers a strong sense of place, with a mix of local services, community life, and everyday practicality that supports a broad range of lifestyles.'}
            </p>
          </div>
        </div>

        {(rightmoveUrl || zooplaUrl || onTheMarketUrl) && (
          <>
            <div className="constituency-modal-market-links">
              <div className="constituency-modal-market-links-grid">
                {rightmoveUrl && (
                  <a
                    className="constituency-modal-market-link constituency-modal-market-link-rightmove"
                    href={rightmoveUrl}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={`View homes for sale on Rightmove for ${constituency.displayName}`}
                  >
                    <span className="label-small neutral-0">Rightmove</span>
                    <svg
                      width="16"
                      height="16"
                      viewBox="0 0 16 16"
                      fill="none"
                      xmlns="http://www.w3.org/2000/svg"
                      aria-hidden
                    >
                      <path
                        fillRule="evenodd"
                        clipRule="evenodd"
                        d="M5.33333 3.99967C5.33333 3.63149 5.63181 3.33301 6 3.33301H12C12.3682 3.33301 12.6667 3.63149 12.6667 3.99967V9.99967C12.6667 10.3679 12.3682 10.6663 12 10.6663C11.6318 10.6663 11.3333 10.3679 11.3333 9.99967V5.60915L4.63807 12.3044C4.37772 12.5647 3.95561 12.5647 3.69526 12.3044C3.43491 12.0441 3.43491 11.6219 3.69526 11.3616L10.3905 4.66634H6C5.63181 4.66634 5.33333 4.36786 5.33333 3.99967Z"
                        fill="white"
                      />
                    </svg>
                  </a>
                )}
                {zooplaUrl && (
                  <a
                    className="constituency-modal-market-link constituency-modal-market-link-zoopla"
                    href={zooplaUrl}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={`View homes for sale on Zoopla for ${constituency.displayName}`}
                  >
                    <span className="label-small neutral-0">Zoopla</span>
                    <svg
                      width="16"
                      height="16"
                      viewBox="0 0 16 16"
                      fill="none"
                      xmlns="http://www.w3.org/2000/svg"
                      aria-hidden
                    >
                      <path
                        fillRule="evenodd"
                        clipRule="evenodd"
                        d="M5.33333 3.99967C5.33333 3.63149 5.63181 3.33301 6 3.33301H12C12.3682 3.33301 12.6667 3.63149 12.6667 3.99967V9.99967C12.6667 10.3679 12.3682 10.6663 12 10.6663C11.6318 10.6663 11.3333 10.3679 11.3333 9.99967V5.60915L4.63807 12.3044C4.37772 12.5647 3.95561 12.5647 3.69526 12.3044C3.43491 12.0441 3.43491 11.6219 3.69526 11.3616L10.3905 4.66634H6C5.63181 4.66634 5.33333 4.36786 5.33333 3.99967Z"
                        fill="white"
                      />
                    </svg>
                  </a>
                )}
                {onTheMarketUrl && (
                  <a
                    className="constituency-modal-market-link constituency-modal-market-link-onthemarket"
                    href={onTheMarketUrl}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={`View homes for sale on OnTheMarket for ${constituency.displayName}`}
                  >
                    <span className="label-small neutral-0">OnTheMarket</span>
                    <svg
                      width="16"
                      height="16"
                      viewBox="0 0 16 16"
                      fill="none"
                      xmlns="http://www.w3.org/2000/svg"
                      aria-hidden
                    >
                      <path
                        fillRule="evenodd"
                        clipRule="evenodd"
                        d="M5.33333 3.99967C5.33333 3.63149 5.63181 3.33301 6 3.33301H12C12.3682 3.33301 12.6667 3.63149 12.6667 3.99967V9.99967C12.6667 10.3679 12.3682 10.6663 12 10.6663C11.6318 10.6663 11.3333 10.3679 11.3333 9.99967V5.60915L4.63807 12.3044C4.37772 12.5647 3.95561 12.5647 3.69526 12.3044C3.43491 12.0441 3.43491 11.6219 3.69526 11.3616L10.3905 4.66634H6C5.63181 4.66634 5.33333 4.36786 5.33333 3.99967Z"
                        fill="white"
                      />
                    </svg>
                  </a>
                )}
              </div>
            </div>
          </>
        )}

        <div className="constituency-modal-divider"></div>

        <div className="constituency-modal-colour-key-wrap">
          <div className="colour-key colour-key-modal">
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

        <div className="constituency-modal-features">
          {metadataError && !metadataLoading && (
            <div className="constituency-modal-error body-small neutral-600">
              {metadataError}
            </div>
          )}
          <div className="constituency-modal-features-grid">
            {FEATURE_MODAL_ORDER.map((featureKey) => {
              const resolved = featureMap.get(featureKey);
              const displayName = FEATURE_LABELS[featureKey] || featureKey;
              const isLoading = metadataLoading && !resolved;
              const isSelected = selectedFeatureKey === featureKey;

              return (
                <div
                  key={featureKey}
                  className="constituency-modal-feature-item"
                >
                  <button
                    type="button"
                    className={`constituency-modal-feature-icon-pill ${
                      isSelected ? 'is-selected' : ''
                    }`}
                    onClick={() => handleFeatureSelect(featureKey)}
                    aria-label={`Show explainer for ${displayName}`}
                    aria-pressed={isSelected}
                  >
                    <div className="feature-icon">
                      {getFeatureIcon(featureKey)}
                    </div>
                    <div className="feature-name label-small">
                      {displayName}
                    </div>
                  </button>
                  <button
                    type="button"
                    className={`constituency-modal-feature-value ${
                      isSelected ? 'is-selected' : ''
                    } ${
                      isLoading
                        ? 'constituency-modal-feature-value-loading'
                        : getBucketClass(
                            resolved?.bucket ?? null,
                            resolved?.displayValue ?? 'N/A',
                          )
                    }`}
                    onClick={() => handleFeatureSelect(featureKey)}
                    aria-label={`Show explainer for ${displayName} value`}
                    aria-pressed={isSelected}
                  >
                    {isLoading ? (
                      <div
                        className="constituency-modal-value-spinner"
                        aria-hidden
                      />
                    ) : (
                      <div className="feature-score label-small">
                        {resolved?.displayValue ?? 'N/A'}
                      </div>
                    )}
                  </button>
                </div>
              );
            })}
            <div className="constituency-modal-feature-item">
              <div className="constituency-modal-feature-icon-pill constituency-modal-feature-icon-pill-more">
                <div className="feature-icon">
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 20 20"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    aria-hidden
                  >
                    <path
                      d="M16.0416 16.0417V8.125H3.95831V16.0417C3.95831 16.9622 4.7045 17.7083 5.62498 17.7083H14.375C15.2955 17.7083 16.0416 16.9622 16.0416 16.0417Z"
                      stroke="#24A890"
                      strokeWidth="1.25"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M16.2497 3.75L13.5258 7.74808"
                      stroke="#24A890"
                      strokeWidth="1.25"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M8.125 11.4585H11.875"
                      stroke="#24A890"
                      strokeWidth="1.25"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M5.48908 3.95158C5.54504 3.92361 5.59042 3.87823 5.61839 3.82227L5.99136 3.07635C6.09791 2.86322 6.40205 2.86322 6.50861 3.07635L6.88157 3.82227C6.90955 3.87823 6.95492 3.92361 7.01088 3.95158L7.75681 4.32455C7.96993 4.43111 7.96993 4.73524 7.75681 4.8418L7.01088 5.21476C6.95492 5.24274 6.90955 5.28811 6.88157 5.34407L6.50861 6.09C6.40205 6.30312 6.09791 6.30312 5.99136 6.09L5.61839 5.34407C5.59042 5.28811 5.54504 5.24274 5.48908 5.21476L4.74316 4.8418C4.53003 4.73524 4.53003 4.43111 4.74316 4.32455L5.48908 3.95158Z"
                      fill="#24A890"
                    />
                    <path
                      d="M9.88215 2.54385C9.95215 2.50887 10.0088 2.45215 10.0438 2.38221L10.5101 1.4498C10.6432 1.1834 11.0234 1.1834 11.1566 1.4498L11.6228 2.38221C11.6578 2.45215 11.7145 2.50887 11.7845 2.54385L12.7168 3.01005C12.9832 3.14325 12.9832 3.52342 12.7168 3.65662L11.7845 4.12282C11.7145 4.15779 11.6578 4.21452 11.6228 4.28446L11.1566 5.21687C11.0234 5.48327 10.6432 5.48327 10.5101 5.21687L10.0438 4.28446C10.0088 4.21452 9.95215 4.15779 9.88215 4.12282L8.94981 3.65662C8.6834 3.52342 8.6834 3.14325 8.94981 3.01005L9.88215 2.54385Z"
                      fill="#24A890"
                    />
                  </svg>
                </div>
                <div className="feature-name label-small">More Features</div>
              </div>
              <div className="constituency-modal-feature-value constituency-modal-feature-value-soon">
                <div className="feature-score label-small">Soon</div>
              </div>
            </div>
          </div>
          <div
            ref={explainerRef}
            className={`constituency-modal-explainer ${
              selectedFeatureKey ? 'has-selection' : 'is-empty'
            }`}
            aria-label="Feature explainer"
            aria-live="polite"
          >
            {selectedFeatureDefinition &&
              selectedFeatureExplainerCopy &&
              selectedFeatureMethodologyHref && (
                <div className="flex-v-12 lhs">
                  <div className="explainer-top">
                    <div className="explainer-title-flex">
                      <div className="explainer-square" aria-hidden>
                        <div className="feature-icon">
                          {selectedFeatureKey
                            ? getFeatureIcon(selectedFeatureKey)
                            : null}
                        </div>
                      </div>
                      <h3 className="constituency-modal-explainer-title label-medium neutral-950">
                        {selectedFeatureDefinition.label}
                      </h3>
                    </div>
                    <div className="explainer-score-badge">
                      <span className="label-x-small brand-0">
                        {selectedFeatureValueType}
                      </span>
                    </div>
                  </div>
                  <p className="constituency-modal-explainer-copy body-small neutral-600">
                    {selectedFeatureExplainerCopy}
                  </p>
                </div>
              )}
            {selectedFeatureDefinition &&
              selectedFeatureExplainerCopy &&
              selectedFeatureMethodologyHref && (
                <div className="constituency-modal-explainer-link-row">
                  <a
                    className="explainer-methodology-badge"
                    href={selectedFeatureMethodologyHref}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={`Open methodology for ${selectedFeatureDefinition.label}`}
                  >
                    <span className="label-small neutral-950">Methodology</span>
                    <svg
                      width="16"
                      height="16"
                      viewBox="0 0 16 16"
                      fill="none"
                      xmlns="http://www.w3.org/2000/svg"
                      aria-hidden
                    >
                      <path
                        d="M5.82998 3.83325H12.1666M12.1666 3.83325V10.8305M12.1666 3.83325L4.33325 11.6666"
                        stroke="#24A890"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </a>
                </div>
              )}
            {!selectedFeatureKey && (
              <div className="constituency-modal-explainer-empty flex-h-6">
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 18 18"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  aria-hidden
                >
                  <path
                    d="M8.25 2.0625V3.375M12.6802 3.81994L11.6971 4.80294M4.80286 11.6971L3.81986 12.6802M3.375 8.25H2.0625M4.80286 4.80286L3.81986 3.81986M10.5992 15.7492L7.78882 8.0988C7.67715 7.79467 7.9776 7.50157 8.27887 7.62082L15.7798 10.5899C16.0712 10.7053 16.1009 11.1061 15.8296 11.2631L13.024 12.8874C12.9673 12.9202 12.9202 12.9673 12.8874 13.024L11.2757 15.8078C11.1165 16.0828 10.7088 16.0475 10.5992 15.7492Z"
                    stroke="#24A890"
                    strokeWidth="1.125"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                <span className="label-small neutral-600">
                  Click on a score to learn more about it.
                </span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
