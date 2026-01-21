"use client";

import { useRef } from "react";
import { getFeatureIcon } from "../icons/feature-icons";
import { getImagePath, getBucketClass } from "../../lib/utils";
import { useSavedItems } from "../../contexts/SavedItemsContext";
import { useToast } from "../../contexts/ToastContext";

interface ConstituencyListItemProps {
  result: any;
  rawApiData: any;
  isSelected?: boolean;
  onCardClick: () => void;
  buttonRefs: React.MutableRefObject<Map<string, HTMLButtonElement>>;
}

export default function ConstituencyListItem({
  result,
  rawApiData,
  isSelected = false,
  onCardClick,
  buttonRefs,
}: ConstituencyListItemProps) {
  const { saveItem, unsaveItem, isSaved } = useSavedItems();
  const { showToast } = useToast();
  const itemRef = useRef<HTMLDivElement>(null);

  const imagePath = getImagePath(result.constituency_code, "hq");

  const handleCardClick = () => {
    onCardClick();
  };

  const handleSaveClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    const savedResult = {
      constituencyName: result.constituencyName,
      constituency_code: result.constituency_code,
      displayName: result.displayName,
    };

    if (isSaved(result.constituencyName)) {
      unsaveItem(result.constituencyName);
      showToast("unsave", savedResult, () => {
        saveItem(savedResult);
        requestAnimationFrame(() => {
          const button = buttonRefs.current.get(result.constituencyName);
          if (button) {
            button.classList.add("animate-click");
            setTimeout(() => {
              button.classList.remove("animate-click");
            }, 400);
          }
        });
      });
    } else {
      saveItem(savedResult);
      showToast("save", savedResult);
    }
  };

  return (
    <div
      ref={itemRef}
      className={`result-compressed-wrapper ${isSelected ? "selected" : ""}`}
      onClick={handleCardClick}
    >
      <div className="result-compressed-image-wrapper">
        <div
          className="result-compressed-image"
          style={{ backgroundImage: `url(${imagePath})` }}
        ></div>
        <button
          ref={(el) => {
            if (el) {
              buttonRefs.current.set(result.constituencyName, el);
            } else {
              buttonRefs.current.delete(result.constituencyName);
            }
          }}
          className={`saved-button ${
            isSaved(result.constituencyName) ? "saved" : ""
          }`}
          onClick={handleSaveClick}
        >
          {isSaved(result.constituencyName) ? (
            <svg
              width="28"
              height="28"
              viewBox="0 0 28 28"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M14.0002 6.50059C21.3888 -1.01226 34.0549 12.9402 14.0002 24.2083C-6.05463 12.9402 6.61151 -1.01226 14.0002 6.50059Z"
                fill="#FF4D70"
                stroke="white"
                strokeWidth="1.75"
                strokeLinejoin="round"
              />
            </svg>
          ) : (
            <svg
              width="28"
              height="28"
              viewBox="0 0 28 28"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M14.0002 6.50059C21.3888 -1.01226 34.0549 12.9402 14.0002 24.2083C-6.05463 12.9402 6.61151 -1.01226 14.0002 6.50059Z"
                stroke="white"
                strokeWidth="1.75"
                strokeLinejoin="round"
              />
            </svg>
          )}
        </button>
      </div>
      <div className="flex-v-2 lhs side-padding-12">
        <div className="heading-medium neutral-950">
          {result.displayName}
        </div>
        <div className="body-small neutral-600">
          This constituency is a vibrant and well-connected constituency, known
          for its riverside charm, thriving local communities, and proximity to
          central London and many other parts of the city.
        </div>
      </div>
      <div className="flex-v-10 lhs side-padding-12">
        <div className="flex-h-10">
          {result.features.slice(0, 2).map((feature: any, featureIndex: number) => (
            <div key={featureIndex} className="feature-pair flex-h-4">
              <div className="feature-name-badge">
                <div className="feature-icon">
                  {getFeatureIcon(feature.name)}
                </div>
                <div className="label-x-small neutral-900">
                  {feature.displayName}
                </div>
              </div>
              <div className={`feature-score-badge ${getBucketClass(feature.bucket, feature.displayValue)}`}>
                <div className="label-x-small neutral-0">
                  {feature.displayValue}
                </div>
              </div>
            </div>
          ))}
        </div>
        <div className="flex-h-10">
          {result.features.slice(2, 4).map((feature: any, featureIndex: number) => (
            <div key={featureIndex + 2} className="feature-pair flex-h-4">
              <div className="feature-name-badge">
                <div className="feature-icon">
                  {getFeatureIcon(feature.name)}
                </div>
                <div className="label-x-small neutral-900">
                  {feature.displayName}
                </div>
              </div>
              <div className={`feature-score-badge ${getBucketClass(feature.bucket, feature.displayValue)}`}>
                <div className="label-x-small neutral-0">
                  {feature.displayValue}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
