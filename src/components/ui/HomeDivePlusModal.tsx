'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

interface HomeDivePlusModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCheckout: () => Promise<void>;
  checkoutLoading: boolean;
}

export default function HomeDivePlusModal({
  isOpen,
  onClose,
  onCheckout,
  checkoutLoading,
}: HomeDivePlusModalProps) {
  const backdropRef = useRef<HTMLDivElement>(null);
  const [isClosing, setIsClosing] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setIsClosing(false);
    }
  }, [isOpen]);

  const handleClose = useCallback(() => {
    if (checkoutLoading) return;
    setIsClosing(true);
    setTimeout(() => {
      setIsClosing(false);
      onClose();
    }, 150);
  }, [checkoutLoading, onClose]);

  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen && !checkoutLoading) handleClose();
    };
    if (isOpen) {
      document.addEventListener('keydown', handleEscape);
    }
    return () => {
      document.removeEventListener('keydown', handleEscape);
    };
  }, [isOpen, checkoutLoading, handleClose]);

  const handleBackdropClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target === backdropRef.current && !checkoutLoading) handleClose();
  };

  const handleCtaClick = async () => {
    if (checkoutLoading) return;
    await onCheckout();
  };

  if (!isOpen) return null;

  return (
    <div
      ref={backdropRef}
      className={`homedive-plus-modal-backdrop ${isClosing ? 'closing' : ''}`}
      onClick={handleBackdropClick}
    >
      <div
        className={`homedive-plus-modal ${isClosing ? 'closing' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="homedive-plus-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex-v-16">
          <div className="flex-v-12">
            <div className="homedive-plus-modal__icon-wrap">
              <svg
                width="20"
                height="20"
                viewBox="0 0 20 20"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                aria-hidden
              >
                <path
                  d="M16.875 16.8748L13.4387 13.4387M13.4387 13.4387C12.3454 14.532 10.835 15.2082 9.16667 15.2082C5.82995 15.2082 3.125 12.5033 3.125 9.1665C3.125 6.33363 5.07478 3.95611 7.70559 3.30273M13.4387 13.4387C14.2029 12.6744 14.7634 11.7065 15.0316 10.6233"
                  stroke="white"
                  strokeWidth="1.25"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M14.3671 3.48749L13.7863 1.97762C13.7142 1.79019 13.5342 1.6665 13.3333 1.6665C13.1325 1.6665 12.9524 1.79019 12.8803 1.97762L12.2996 3.48749C12.215 3.70756 12.0411 3.88148 11.821 3.96613L10.3111 4.54685C10.1237 4.61894 10 4.79901 10 4.99984C10 5.20066 10.1237 5.38074 10.3111 5.45283L11.821 6.03355C12.0411 6.1182 12.215 6.29211 12.2996 6.51219L12.8803 8.02205C12.9524 8.20949 13.1325 8.33317 13.3333 8.33317C13.5342 8.33317 13.7142 8.20949 13.7863 8.02205L14.3671 6.51219C14.4517 6.29211 14.6256 6.1182 14.8457 6.03355L16.3556 5.45283C16.543 5.38074 16.6667 5.20066 16.6667 4.99984C16.6667 4.79901 16.543 4.61894 16.3556 4.54685L14.8457 3.96613C14.6256 3.88148 14.4517 3.70756 14.3671 3.48749Z"
                  fill="white"
                />
              </svg>
            </div>
            <h2
              id="homedive-plus-modal-title"
              className="label-large neutral-950"
            >
              Explore without limits
            </h2>
          </div>
          <p className="body-medium neutral-600 homedive-plus-modal__body">
            HomeDive+ gives you unlimited searches, so you can dig into as many
            neighbourhoods as you need with no interruptions.
          </p>
          <p className="body-small neutral-400">£4.99/month. Cancel anytime.</p>
        </div>
        <button
          type="button"
          className="homedive-plus-cta"
          onClick={handleCtaClick}
          disabled={checkoutLoading}
        >
          <span className="label-medium neutral-0">Get HomeDive</span>
          <svg
            width="9"
            height="9"
            viewBox="0 0 9 9"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden
          >
            <path
              d="M0 5.32383V3.67617H8.96688V5.32383H0ZM3.65961 9V0H5.30727V9H3.65961Z"
              fill="white"
            />
          </svg>
        </button>
      </div>
    </div>
  );
}
