import { expect, test } from '@playwright/test';

test('search flow works with mocked backend APIs', async ({ page }) => {
  await page.route('**/api/extract-features', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        extractedFeatures: {
          extracted_features: ['med_house_price_24£'],
        },
      }),
    });
  });

  await page.route('**/api/search', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        searchId: 'search-e2e-1',
        resultsSummary: 'Mock summary',
        results: [
          {
            constituencyCode: 'E14001334',
            sampleFeatures: [
              {
                featureKey: 'distance_from_airport_km',
                raw: 4.1,
                bucket: 'Great',
              },
            ],
          },
        ],
      }),
    });
  });

  await page.goto('/');
  await page
    .locator('textarea.search-input')
    .fill('Find affordable constituencies near airports');
  await page.locator('.submit-search-button').click();
  await page
    .getByText('Or explore one of our curated searches below.')
    .waitFor();
  await page.getByRole('link', { name: 'Social Butterfly' }).click();

  await expect(page).toHaveURL(/\/search\/search-e2e-1$/);
  await expect(page.getByText('Mock summary')).toBeVisible();
});
