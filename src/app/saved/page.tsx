'use client';

import Image from 'next/image';
import { useRef, useState, useEffect, useCallback } from 'react';
import {
  useSavedItems,
  type SavedResult,
} from '../../contexts/SavedItemsContext';
import { useLoginModal } from '@/contexts/LoginModalContext';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { CONSTITUENCY_CODE_TO_NAME } from '@/lib/constants';
import { logger } from '@/lib/logger';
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

const SAVED_CARD_ANIMATION_MS = 400;

export default function Saved() {
  const { getSavedResults, isLoading: isSavedItemsLoading } = useSavedItems();
  const { openLogin } = useLoginModal();
  const { user, loading } = useAuth();
  const { showErrorToast } = useToast();
  const savedResults = getSavedResults();
  const buttonRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const [exitingItems, setExitingItems] = useState<Set<string>>(new Set());
  const [enteringItems, setEnteringItems] = useState<Set<string>>(new Set());
  const [selectedConstituency, setSelectedConstituency] =
    useState<SavedModalConstituency | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isGeneratingReport, setIsGeneratingReport] = useState(false);
  const [hasInitialSavedLoadCompleted, setHasInitialSavedLoadCompleted] =
    useState(false);
  const prevSavedResultsRef = useRef<SavedResult[]>([]);
  const orderedIdsRef = useRef<string[]>([]);
  const recentlyRemovedIndexRef = useRef<Map<string, number>>(new Map());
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
      prevSavedResultsRef.current.map((r) => r.constituency_code),
    );
    const currentIds = new Set(savedResults.map((r) => r.constituency_code));
    const currentIdOrder = savedResults.map((r) => r.constituency_code);

    if (orderedIdsRef.current.length === 0) {
      orderedIdsRef.current = currentIdOrder;
    } else {
      const nextOrderedIds = orderedIdsRef.current.filter((id) =>
        currentIds.has(id),
      );

      const removed = Array.from(prevIds).filter((id) => !currentIds.has(id));
      removed.forEach((id) => {
        const previousIndex = orderedIdsRef.current.indexOf(id);
        if (previousIndex >= 0) {
          recentlyRemovedIndexRef.current.set(id, previousIndex);
        }
      });

      const added = currentIdOrder.filter((id) => !prevIds.has(id));
      added.forEach((id) => {
        const previousIndex = recentlyRemovedIndexRef.current.get(id);
        if (previousIndex !== undefined) {
          const insertIndex = Math.min(previousIndex, nextOrderedIds.length);
          nextOrderedIds.splice(insertIndex, 0, id);
          recentlyRemovedIndexRef.current.delete(id);
        } else {
          // Newly saved items appear first (top-left in the grid).
          nextOrderedIds.unshift(id);
        }
      });

      orderedIdsRef.current = nextOrderedIds;
    }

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
      }, SAVED_CARD_ANIMATION_MS);
    }

    // Find items that were added (entering)
    const added = currentIdOrder.filter((id) => !prevIds.has(id));
    if (added.length > 0) {
      setEnteringItems(new Set(added));
      // Remove from entering after animation completes
      setTimeout(() => {
        setEnteringItems((prev) => {
          const updated = new Set(prev);
          added.forEach((id) => updated.delete(id));
          return updated;
        });
      }, SAVED_CARD_ANIMATION_MS);
    }

    prevSavedResultsRef.current = savedResults;
  }, [savedResults]);

  useEffect(() => {
    if (!loading && !isSavedItemsLoading && !hasInitialSavedLoadCompleted) {
      setHasInitialSavedLoadCompleted(true);
    }
  }, [loading, isSavedItemsLoading, hasInitialSavedLoadCompleted]);

  const firstName =
    user?.user_metadata?.full_name?.split(' ')[0] ||
    user?.user_metadata?.nickname ||
    '';

  const fetchMetadata = useCallback(async (code: string) => {
    const res = await fetch(`/api/metadata/${code}`, {
      credentials: 'include',
    });
    if (!res.ok) throw new Error(`Failed to fetch metadata for ${code}`);
    return res.json();
  }, []);

  const handleDownloadReportClick = async (
    e: React.MouseEvent<HTMLButtonElement>,
    result: SavedResult,
  ) => {
    e.stopPropagation();
    if (isGeneratingReport) return;

    setIsGeneratingReport(true);
    try {
      const code = result.constituency_code;
      const data = await fetchMetadata(code);
      const metadata = data.metadata ?? data;
      const metadataResults = [
        {
          ...metadata,
          constituency_code: code,
          name:
            result.constituencyName || CONSTITUENCY_CODE_TO_NAME[code] || code,
        },
      ];

      const [{ pdf }, { default: HomeDiveReport }] = await Promise.all([
        import('@react-pdf/renderer'),
        import('@/components/pdf/HomeDiveReport'),
      ]);

      const userName =
        user?.user_metadata?.full_name || user?.user_metadata?.nickname || '';
      const generatedDate = new Date().toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      });

      const doc = (
        <HomeDiveReport
          userName={userName}
          recipientName=""
          constituencies={metadataResults}
          generatedDate={generatedDate}
        />
      );

      const blob = await pdf(doc).toBlob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `HomeDive-Report-${result.constituency_code}-${generatedDate.replace(/ /g, '-')}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (err) {
      logger.error('Saved report generation failed', err);
      showErrorToast('Failed to generate report');
    } finally {
      setIsGeneratingReport(false);
    }
  };

  // Combine current saved results with exiting items for rendering
  const currentIds = new Set(savedResults.map((r) => r.constituency_code));
  const savedResultsById = new Map(
    savedResults.map((result) => [result.constituency_code, result]),
  );
  const orderedSavedResults = orderedIdsRef.current
    .map((id) => savedResultsById.get(id))
    .filter((result): result is SavedResult => !!result);
  const exitingResults = prevSavedResultsRef.current.filter(
    (r) =>
      exitingItems.has(r.constituency_code) &&
      !currentIds.has(r.constituency_code),
  );
  const itemsToRender = [...orderedSavedResults, ...exitingResults];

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
          Save your favourite areas, download a custom report, and share it with
          anyone helping your search.
        </p>
      </div>
    </div>
  );

  const isLoadingSavedView =
    !hasInitialSavedLoadCompleted && (loading || isSavedItemsLoading);
  const isEmpty =
    !isLoadingSavedView && savedResults.length === 0 && exitingItems.size === 0;

  return (
    <>
      <section className="section is-hero">
        <div className="container is-saved">
          {heroSection}
          {!isLoadingSavedView &&
            (isEmpty ? (
              <div className="saved-empty-wrapper">
                <div className="no-saved-callout">
                  <Image
                    src="/assets/empty-heart.png"
                    alt="No saved areas"
                    width={320}
                    height={0}
                    style={{ height: 'auto' }}
                  />
                  <span className="label-medium brand-800">
                    No saved areas yet
                  </span>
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
                  const imagePath = getImagePath(
                    result.constituency_code,
                    'hq',
                  );
                  const isExiting = exitingItems.has(result.constituency_code);
                  const isEntering = enteringItems.has(
                    result.constituency_code,
                  );

                  return (
                    <div
                      key={result.constituency_code}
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
                          type="button"
                          className="download-report-button"
                          onClick={(e) => handleDownloadReportClick(e, result)}
                        >
                          <svg
                            width="18"
                            height="18"
                            viewBox="0 0 18 18"
                            fill="none"
                            xmlns="http://www.w3.org/2000/svg"
                          >
                            <path
                              d="M12.1875 9V4.3125C12.1875 3.48407 11.5159 2.8125 10.6875 2.8125H3.5625C2.73407 2.8125 2.0625 3.48407 2.0625 4.3125V13.3125C2.0625 14.348 2.90197 15.1875 3.9375 15.1875H13.875M12.1875 9V13.3125C12.1875 14.348 13.027 15.1875 14.0625 15.1875C15.098 15.1875 15.9375 14.348 15.9375 13.3125V10.5C15.9375 9.67155 15.2659 9 14.4375 9H12.1875ZM5.0625 11.8125H9.1875M5.0625 5.8125H9.1875V9.1875H5.0625V5.8125Z"
                              stroke="white"
                              strokeWidth="1.125"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                          <span className="label-small neutral-0">
                            Generate Report
                          </span>
                        </button>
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
            ))}
        </div>
      </section>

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
