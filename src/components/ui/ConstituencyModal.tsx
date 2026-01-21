"use client";

import { useEffect, useRef, useState } from "react";
import { getFeatureIcon } from "../icons/feature-icons";
import { FEATURE_LABELS } from "../../lib/constants";
import { formatFeatureValue, getImagePath, getBucketClass } from "../../lib/utils";

interface Feature {
  name: string;
  displayName: string;
  displayValue: string;
  bucket: string | null;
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
  rawData?: any;
}

export default function ConstituencyModal({
  isOpen,
  onClose,
  constituency,
  rawData,
}: ConstituencyModalProps) {
  const modalRef = useRef<HTMLDivElement>(null);
  const backdropRef = useRef<HTMLDivElement>(null);
  const [isClosing, setIsClosing] = useState(false);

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
      if (e.key === "Escape" && isOpen) {
        handleClose();
      }
    };
    if (isOpen) {
      document.addEventListener("keydown", handleEscape);
      document.body.style.overflow = "hidden";
    }
    return () => {
      document.removeEventListener("keydown", handleEscape);
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  // Close on backdrop click
  const handleBackdropClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target === backdropRef.current) {
      handleClose();
    }
  };

  if (!isOpen || !constituency) return null;

  // Get all features from raw data if available, otherwise use processed features
  const rawConstituencyData = rawData || (constituency as any).rawData;
  const allFeatures: Feature[] = rawConstituencyData
    ? Object.keys(FEATURE_LABELS)
        .filter((featureName) => {
          const value = rawConstituencyData[featureName];
          return value !== null && value !== undefined;
        })
        .map((featureName) => {
          const value = rawConstituencyData[featureName];
          const bucket =
            typeof value === "object" && value !== null
              ? (value as any).bucket ?? (value as any).label
              : null;
          return {
            name: featureName,
            displayName:
              FEATURE_LABELS[featureName as keyof typeof FEATURE_LABELS] ||
              featureName,
            displayValue: formatFeatureValue(featureName, value),
            bucket: bucket || null,
          };
        })
    : constituency.features;

  const imagePath = getImagePath(constituency.constituency_code, "hq");

  return (
    <div
      ref={backdropRef}
      className={`constituency-modal-backdrop ${isClosing ? 'closing' : ''}`}
      onClick={handleBackdropClick}
    >
      <div ref={modalRef} className={`constituency-modal ${isClosing ? 'closing' : ''}`}>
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
              d="M18 6L6 18M6 6L18 18"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>

        <div className="constituency-modal-content">
          <div className="constituency-modal-header">
            <div className="constituency-modal-image-wrapper">
              <img
                className="constituency-modal-image"
                src={imagePath}
                alt={constituency.displayName}
              />
            </div>
            <div className="constituency-modal-title-section">
              <h2 className="constituency-modal-title display-medium">
                {constituency.displayName}
              </h2>
              <p className="constituency-modal-description body-medium">
                This constituency is a vibrant and well-connected constituency,
                known for its riverside charm, thriving local communities, and
                proximity to central London and many other parts of the city.
              </p>
            </div>
          </div>

          <div className="constituency-modal-features">
            <div className="constituency-modal-features-grid">
              {allFeatures.map((feature, index) => (
                <div key={index} className="constituency-modal-feature-item">
                  <div className="constituency-modal-feature-icon-pill">
                    <div className="feature-icon">
                      {getFeatureIcon(feature.name)}
                    </div>
                    <div className="feature-name label-small">
                      {feature.displayName}
                    </div>
                  </div>
                  <div
                    className={`constituency-modal-feature-value ${getBucketClass(
                      feature.bucket,
                      feature.displayValue
                    )}`}
                  >
                    <div className="feature-score label-small">
                      {feature.displayValue}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
