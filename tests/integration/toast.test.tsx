import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Toast } from '@/components/ui/Toast';

describe('Toast', () => {
  it('renders error toast message', () => {
    render(
      <Toast
        type="error"
        message="Something went wrong"
        onClose={() => undefined}
      />,
    );
    expect(screen.getByText('Something went wrong')).toBeInTheDocument();
  });

  it('renders unsave toast with undo button', () => {
    render(<Toast type="unsave" onUndo={vi.fn()} onClose={() => undefined} />);
    expect(
      screen.getByText('Constituency removed from favourites.'),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Undo' })).toBeInTheDocument();
  });
});
