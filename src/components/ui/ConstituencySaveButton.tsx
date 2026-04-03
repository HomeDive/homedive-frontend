'use client';

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type MouseEvent,
  type MutableRefObject,
} from 'react';
import { useLoginModal } from '@/contexts/LoginModalContext';
import {
  getSavedItemId,
  type SavedResult,
  useSavedItems,
} from '@/contexts/SavedItemsContext';
import { useToast } from '@/contexts/ToastContext';
import { captureAnalyticsError, captureAnalyticsEvent } from '@/lib/analytics';
import { logger } from '@/lib/logger';

interface ConstituencySaveButtonProps {
  result: SavedResult;
  iconSize?: number;
  className?: string;
  buttonRegistry?: MutableRefObject<Map<string, HTMLButtonElement>>;
  onRequireLogin?: () => void;
}

function HeartIcon({ filled, size }: { filled: boolean; size: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 28 28"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        d="M14.0002 6.50059C21.3888 -1.01226 34.0549 12.9402 14.0002 24.2083C-6.05463 12.9402 6.61151 -1.01226 14.0002 6.50059Z"
        fill={filled ? '#FF4D70' : 'none'}
        stroke="white"
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function ConstituencySaveButton({
  result,
  iconSize = 28,
  className,
  buttonRegistry,
  onRequireLogin,
}: ConstituencySaveButtonProps) {
  const { saveItem, unsaveItem, isSaved, refreshSavedItems } = useSavedItems();
  const { showToast, showErrorToast } = useToast();
  const { openLogin } = useLoginModal();
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const isMountedRef = useRef(true);
  const [isInFlight, setIsInFlight] = useState(false);
  const savedItemId = getSavedItemId(result);
  const triggerSavedItemsRefresh = useCallback(() => {
    void refreshSavedItems().catch((error) => {
      logger.warn('Failed to refresh saved items after mutation', error);
    });
  }, [refreshSavedItems]);

  const isItemSaved = isSaved(savedItemId);

  const handleLoginRequired = useCallback(() => {
    if (onRequireLogin) {
      onRequireLogin();
      return;
    }

    openLogin();
  }, [onRequireLogin, openLogin]);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const setButtonElement = useCallback(
    (element: HTMLButtonElement | null) => {
      buttonRef.current = element;
      if (!buttonRegistry) return;

      if (element) {
        buttonRegistry.current.set(savedItemId, element);
      } else {
        buttonRegistry.current.delete(savedItemId);
      }
    },
    [buttonRegistry, savedItemId],
  );

  const animateButton = useCallback(() => {
    window.setTimeout(() => {
      const button =
        buttonRegistry?.current.get(savedItemId) ?? buttonRef.current;
      if (!button) return;

      button.classList.add('animate-click');
      window.setTimeout(() => {
        button.classList.remove('animate-click');
      }, 400);
    }, 0);
  }, [buttonRegistry, savedItemId]);

  const handleClick = useCallback(
    async (event: MouseEvent<HTMLButtonElement>) => {
      event.stopPropagation();
      const code = result.constituency_code;
      if (!code || isInFlight) return;

      const wasSaved = isSaved(savedItemId);
      if (wasSaved) {
        unsaveItem(savedItemId);
      } else {
        saveItem(result);
      }

      setIsInFlight(true);

      try {
        const response = await fetch(
          `/api/user/likes/${encodeURIComponent(code)}`,
          {
            method: wasSaved ? 'DELETE' : 'PUT',
            credentials: 'include',
          },
        );

        if (response.status === 204) {
          // Keep the click lock scoped to the mutation call itself.
          // Re-sync with server in the background so follow-up clicks stay responsive.
          triggerSavedItemsRefresh();
          captureAnalyticsEvent(
            wasSaved ? 'constituency_unsaved' : 'constituency_saved',
            {
              constituency_code: code,
            },
          );

          if (wasSaved) {
            showToast('unsave', result, async () => {
              const undoResponse = await fetch(
                `/api/user/likes/${encodeURIComponent(code)}`,
                {
                  method: 'PUT',
                  credentials: 'include',
                },
              );

              if (undoResponse.ok) {
                triggerSavedItemsRefresh();
                animateButton();
              } else if (undoResponse.status === 401) {
                handleLoginRequired();
              }
            });
          } else {
            showToast('save', result);
          }
        } else if (response.status === 401) {
          if (wasSaved) {
            saveItem(result);
          } else {
            unsaveItem(savedItemId);
          }
          handleLoginRequired();
        } else {
          captureAnalyticsError(
            'constituency_save_failed',
            new Error('Save mutation failed'),
            {
              constituency_code: code,
              action: wasSaved ? 'unsave' : 'save',
              status_code: response.status,
            },
          );
          if (wasSaved) {
            saveItem(result);
          } else {
            unsaveItem(savedItemId);
          }
          showErrorToast('Something went wrong');
        }
      } catch {
        captureAnalyticsError(
          'constituency_save_failed',
          new Error('Save mutation failed'),
          {
            constituency_code: code,
            action: wasSaved ? 'unsave' : 'save',
          },
        );
        if (wasSaved) {
          saveItem(result);
        } else {
          unsaveItem(savedItemId);
        }
        showErrorToast('Something went wrong');
      } finally {
        if (isMountedRef.current) {
          setIsInFlight(false);
        }
      }
    },
    [
      animateButton,
      handleLoginRequired,
      isInFlight,
      isSaved,
      result,
      savedItemId,
      saveItem,
      showErrorToast,
      showToast,
      triggerSavedItemsRefresh,
      unsaveItem,
    ],
  );

  const buttonClassName = [
    'saved-button',
    isItemSaved ? 'saved' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <button
      ref={setButtonElement}
      type="button"
      className={buttonClassName}
      onClick={handleClick}
      disabled={isInFlight}
      aria-label={
        isItemSaved
          ? 'Remove constituency from saved areas'
          : 'Save constituency'
      }
    >
      <HeartIcon filled={isItemSaved} size={iconSize} />
    </button>
  );
}
