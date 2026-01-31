"use client";

import { useRef, useState, useCallback } from "react";
import { getFeatureIcon } from "../icons/feature-icons";
import { getImagePath, getBucketClass } from "../../lib/utils";
import { useSavedItems } from "../../contexts/SavedItemsContext";
import { useToast } from "../../contexts/ToastContext";
import { useLoginModal } from "@/contexts/LoginModalContext";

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
  const { saveItem, unsaveItem, isSaved, refreshSavedItems } = useSavedItems();
  const { showToast } = useToast();
  const { openLogin } = useLoginModal();
  const itemRef = useRef<HTMLDivElement>(null);
  const [inFlightCodes, setInFlightCodes] = useState<Set<string>>(new Set());
  const [failedCode, setFailedCode] = useState<string | null>(null);

  const imagePath = getImagePath(result.constituency_code, "hq");

  const handleCardClick = () => {
    onCardClick();
  };

  const handleSaveClick = useCallback(
    async (e: React.MouseEvent) => {
      e.stopPropagation();
      const savedResult = {
        constituencyName: result.constituencyName,
        constituency_code: result.constituency_code,
        displayName: result.displayName,
      };
      const code = result.constituency_code;
      if (!code) return;

      const wasSaved = isSaved(result.constituencyName);
      if (wasSaved) {
        unsaveItem(result.constituencyName);
      } else {
        saveItem(savedResult);
      }

      setInFlightCodes((prev) => new Set(prev).add(code));
      try {
        const method = wasSaved ? "DELETE" : "PUT";
        const res = await fetch(
          `/api/user/likes/${encodeURIComponent(code)}`,
          { method, credentials: "include" }
        );

        if (res.status === 204) {
          await refreshSavedItems();
          if (wasSaved) {
            showToast("unsave", savedResult, async () => {
              const r = await fetch(
                `/api/user/likes/${encodeURIComponent(code)}`,
                { method: "PUT", credentials: "include" }
              );
              if (r.ok) {
                await refreshSavedItems();
                requestAnimationFrame(() => {
                  const button = buttonRefs.current.get(result.constituencyName);
                  if (button) {
                    button.classList.add("animate-click");
                    setTimeout(() => button.classList.remove("animate-click"), 400);
                  }
                });
              } else if (r.status === 401) {
                openLogin();
              }
            });
          } else {
            showToast("save", savedResult);
          }
        } else if (res.status === 401) {
          if (wasSaved) saveItem(savedResult);
          else unsaveItem(result.constituencyName);
          openLogin();
        } else {
          if (wasSaved) saveItem(savedResult);
          else unsaveItem(result.constituencyName);
          setFailedCode(code);
          setTimeout(() => setFailedCode(null), 3000);
        }
      } catch {
        if (wasSaved) saveItem(savedResult);
        else unsaveItem(result.constituencyName);
        setFailedCode(code);
        setTimeout(() => setFailedCode(null), 3000);
      } finally {
        setInFlightCodes((prev) => {
          const next = new Set(prev);
          next.delete(code);
          return next;
        });
      }
    },
    [
      result.constituencyName,
      result.constituency_code,
      result.displayName,
      isSaved,
      saveItem,
      unsaveItem,
      showToast,
      openLogin,
      buttonRefs,
      refreshSavedItems,
    ]
  );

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
          disabled={inFlightCodes.has(result.constituency_code)}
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
        {failedCode === result.constituency_code && (
          <div
            style={{
              position: "absolute",
              bottom: 8,
              left: 8,
              right: 8,
              textAlign: "center",
            }}
            className="label-x-small neutral-600"
          >
            Something went wrong
          </div>
        )}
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
