import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SearchLoadingOverlay } from '@/components/ui/SearchLoadingOverlay';

describe('SearchLoadingOverlay', () => {
  it('does not render when inactive', () => {
    const { container } = render(
      <SearchLoadingOverlay isActive={false} shuffleImages={[]} />,
    );
    expect(container).toBeEmptyDOMElement();
  });

  it('renders loading cards and text when active', () => {
    const { container } = render(
      <SearchLoadingOverlay
        isActive
        shuffleImages={['E14001334', 'E14001208', 'E14001259']}
      />,
    );
    expect(
      screen.getByText('Calibrating recommendations...'),
    ).toBeInTheDocument();
    expect(container.querySelectorAll('.card-shuffle-image')).toHaveLength(3);
  });
});
