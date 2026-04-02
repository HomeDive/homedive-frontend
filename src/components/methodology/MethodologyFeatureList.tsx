'use client';

import { useState } from 'react';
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

  return (
    <div className="methodology-feature-list">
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
                            {source.label}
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
