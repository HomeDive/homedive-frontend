'use client';

import { useEffect, useRef, useState } from 'react';
import { loadingTexts } from '@/lib/constants';
import { getImagePath } from '@/lib/utils';

type SearchLoadingOverlayProps = {
  isActive: boolean;
  shuffleImages: string[];
  className?: string;
  style?: React.CSSProperties;
  minVisibleMs?: number;
};

export function SearchLoadingOverlay({
  isActive,
  shuffleImages,
  className,
  style,
  minVisibleMs = 2000,
}: SearchLoadingOverlayProps) {
  const [isOverlayActive, setIsOverlayActive] = useState(isActive);
  const [loadingTextIndex, setLoadingTextIndex] = useState(0);
  const [loadingTextOpacity, setLoadingTextOpacity] = useState(0);
  const [loadingTextTransform, setLoadingTextTransform] =
    useState('translateY(6px)');
  const [isCardShuffling, setIsCardShuffling] = useState(false);
  const animationRef = useRef<NodeJS.Timeout | null>(null);
  const shuffleRef = useRef<NodeJS.Timeout | null>(null);
  const hideDelayRef = useRef<NodeJS.Timeout | null>(null);
  const activeSinceRef = useRef<number | null>(isActive ? Date.now() : null);

  useEffect(() => {
    if (isActive) {
      if (hideDelayRef.current) {
        clearTimeout(hideDelayRef.current);
        hideDelayRef.current = null;
      }
      if (!isOverlayActive) {
        setIsOverlayActive(true);
      }
      if (activeSinceRef.current === null) {
        activeSinceRef.current = Date.now();
      }
      return;
    }

    if (!isOverlayActive) {
      activeSinceRef.current = null;
      return;
    }

    const activeSince = activeSinceRef.current ?? Date.now();
    const elapsedMs = Date.now() - activeSince;
    const remainingMs = Math.max(0, minVisibleMs - elapsedMs);

    hideDelayRef.current = setTimeout(() => {
      setIsOverlayActive(false);
      activeSinceRef.current = null;
      hideDelayRef.current = null;
    }, remainingMs);

    return () => {
      if (hideDelayRef.current) {
        clearTimeout(hideDelayRef.current);
        hideDelayRef.current = null;
      }
    };
  }, [isActive, isOverlayActive, minVisibleMs]);

  useEffect(() => {
    if (!isOverlayActive) {
      if (animationRef.current) {
        clearTimeout(animationRef.current);
        animationRef.current = null;
      }
      return;
    }
    const animateText = () => {
      setLoadingTextOpacity(1);
      setLoadingTextTransform('translateY(0px)');
      const fadeOutTimeout = setTimeout(() => {
        setLoadingTextOpacity(0);
        setLoadingTextTransform('translateY(-6px)');
        const nextTextTimeout = setTimeout(() => {
          setLoadingTextIndex((prev) => (prev + 1) % loadingTexts.length);
          setLoadingTextTransform('translateY(6px)');
          animationRef.current = setTimeout(animateText, 50);
        }, 150);
        animationRef.current = nextTextTimeout;
      }, 2000);
      animationRef.current = fadeOutTimeout;
    };
    animationRef.current = setTimeout(animateText, 500);
    return () => {
      if (animationRef.current) clearTimeout(animationRef.current);
    };
  }, [isOverlayActive]);

  useEffect(() => {
    if (!isOverlayActive) {
      if (shuffleRef.current) {
        clearTimeout(shuffleRef.current);
        shuffleRef.current = null;
      }
      return;
    }
    const startShuffle = () => {
      setIsCardShuffling(true);
      shuffleRef.current = setTimeout(() => {
        setIsCardShuffling(false);
        shuffleRef.current = setTimeout(startShuffle, 100);
      }, 3000);
    };
    shuffleRef.current = setTimeout(startShuffle, 500);
    return () => {
      if (shuffleRef.current) clearTimeout(shuffleRef.current);
    };
  }, [isOverlayActive]);

  if (!isOverlayActive) return null;

  return (
    <div className={className} style={style}>
      <div className="loading-content">
        <div className="card-shuffle-wrapper">
          <ul
            className={`card-shuffle-list ${isCardShuffling ? 'is-shuffling' : ''}`}
          >
            {[0, 1, 2].map((cardIndex) => (
              <li
                key={cardIndex}
                className="card-shuffle-item"
                data-card={cardIndex}
              >
                <div className="card-shuffle">
                  <img
                    src={getImagePath(
                      shuffleImages[cardIndex] ?? 'E14001334',
                      'lq',
                    )}
                    alt=""
                    className="card-shuffle-image"
                  />
                </div>
              </li>
            ))}
          </ul>
        </div>
        <div className="loading-text-wrap">
          <div
            className="loading-text body-medium"
            style={{
              opacity: loadingTextOpacity,
              transform: loadingTextTransform,
              transition:
                'opacity 150ms ease, transform 300ms cubic-bezier(0.6, 0.6, 0, 1)',
              color: 'var(--neutral-400)',
            }}
          >
            {loadingTexts[loadingTextIndex] ?? ''}
          </div>
        </div>
      </div>
    </div>
  );
}
