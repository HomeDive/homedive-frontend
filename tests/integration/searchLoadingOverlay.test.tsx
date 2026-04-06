import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { SearchLoadingOverlay } from '@/components/ui/SearchLoadingOverlay';
import { SearchLoadingProvider } from '@/contexts/SearchLoadingContext';

vi.mock('@/components/ui/Footer', () => ({
  default: function MockFooter({
    inSearchLoadingOverlay,
  }: {
    inSearchLoadingOverlay?: boolean;
  }) {
    return (
      <footer
        data-testid="footer-in-overlay"
        data-in-search-loading-overlay={
          inSearchLoadingOverlay ? 'true' : 'false'
        }
      />
    );
  },
}));

describe('SearchLoadingOverlay', () => {
  it('does not render when inactive', () => {
    const { container } = render(
      <SearchLoadingOverlay isActive={false} shuffleImages={[]} />,
    );
    expect(container).toBeEmptyDOMElement();
  });

  it('renders loading cards and text when active', () => {
    const { container } = render(
      <SearchLoadingProvider>
        <SearchLoadingOverlay
          isActive
          shuffleImages={['E14001334', 'E14001208', 'E14001259']}
        />
      </SearchLoadingProvider>,
    );
    expect(
      screen.getByText('Calibrating recommendations...'),
    ).toBeInTheDocument();
    expect(container.querySelectorAll('.card-shuffle-image')).toHaveLength(3);
    expect(screen.getByTestId('footer-in-overlay')).toHaveAttribute(
      'data-in-search-loading-overlay',
      'true',
    );
  });
});
