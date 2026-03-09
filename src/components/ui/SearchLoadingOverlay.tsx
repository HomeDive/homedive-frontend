'use client';

import { useEffect, useRef, useState } from 'react';
import { loadingTexts } from '@/lib/constants';
import { getImagePath } from '@/lib/utils';

type SearchLoadingOverlayProps = {
  isActive: boolean;
  shuffleImages: string[];
  extractedFeatures: Record<string, unknown> | null;
  className?: string;
  style?: React.CSSProperties;
};

export function SearchLoadingOverlay({
  isActive,
  shuffleImages,
  extractedFeatures,
  className,
  style,
}: SearchLoadingOverlayProps) {
  const [loadingTextIndex, setLoadingTextIndex] = useState(0);
  const [loadingTextOpacity, setLoadingTextOpacity] = useState(0);
  const [loadingTextTransform, setLoadingTextTransform] =
    useState('translateY(6px)');
  const [isCardShuffling, setIsCardShuffling] = useState(false);
  const animationRef = useRef<NodeJS.Timeout | null>(null);
  const shuffleRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (!isActive) {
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
  }, [isActive]);

  useEffect(() => {
    if (!isActive) {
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
  }, [isActive]);

  if (!isActive) return null;

  const scaled = extractedFeatures?.extracted_scaled_features;
  const hasScaled =
    scaled && typeof scaled === 'object' && !Array.isArray(scaled);
  const entries = hasScaled
    ? Object.entries(scaled).filter(
        (entry): entry is [string, number] => typeof entry[1] === 'number',
      )
    : [];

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
        {entries.length > 0 && (
          <div className="extracted-features-viz">
            <div
              className="label-x-small neutral-500"
              style={{ marginBottom: 6 }}
            >
              Matching on
            </div>
            <ul className="extracted-features-list">
              {entries.map(([key, value]) => (
                <li key={key} className="extracted-feature-item">
                  <span className="label-small neutral-800">
                    {key
                      .replace(/_/g, ' ')
                      .replace(/%$/, ' %')
                      .replace(/\b\w/g, (c) => c.toUpperCase())}
                  </span>
                  <div className="extracted-feature-bar-wrap">
                    <div
                      className="extracted-feature-bar"
                      style={{
                        width: `${Math.min(100, Math.max(0, value * 100))}%`,
                      }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}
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
