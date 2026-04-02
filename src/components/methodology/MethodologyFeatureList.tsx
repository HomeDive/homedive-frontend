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

type MethodologyFeatureSourcesProps = {
  item: MethodologyFeatureItem;
  isOpen: boolean;
  setOpenFeatureKey: React.Dispatch<React.SetStateAction<FeatureKey | null>>;
};

function MethodologyFeatureSources({
  item,
  isOpen,
  setOpenFeatureKey,
}: MethodologyFeatureSourcesProps) {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const panelId = `methodology-sources-${item.featureKey}`;

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) {
      return;
    }

    const handleFocusOut = (e: FocusEvent) => {
      const next = e.relatedTarget as Node | null;
      if (next && el.contains(next)) {
        return;
      }
      setOpenFeatureKey(null);
    };

    el.addEventListener('focusout', handleFocusOut);
    return () => el.removeEventListener('focusout', handleFocusOut);
  }, [setOpenFeatureKey]);

  return (
    <div
      ref={wrapRef}
      className={
        isOpen
          ? 'methodology-feature-sources methodology-feature-sources--open'
          : 'methodology-feature-sources'
      }
    >
      <button
        type="button"
        className="label-x-small methodology-feature-source-toggle"
        aria-expanded={isOpen}
        aria-controls={panelId}
        aria-label={`Toggle sources for ${item.label}`}
        onClick={() => setOpenFeatureKey(isOpen ? null : item.featureKey)}
      >
        Sources
        <div
          className="methodology-feature-source-toggle-icon-wrap"
          aria-hidden="true"
        >
          <svg
            width="10"
            height="10"
            viewBox="0 0 10 10"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M4.04733 9.78619C4.38331 10.0713 4.87626 10.0713 5.21224 9.78619L8.94195 6.6216C9.14355 6.45054 9.25977 6.19952 9.25977 5.93513L9.25977 0.900273C9.25977 0.403067 8.8567 -3.21359e-07 8.35949 -3.21359e-07H6.55895C6.06174 -3.21359e-07 5.65867 0.403067 5.65867 0.900273L5.65867 2.95333C5.65867 3.02436 5.60109 3.08194 5.53006 3.08194H3.72952C3.65849 3.08194 3.6009 3.02436 3.6009 2.95333V0.900273C3.6009 0.403067 3.19784 -3.21359e-07 2.70063 -3.21359e-07L0.900085 -3.21359e-07C0.402878 -3.21359e-07 -0.000188708 0.403065 -0.000188708 0.900273L-0.000188708 5.93513C-0.000188708 6.19952 0.116029 6.45054 0.317627 6.6216L4.04733 9.78619Z"
              fill="currentColor"
            />
          </svg>
        </div>
      </button>
      <div
        id={panelId}
        className="methodology-feature-sources-panel"
        aria-hidden={!isOpen}
      >
        {item.sources.map((source) => (
          <a
            key={`${item.featureKey}-${source.href}`}
            className="body-small neutral-600 methodology-feature-source-link"
            href={source.href}
            target="_blank"
            rel="noreferrer"
            tabIndex={isOpen ? undefined : -1}
          >
            <span className="methodology-feature-source-link-text">
              {source.label}
            </span>
          </a>
        ))}
      </div>
    </div>
  );
}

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
                  <MethodologyFeatureSources
                    item={item}
                    isOpen={isOpen}
                    setOpenFeatureKey={setOpenFeatureKey}
                  />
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
