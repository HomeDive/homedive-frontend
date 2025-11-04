"use client";

import { useRef } from "react";
import { useSavedItems, SavedResult } from "../../contexts/SavedItemsContext";
import { useToast } from "../../contexts/ToastContext";
import { getImagePath } from "../../lib/utils";

export default function Saved() {
  const { getSavedResults, saveItem, unsaveItem, isSaved } = useSavedItems();
  const { showToast } = useToast();
  const savedResults = getSavedResults();
  const buttonRefs = useRef<Map<string, HTMLButtonElement>>(new Map());

  if (savedResults.length === 0) {
    return (
      <div className="container">
        <div className="label-medium" style={{ color: "var(--neutral-800)" }}>
          No saved items yet
        </div>
      </div>
    );
  }

  return (
    <div className="container">
      <div className="results-flex">
        {savedResults.map((result: SavedResult) => {
          const imagePath = getImagePath(result.constituency_code, "hq");
          return (
            <div key={result.constituencyName} className="result-div-wrapper">
              <div className="result-div-lhs">
                <div className="flex-v-4 lhs">
                  <div className="constituency-name display-small">
                    {result.displayName}
                  </div>
                </div>
              </div>
              <div className="result-image-div">
                <div
                  className="result-image"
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
                  onClick={(e) => {
                    e.stopPropagation();
                    if (isSaved(result.constituencyName)) {
                      unsaveItem(result.constituencyName);
                      showToast("unsave", result, () => {
                        // Undo function: restore the saved state
                        saveItem(result);
                        // Trigger animation on the button after state update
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
                      saveItem(result);
                      showToast("save", result);
                    }
                  }}
                >
                  {isSaved(result.constituencyName) ? (
                    <svg
                      width="32"
                      height="32"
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
                      width="32"
                      height="32"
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
            </div>
          );
        })}
      </div>
    </div>
  );
}
