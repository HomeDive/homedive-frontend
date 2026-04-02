import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import MethodologyPage from '@/app/methodology/page';

describe('Methodology page integration', () => {
  it('keeps the existing layout style while allowing one sources dropdown at a time', () => {
    render(<MethodologyPage />);

    const housePriceArticle = screen
      .getByText('House Price')
      .closest('article');
    const cleanAirArticle = screen.getByText('Clean Air').closest('article');

    expect(housePriceArticle).not.toBeNull();
    expect(cleanAirArticle).not.toBeNull();

    const scopedHousePriceArticle = within(housePriceArticle as HTMLElement);
    const scopedCleanAirArticle = within(cleanAirArticle as HTMLElement);

    expect(
      scopedHousePriceArticle.getByText(/There is no standalone rent feature/i),
    ).toBeInTheDocument();

    fireEvent.click(
      scopedHousePriceArticle.getByRole('button', {
        name: /toggle sources for house price/i,
      }),
    );

    expect(
      scopedHousePriceArticle.getByRole('link', {
        name: 'UK House Price Index downloads',
      }),
    ).toHaveAttribute(
      'href',
      'https://www.gov.uk/government/statistical-data-sets/uk-house-price-index-data-downloads-october-2025',
    );

    fireEvent.click(
      scopedCleanAirArticle.getByRole('button', {
        name: /toggle sources for clean air/i,
      }),
    );

    expect(
      screen.queryByRole('link', { name: 'UK House Price Index downloads' }),
    ).not.toBeInTheDocument();
    expect(
      scopedCleanAirArticle.getByRole('link', {
        name: 'DEFRA PCM air quality data',
      }),
    ).toHaveAttribute('href', 'https://uk-air.defra.gov.uk/data/pcm-data');

    fireEvent.pointerDown(document.body);

    expect(
      screen.queryByRole('link', { name: 'DEFRA PCM air quality data' }),
    ).not.toBeInTheDocument();
  });
});
