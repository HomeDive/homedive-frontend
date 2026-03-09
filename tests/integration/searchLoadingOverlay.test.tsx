import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SearchLoadingOverlay } from '@/components/ui/SearchLoadingOverlay';

describe('SearchLoadingOverlay', () => {
  it('does not render when inactive', () => {
    const { container } = render(
      <SearchLoadingOverlay
        isActive={false}
        shuffleImages={[]}
        extractedFeatures={null}
      />,
    );
    expect(container).toBeEmptyDOMElement();
  });

  it('renders extracted features when active', () => {
    render(
      <SearchLoadingOverlay
        isActive
        shuffleImages={['E14001334', 'E14001208', 'E14001259']}
        extractedFeatures={{
          extracted_scaled_features: {
            air_quality_score_pct: 0.87,
          },
        }}
      />,
    );
    expect(screen.getByText('Matching on')).toBeInTheDocument();
    expect(screen.getByText('Air Quality Score Pct')).toBeInTheDocument();
  });
});
