"use client";

import { useRef, useState, useEffect } from "react";
import { useSavedItems, SavedResult } from "../../contexts/SavedItemsContext";
import { useToast } from "../../contexts/ToastContext";
import { getImagePath } from "../../lib/utils";

export default function Saved() {
  const { getSavedResults, saveItem, unsaveItem, isSaved } = useSavedItems();
  const { showToast } = useToast();
  const savedResults = getSavedResults();
  const buttonRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const [exitingItems, setExitingItems] = useState<Set<string>>(new Set());
  const [enteringItems, setEnteringItems] = useState<Set<string>>(new Set());
  const prevSavedResultsRef = useRef<SavedResult[]>([]);

  // Track items that are being added or removed
  useEffect(() => {
    const prevIds = new Set(prevSavedResultsRef.current.map(r => r.constituencyName));
    const currentIds = new Set(savedResults.map(r => r.constituencyName));

    // Find items that were removed (exiting)
    const removed = Array.from(prevIds).filter(id => !currentIds.has(id));
    if (removed.length > 0) {
      setExitingItems(prev => new Set([...prev, ...removed]));
      // Remove from exiting after animation completes
      setTimeout(() => {
        setExitingItems(prev => {
          const updated = new Set(prev);
          removed.forEach(id => updated.delete(id));
          return updated;
        });
      }, 400);
    }

    // Find items that were added (entering)
    const added = Array.from(currentIds).filter(id => !prevIds.has(id));
    if (added.length > 0) {
      setEnteringItems(new Set(added));
      // Remove from entering after animation completes
      setTimeout(() => {
        setEnteringItems(prev => {
          const updated = new Set(prev);
          added.forEach(id => updated.delete(id));
          return updated;
        });
      }, 400);
    }

    prevSavedResultsRef.current = savedResults;
  }, [savedResults]);

  // Combine current saved results with exiting items for rendering
  const currentIds = new Set(savedResults.map(r => r.constituencyName));
  const exitingResults = prevSavedResultsRef.current.filter(
    r => exitingItems.has(r.constituencyName) && !currentIds.has(r.constituencyName)
  );
  const itemsToRender = [...savedResults, ...exitingResults];

  if (savedResults.length === 0 && exitingItems.size === 0) {
    return (
      <div className="container">
        <div className="saved-grid-wrapper">
          <div className="label-medium" style={{ color: "var(--neutral-800)" }}>
            No saved items yet
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container">
      <div className="saved-grid-wrapper">
        <div className="saved-grid">
          {itemsToRender.map((result: SavedResult) => {
          const imagePath = getImagePath(result.constituency_code, "hq");
          const isExiting = exitingItems.has(result.constituencyName);
          const isEntering = enteringItems.has(result.constituencyName);
          
          return (
            <div 
              key={result.constituencyName} 
              className={`saved-card ${isExiting ? "saved-card-exiting" : ""} ${isEntering ? "saved-card-entering" : ""}`}
            >
              <div className="label-large saved-card-title" style={{ color: "var(--neutral-950)" }}>
                {result.displayName}
              </div>
              <div className="saved-card-image-wrapper">
                <div
                  className="saved-card-image"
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
    </div>
  );
}
