'use client';

import { useEffect, useState, useImperativeHandle, forwardRef } from 'react';

interface ToastProps {
  type: 'save' | 'unsave' | 'error' | 'success';
  result?: {
    constituencyName: string;
    constituency_code: string;
    displayName: string;
  };
  onUndo?: () => void;
  onClose: () => void;
  shouldExit?: boolean;
  message?: string;
}

export interface ToastHandle {
  forceExit: () => void;
}

export const Toast = forwardRef<ToastHandle, ToastProps>(
  (
    {
      type,
      onUndo,
      onClose,
      shouldExit = false,
      message = 'Something went wrong',
    },
    ref,
  ) => {
    const [isVisible, setIsVisible] = useState(false);
    const [isExiting, setIsExiting] = useState(false);

    const forceExit = () => {
      if (!isExiting) {
        setIsExiting(true);
        setTimeout(() => {
          onClose();
        }, 300);
      }
    };

    useImperativeHandle(ref, () => ({
      forceExit,
    }));

    useEffect(() => {
      // Trigger entrance animation
      setTimeout(() => setIsVisible(true), 10);

      // Auto-dismiss after 3s
      const timer = setTimeout(() => {
        if (!isExiting) {
          setIsExiting(true);
          setTimeout(() => {
            onClose();
          }, 300);
        }
      }, 3000);

      return () => clearTimeout(timer);
    }, [onClose, isExiting]);

    // Watch for shouldExit prop changes
    useEffect(() => {
      if (shouldExit && !isExiting) {
        forceExit();
      }
    }, [shouldExit, isExiting]);

    const handleUndo = (e: React.MouseEvent) => {
      e.stopPropagation();
      e.preventDefault();
      if (onUndo) {
        setIsExiting(true);
        setTimeout(() => {
          onUndo();
          onClose();
        }, 300);
      }
    };

    if (type === 'save') {
      return (
        <div
          className={`save-toast ${isVisible && !isExiting ? 'visible' : ''} ${
            isExiting ? 'exiting' : ''
          }`}
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="20"
            height="20"
            viewBox="0 0 20 20"
            fill="none"
          >
            <path
              d="M10.0001 4.64328C15.2776 -0.723042 24.3249 9.24299 10.0001 17.2917C-4.32477 9.24302 4.72247 -0.723043 10.0001 4.64328Z"
              stroke="#24A890"
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
          </svg>
          <span className="label-small brand-800">Saved to favourites</span>
        </div>
      );
    }

    if (type === 'error') {
      return (
        <div
          className={`error-toast ${isVisible && !isExiting ? 'visible' : ''} ${
            isExiting ? 'exiting' : ''
          }`}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="20"
              height="20"
              viewBox="0 0 20 20"
              fill="none"
            >
              <path
                d="M12.5001 7.49984L7.50008 12.4998M12.5001 12.4998L7.50008 7.49984M17.7084 9.99984C17.7084 14.257 14.2573 17.7082 10.0001 17.7082C5.74289 17.7082 2.29175 14.257 2.29175 9.99984C2.29175 5.74264 5.74289 2.2915 10.0001 2.2915C14.2573 2.2915 17.7084 5.74264 17.7084 9.99984Z"
                stroke="#DF1C41"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            </svg>
            <span className="label-small" style={{ color: '#710E21' }}>
              {message}
            </span>
          </div>
        </div>
      );
    }

    if (type === 'success') {
      return (
        <div
          className={`success-toast ${isVisible && !isExiting ? 'visible' : ''} ${
            isExiting ? 'exiting' : ''
          }`}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="20"
              height="20"
              viewBox="0 0 20 20"
              fill="none"
            >
              <path
                d="M6.66675 9.99984L9.16675 12.4998L13.3334 8.33317M17.7084 9.99984C17.7084 14.257 14.2573 17.7082 10.0001 17.7082C5.74289 17.7082 2.29175 14.257 2.29175 9.99984C2.29175 5.74264 5.74289 2.2915 10.0001 2.2915C14.2573 2.2915 17.7084 5.74264 17.7084 9.99984Z"
                stroke="#24A890"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <span className="label-small brand-800">{message}</span>
          </div>
        </div>
      );
    }

    return (
      <div
        className={`unsave-toast ${isVisible && !isExiting ? 'visible' : ''} ${
          isExiting ? 'exiting' : ''
        }`}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="20"
            height="20"
            viewBox="0 0 20 20"
            fill="none"
          >
            <path
              d="M12.5001 7.49984L7.50008 12.4998M12.5001 12.4998L7.50008 7.49984M17.7084 9.99984C17.7084 14.257 14.2573 17.7082 10.0001 17.7082C5.74289 17.7082 2.29175 14.257 2.29175 9.99984C2.29175 5.74264 5.74289 2.2915 10.0001 2.2915C14.2573 2.2915 17.7084 5.74264 17.7084 9.99984Z"
              stroke="#DF1C41"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          </svg>
          <span className="label-small" style={{ color: '#710E21' }}>
            Removed from favourites
          </span>
        </div>
        <button
          className="toast-undo-button"
          onClick={handleUndo}
          type="button"
        >
          <span className="label-x-small neutral-900">Undo</span>
        </button>
      </div>
    );
  },
);
