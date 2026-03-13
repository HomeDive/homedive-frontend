'use client';
import { useEffect, useRef, useState } from 'react';
import { getFeatureIcon } from '../icons/feature-icons';
import {
  FEATURE_KEYS,
  FEATURE_LABELS,
  getFeatureAnchorId,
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

export default function ConstituencyModal({
  isOpen,
  onClose,
  constituency,
}: ConstituencyModalProps) {
  const modalRef = useRef<HTMLDivElement>(null);
  const backdropRef = useRef<HTMLDivElement>(null);
  const [isClosing, setIsClosing] = useState(false);
  const [metadataLoading, setMetadataLoading] = useState(false);
  const [metadataError, setMetadataError] = useState<string | null>(null);
  const [metadata, setMetadata] = useState<any>(null);
  const { showErrorToast } = useToast();

  const allFeatureKeys = [
    ...FEATURE_KEYS.filter(
      (featureKey) => featureKey !== 'med_house_price_24£',
    ),
    'med_house_price_24£',
  ] as FeatureKey[];

  // Handle close with animation
  const handleClose = () => {
    setIsClosing(true);
    setTimeout(() => {
      setIsClosing(false);
      onClose();
    }, 150);
  };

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
  }, [isOpen]);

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
  const rawValueFeatureKeys = new Set([
    'distance_from_airport_km',
    'distance_from_hospital_km',
    'med_house_price_24£',
  ]);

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
    allFeatureKeys.forEach((featureName) => {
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
            !rawValueFeatureKeys.has(featureName) && homediveScore != null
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
      featureMap.set(f.name, {
        displayValue:
          !rawValueFeatureKeys.has(f.name) && f.homediveScore != null
            ? String(f.homediveScore)
            : f.displayValue,
        bucket: f.bucket,
      });
    });
  }

  const imagePath = getImagePath(constituency.constituency_code, 'hq');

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
          onClick={handleClose}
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
            {allFeatureKeys.map((featureKey) => {
              const resolved = featureMap.get(featureKey);
              const displayName = FEATURE_LABELS[featureKey] || featureKey;
              const isLoading = metadataLoading && !resolved;

              return (
                <div
                  key={featureKey}
                  className="constituency-modal-feature-item"
                >
                  <a
                    className="constituency-modal-feature-icon-pill"
                    href={`/methodology#${getFeatureAnchorId(featureKey)}`}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={`Open methodology for ${displayName}`}
                  >
                    <div className="feature-icon">
                      {getFeatureIcon(featureKey)}
                    </div>
                    <div className="feature-name label-small">
                      {displayName}
                    </div>
                  </a>
                  <div
                    className={`constituency-modal-feature-value ${
                      isLoading
                        ? 'constituency-modal-feature-value-loading'
                        : getBucketClass(
                            resolved?.bucket ?? null,
                            resolved?.displayValue ?? 'N/A',
                          )
                    }`}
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
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
