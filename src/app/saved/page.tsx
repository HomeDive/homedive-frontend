'use client';

import Image from 'next/image';
import { useRef, useState, useEffect, useCallback } from 'react';
import { useSavedItems, SavedResult } from '../../contexts/SavedItemsContext';
import { useToast } from '../../contexts/ToastContext';
import { useLoginModal } from '@/contexts/LoginModalContext';
import { useAuth } from '@/contexts/AuthContext';
import { getImagePath } from '../../lib/utils';
import ConstituencyModal from '../../components/ui/ConstituencyModal';

interface SavedModalConstituency extends SavedResult {
  features: Array<{
    name: string;
    displayName: string;
    displayValue: string;
    bucket: string | null;
  }>;
}

export default function Saved() {
  const { getSavedResults, saveItem, unsaveItem, isSaved, refreshSavedItems } =
    useSavedItems();
  const { showToast, showErrorToast } = useToast();
  const { openLogin } = useLoginModal();
  const { user, loading } = useAuth();
  const savedResults = getSavedResults();
  const buttonRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const [exitingItems, setExitingItems] = useState<Set<string>>(new Set());
  const [enteringItems, setEnteringItems] = useState<Set<string>>(new Set());
  const [inFlightCodes, setInFlightCodes] = useState<Set<string>>(new Set());
  const [selectedConstituency, setSelectedConstituency] =
    useState<SavedModalConstituency | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const prevSavedResultsRef = useRef<SavedResult[]>([]);
  const hasCheckedAuthRef = useRef(false);

  // Open login modal if user is not logged in when page loads (not closeable)
  useEffect(() => {
    if (!loading && !user && !hasCheckedAuthRef.current) {
      hasCheckedAuthRef.current = true;
      openLogin(false); // Cannot close if not logged in
    }
  }, [loading, user, openLogin]);

  const handleHeartClick = useCallback(
    async (result: SavedResult) => {
      const code = result.constituency_code;
      if (!code) return;

      const wasSaved = isSaved(result.constituencyName);
      if (wasSaved) {
        unsaveItem(result.constituencyName);
      } else {
        saveItem(result);
      }

      setInFlightCodes((prev) => new Set(prev).add(code));
      try {
        const method = wasSaved ? 'DELETE' : 'PUT';
        const res = await fetch(`/api/user/likes/${encodeURIComponent(code)}`, {
          method,
          credentials: 'include',
        });

        if (res.status === 204) {
          await refreshSavedItems();
          if (wasSaved) {
            showToast('unsave', result, async () => {
              const r = await fetch(
                `/api/user/likes/${encodeURIComponent(code)}`,
                { method: 'PUT', credentials: 'include' },
              );
              if (r.ok) {
                await refreshSavedItems();
                requestAnimationFrame(() => {
                  const button = buttonRefs.current.get(
                    result.constituencyName,
                  );
                  if (button) {
                    button.classList.add('animate-click');
                    setTimeout(
                      () => button.classList.remove('animate-click'),
                      400,
                    );
                  }
                });
              } else if (r.status === 401) {
                openLogin();
              }
            });
          } else {
            showToast('save', result);
          }
        } else if (res.status === 401) {
          if (wasSaved) saveItem(result);
          else unsaveItem(result.constituencyName);
          openLogin();
        } else {
          if (wasSaved) saveItem(result);
          else unsaveItem(result.constituencyName);
          showErrorToast('Something went wrong');
        }
      } catch {
        if (wasSaved) saveItem(result);
        else unsaveItem(result.constituencyName);
        showErrorToast('Something went wrong');
      } finally {
        setInFlightCodes((prev) => {
          const next = new Set(prev);
          next.delete(code);
          return next;
        });
      }
    },
    [
      isSaved,
      saveItem,
      unsaveItem,
      showToast,
      showErrorToast,
      openLogin,
      refreshSavedItems,
    ],
  );

  // Track items that are being added or removed
  useEffect(() => {
    const prevIds = new Set(
      prevSavedResultsRef.current.map((r) => r.constituencyName),
    );
    const currentIds = new Set(savedResults.map((r) => r.constituencyName));

    // Find items that were removed (exiting)
    const removed = Array.from(prevIds).filter((id) => !currentIds.has(id));
    if (removed.length > 0) {
      setExitingItems((prev) => new Set([...prev, ...removed]));
      // Remove from exiting after animation completes
      setTimeout(() => {
        setExitingItems((prev) => {
          const updated = new Set(prev);
          removed.forEach((id) => updated.delete(id));
          return updated;
        });
      }, 400);
    }

    // Find items that were added (entering)
    const added = Array.from(currentIds).filter((id) => !prevIds.has(id));
    if (added.length > 0) {
      setEnteringItems(new Set(added));
      // Remove from entering after animation completes
      setTimeout(() => {
        setEnteringItems((prev) => {
          const updated = new Set(prev);
          added.forEach((id) => updated.delete(id));
          return updated;
        });
      }, 400);
    }

    prevSavedResultsRef.current = savedResults;
  }, [savedResults]);

  const firstName =
    user?.user_metadata?.full_name?.split(' ')[0] ||
    user?.user_metadata?.nickname ||
    '';

  // Combine current saved results with exiting items for rendering
  const currentIds = new Set(savedResults.map((r) => r.constituencyName));
  const exitingResults = prevSavedResultsRef.current.filter(
    (r) =>
      exitingItems.has(r.constituencyName) &&
      !currentIds.has(r.constituencyName),
  );
  const itemsToRender = [...savedResults, ...exitingResults];

  const heroSection = (
    <div className="flex-v-16">
      <Image
        src="/assets/saved-file.png"
        alt="Saved areas"
        width={64}
        height={0}
        style={{ height: 'auto' }}
        priority
      />
      <div className="flex-v-8 saved-hero-text">
        <h1 className="display-large neutral-950">
          <span>{firstName ? `${firstName}\u2019s` : 'Your'}</span> Saved Areas
        </h1>
        <p className="body-large neutral-600 saved-hero-description text-center">
          Group your favourites into collections, compare top picks, and share
          them with anyone helping your search.
        </p>
      </div>
    </div>
  );

  const isEmpty = savedResults.length === 0 && exitingItems.size === 0;

  return (
    <>
      <div className="container is-saved">
        {heroSection}
        {isEmpty ? (
          <div className="saved-empty-wrapper">
            <div className="no-saved-callout">
              <Image
                src="/assets/empty-heart.png"
                alt="No saved areas"
                width={320}
                height={0}
                style={{ height: 'auto' }}
              />
              <span className="label-medium brand-800">No saved areas yet</span>
            </div>
            <div className="flex-h-12">
              <button type="button" className="new-search">
                <span className="label-small neutral-950">New search</span>
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 20 20"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    d="M16.875 16.875L13.4387 13.4387M13.4387 13.4387C14.5321 12.3454 15.2083 10.835 15.2083 9.16667C15.2083 5.82995 12.5034 3.125 9.16667 3.125C5.82995 3.125 3.125 5.82995 3.125 9.16667C3.125 12.5034 5.82995 15.2083 9.16667 15.2083C10.835 15.2083 12.3454 14.5321 13.4387 13.4387Z"
                    stroke="#454545"
                    strokeWidth="1.25"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>
              <button type="button" className="create-folder">
                <span className="label-small neutral-0">Create folder</span>
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 20 20"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    d="M13.5355 10.0003H6.46449M10 13.5358V6.46468M17.7084 9.99984C17.7084 14.257 14.2572 17.7082 10 17.7082C5.74283 17.7082 2.29169 14.257 2.29169 9.99984C2.29169 5.74265 5.74283 2.2915 10 2.2915C14.2572 2.2915 17.7084 5.74265 17.7084 9.99984Z"
                    stroke="white"
                    strokeWidth="1.25"
                    strokeLinecap="round"
                  />
                </svg>
              </button>
            </div>
          </div>
        ) : (
          <div className="saved-grid">
            {itemsToRender.map((result: SavedResult) => {
              const imagePath = getImagePath(result.constituency_code, 'hq');
              const isExiting = exitingItems.has(result.constituencyName);
              const isEntering = enteringItems.has(result.constituencyName);

              return (
                <div
                  key={result.constituencyName}
                  className={`saved-card ${isExiting ? 'saved-card-exiting' : ''} ${isEntering ? 'saved-card-entering' : ''}`}
                  onClick={() => {
                    setSelectedConstituency({ ...result, features: [] });
                    setIsModalOpen(true);
                  }}
                >
                  <div className="label-large saved-card-title neutral-950">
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
                        isSaved(result.constituencyName) ? 'saved' : ''
                      }`}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleHeartClick(result);
                      }}
                      disabled={inFlightCodes.has(result.constituency_code)}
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
        )}
      </div>

      <ConstituencyModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setSelectedConstituency(null);
        }}
        constituency={selectedConstituency}
      />
    </>
  );
}
