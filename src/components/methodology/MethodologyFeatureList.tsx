'use client';

import { useEffect, useRef, useState } from 'react';
import type { FeatureKey } from '@/lib/features';

type MethodologyFeatureItem = {
  featureKey: FeatureKey;
  anchorId: string;
  label: string;
  metricLabel: string;
  methodology: string;
  sources: Array<{
    label: string;
    href: string;
  }>;
};

type MethodologyFeatureListProps = {
  items: MethodologyFeatureItem[];
};

export default function MethodologyFeatureList({
  items,
}: MethodologyFeatureListProps) {
  const [openFeatureKey, setOpenFeatureKey] = useState<FeatureKey | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleDocumentPointerDown = (event: PointerEvent) => {
      if (!listRef.current) {
        return;
      }

      if (
        event.target instanceof Node &&
        !listRef.current.contains(event.target)
      ) {
        setOpenFeatureKey(null);
      }
    };

    document.addEventListener('pointerdown', handleDocumentPointerDown);

    return () => {
      document.removeEventListener('pointerdown', handleDocumentPointerDown);
    };
  }, []);

  return (
    <div ref={listRef} className="methodology-feature-list">
      {items.map((item) => {
        const isOpen = openFeatureKey === item.featureKey;
        const panelId = `methodology-sources-${item.featureKey}`;

        return (
          <article
            key={item.featureKey}
            id={item.anchorId}
            className="methodology-feature-row"
          >
            <div className="flex-v-10 lhs methodology-feature-content">
              <div className="flex-h-16 lhs methodology-feature-heading-row">
                <h2 className="heading-small neutral-950 methodology-feature-title">
                  {item.label}
                </h2>
                <div className="methodology-feature-meta">
                  <div className="label-x-small methodology-feature-type">
                    {item.metricLabel}
                  </div>
                  <div className="methodology-feature-sources">
                    <button
                      type="button"
                      className="label-x-small methodology-feature-source-toggle"
                      aria-expanded={isOpen}
                      aria-controls={panelId}
                      aria-label={`Toggle sources for ${item.label}`}
                      onClick={() =>
                        setOpenFeatureKey(isOpen ? null : item.featureKey)
                      }
                    >
                      Sources
                      <svg
                        width="14"
                        height="14"
                        viewBox="0 0 14 14"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg"
                        aria-hidden="true"
                      >
                        <path
                          d="M3.5 5.25L7 8.75L10.5 5.25"
                          stroke="currentColor"
                          strokeWidth="1.25"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </button>
                    {isOpen && (
                      <div
                        id={panelId}
                        className="methodology-feature-sources-panel"
                      >
                        {item.sources.map((source) => (
                          <a
                            key={`${item.featureKey}-${source.href}`}
                            className="body-small methodology-feature-source-link"
                            href={source.href}
                            target="_blank"
                            rel="noreferrer"
                          >
                            <span>{source.label}</span>
                            <svg
                              width="14"
                              height="14"
                              viewBox="0 0 14 14"
                              fill="none"
                              xmlns="http://www.w3.org/2000/svg"
                              aria-hidden="true"
                            >
                              <path
                                d="M8.16699 2.9165H11.0837V5.83317"
                                stroke="currentColor"
                                strokeWidth="1.25"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              />
                              <path
                                d="M5.83301 8.16683L11.083 2.91683"
                                stroke="currentColor"
                                strokeWidth="1.25"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              />
                              <path
                                d="M11.0837 7.58317V10.2082C11.0837 10.5303 10.9557 10.8393 10.7279 11.0671C10.5002 11.2948 10.1911 11.4228 9.86908 11.4228H3.79199C3.46989 11.4228 3.16098 11.2948 2.9332 11.0671C2.70542 10.8393 2.57739 10.5303 2.57739 10.2082V4.13109C2.57739 3.80899 2.70542 3.50008 2.9332 3.2723C3.16098 3.04452 3.46989 2.9165 3.79199 2.9165H6.41699"
                                stroke="currentColor"
                                strokeWidth="1.25"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              />
                            </svg>
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
              <p className="body-small neutral-600 methodology-feature-description">
                {item.methodology}
              </p>
            </div>
          </article>
        );
      })}
    </div>
  );
}
