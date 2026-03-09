'use client';

import { useEffect, useRef, useState } from 'react';

interface ReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onGenerate: (recipientName: string) => void;
  generating: boolean;
}

export default function ReportModal({
  isOpen,
  onClose,
  onGenerate,
  generating,
}: ReportModalProps) {
  const backdropRef = useRef<HTMLDivElement>(null);
  const [recipientName, setRecipientName] = useState('');
  const [isClosing, setIsClosing] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setRecipientName('');
      setIsClosing(false);
    }
  }, [isOpen]);

  const handleClose = () => {
    if (generating) return;
    setIsClosing(true);
    setTimeout(() => {
      setIsClosing(false);
      onClose();
    }, 150);
  };

  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen && !generating) handleClose();
    };
    if (isOpen) {
      document.addEventListener('keydown', handleEscape);
    }
    return () => {
      document.removeEventListener('keydown', handleEscape);
    };
  }, [isOpen, generating]);

  const handleBackdropClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target === backdropRef.current && !generating) handleClose();
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    onGenerate(recipientName.trim());
  };

  if (!isOpen) return null;

  return (
    <div
      ref={backdropRef}
      className={`report-modal-backdrop ${isClosing ? 'closing' : ''}`}
      onClick={handleBackdropClick}
    >
      <div className={`report-modal ${isClosing ? 'closing' : ''}`}>
        <div className="flex-v-12">
          <svg
            width="25"
            height="27"
            viewBox="0 0 25 27"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M10.9275 26.4208C11.8346 27.1905 13.1654 27.1905 14.0725 26.4208L24.142 17.877C24.6862 17.4152 25 16.7375 25 16.0237L25 2.43063C25 1.08827 23.9118 7.37211e-05 22.5694 7.37211e-05H17.7083C16.366 7.37211e-05 15.2778 1.08827 15.2778 2.43063L15.2778 7.97347C15.2778 8.16523 15.1223 8.32069 14.9306 8.32069L10.0694 8.32069C9.87768 8.32069 9.72222 8.16523 9.72222 7.97347L9.72222 2.43063C9.72222 1.08827 8.63402 7.37211e-05 7.29167 7.37211e-05H2.43055C1.0882 7.37211e-05 -1.19209e-06 1.08827 -1.19209e-06 2.43063L-1.19209e-06 16.0237C-1.19209e-06 16.7375 0.313763 17.4152 0.858038 17.877L10.9275 26.4208Z"
              fill="#24A890"
            />
          </svg>
          <span className="label-medium neutral-950">Generate Report</span>
        </div>

        <form
          className="report-modal-form flex-v-32 lhs"
          onSubmit={handleSubmit}
        >
          <div className="flex-v-6 lhs">
            <label
              htmlFor="report-recipient"
              className="label-medium neutral-800"
            >
              Who is this report for?
            </label>
            <input
              id="report-recipient"
              name="recipient"
              type="text"
              className="report-modal-input"
              value={recipientName}
              onChange={(e) => setRecipientName(e.target.value)}
              disabled={generating}
              autoFocus
            />
          </div>
          <div className="flex-v-12 full-width">
            <button
              type="submit"
              className="report-submit-button label-medium"
              disabled={generating}
            >
              {generating ? 'Generating…' : 'Generate Report'}
            </button>
            <button
              type="button"
              className="report-cancel-button label-medium"
              onClick={handleClose}
              disabled={generating}
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
