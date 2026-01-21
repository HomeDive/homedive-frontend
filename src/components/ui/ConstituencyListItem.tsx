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
      className={`constituency-list-item-compressed ${isSelected ? "selected" : ""}`}
      onClick={handleCardClick}
    >
      <div className="constituency-list-item-image-wrapper">
        <div
          className="constituency-list-item-image"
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
              width="24"
              height="24"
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
              width="24"
              height="24"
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
      <div className="constituency-list-item-content">
        <div className="flex-v-2">
          <div className="heading-medium neutral-950">
            {result.displayName}
          </div>
          <div className="body-small neutral-600">
            This constituency is a vibrant and well-connected constituency, known
            for its riverside charm, thriving local communities, and proximity to
            central London and many other parts of the city.
          </div>
        </div>
        <div className="constituency-list-item-features">
          {result.features.slice(0, 4).map((feature: any, featureIndex: number) => (
            <div key={featureIndex} className="constituency-list-item-feature">
              <div className="result-icon-pill">
                <div className="feature-icon">
                  {getFeatureIcon(feature.name)}
                </div>
                <div className="feature-name label-small">
                  {feature.displayName}
                </div>
              </div>
              <div className={`result-answer ${getBucketClass(feature.bucket, feature.displayValue)}`}>
                <div className="feature-score label-small">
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
