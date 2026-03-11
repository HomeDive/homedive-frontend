'use client';

import Image from 'next/image';
import { useRef, useState, useEffect } from 'react';
import {
  useSavedItems,
  type SavedResult,
} from '../../contexts/SavedItemsContext';
import { useLoginModal } from '@/contexts/LoginModalContext';
import { useAuth } from '@/contexts/AuthContext';
import { getImagePath } from '../../lib/utils';
import ConstituencyModal from '../../components/ui/ConstituencyModal';
import ConstituencySaveButton from '../../components/ui/ConstituencySaveButton';

interface SavedModalConstituency extends SavedResult {
  features: Array<{
    name: string;
    displayName: string;
    displayValue: string;
    bucket: string | null;
  }>;
}

export default function Saved() {
  const { getSavedResults } = useSavedItems();
  const { openLogin } = useLoginModal();
  const { user, loading } = useAuth();
  const savedResults = getSavedResults();
  const buttonRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const [exitingItems, setExitingItems] = useState<Set<string>>(new Set());
  const [enteringItems, setEnteringItems] = useState<Set<string>>(new Set());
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
                    <ConstituencySaveButton
                      result={result}
                      iconSize={32}
                      buttonRegistry={buttonRefs}
                    />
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
